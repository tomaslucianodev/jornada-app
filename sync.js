// Sincronización entre dispositivos: una carpeta con un archivo JSON por registro.
// El transporte puede ser una carpeta compartida (Drive, OneDrive, Syncthing...) o un repositorio Git.
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const dbm = require('./db');

const fileFor = (dir, k) => { const [t, n] = k.split(':'); return t === 'settings' ? path.join(dir, 'settings.json') : path.join(dir, t + 's', n + '.json'); };
function readJson(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } } // archivo a medio bajar: se ignora
function readRemote(dir) {
  const out = {}, add = f => { const j = readJson(f); if (j && j.key && typeof j.updated === 'number') out[j.key] = j; };
  add(path.join(dir, 'settings.json'));
  for (const sub of ['days', 'weeks']) {
    const d = path.join(dir, sub);
    if (fs.existsSync(d)) fs.readdirSync(d).filter(n => n.endsWith('.json')).forEach(n => add(path.join(d, n)));
  }
  return out;
}
function writeRecord(dir, k, l) {
  const f = fileFor(dir, k); fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + '.tmp', JSON.stringify({ key: k, updated: l.updated, deleted: l.deleted, data: l.data }, null, 1));
  fs.renameSync(f + '.tmp', f);
}
// Fusiona la base local con la carpeta. Gana el registro modificado más recientemente.
// first: este dispositivo se está uniendo; si ya hay ajustes en la carpeta, valen los de la carpeta.
function merge(db, dir, first) {
  fs.mkdirSync(dir, { recursive: true });
  const remote = readRemote(dir), local = dbm.localRecords(db);
  let pulled = 0, pushed = 0, changed = false;
  for (const k of new Set([...Object.keys(remote), ...local.keys()])) {
    const r = remote[k], l = local.get(k);
    if (!l) { if (dbm.applyRecord(db, k, r)) { pulled++; changed = true; } continue; }
    if (!r) { if (!l.deleted) { writeRecord(dir, k, l); pushed++; } continue; }
    const takeRemote = (k === 'settings' && first && !r.deleted) || r.updated > l.updated;
    if (takeRemote) { if (r.updated !== l.updated || k === 'settings') { if (dbm.applyRecord(db, k, r)) { pulled++; changed = true; } } }
    else if (l.updated > r.updated) { writeRecord(dir, k, l); pushed++; }
  }
  return { pulled, pushed, changed };
}

const git = (cwd, ...a) => new Promise((res, rej) => execFile('git', a, { cwd, timeout: 90000, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } },
  (e, so, se) => e ? rej(new Error(e.code === 'ENOENT' ? 'Git no está instalado o no está en el PATH' : ((se || e.message) + '').trim())) : res(so)));
async function gitSync(db, repoDir, url, first) {
  fs.mkdirSync(repoDir, { recursive: true });
  if (!fs.existsSync(path.join(repoDir, '.git'))) { await git(repoDir, 'init', '-b', 'main'); await git(repoDir, 'remote', 'add', 'origin', url); }
  else await git(repoDir, 'remote', 'set-url', 'origin', url);
  for (let i = 0; i < 3; i++) {
    await git(repoDir, 'fetch', 'origin');
    const has = (await git(repoDir, 'ls-remote', '--heads', 'origin', 'main')).trim().length > 0;
    if (has) { await git(repoDir, 'checkout', '-f', '-B', 'main', 'origin/main'); await git(repoDir, 'clean', '-fdq'); }
    const r = merge(db, repoDir, first);
    await git(repoDir, 'add', '-A');
    if (!(await git(repoDir, 'status', '--porcelain')).trim()) return r;
    await git(repoDir, '-c', 'user.name=Jornada', '-c', 'user.email=jornada@local', 'commit', '-q', '-m', 'sync ' + new Date().toISOString());
    try { await git(repoDir, 'push', 'origin', 'HEAD:main'); return r; } catch (e) { if (i === 2) throw e; } // otro dispositivo se adelantó: reintenta
  }
}
module.exports = { merge, gitSync };
