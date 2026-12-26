const fs = require('fs'), path = require('path');
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
// Fecha (YYYY-MM-DD) del sábado más reciente, o de hoy si es sábado
function sat(now, day = 6) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()); d.setDate(d.getDate() - ((d.getDay() - day + 7) % 7)); return ymd(d); }
const mins = t => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
const dur = b => Math.max(0, mins(b.end) - mins(b.start));
const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
function csvInd(S) {
  const ks = Object.keys(S.days).filter(k => Object.keys(S.days[k].metrics || {}).length).sort();
  const rows = [['fecha', ...S.inds.filter(i => !i.auto).map(i => i.name), 'demo'].map(q).join(';')];
  ks.forEach(k => rows.push([k, ...S.inds.filter(i => !i.auto).map(i => S.days[k].metrics[i.id] ?? ''), S.days[k].demo ? 'sí' : ''].map(q).join(';')));
  return '\ufeff' + rows.join('\r\n');
}
function csvDay(S) {
  const rows = [['fecha', 'actividad', 'categoria', 'inicio', 'fin', 'min_plan', 'min_real', 'estado', 'observaciones'].map(q).join(';')];
  Object.keys(S.days).sort().forEach(k => S.days[k].blocks.forEach(b => rows.push([k, b.name, b.cat, b.start, b.end, dur(b), Math.round(b.real || 0), b.status, b.obs].map(q).join(';'))));
  return '\ufeff' + rows.join('\r\n');
}
function run(db, S, dir, keep, now = new Date()) {
  fs.mkdirSync(dir, { recursive: true });
  const base = 'Respaldo_' + ymd(now);
  let f = path.join(dir, base), i = 2;
  while (fs.existsSync(f)) f = path.join(dir, base + '_' + i++);
  fs.mkdirSync(f);
  fs.writeFileSync(path.join(f, 'respaldo.json'), JSON.stringify(S, null, 1));
  fs.writeFileSync(path.join(f, 'indicadores.csv'), csvInd(S));
  fs.writeFileSync(path.join(f, 'jornada.csv'), csvDay(S));
  db.exec(`VACUUM INTO '${path.join(f, 'jornada.db').replace(/'/g, "''")}'`);
  const all = fs.readdirSync(dir).filter(n => n.startsWith('Respaldo_')).sort();
  all.slice(0, Math.max(0, all.length - keep)).forEach(n => fs.rmSync(path.join(dir, n), { recursive: true, force: true }));
  return f;
}
module.exports = { sat, run, csvInd, csvDay };
