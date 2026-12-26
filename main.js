const { app, BrowserWindow, ipcMain, dialog, Notification, Tray, Menu, nativeImage, shell } = require('electron');
const path = require('path'), fs = require('fs');
const dbm = require('./db'), bk = require('./backup'), sy = require('./sync'), upd = require('./updater');
const os = require('os'), { spawn } = require('child_process');

if (!app.requestSingleInstanceLock()) app.quit();
let win, tray, db, cfg, quitting = false;
const iconPath = path.join(__dirname, 'build', 'icon.png');
const cfgFile = () => path.join(app.getPath('userData'), 'config.json');
const dbFile = () => path.join(app.getPath('userData'), 'jornada.db');

function loadCfg() {
  const d = { backupDir: path.join(app.getPath('documents'), 'Jornada', 'Respaldos'), keep: 12, backupDay: 6, background: false, lastSat: '', lastBackup: '' };
  let c = d; try { c = { ...d, ...JSON.parse(fs.readFileSync(cfgFile(), 'utf8')) }; } catch (e) {}
  if (!c.lastSat) c.lastSat = bk.sat(new Date(), c.backupDay); // el primer respaldo automático es el próximo sábado
  c.sync = { ...SYNC0, ...(c.sync || {}) };
  c.upd = { ...UPD0, ...(c.upd || {}), snooze: { ...UPD0.snooze, ...((c.upd || {}).snooze || {}) } };
  return c;
}
const saveCfg = () => fs.writeFileSync(cfgFile(), JSON.stringify(cfg, null, 1));
const SYNC0 = { mode: 'off', dir: '', url: '', auto: true, first: true, last: '', msg: '', error: '' };
let syncing = false;
const UPD0 = { auto: true, repo: 'tomaslucianodev/jornada-app', last: '', snooze: { v: '', until: 0 } };
let pendingRel = null;
async function checkUpdate(manual) {
  const u = cfg.upd;
  if (!manual && !u.auto) return { available: false, disabled: true, current: app.getVersion() };
  u.last = new Date().toISOString(); saveCfg();
  const r = await upd.latest({ repo: u.repo, api: process.env.JORNADA_UPDATE_API, platform: process.platform, appimage: process.env.APPIMAGE });
  const cur = app.getVersion();
  if (!r.ver || upd.cmpVer(r.ver, cur) <= 0) return { available: false, current: cur };
  if (!manual && u.snooze.v === r.ver && Date.now() < u.snooze.until) return { available: false, current: cur, snoozed: true };
  pendingRel = r;
  return { available: true, version: r.ver, current: cur, notes: r.notes.slice(0, 900), mode: r.asset ? r.asset.mode : 'browser' };
}
async function installUpdate() {
  const p = pendingRel; if (!p) throw new Error('No hay una actualización pendiente');
  const toBrowser = msg => { shell.openExternal(p.html); return { mode: 'browser', error: msg }; };
  if (!p.asset) return toBrowser();
  try {
    const dir = path.join(os.tmpdir(), 'jornada-update'); fs.mkdirSync(dir, { recursive: true });
    const f = path.join(dir, p.asset.a.name);
    await upd.download(p.asset.a.browser_download_url, f, pc => { if (win) win.webContents.send('upd-progress', pc); });
    await upd.verify(f, p.asset.a);
    if (p.asset.mode === 'appimage') {
      const target = process.env.APPIMAGE; upd.replaceFile(target, f); quitting = true;
      app.relaunch({ execPath: target, args: process.argv.slice(1).filter(a => a === '--hidden') }); app.exit(0); return { mode: 'restarting' };
    }
    if (p.asset.mode === 'deb') { const e = await shell.openPath(f); if (e) throw new Error(e); return { mode: 'opened' }; }
    await new Promise((ok, ko) => { const ch = spawn(f, [], { detached: true, stdio: 'ignore' }); ch.once('error', ko); ch.once('spawn', () => { ch.unref(); ok(); }); });
    quitting = true; setTimeout(() => app.quit(), 800); return { mode: 'installer' };
  } catch (e) { return toBrowser(String(e.message || e)); }
}
async function doSync() {
  const c = cfg.sync;
  if (c.mode === 'off') return { off: true };
  if (syncing) return { busy: true };
  syncing = true;
  try {
    let r;
    if (c.mode === 'folder') { if (!c.dir) throw new Error('Elegí una carpeta de sincronización'); r = sy.merge(db, c.dir, c.first); }
    else { if (!c.url) throw new Error('Falta la dirección del repositorio Git'); r = await sy.gitSync(db, path.join(app.getPath('userData'), 'sync-repo'), c.url, c.first); }
    c.first = false; c.last = new Date().toISOString(); c.msg = '↓' + r.pulled + ' ↑' + r.pushed; c.error = ''; saveCfg();
    return r;
  } catch (e) { c.error = String(e.message || e).split('\n')[0].slice(0, 200); saveCfg(); return { error: c.error }; }
  finally { syncing = false; }
}
const info = () => ({ dir: cfg.backupDir, last: cfg.lastBackup, background: cfg.background, day: cfg.backupDay, dbPath: dbFile() });

function backupNow() {
  const S = dbm.load(db);
  if (!S) throw new Error('Todavía no hay datos para respaldar');
  const f = bk.run(db, S, cfg.backupDir, cfg.keep);
  cfg.lastBackup = new Date().toISOString(); cfg.lastSat = bk.sat(new Date(), cfg.backupDay); saveCfg();
  return f;
}
function autoCheck() {
  if (bk.sat(new Date(), cfg.backupDay) <= cfg.lastSat || !dbm.load(db)) return;
  try {
    const f = backupNow();
    new Notification({ title: 'Respaldo semanal listo', body: 'Se guardó en ' + f }).show();
  } catch (e) { new Notification({ title: 'No se pudo hacer el respaldo', body: String(e.message) }).show(); }
}

function setAutostart(on) {
  if (process.platform === 'linux') { // Linux: archivo .desktop en autostart
    const dir = path.join(app.getPath('home'), '.config', 'autostart'), f = path.join(dir, 'jornada.desktop');
    if (on) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(f, `[Desktop Entry]\nType=Application\nName=Jornada\nExec="${process.env.APPIMAGE || process.execPath}" --hidden\nX-GNOME-Autostart-enabled=true\n`);
    } else fs.rmSync(f, { force: true });
  } else app.setLoginItemSettings({ openAtLogin: on, args: ['--hidden'] });
}
function showWin() { if (!win) return; win.show(); win.focus(); }
function createWindow(hidden) {
  win = new BrowserWindow({ width: 1120, height: 820, show: !hidden, autoHideMenuBar: true, icon: iconPath,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, autoplayPolicy: 'no-user-gesture-required', backgroundThrottling: false } });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.on('close', e => { if (cfg.background && !quitting) { e.preventDefault(); win.hide(); } });
}
function createTray() {
  tray = new Tray(nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }));
  tray.setToolTip('Jornada');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir Jornada', click: showWin },
    { label: 'Respaldar ahora', click: () => { try { new Notification({ title: 'Respaldo creado', body: backupNow() }).show(); } catch (e) { dialog.showErrorBox('Respaldo', e.message); } } },
    { type: 'separator' }, { label: 'Salir', click: () => { quitting = true; app.quit(); } }]));
  tray.on('click', showWin);
}

app.on('second-instance', showWin);
app.whenReady().then(() => {
  app.setAppUserModelId('com.tomasluciano.jornada');
  Menu.setApplicationMenu(null);
  db = dbm.open(dbFile()); cfg = loadCfg(); saveCfg();
  ipcMain.handle('load', () => { const S = dbm.load(db); return S ? JSON.stringify(S) : null; });
  ipcMain.on('saveSync', (e, s) => { try { dbm.save(db, JSON.parse(s)); e.returnValue = true; } catch (x) { e.returnValue = false; } });
  ipcMain.handle('info', info);
  ipcMain.handle('chooseDir', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Carpeta de respaldos', defaultPath: cfg.backupDir, properties: ['openDirectory', 'createDirectory'] });
    if (!r.canceled && r.filePaths[0]) { cfg.backupDir = r.filePaths[0]; saveCfg(); }
    return info();
  });
  ipcMain.handle('updInfo', () => ({ version: app.getVersion(), ...cfg.upd }));
  ipcMain.handle('updSet', (e, v) => {
    if (typeof v.auto === 'boolean') cfg.upd.auto = v.auto;
    if (typeof v.repo === 'string' && /^[\w.-]+\/[\w.-]+$/.test(v.repo.trim())) cfg.upd.repo = v.repo.trim();
    saveCfg(); return { version: app.getVersion(), ...cfg.upd };
  });
  ipcMain.handle('updCheck', async (e, manual) => { try { return await checkUpdate(!!manual); } catch (x) { return { error: String(x.message || x) }; } });
  ipcMain.handle('updInstall', () => installUpdate());
  ipcMain.handle('updSnooze', (e, v) => { cfg.upd.snooze = { v: String(v), until: Date.now() + 864e5 }; saveCfg(); });
  ipcMain.handle('syncInfo', () => cfg.sync);
  ipcMain.handle('syncSet', (e, v) => {
    const c = cfg.sync, before = [c.mode, c.dir, c.url].join('|');
    for (const k of ['mode', 'dir', 'url', 'auto']) if (v[k] !== undefined) c[k] = v[k];
    if ([c.mode, c.dir, c.url].join('|') !== before) { c.first = true; c.error = ''; }
    saveCfg(); return c;
  });
  ipcMain.handle('syncDir', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Carpeta de sincronización', defaultPath: cfg.sync.dir || app.getPath('documents'), properties: ['openDirectory', 'createDirectory'] });
    if (!r.canceled && r.filePaths[0] && r.filePaths[0] !== cfg.sync.dir) { cfg.sync.dir = r.filePaths[0]; cfg.sync.first = true; cfg.sync.error = ''; saveCfg(); }
    return cfg.sync;
  });
  ipcMain.handle('syncNow', () => doSync());
  ipcMain.handle('backupSet', (e, v) => { const d = +v.day; if (d >= 0 && d <= 6) { cfg.backupDay = d; cfg.lastSat = bk.sat(new Date(), d); saveCfg(); } return info(); });
  ipcMain.handle('backupNow', () => { backupNow(); return info(); });
  ipcMain.handle('setBackground', (e, v) => {
    cfg.background = !!v; saveCfg();
    setAutostart(cfg.background);
    return info();
  });
  ipcMain.handle('pdf', async (e, name) => {
    const dir = path.join(app.getPath('documents'), 'Jornada', 'Reportes'); fs.mkdirSync(dir, { recursive: true });
    const r = await dialog.showSaveDialog(win, { title: 'Guardar reporte', defaultPath: path.join(dir, name), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (r.canceled || !r.filePath) return null;
    fs.writeFileSync(r.filePath, await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4', preferCSSPageSize: true }));
    shell.showItemInFolder(r.filePath); return r.filePath;
  });
  createWindow(process.argv.includes('--hidden') && cfg.background);
  createTray();
  autoCheck(); setInterval(autoCheck, 60 * 60 * 1000);
});
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => { try { db.close(); } catch (e) {} });
app.on('window-all-closed', () => { if (!cfg || !cfg.background) app.quit(); });
