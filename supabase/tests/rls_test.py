#!/usr/bin/env python3
"""Two-account Row Level Security test against REAL Postgres running the REAL migration.
Only auth.uid()/roles/storage tables are stand-ins (tests/stub_supabase.sql).
Usage: PGHOST=.. PGPORT=.. PGUSER=postgres python3 rls_test.py   (creates and drops database kt_rls)
"""
import os, re, subprocess, sys, json, uuid
import psycopg2, psycopg2.errors as E

HERE = os.path.dirname(os.path.abspath(__file__))
MIG = os.path.join(HERE, '..', 'migrations')
DB = 'kt_rls'
cfg = dict(host=os.environ.get('PGHOST', '127.0.0.1'), port=os.environ.get('PGPORT', '54329'), user=os.environ.get('PGUSER', 'postgres'))

def admin(db='postgres'):
    c = psycopg2.connect(dbname=db, **cfg); c.autocommit = True; return c

a = admin(); cur = a.cursor()
cur.execute(f'drop database if exists {DB}'); cur.execute(f'create database {DB}'); a.close()
env = dict(os.environ, PGHOST=cfg['host'], PGPORT=str(cfg['port']), PGUSER=cfg['user'])
def run_sql(path):
    r = subprocess.run(['psql', '-q', '-d', DB, '-v', 'ON_ERROR_STOP=1', '-f', path], env=env, capture_output=True, text=True)
    if r.returncode: print(r.stderr); sys.exit(2)
run_sql(os.path.join(HERE, 'stub_supabase.sql'))
migs = sorted(f for f in os.listdir(MIG) if f.endswith('.sql'))
for m in migs: run_sql(os.path.join(MIG, m))
# applying twice must be harmless (idempotent)
for m in migs: run_sql(os.path.join(MIG, m))

root = admin(DB); rc = root.cursor()
U1, U2 = str(uuid.uuid4()), str(uuid.uuid4())
rc.execute("insert into auth.users(id,email,raw_user_meta_data) values (%s,'a@x.test','{\"display_name\":\"Agent A\"}'),(%s,'b@x.test','{}')", (U1, U2))

results = []
def check(name, ok, detail=''):
    results.append((name, bool(ok), detail)); print(('PASS ' if ok else 'FAIL ') + name + (f'  [{detail}]' if detail and not ok else ''))

class Sess:
    """A connection acting as a given role / user (what PostgREST does per request)."""
    def __init__(self, role, uid=None):
        self.c = psycopg2.connect(dbname=DB, **cfg); self.c.autocommit = False; self.role = role; self.uid = uid
    def q(self, sql, args=None, fetch=True):
        cu = self.c.cursor()
        try:
            cu.execute('set local role ' + self.role)
            cu.execute("select set_config('request.jwt.claim.sub', %s, true)", (self.uid or '',))
            cu.execute(sql, args)
            rows = cu.fetchall() if (fetch and cu.description) else None
            self.c.commit(); return rows
        except Exception:
            self.c.rollback(); raise
    def err(self, sql, args=None):
        try: self.q(sql, args); return None
        except psycopg2.Error as e: return e
    def n(self, sql, args=None):
        r = self.q(sql, args); return r[0][0]

A, B, ANON = Sess('authenticated', U1), Sess('authenticated', U2), Sess('anon')

# ── bootstrap trigger
check('new auth user gets a profile row', root.cursor() and (lambda c: (c.execute('select count(*) from public.profiles'), c.fetchone()[0])[1] == 2)(root.cursor()))
check('profile display_name taken from signup metadata', A.n("select display_name from public.profiles where id=%s", (U1,)) == 'Agent A')

# ── A creates data
pa = A.q("insert into public.properties(client_id,deal,ptype,name,data) values ('demo-l0','sale','คอนโด','คอนโดทดสอบ','{\"price\":\"3,590,000\"}') returning id, user_id")[0]
check('user_id defaults to auth.uid() (client cannot omit/forge it)', str(pa[1]) == U1)
prop_a = pa[0]
cust_a = A.q("insert into public.customers(client_id,name,stage,data) values ('c1','ลูกค้า A','new','{\"phone\":\"0800000000\"}') returning id")[0][0]
img_a = A.q("insert into public.property_images(property_id,storage_path,content_type,bytes) values (%s,%s,'image/jpeg',1000) returning id", (prop_a, f'{U1}/{prop_a}/1.jpg'))[0][0]
req_a = A.q("insert into public.customer_requirements(customer_id,budget_min,budget_max,location) values (%s,1000000,4000000,'สุขุมวิท') returning id", (cust_a,))[0][0]
A.q("insert into public.property_matches(customer_id,property_id,score) values (%s,%s,88)", (cust_a, prop_a), fetch=False)
deal_a = A.q("insert into public.deals(customer_id,property_id,stage,deal_value) values (%s,%s,'won',3500000) returning id", (cust_a, prop_a))[0][0]
A.q("insert into public.commissions(deal_id,deal_value,rate_percent,co_share_percent,received) values (%s,3500000,3,50,10000)", (deal_a,), fetch=False)
prop_row_a = A.q("insert into public.proposals(client_id,title,customer_id,data) values ('p1','ข้อเสนอ A',%s,'{}') returning id", (cust_a,))[0][0]
A.q("insert into public.brand_kits(data) values ('{\"color\":\"#9ED8C6\"}')", fetch=False)
A.q("insert into public.user_settings(data) values ('{\"theme\":\"mint\"}')", fetch=False)
A.q("insert into public.agent_profiles(display_name,phone) values ('Agent A','0811111111')", fetch=False)
A.q("insert into public.activities(entity_type,action,client_key) values ('property','created','k1')", fetch=False)
A.q("insert into public.migration_runs(source_digest) values ('abc')", fetch=False)
check('user A can create rows in every table', True)

TABLES = ['profiles', 'agent_profiles', 'properties', 'property_images', 'customers', 'customer_requirements', 'property_matches',
          'proposals', 'brand_kits', 'user_settings', 'deals', 'commissions', 'activities', 'migration_runs']

# ── isolation: B sees nothing of A's
for t in TABLES:
    seen = B.n(f'select count(*) from public.{t}' + (' where id <> %s' if t == 'profiles' else ''), (U2,) if t == 'profiles' else None)
    check(f'B cannot read A rows in {t}', seen == 0, f'saw {seen}')

# ── anon has no table access at all
for t in TABLES:
    e = ANON.err(f'select * from public.{t}')
    check(f'anon cannot select {t}', isinstance(e, E.InsufficientPrivilege), repr(e))
check('anon cannot insert', isinstance(ANON.err("insert into public.properties(client_id,data,user_id) values ('x','{}',%s)", (U1,)), E.InsufficientPrivilege))

# ── B cannot modify / delete A's rows (silently 0 rows)
for t, col in [('properties', 'name'), ('customers', 'name'), ('proposals', 'title')]:
    B.q(f"update public.{t} set {col}='hacked'", fetch=False)
    B.q(f"delete from public.{t}", fetch=False)
    check(f'B update/delete on {t} affects nothing', root.cursor() and (lambda c: (c.execute(f"select count(*) from public.{t} where user_id=%s and {col}<>'hacked'", (U1,)), c.fetchone()[0])[1] == 1)(root.cursor()))

# ── spoofing
check('B cannot insert a row for A (WITH CHECK)', isinstance(B.err("insert into public.properties(user_id,client_id,data) values (%s,'evil','{}')", (U1,)), E.InsufficientPrivilege))
check('A cannot hand own row to B via UPDATE user_id', isinstance(A.err("update public.properties set user_id=%s where id=%s", (U2, prop_a)), E.InsufficientPrivilege))
check('B cannot attach an image to A property (composite FK)', B.err("insert into public.property_images(property_id,storage_path,content_type) values (%s,%s,'image/png')", (prop_a, f'{U2}/x/1.png')) is not None)
check('B cannot add requirement to A customer', B.err("insert into public.customer_requirements(customer_id) values (%s)", (cust_a,)) is not None)
check('B cannot attach A property to B deal/customer', B.err("insert into public.property_matches(customer_id,property_id) values (%s,%s)", (cust_a, prop_a)) is not None)
check('image path outside own folder rejected', isinstance(A.err("insert into public.property_images(property_id,storage_path,content_type) values (%s,%s,'image/png')", (prop_a, f'{U2}/x/1.png')), E.CheckViolation))
check('agent_profiles logo path must be in own folder', isinstance(A.err("update public.agent_profiles set logo_path=%s", (f'{U2}/logo.png',)), E.CheckViolation))

# ── idempotent migration upsert (no duplicates)
for _ in range(3):
    A.q("insert into public.properties(client_id,name,data) values ('demo-l0','คอนโดทดสอบ v2','{}') on conflict (user_id, client_id) do update set name=excluded.name, data=excluded.data", fetch=False)
check('upsert by (user_id, client_id) never duplicates', A.n("select count(*) from public.properties where client_id='demo-l0'") == 1)
check('same client_id for different users is allowed', B.n("with i as (insert into public.properties(client_id,data) values ('demo-l0','{}') returning 1) select count(*) from i") == 1)

A.q("insert into public.proposals(client_id,title,status,data) values ('p1','ข้อเสนอ A (แก้)','sent','{}') on conflict (user_id, client_id) do update set title=excluded.title,status=excluded.status,data=excluded.data", fetch=False)
check('migration-style upsert on proposals works under column grants', A.n("select title from public.proposals where client_id='p1'") == 'ข้อเสนอ A (แก้)')

# ── validation constraints
check('bad stage rejected', isinstance(A.err("insert into public.customers(client_id,stage,data) values ('z','hacked','{}')"), E.CheckViolation))
check('non-object json rejected', isinstance(A.err("insert into public.properties(client_id,data) values ('z','[1,2]')"), E.CheckViolation))
big = json.dumps({'x': 'a' * 300000})
check('oversized json rejected', isinstance(A.err("insert into public.properties(client_id,data) values ('big',%s)", (big,)), E.CheckViolation))
check('bad deal value rejected', isinstance(A.err("insert into public.properties(client_id,deal,data) values ('z','steal','{}')"), E.CheckViolation))
check('negative commission rejected', isinstance(A.err("update public.commissions set rate_percent=150"), E.CheckViolation))
check('migration_runs cannot be deleted by user', isinstance(A.err("delete from public.migration_runs"), E.InsufficientPrivilege))

# ── proposals: publishing only through functions
check('client cannot set is_published directly', isinstance(A.err("update public.proposals set is_published=true where id=%s", (prop_row_a,)), E.InsufficientPrivilege))
check('client cannot set share_slug directly', isinstance(A.err("update public.proposals set share_slug=%s where id=%s", ('a' * 48, prop_row_a)), E.InsufficientPrivilege))
check('client cannot insert published_html directly', isinstance(A.err("insert into public.proposals(client_id,published_html,data) values ('q','<html>',' {}')"), E.InsufficientPrivilege))
html = '<!doctype html><html><head><meta charset="utf-8"><title>x</title></head><body>' + '<p>ข้อเสนอ</p>' * 30 + '</body></html>'
check('publish by non-owner fails', B.err("select * from public.publish_proposal(%s,%s,0)", (prop_row_a, html)) is not None and 'not found' in str(B.err("select * from public.publish_proposal(%s,%s,0)", (prop_row_a, html))))
check('anon cannot call publish_proposal', isinstance(ANON.err("select * from public.publish_proposal(%s,%s,0)", (prop_row_a, html)), E.InsufficientPrivilege))
check('html too short rejected', A.err("select * from public.publish_proposal(%s,'<p>',0)", (prop_row_a,)) is not None)
check('bad expiry rejected', A.err("select * from public.publish_proposal(%s,%s,9999)", (prop_row_a, html)) is not None)
slug, pub_at, exp = A.q("select * from public.publish_proposal(%s,%s,0)", (prop_row_a, html))[0]
check('slug is 48 hex chars', re.fullmatch(r'[a-f0-9]{48}', slug) is not None, slug)
r = ANON.q("select title, html from public.get_public_proposal(%s)", (slug,))
check('anon can read published proposal by slug', len(r) == 1 and r[0][1] == html and r[0][0] == 'ข้อเสนอ A (แก้)')
cols = [d[0] for d in (lambda c: (c.execute("select * from public.get_public_proposal(%s)", (slug,)), c.description)[1])(root.cursor())]
check('public RPC exposes only title, html, published_at', cols == ['title', 'html', 'published_at'], cols)
check('wrong slug returns nothing', ANON.q("select * from public.get_public_proposal(%s)", ('0' * 48,)) == [])
check('malformed slug returns nothing', ANON.q("select * from public.get_public_proposal(%s)", ("' or true --",)) == [])
check('slug is stable when republishing', A.q("select share_slug from public.publish_proposal(%s,%s,0)", (prop_row_a, html + ' '))[0][0] == slug)
check('B cannot unpublish A proposal', B.q("select public.unpublish_proposal(%s)", (prop_row_a,))[0][0] is False)
check('still public after B attempt', len(ANON.q("select * from public.get_public_proposal(%s)", (slug,))) == 1)
check('owner can unpublish', A.q("select public.unpublish_proposal(%s)", (prop_row_a,))[0][0] is True)
check('unpublished proposal no longer reachable', ANON.q("select * from public.get_public_proposal(%s)", (slug,)) == [])
check('unpublish wipes stored html', A.n("select count(*) from public.proposals where id=%s and published_html is not null", (prop_row_a,)) == 0)
A.q("select * from public.publish_proposal(%s,%s,7)", (prop_row_a, html), fetch=False)
check('expiry date is set when requested', A.n("select (expires_at > now() + interval '6 days') from public.proposals where id=%s", (prop_row_a,)) is True)
root.cursor().execute("update public.proposals set expires_at = now() - interval '1 minute' where id=%s", (prop_row_a,))
check('expired proposal is not served', ANON.q("select * from public.get_public_proposal(%s)", (slug,)) == [])
check('anon cannot read proposals table even when published', isinstance(ANON.err("select share_slug from public.proposals"), E.InsufficientPrivilege))

# ── storage RLS
rc.execute("insert into storage.objects(bucket_id,name,owner) values ('kloze-private',%s,%s)", (f'{U1}/{prop_a}/1.jpg', U1))
check('bucket is private', (lambda c: (c.execute("select public from storage.buckets where id='kloze-private'"), c.fetchone()[0])[1] is False)(root.cursor()))
check('A can read own file', A.n("select count(*) from storage.objects where bucket_id='kloze-private'") == 1)
check('B cannot read A file', B.n("select count(*) from storage.objects where bucket_id='kloze-private'") == 0)
check('anon cannot read files', isinstance(ANON.err("select * from storage.objects"), E.InsufficientPrivilege))
check('B cannot upload into A folder', B.err("insert into storage.objects(bucket_id,name) values ('kloze-private',%s)", (f'{U1}/evil.jpg',)) is not None)
check('B can upload into own folder', B.err("insert into storage.objects(bucket_id,name) values ('kloze-private',%s)", (f'{U2}/ok.jpg',)) is None)
check('B cannot upload to bucket root', B.err("insert into storage.objects(bucket_id,name) values ('kloze-private','root.jpg')") is not None)
B.q("delete from storage.objects where name like %s", (f'{U1}/%',), fetch=False)
check('B cannot delete A file', (lambda c: (c.execute("select count(*) from storage.objects where name like %s", (f'{U1}/%',)), c.fetchone()[0])[1] == 1)(root.cursor()))

# ── account deletion
check('anon cannot delete accounts', isinstance(ANON.err("select public.delete_my_account()"), E.InsufficientPrivilege))
B.q("select public.delete_my_account()", fetch=False)
c = root.cursor()
c.execute("select count(*) from auth.users where id=%s", (U2,)); check('B account removed', c.fetchone()[0] == 0)
tot = 0
for t in ['properties', 'customers', 'proposals', 'profiles']:
    c.execute(f"select count(*) from public.{t} where " + ('id' if t == 'profiles' else 'user_id') + "=%s", (U2,)); tot += c.fetchone()[0]
check('B rows cascade-deleted', tot == 0, tot)
c.execute("select count(*) from public.properties where user_id=%s", (U1,)); check('A data untouched by B deletion', c.fetchone()[0] == 1)
A.q("select public.delete_my_account()", fetch=False)
c.execute("select (select count(*) from public.properties)+(select count(*) from public.customers)+(select count(*) from public.proposals)+(select count(*) from public.deals)+(select count(*) from public.commissions)+(select count(*) from public.property_images)")
check('A deletion removes every dependent row', c.fetchone()[0] == 0)

# ── structure checks: every public table has RLS on
c.execute("select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity")
nors = [r[0] for r in c.fetchall()]
check('every public table has RLS enabled', nors == [], nors)
c.execute("select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and prosecdef and p.proconfig is null")
check('every SECURITY DEFINER function pins search_path', c.fetchall() == [])

fails = [r for r in results if not r[1]]
print(f'\n{len(results)-len(fails)}/{len(results)} passed')
for s_ in (A, B, ANON): s_.c.close()
root.close()
a = admin(); a.cursor().execute(f'drop database {DB}'); a.close()
sys.exit(1 if fails else 0)
