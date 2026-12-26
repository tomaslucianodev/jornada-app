// Búsqueda y descarga de actualizaciones desde GitHub Releases (repositorio público, sin claves).
const https = require('https'), http = require('http'), fs = require('fs'), crypto = require('crypto');
const allowHttp = () => !!process.env.JORNADA_UPDATE_ALLOW_HTTP; // solo para pruebas locales

function get(url, headers = {}, redir = 0) {
  return new Promise((res, rej) => {
    const lib = url.startsWith('https:') ? https : (url.startsWith('http:') && allowHttp() ? http : null);
    if (!lib) return rej(new Error('Solo se permiten conexiones https'));
    const rq = lib.get(url, { headers: { 'User-Agent': 'jornada-app', Accept: 'application/vnd.github+json', ...headers }, timeout: 20000 }, r => {
      if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location) {
        r.resume(); if (redir > 5) return rej(new Error('Demasiadas redirecciones'));
        return res(get(new URL(r.headers.location, url).href, headers, redir + 1));
      }
      if (r.statusCode !== 200) { r.resume(); return rej(new Error('GitHub respondió HTTP ' + r.statusCode)); }
      res(r);
    });
    rq.on('timeout', () => rq.destroy(new Error('Tiempo de espera agotado')));
    rq.on('error', rej);
  });
}
async function getJson(url) { const r = await get(url); let s = ''; for await (const c of r) s += c; return JSON.parse(s); }
async function download(url, dest, onProg) {
  const r = await get(url, { Accept: 'application/octet-stream' }), total = +r.headers['content-length'] || 0;
  let got = 0; const ws = fs.createWriteStream(dest);
  r.on('data', c => { got += c.length; if (total && onProg) onProg(Math.floor(got / total * 100)); });
  await new Promise((ok, ko) => { r.pipe(ws); ws.on('finish', ok); ws.on('error', ko); r.on('error', ko); });
  return got;
}
const sha256 = f => new Promise((ok, ko) => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', d => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', ko); });
async function verify(file, asset) {
  if (asset.size && fs.statSync(file).size !== asset.size) throw new Error('El archivo descargado está incompleto');
  if (typeof asset.digest === 'string' && asset.digest.startsWith('sha256:') && (await sha256(file)) !== asset.digest.slice(7)) throw new Error('La verificación del archivo falló');
}
const cmpVer = (a, b) => { // mayor.menor.micro[-fase]: una versión final es más nueva que la misma con fase (2.0.0 > 2.0.0-beta1)
  const p = v => { const [n, ph] = String(v).replace(/^v/i, '').split('-'); return { n: n.split('.').map(k => parseInt(k, 10) || 0), ph: ph || '' }; };
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if ((x.n[i] || 0) !== (y.n[i] || 0)) return (x.n[i] || 0) > (y.n[i] || 0) ? 1 : -1;
  if (x.ph === y.ph) return 0; if (!x.ph) return 1; if (!y.ph) return -1; return x.ph > y.ph ? 1 : -1;
};
function pickAsset(as, platform, appimage) {
  const by = re => as.find(a => re.test(a.name));
  if (platform === 'win32') { const a = by(/setup.*\.exe$/i); return a ? { a, mode: 'installer' } : null; }
  if (platform === 'linux') {
    if (appimage) { const a = by(/\.AppImage$/i); return a ? { a, mode: 'appimage' } : null; }
    const a = by(/_amd64\.deb$/i) || by(/\.deb$/i); return a ? { a, mode: 'deb' } : null;
  }
  return null;
}
async function latest({ repo, api, platform, appimage }) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo || '')) throw new Error('El repositorio debe tener el formato usuario/repositorio');
  const rel = await getJson(`${api || 'https://api.github.com'}/repos/${repo}/releases/latest`);
  return { ver: String(rel.tag_name || '').replace(/^v/i, ''), notes: String(rel.body || ''), html: rel.html_url, asset: pickAsset(rel.assets || [], platform, appimage) };
}
function replaceFile(target, src) { const tmp = target + '.new'; fs.copyFileSync(src, tmp); fs.chmodSync(tmp, 0o755); fs.renameSync(tmp, target); }
module.exports = { latest, download, verify, cmpVer, pickAsset, replaceFile };
