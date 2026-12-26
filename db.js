// Base de datos SQLite integrada en Electron (node:sqlite): no requiere compilar nada.
const { DatabaseSync } = require('node:sqlite');
const crypto = require('crypto');
const hash = s => crypto.createHash('sha1').update(s).digest('hex');
function open(file) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(`CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS days(date TEXT PRIMARY KEY, data TEXT NOT NULL, demo INTEGER DEFAULT 0);
           CREATE TABLE IF NOT EXISTS weeks(week TEXT PRIMARY KEY, data TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS sync(k TEXT PRIMARY KEY, updated INTEGER NOT NULL, deleted INTEGER DEFAULT 0, hash TEXT);`);
  return db;
}
function load(db) {
  const kv = {};
  db.prepare('SELECT k,v FROM kv').all().forEach(r => kv[r.k] = JSON.parse(r.v));
  if (!kv.settings || !kv.inds) return null;
  const days = {}, weeks = {};
  db.prepare('SELECT date,data FROM days').all().forEach(r => days[r.date] = JSON.parse(r.data));
  db.prepare('SELECT week,data FROM weeks').all().forEach(r => weeks[r.week] = JSON.parse(r.data));
  return { v: 1, demo: !!kv.demo, user: kv.user || null, settings: kv.settings, inds: kv.inds, days, weeks };
}
function sync(db, table, col, obj, withDemo) {
  const keep = new Set(Object.keys(obj));
  const del = db.prepare(`DELETE FROM ${table} WHERE ${col}=?`);
  db.prepare(`SELECT ${col} AS k FROM ${table}`).all().forEach(r => { if (!keep.has(r.k)) del.run(r.k); });
  const up = db.prepare(withDemo
    ? `INSERT INTO ${table}(${col},data,demo) VALUES(?,?,?) ON CONFLICT(${col}) DO UPDATE SET data=excluded.data,demo=excluded.demo`
    : `INSERT INTO ${table}(${col},data) VALUES(?,?) ON CONFLICT(${col}) DO UPDATE SET data=excluded.data`);
  for (const k in obj) withDemo ? up.run(k, JSON.stringify(obj[k]), obj[k].demo ? 1 : 0) : up.run(k, JSON.stringify(obj[k]));
}
function save(db, S) {
  db.exec('BEGIN');
  try {
    const kv = db.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v');
    kv.run('settings', JSON.stringify(S.settings));
    kv.run('inds', JSON.stringify(S.inds));
    kv.run('demo', JSON.stringify(!!S.demo));
    kv.run('user', JSON.stringify(S.user || null));
    sync(db, 'days', 'date', S.days || {}, true);
    sync(db, 'weeks', 'week', S.weeks || {}, false);
    track(db, S, Date.now());
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}

// ---- seguimiento para sincronizar: cada registro tiene fecha de modificación ----
// Un día sin actividad (plantilla en blanco) no se sincroniza: evita pisar datos reales de otro dispositivo.
const active = d => d && ((d.metrics && Object.keys(d.metrics).length) || d.notes || Object.values(d.checks || {}).some(Boolean) ||
  (d.ev && d.ev.length) || (d.blocks || []).some(b => b.status !== 'pendiente' || b.real > 0 || b.obs));
function records(S) {
  const r = { settings: { settings: S.settings, inds: S.inds, user: S.user || null, demo: !!S.demo } };
  for (const d in S.days || {}) if (active(S.days[d])) r['day:' + d] = S.days[d];
  for (const w in S.weeks || {}) r['week:' + w] = S.weeks[w];
  return r;
}
const upSync = db => db.prepare('INSERT INTO sync(k,updated,deleted,hash) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET updated=excluded.updated,deleted=excluded.deleted,hash=excluded.hash');
function track(db, S, now) {
  const rec = records(S), rows = new Map(db.prepare('SELECT k,deleted,hash FROM sync').all().map(r => [r.k, r])), up = upSync(db);
  for (const k in rec) { const h = hash(JSON.stringify(rec[k])), r = rows.get(k); if (!r || r.hash !== h || r.deleted) up.run(k, now, 0, h); }
  for (const [k, r] of rows) if (!(k in rec) && !r.deleted) up.run(k, now, 1, r.hash);
}
function localRecords(db) {
  const S = load(db), rec = S ? records(S) : {}, m = new Map();
  db.prepare('SELECT k,updated,deleted FROM sync').all().forEach(r => {
    if (r.deleted) m.set(r.k, { updated: r.updated, deleted: true, data: null });
    else if (rec[r.k] != null) m.set(r.k, { updated: r.updated, deleted: false, data: rec[r.k] });
  });
  return m;
}
function applyRecord(db, k, rec) {
  let changed = false;
  db.exec('BEGIN');
  try {
    const [t, n] = k.split(':');
    const kv = db.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v');
    if (t === 'settings') {
      if (!rec.deleted) { const x = rec.data; kv.run('settings', JSON.stringify(x.settings)); kv.run('inds', JSON.stringify(x.inds)); kv.run('user', JSON.stringify(x.user || null)); kv.run('demo', JSON.stringify(!!x.demo)); changed = true; }
    } else if (t === 'day') {
      if (rec.deleted) changed = db.prepare('DELETE FROM days WHERE date=?').run(n).changes > 0;
      else { db.prepare('INSERT INTO days(date,data,demo) VALUES(?,?,?) ON CONFLICT(date) DO UPDATE SET data=excluded.data,demo=excluded.demo').run(n, JSON.stringify(rec.data), rec.data.demo ? 1 : 0); changed = true; }
    } else if (t === 'week') {
      if (rec.deleted) changed = db.prepare('DELETE FROM weeks WHERE week=?').run(n).changes > 0;
      else { db.prepare('INSERT INTO weeks(week,data) VALUES(?,?) ON CONFLICT(week) DO UPDATE SET data=excluded.data').run(n, JSON.stringify(rec.data)); changed = true; }
    }
    const prev = db.prepare('SELECT hash FROM sync WHERE k=?').get(k);
    upSync(db).run(k, rec.updated, rec.deleted ? 1 : 0, rec.deleted ? (prev && prev.hash) || '' : hash(JSON.stringify(rec.data)));
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return changed;
}
module.exports = { open, load, save, localRecords, applyRecord };
