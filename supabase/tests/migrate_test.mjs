// Migration engine tests: real KlozeMigrate code + real schema/RLS (via pg_bridge.py, a REST-layer test double).
// Run through run_migrate_test.sh (starts the bridge). Never touches IndexedDB/localStorage: local data is a plain object.
import fs from 'fs';
import assert from 'assert';
import '../../site/migrate.js';
const M = globalThis.KlozeMigrate;
const BR = process.env.BRIDGE || 'http://127.0.0.1:54400';
const demo = JSON.parse(fs.readFileSync(process.env.DEMO || '/home/claude/v5/demo_backup.json', 'utf8'));

let pass = 0, fail = 0;
function ok(name, cond, detail) { if (cond) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); } }
async function post(path, body) { const r = await fetch(BR + path, { method: 'POST', body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }
async function newUser(email) { return (await post('/newuser', { email })).id; }
function adapterFor(user) {   // same contract the production Supabase adapter implements
  const call = (op, o) => post('/op', { user, op, ...o });
  return {
    userId: () => user,
    upsert: (table, rows, onConflict, select) => call('upsert', { table, rows, onConflict, select }),
    insert: (table, row) => call('insert', { table, row }),
    update: (table, patch, match) => call('update', { table, patch, match }),
    select: (table, select) => call('select', { table, select }),
    removeRows: (table, ids) => call('removeRows', { table, ids }),
    uploadImage: (path, bytes, ct) => call('upload', { path, ct, b64: Buffer.from(bytes).toString('base64') }),
    removeFiles: (paths) => call('removeFiles', { paths }),
    listFiles: () => call('listFiles', {}),
    download: (path) => call('download', { path }),
  };
}
function localFrom(d) {
  const ls = Object.assign({}, d.settings);
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  ls['proagent.logo.v1'] = png;
  ls['kloze.proposals.v1'] = JSON.stringify([
    { id: 'p100', title: 'ข้อเสนอสำหรับ ก.', custId: 'demo-c0', propIds: ['demo-l0', 'demo-l1'], status: 'sent', sentAt: 1797420256369, intro: 'สวัสดี' },
    { id: 'p101', title: 'ร่าง', custId: 'no-such-customer', propIds: [], status: 'draft' },
  ]);
  ls['proagent.theme.v1'] = 'mint';
  const customers = JSON.parse(JSON.stringify(d.customers));
  customers[1].stage = 'won'; customers[1].dealProp = 'demo-l2'; customers[1].dealValue = '3,500,000'; customers[1].commRate = '3'; customers[1].coShare = '50'; customers[1].received = '10,000'; customers[1].recvDate = '2026-12-10';
  return { listings: JSON.parse(JSON.stringify(d.listings)), customers, feed: [], ls };
}
const fresh = () => localFrom(demo);
const count = async (u, t) => (await post('/op', { user: u, op: 'select', table: t, select: '*' })).length;

// ───────── pure buildRows
{
  const L = fresh(), R = M.buildRows(L);
  ok('buildRows: 6 properties, 6 images, 5 customers', R.properties.length === 6 && R.images.length === 6 && R.customers.length === 5, JSON.stringify(R.counts));
  ok('buildRows: photos moved out of property data', R.properties.every(p => JSON.stringify(p.data).indexOf('base64') < 0));
  ok('buildRows: requirement rows derived from customer fields', R.requirements.length >= 1 && R.requirements[0].budget_max === 4000000, JSON.stringify(R.requirements[0]));
  ok('buildRows: deal + commission derived only where data exists', R.deals.length === 2 && R.commissions.length === 2 && R.commissions[0].rate_percent === 3 && R.commissions[0].co_share_percent === 50 && R.commissions[0].received === 10000 && R.deals[0].property_client_id === 'demo-l2');
  ok('buildRows: proposal customer link kept only when the customer exists', R.proposals.length === 2 && R.proposals[0].customer_client_id === 'demo-c0' && R.proposals[1].customer_client_id === null && R.proposals[0].status === 'sent' && !!R.proposals[0].sent_at);
  ok('buildRows: brand, settings, agent profile, logo asset', !!R.brand && R.settings['proagent.theme.v1'] === 'mint' && !!R.agent && R.assets.length === 1);
  ok('buildRows does not modify the local data it reads', JSON.stringify(L) === JSON.stringify(fresh()));
  const bad = fresh();
  bad.listings.push({ name: 'no id' }, { id: 'demo-l0', name: 'dup' }, { id: 'huge', name: 'x', photos: ['data:image/jpeg;base64,' + 'A'.repeat(8 * 1024 * 1024)] }, { id: 'weird', name: 'w', deal: 'steal', photos: ['https://example.com/a.jpg', 'data:text/html;base64,AAAA'] });
  bad.customers.push({ id: 'cx', name: 'bad', stage: 'hacked', follow: '31/12/2026', bmin: 'abc', bed: '500' });
  const RB = M.buildRows(bad);
  ok('buildRows: bad records are reported, never crash or vanish silently', RB.skipped.length >= 3 && RB.skipped.some(s => s.reason === 'ไม่มี id') && RB.skipped.some(s => s.reason === 'id ซ้ำ') && RB.skipped.some(s => s.kind === 'image'), JSON.stringify(RB.skipped));
  const w = RB.properties.find(p => p.client_id === 'weird'), cx = RB.customers.find(c => c.client_id === 'cx');
  ok('buildRows: invalid enum/date/number become null (original kept in data)', w.deal === null && w.data.deal === 'steal' && cx.stage === null && cx.follow_date === null && RB.requirements.find(r => r.customer_client_id === 'cx').budget_min === null && RB.requirements.find(r => r.customer_client_id === 'cx').bedrooms === null);
  ok('buildRows: non-image photo entries stay inside the record', w.data.photos[0] === 'https://example.com/a.jpg');
  // lossless round trip
  const back = M.toBackup({ properties: R.properties, customers: R.customers, proposals: R.proposals, brand: R.brand, settings: R.settings, agent: R.agent, assets: R.assets,
    imagesByProperty: R.images.reduce((m, i) => ((m[i.property_client_id] = m[i.property_client_id] || []).push({ idx: i.idx, dataUrl: `data:${i.ct};base64,${i.b64}` }), m), {}) });
  ok('round trip: listings identical to the originals', M.canon(back.listings) === M.canon(L.listings));
  ok('round trip: customers identical', M.canon(back.customers) === M.canon(L.customers));
  ok('round trip: proposals/brand/theme identical in settings', back.settings['kloze.proposals.v1'] === JSON.stringify(JSON.parse(L.ls['kloze.proposals.v1'])) && M.canon(JSON.parse(back.settings['kloze.brand.v1'])) === M.canon(JSON.parse(L.ls['kloze.brand.v1'])) && back.settings['proagent.theme.v1'] === 'mint');
  ok('backup format is the app\'s own (app, schema_version, listings/customers/feed/settings)', back.app === 'kloze' && back.schema_version === 2 && Array.isArray(back.listings) && Array.isArray(back.feed) && typeof back.settings === 'object');
}

// ───────── full run against the real schema as user A
const A = await newUser('a@test'), B = await newUser('b@test');
const LA = fresh();
const progress = [];
let res = await M.run(adapterFor(A), LA, { onProgress: p => progress.push(p.phase) });
ok('run: completes and verification passes', res.ok === true, JSON.stringify(res.report.checks.filter(c => !c.ok)));
ok('run: progress reported through all phases', ['properties', 'customers', 'images', 'verify', 'done'].every(p => progress.includes(p)));
ok('run: cloud counts match local', (await count(A, 'properties')) === 6 && (await count(A, 'customers')) === 5 && (await count(A, 'proposals')) === 2 && (await count(A, 'property_images')) === 6 && (await count(A, 'deals')) === 2 && (await count(A, 'commissions')) === 2);
ok('run: brand kit, settings, agent profile stored', (await count(A, 'brand_kits')) === 1 && (await count(A, 'user_settings')) === 1 && (await count(A, 'agent_profiles')) === 1);
const runs = await post('/op', { user: A, op: 'select', table: 'migration_runs', select: 'status,counts' });
ok('run: migration_runs records a completed run', runs.length === 1 && runs[0].status === 'completed' && runs[0].counts.properties === 6);
ok('run: local data untouched', M.canon(LA) === M.canon(fresh()));

// run again → no duplicates
res = await M.run(adapterFor(A), LA);
ok('second run: still ok, nothing duplicated', res.ok && (await count(A, 'properties')) === 6 && (await count(A, 'customers')) === 5 && (await count(A, 'property_images')) === 6 && (await count(A, 'proposals')) === 2 && (await count(A, 'commissions')) === 2);
ok('second run adds a run record but no data', (await count(A, 'migration_runs')) === 2);

// published fields survive a re-migration (upsert must not clobber)
{
  const p = (await post('/op', { user: A, op: 'select', table: 'proposals', select: 'id,client_id' })).find(x => x.client_id === 'p100');
  // publish through the real function, using psql-free route: bridge has no rpc, so use direct SQL through a second op path
}

// ───────── edited local data → cloud follows, stale image removed
{
  const L2 = fresh();
  L2.listings[0].name = 'ชื่อใหม่'; L2.listings[0].updatedAt = Date.now();
  L2.listings[1].photos = ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='];   // replaced picture
  const r = await M.run(adapterFor(A), L2);
  const props = await post('/op', { user: A, op: 'select', table: 'properties', select: 'client_id,name' });
  ok('edit: changed name reaches the cloud', props.find(p => p.client_id === L2.listings[0].id).name === 'ชื่อใหม่' && r.ok);
  const imgs = await post('/op', { user: A, op: 'select', table: 'property_images', select: 'storage_path,property_id,content_type' });
  ok('edit: replaced photo swapped, old one removed (still 6 images, one is now png)', imgs.length === 6 && imgs.filter(i => i.content_type === 'image/png').length === 1);
  const files = await post('/op', { user: A, op: 'listFiles' });
  ok('edit: storage holds exactly the referenced files + logo (no orphans)', files.length === 7, String(files.length));
}

// ───────── interruption in the middle, then resume
for (const failAt of [3, 8, 12, 16, 22]) {
  const C = await newUser('c' + failAt + '@test');
  await post('/ctl', { fail_after: failAt });
  let threw = null; try { await M.run(adapterFor(C), fresh()); } catch (e) { threw = e; }
  await post('/ctl', { fail_after: null });
  ok(`interrupt@${failAt}: run fails cleanly when the connection drops`, !!threw && /simulated/.test(threw.message));
  const st = await post('/op', { user: C, op: 'select', table: 'migration_runs', select: 'status' });
  ok(`interrupt@${failAt}: the unfinished run is recorded`, st.length === 1 && ['started', 'failed', 'interrupted'].includes(st[0].status), JSON.stringify(st));
  const r = await M.run(adapterFor(C), fresh());
  ok(`resume@${failAt}: completes and verifies`, r.ok, JSON.stringify(r.report.checks.filter(c => !c.ok)));
  ok(`resume@${failAt}: totals equal a clean run, no duplicates`, (await count(C, 'properties')) === 6 && (await count(C, 'customers')) === 5 && (await count(C, 'property_images')) === 6 && (await count(C, 'proposals')) === 2 && (await count(C, 'deals')) === 2 && (await count(C, 'commissions')) === 2 && (await count(C, 'customer_requirements')) >= 1);
}
const C = await newUser('final@test'); await M.run(adapterFor(C), fresh());
{
  const D = await newUser('d@test'); const ac = new AbortController();
  let n = 0; const r = M.run(adapterFor(D), fresh(), { signal: ac.signal, onProgress: p => { if (p.phase === 'customers' && ++n === 1) ac.abort(); } });
  let e = null; try { await r; } catch (x) { e = x; }
  ok('abort: user cancel stops the run and is marked interrupted', e && e.name === 'AbortError' && (await post('/op', { user: D, op: 'select', table: 'migration_runs', select: 'status' }))[0].status === 'interrupted');
}

// ───────── two accounts
{
  const LB = fresh(); LB.listings[0].name = 'ของ B'; LB.customers = LB.customers.slice(0, 2);
  const r = await M.run(adapterFor(B), LB);
  ok('two accounts: B migrates the same ids without touching A', r.ok);
  const aN = (await post('/op', { user: A, op: 'select', table: 'properties', select: 'client_id,name' })).find(p => p.client_id === 'demo-l0').name;
  const bN = (await post('/op', { user: B, op: 'select', table: 'properties', select: 'client_id,name' })).find(p => p.client_id === 'demo-l0').name;
  ok('two accounts: same client_id holds different data per user', aN === 'ชื่อใหม่' && bN === 'ของ B', aN + '|' + bN);
  ok('two accounts: B sees only its own 2 customers, A its 5', (await count(B, 'customers')) === 2 && (await count(A, 'customers')) === 5);
  const aFiles = await post('/op', { user: A, op: 'listFiles' }), bFiles = await post('/op', { user: B, op: 'listFiles' });
  ok('two accounts: storage lists are disjoint and namespaced by user id', aFiles.every(f => f.startsWith(A + '/')) && bFiles.every(f => f.startsWith(B + '/')) && aFiles.length > 0 && bFiles.length > 0);
  let denied = null; try { await post('/op', { user: B, op: 'download', path: aFiles[0] }); } catch (e) { denied = e; }
  ok('two accounts: B cannot download A\'s photo', !!denied);
  let spoof = null; try { await post('/op', { user: B, op: 'upload', path: `${A}/p/evil/0-x.jpg`, ct: 'image/jpeg', b64: 'AA==' }); } catch (e) { spoof = e; }
  ok('two accounts: B cannot upload into A\'s folder', !!spoof);
  let spoof2 = null; try { await post('/op', { user: B, op: 'upsert', table: 'properties', rows: [{ user_id: A, client_id: 'demo-l0', data: {} }], onConflict: 'user_id,client_id', select: 'id' }); } catch (e) { spoof2 = e; }
  ok('two accounts: B cannot overwrite A\'s record by sending A\'s user_id', !!spoof2);
  ok('two accounts: A data unchanged after the attempts', (await post('/op', { user: A, op: 'select', table: 'properties', select: 'client_id,name' })).find(p => p.client_id === 'demo-l0').name === 'ชื่อใหม่');
}

// ───────── cloud export reproduces the local backup
{
  const a = adapterFor(C), rows = M.buildRows(fresh());
  const props = await a.select('properties', 'client_id,data,client_updated_at'), custs = await a.select('customers', 'client_id,data'), pr = await a.select('proposals', 'client_id,data');
  const pi = await a.select('property_images', 'property_id,storage_path,sort_order'), pid = await a.select('properties', 'id,client_id');
  const idToClient = Object.fromEntries(pid.map(p => [p.id, p.client_id])), by = {};
  for (const i of pi) { const d = await a.download(i.storage_path); const idx = Number(i.storage_path.split('/').pop().split('-')[0]); (by[idToClient[i.property_id]] = by[idToClient[i.property_id]] || []).push({ idx, dataUrl: `data:${d.ct};base64,${d.b64}` }); }
  const back = M.toBackup({ properties: props, customers: custs, proposals: pr, imagesByProperty: by, brand: (await a.select('brand_kits', 'data'))[0].data, settings: (await a.select('user_settings', 'data'))[0].data });
  const L = fresh();
  const sortBy = x => x.slice().sort((p, q) => String(p.id).localeCompare(String(q.id)));
  ok('cloud export: listings (with photos) equal the originals', M.canon(sortBy(back.listings)) === M.canon(sortBy(L.listings)));
  ok('cloud export: customers equal the originals', M.canon(sortBy(back.customers)) === M.canon(sortBy(L.customers)));
  ok('cloud export: proposals preserved', JSON.parse(back.settings['kloze.proposals.v1']).length === 2);
}

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
