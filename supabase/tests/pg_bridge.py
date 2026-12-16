#!/usr/bin/env python3
"""TEST DOUBLE for the Supabase REST layer (never deployed, never part of the product).
Executes migration-adapter operations as SQL against the real migrated schema, as role `authenticated`
with request.jwt.claim.sub = the caller's user id, so every statement is subject to the REAL Row Level Security.
Storage is emulated with storage.objects rows (real storage RLS policies) + an in-memory byte store.
POST /op {user, op, ...}; POST /ctl {fail_after:N|null}; POST /newuser {email}."""
import json, sys, re, base64, uuid, threading, http.server, psycopg2, psycopg2.extras
DB, PORT = sys.argv[1], int(sys.argv[2]); cfg = dict(host='127.0.0.1', port=sys.argv[3], user='postgres', dbname=DB)
TABLES = {'properties','customers','customer_requirements','property_images','deals','commissions','proposals','brand_kits','user_settings','agent_profiles','migration_runs','property_matches','activities','profiles'}
ID = re.compile(r'^[a-z_,*]+$')
RPC = {'publish_proposal': ['p_id','p_html','p_expiry_days'], 'unpublish_proposal': ['p_id'], 'delete_my_account': [], 'get_public_proposal': ['p_slug']}
def where(w):
    if not w: return '', []
    parts, args = [], []
    for col, kind, val in w:
        if not ID.match(col): raise ValueError('where')
        if kind == 'eq': parts.append(f'{col}=%s'); args.append(val)
        elif kind == 'in': parts.append(f'{col}=any(%s)'); args.append(list(val))
        else: raise ValueError('where kind')
    return ' where ' + ' and '.join(parts), args
STATE = {'fail_after': None, 'ops': 0}; BLOBS = {}; LOCK = threading.Lock()
def conn(user):
    c = psycopg2.connect(**cfg); cu = c.cursor(); cu.execute('set local role ' + ('authenticated' if user else 'anon')); cu.execute("select set_config('request.jwt.claim.sub',%s,true)", (user or '',)); return c, cu
def adapt(v): return psycopg2.extras.Json(v) if isinstance(v,(dict,list)) else v
def op(b):
    user, o, t = b['user'], b['op'], b.get('table')
    if t is not None and t not in TABLES: raise ValueError('table')
    for k in ('select','onConflict'):
        if b.get(k) and not ID.match(b[k]): raise ValueError(k)
    c, cu = conn(user)
    try:
        if o == 'upsert':
            out = []
            for r in b['rows']:
                cols = list(r.keys()); [ID.match(x) or (_ for _ in ()).throw(ValueError(x)) for x in cols]
                conf = b['onConflict'].split(','); upd = [x for x in cols if x not in conf] or cols[:1]
                q = f"insert into public.{t} ({','.join(cols)}) values ({','.join(['%s']*len(cols))}) on conflict ({b['onConflict']}) do update set " + ','.join(f'{x}=excluded.{x}' for x in upd) + f" returning {b['select']}"
                cu.execute(q, [adapt(r[x]) for x in cols]); out += [dict(zip([d[0] for d in cu.description], x)) for x in cu.fetchall()]
            c.commit(); return out
        if o == 'insert':
            r = b['row']; cols = list(r.keys())
            cu.execute(f"insert into public.{t} ({','.join(cols)}) values ({','.join(['%s']*len(cols))}) returning id", [adapt(r[x]) for x in cols]); i = cu.fetchone()[0]; c.commit(); return {'id': str(i)}
        if o == 'update':
            cols = list(b['patch'].keys()); mk = list(b['match'].keys())
            cu.execute(f"update public.{t} set " + ','.join(f'{x}=%s' for x in cols) + ' where ' + ' and '.join(f'{x}=%s' for x in mk), [adapt(b['patch'][x]) for x in cols] + [b['match'][x] for x in mk]); n = cu.rowcount; c.commit(); return {'n': n}
        if o == 'select':
            wh, args = where(b.get('where'))
            q = f"select {b['select']} from public.{t}" + wh
            if b.get('order'): 
                if not ID.match(b['order'][0]): raise ValueError('order')
                q += f" order by {b['order'][0]} " + ('asc' if b['order'][1] else 'desc')
            if b.get('limit') is not None: q += ' limit %s offset %s'; args += [int(b['limit']), int(b.get('offset') or 0)]
            cu.execute(q, args); rows = [dict(zip([d[0] for d in cu.description], x)) for x in cu.fetchall()]
            for r in rows:
                for k, v in list(r.items()):
                    if hasattr(v, 'isoformat'): r[k] = v.isoformat()
                    elif isinstance(v, uuid.UUID): r[k] = str(v)
                    elif type(v).__name__ == 'Decimal': r[k] = float(v)
            c.commit(); return rows
        if o == 'delete':
            wh, args = where(b.get('where')); cu.execute(f"delete from public.{t}" + wh, args); n = cu.rowcount; c.commit(); return {'n': n}
        if o == 'rpc':
            fn = b['fn']
            if fn not in RPC: raise ValueError('rpc')
            names = RPC[fn]; cu.execute(f"select * from public.{fn}(" + ','.join(['%s'] * len(names)) + ')', [b['args'][k] for k in names])
            rows = [dict(zip([d[0] for d in cu.description], x)) for x in cu.fetchall()]; c.commit()
            return rows
        if o == 'removeRows':
            cu.execute(f"delete from public.{t} where id = any(%s::uuid[])", (b['ids'],)); c.commit(); return {'n': cu.rowcount}
        if o == 'upload':
            cu.execute("select count(*) from storage.objects where bucket_id='kloze-private' and name=%s", (b['path'],))
            if cu.fetchone()[0] == 0: cu.execute("insert into storage.objects(bucket_id,name) values ('kloze-private',%s)", (b['path'],))
            c.commit(); BLOBS[b['path']] = (b['b64'], b['ct']); return {}
        if o == 'removeFiles':
            cu.execute("delete from storage.objects where bucket_id='kloze-private' and name = any(%s)", (b['paths'],)); c.commit()
            for p in b['paths']: BLOBS.pop(p, None)
            return {}
        if o == 'listFiles':
            cu.execute("select name from storage.objects where bucket_id='kloze-private'"); r = [x[0] for x in cu.fetchall()]; c.commit(); return r
        if o == 'download':
            cu.execute("select count(*) from storage.objects where bucket_id='kloze-private' and name=%s", (b['path'],)); ok = cu.fetchone()[0]; c.commit()
            if not ok: raise PermissionError('not found / not yours')
            return {'b64': BLOBS[b['path']][0], 'ct': BLOBS[b['path']][1]}
        raise ValueError('op')
    except Exception:
        c.rollback(); raise
    finally: c.close()
class H(http.server.BaseHTTPRequestHandler):
    def log_message(*a): pass
    def do_POST(s):
        b = json.loads(s.rfile.read(int(s.headers['content-length'])))
        try:
            with LOCK:
                if s.path == '/ctl': STATE.update(fail_after=b.get('fail_after'), ops=0); res = {}
                elif s.path == '/newuser':
                    c = psycopg2.connect(**cfg); c.autocommit = True; cu = c.cursor(); cu.execute("insert into auth.users(email) values (%s) returning id", (b['email'],)); res = {'id': str(cu.fetchone()[0])}; c.close()
                else:
                    STATE['ops'] += 1
                    if STATE['fail_after'] is not None and STATE['ops'] > STATE['fail_after']: raise ConnectionError('simulated network drop')
                    res = op(b)
            code = 200
        except Exception as e: res, code = {'error': type(e).__name__ + ': ' + str(e)}, 400
        d = json.dumps(res, default=str).encode(); s.send_response(code); s.send_header('content-type', 'application/json'); s.send_header('content-length', str(len(d))); s.end_headers(); s.wfile.write(d)
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
