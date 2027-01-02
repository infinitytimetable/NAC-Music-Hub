const MMA_VERSION = "1.10.2";
/* ===================== NAC Music Management App – small helpers ===================== */
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const uid = (n = 16) => { const a = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => a[x % a.length]).join(''); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const by = (k, dir = 1) => (a, b) => { const x = typeof k === 'function' ? k(a) : a[k], y = typeof k === 'function' ? k(b) : b[k]; return (x > y ? 1 : x < y ? -1 : 0) * dir; };
const sum = (arr, f) => arr.reduce((t, x) => t + (+(typeof f === 'string' ? (x || {})[f] : f ? f(x) : x) || 0), 0);
const uniq = a => [...new Set(a)];
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
const plural = (n, w, p) => `${n} ${n === 1 ? w : (p || w + 's')}`;

/* dates are kept as 'YYYY-MM-DD' text, times as 'HH:MM' */
const pad2 = n => String(n).padStart(2, '0');
const isoDay = d => { d = d ? new Date(d) : new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const today = () => isoDay();
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const parseDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const fmtDay = (s, long) => { const d = parseDay(s); if (!d) return s || ''; return long ? `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}` : `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const fmtTime = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${pad2(m)} ${h < 12 ? 'am' : 'pm'}`; };
const daysFrom = s => { const d = parseDay(s); if (!d) return null; const t = parseDay(today()); return Math.round((d - t) / 864e5); };
const relDay = s => { const n = daysFrom(s); if (n == null) return ''; if (n === 0) return 'today'; if (n === 1) return 'tomorrow'; if (n === -1) return 'yesterday'; return n > 0 ? `in ${n} days` : `${-n} days ago`; };
const ageOf = dob => { const d = parseDay(dob); if (!d) return ''; const t = new Date(); let a = t.getFullYear() - d.getFullYear(); if (t < new Date(t.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
const nowISO = () => new Date().toISOString();

/* money: Zambian Kwacha by default (changeable in Settings) */
const money = (n, cur) => { cur = cur || (typeof SET === 'function' ? SET().currency : 'K') || 'K'; const v = Math.round((+n || 0) * 100) / 100; return cur + ' ' + v.toLocaleString('en-ZM', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };

/* phone numbers: kept as 260XXXXXXXXX (Zambia) – other countries keep their own code */
function normPhone(p) {
  let d = String(p || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.startsWith('00')) d = d.slice(2);
  if (/^0\d{9}$/.test(d)) d = '260' + d.slice(1);
  if (/^[79]\d{8}$/.test(d)) d = '260' + d;
  return /^\d{10,15}$/.test(d) ? d : '';
}
const showPhone = p => { p = String(p || ''); return p.startsWith('260') && p.length === 12 ? '0' + p.slice(3, 6) + ' ' + p.slice(6, 9) + ' ' + p.slice(9) : (p ? '+' + p : ''); };
const waLink = (p, text) => `https://wa.me/${normPhone(p) || ''}${text ? '?text=' + encodeURIComponent(text) : ''}`;
const telLink = p => 'tel:+' + (normPhone(p) || '');

/* toast, sheet (dialog), confirm, prompt */
let toastT;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = typeof EMO_RE !== 'undefined' ? String(msg).replace(EMO_RE, '').trim() : msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
const SHEET = { stack: [], pushed: 0, needBack: 0, pendingPush: 0, backing: false, after: null };
/* each open dialog has one step in the phone's Back history; closing it steps back (done after the current click so the steps never mix up) */
function sheetPush() { if (SHEET.needBack > 0) { SHEET.needBack--; SHEET.pushed++; return; } if (SHEET.backing) { SHEET.pendingPush++; SHEET.pushed++; return; } try { history.pushState({ sheet: 1 }, ''); SHEET.pushed++; } catch (e) { } }
function sheetFlush() { if (SHEET.flushT) return; SHEET.flushT = setTimeout(() => { SHEET.flushT = 0; if (SHEET.needBack > 0) { const n = SHEET.needBack; SHEET.needBack = 0; SHEET.backing = true; SHEET.skipPop = true; history.go(-n); } else if (SHEET.after) { const h = SHEET.after; SHEET.after = null; location.hash = h; } }, 0); }
function afterBack() { SHEET.backing = false; for (; SHEET.pendingPush > 0; SHEET.pendingPush--) try { history.pushState({ sheet: 1 }, ''); } catch (e) { } if (SHEET.after) { const h = SHEET.after; SHEET.after = null; location.hash = h; } }
/* a dialog that slides up; a second dialog can open on top of the first and closing it shows the first again */
function sheet(title, html, opt = {}) {
  const box = $('#sheetbox');
  if ($('#sheet').classList.contains('on') && SHEET.stack.length) { const top = SHEET.stack[SHEET.stack.length - 1]; top.frag = document.createDocumentFragment(); while (box.firstChild) top.frag.appendChild(box.firstChild); top.scroll = box.scrollTop; }
  SHEET.stack.push({ title, opt });
  box.innerHTML = `<div class="hd"><h2>${esc(title)}</h2><button class="btn o sm" data-close aria-label="Close">${ic('x', 18)}</button></div><div class="bd">${html}</div>`;
  $('#sheet').classList.add('on'); box.scrollTop = 0;
  if (!opt.noHistory) sheetPush();
  box.querySelector('[data-close]').onclick = () => closeSheet();
  const f = box.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 60);
  return box.querySelector('.bd');
}
function closeSheet(fromPop) {
  if (!$('#sheet').classList.contains('on')) return false;
  const box = $('#sheetbox'); const o = SHEET.stack.pop();
  if (o && o.opt.onClose) try { o.opt.onClose(); } catch (e) { console.warn(e); }
  const prev = SHEET.stack[SHEET.stack.length - 1];
  if (prev && prev.frag) { box.innerHTML = ''; box.appendChild(prev.frag); prev.frag = null; box.scrollTop = prev.scroll || 0; }
  else { $('#sheet').classList.remove('on'); box.innerHTML = ''; SHEET.stack = []; }
  if (!fromPop && SHEET.pushed) { SHEET.pushed--; SHEET.needBack++; sheetFlush(); }
  else if (fromPop && SHEET.pushed) SHEET.pushed--;
  return true;
}
function closeAllSheets() { while ($('#sheet').classList.contains('on')) closeSheet(); }
$('#sheet') && $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
function ask(msg, okText = 'Yes', danger) {
  return new Promise(res => {
    const bd = sheet('Please confirm', `<p>${msg}</p><div class="bar end"><button class="btn o" data-no>Cancel</button><button class="btn ${danger ? 'bad' : ''}" data-yes>${esc(okText)}</button></div>`, { onClose: () => res(false) });
    bd.querySelector('[data-no]').onclick = () => closeSheet();
    bd.querySelector('[data-yes]').onclick = () => { const o = SHEET.stack[SHEET.stack.length - 1]; if (o) o.opt.onClose = null; closeSheet(); res(true); };
  });
}

/* forms: <form> with name="…" fields → object; numbers where data-num is set */
function formData(form) {
  const o = {};
  $$('[name]', form).forEach(el => {
    const k = el.name; if (!k) return;
    let v;
    if (el.type === 'checkbox') { if (el.dataset.multi != null) { o[k] = o[k] || []; if (el.checked) o[k].push(el.value); return; } v = el.checked; }
    else if (el.type === 'radio') { if (!el.checked) return; v = el.value; }
    else if (el.type === 'file') return;
    else v = el.value.trim();
    if (el.dataset.num != null) v = v === '' ? null : +v;
    o[k] = v;
  });
  return o;
}
const fld = (label, inner, cls = '') => `<label class="fld ${cls}"><span>${label}</span>${inner}</label>`;
const inp = (name, val, attrs = '') => `<input name="${name}" value="${esc(val == null ? '' : val)}" ${attrs}>`;
const sel = (name, opts, val, attrs = '') => `<select name="${name}" ${attrs}>${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(val == null ? '' : val) ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
const txa = (name, val, attrs = '') => `<textarea name="${name}" ${attrs}>${esc(val || '')}</textarea>`;

/* files: download text / CSV */
function download(name, data, type = 'text/plain') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function csv(rows) { return '\ufeff' + rows.map(r => r.map(c => { const s = String(c == null ? '' : c); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n'); }
async function shareText(title, text) {
  if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Copied – paste it into WhatsApp or SMS'); } catch (e) { sheet(title, `<textarea style="min-height:12rem">${esc(text)}</textarea>`); }
}
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const progBar = p => `<div class="prog"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
const emptyBox = (icon, text, extra = '') => `<div class="empty"><span class="i">${typeof IC !== 'undefined' && IC[icon] ? ic(icon, 28) : icon}</span>${text}${extra ? '<div style="margin-top:.8rem">' + extra + '</div>' : ''}</div>`;

/* ===================== Data: Firebase (online, works offline and syncs) or Test mode (kept on this device) =====================
   Every record lives in a collection; the app keeps the ones this person may see in memory (ST) and redraws when they change. */
const ST = { data: {}, ready: {}, listeners: [], pending: 0, online: navigator.onLine, mode: 'local', me: null, acct: null };
const COLS = ['settings', 'accounts', 'singers', 'singerPrivate', 'concerts', 'rehearsals', 'songs', 'leaders', 'meetings', 'notices',
  'classes', 'exams', 'examResults', 'progress', 'contributions', 'projects', 'expenses', 'assets', 'sponsors', 'tickets', 'ticketBooks', 'plans', 'finance', 'logins', 'pins',
  'submissions', 'links', 'files', 'auditions', 'pub', 'audrec', 'reg', 'reports', 'aplan', 'programme', 'events', 'signups', 'ready', 'spend'];
COLS.forEach(c => ST.data[c] = new Map());
const all = c => [...(ST.data[c] || new Map()).values()];
const getDoc = (c, id) => id ? (ST.data[c] || new Map()).get(id) || null : null;
const DEL = { __del: 1 };                       // in update(): remove this field
const INC = n => ({ __inc: n });                // in update(): add n to the number

const redraw = debounce(() => { try { if (typeof render === 'function') render(true); } catch (e) { console.error(e); } }, 60);
function changed() { redraw(); updateSync(); }

/* ---------- Test mode: everything in this browser (localStorage + IndexedDB for files) ---------- */
const LOCAL = {
  key: c => 'mma.t.' + c,
  load() { COLS.forEach(c => { try { const o = JSON.parse(localStorage.getItem(this.key(c)) || '{}'); ST.data[c] = new Map(Object.entries(o)); } catch (e) { ST.data[c] = new Map(); } }); },
  save: debounce(function () { COLS.forEach(c => { try { localStorage.setItem(LOCAL.key(c), JSON.stringify(Object.fromEntries(ST.data[c]))); } catch (e) { toast('This device is full – Test mode data could not be saved'); } }); }, 150),
  idb() { return this._db || (this._db = new Promise((res, rej) => { const r = indexedDB.open('mma-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
  async putFile(key, blob) { const db = await this.idb(); return new Promise((res, rej) => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(blob, key); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
  async getFile(key) { const db = await this.idb(); return new Promise(res => { const t = db.transaction('f'); const q = t.objectStore('f').get(key); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); },
};
const isPlain = o => o && typeof o === 'object' && !Array.isArray(o) && !o.__del && o.__inc == null;
function deepMerge(a, b) { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b || {})) o[k] = isPlain(v) && isPlain(o[k]) ? deepMerge(o[k], v) : v; return o; }
function applyPatch(obj, patch) {
  const o = JSON.parse(JSON.stringify(obj || {}));
  for (const [k, v] of Object.entries(patch)) {
    const path = k.split('.'); let cur = o;
    for (let i = 0; i < path.length - 1; i++) { if (typeof cur[path[i]] !== 'object' || cur[path[i]] == null) cur[path[i]] = {}; cur = cur[path[i]]; }
    const last = path[path.length - 1];
    if (v && v.__del) delete cur[last]; else if (v && v.__inc != null) cur[last] = (+cur[last] || 0) + v.__inc; else cur[last] = v;
  }
  return o;
}

/* ---------- Firebase ---------- */
const FIRE = { app: null, auth: null, db: null, st: null, unsubs: [] };
function fireVal(v) {   // our DEL / INC markers → Firestore's
  if (v && v.__del) return FBX.deleteField();
  if (v && v.__inc != null) return FBX.increment(v.__inc);
  return v;
}
function stripUndef(o) { if (Array.isArray(o)) return o.map(stripUndef); if (o && typeof o === 'object' && !(o instanceof Date) && !o.__del && o.__inc == null) { const r = {}; for (const [k, v] of Object.entries(o)) if (v !== undefined) r[k] = stripUndef(v); return r; } return o; }

const DB = {
  async init() {
    const cfg = window.MMA_CONFIG && MMA_CONFIG.firebase;
    if (cfg && cfg.apiKey && window.FBX) {
      ST.mode = 'fire';
      // the choir's records live beside other apps in the same Firebase project: every collection starts with "mma_", every file with "mma/"
      const P = MMA_CONFIG.prefix || '';
      if (P && !FBX.__pref) { const c0 = FBX.collection, d0 = FBX.doc; FBX.collection = (db, c, ...r) => c0(db, P + c, ...r); FBX.doc = (db, c, ...r) => d0(db, P + c, ...r); FBX.__pref = 1; }
      FIRE.app = FBX.initializeApp(cfg);
      let pers = [FBX.indexedDBLocalPersistence, FBX.browserLocalPersistence, FBX.inMemoryPersistence];
      FIRE.auth = FBX.initializeAuth(FIRE.app, { persistence: pers });
      try { FIRE.db = FBX.initializeFirestore(FIRE.app, { localCache: FBX.persistentLocalCache({ tabManager: FBX.persistentMultipleTabManager() }), ignoreUndefinedProperties: true }); }
      catch (e) { console.warn('offline cache not available', e); FIRE.db = FBX.initializeFirestore(FIRE.app, { localCache: FBX.memoryLocalCache(), ignoreUndefinedProperties: true }); }
    } else { ST.mode = 'local'; LOCAL.load(); }
    UPQ.load();
    window.addEventListener('online', () => { ST.online = true; updateSync(); UPQ.run(); });
    window.addEventListener('offline', () => { ST.online = false; updateSync(); });
  },
  /* subscribe to everything this person may read */
  listen() {
    this.stop();
    if (ST.mode === 'local') { COLS.forEach(c => ST.ready[c] = true); changed(); return; }
    const me = ST.acct || {}; const role = me.role; const area = me.areaId;
    const D = FIRE.db, F = FBX;
    const sub = (c, q) => {
      ST.ready[c] = false;
      const isDoc = q && q.type === 'document';
      const u = F.onSnapshot(q || F.collection(D, c), { includeMetadataChanges: true }, snap => {
        if (isDoc) { if (snap.exists()) ST.data[c].set(snap.id, { id: snap.id, ...snap.data() }); else ST.data[c].delete(snap.id); }
        else {
          snap.docChanges().forEach(ch => { if (ch.type === 'removed') ST.data[c].delete(ch.doc.id); else ST.data[c].set(ch.doc.id, { id: ch.doc.id, ...ch.doc.data() }); });
        }
        ST.ready[c] = true; ST.pendingCols = ST.pendingCols || {}; ST.pendingCols[c] = snap.metadata.hasPendingWrites; ST.fromCache = snap.metadata.fromCache;
        changed();
      }, err => { console.warn('listen', c, err.code); ST.ready[c] = true; if (err.code === 'permission-denied') ST.data[c].clear(); changed(); });
      FIRE.unsubs.push(u);
    };
    const W = (c, f, v) => F.query(F.collection(D, c), F.where(f, '==', v));
    const regional = ['admin', 'regional'].includes(role);
    const isLeader = regional || role === 'treasurer' || role === 'area';
    // what each person receives follows Settings → Access (the database rules allow the same)
    const L = f => lvl(f); const areaRole = role === 'area';
    const byArea = (c, f) => { if (L(f) < 1) return; sub(c, areaRole ? W(c, 'areaId', area) : null); };
    ['settings', 'singers', 'concerts', 'rehearsals', 'songs', 'leaders', 'notices', 'classes', 'exams', 'projects'].forEach(c => sub(c));
    sub('meetings', L('meetings') >= 1 ? null : W('meetings', 'open', true));
    sub('plans', isLeader ? null : W('plans', 'owner', me.id));
    if (regional) sub('accounts'); else if (role === 'area') sub('accounts', W('accounts', 'areaId', area)); else sub('accounts', F.doc(D, 'accounts', me.id));
    if (L('contacts') >= 1) byArea('singerPrivate', 'contacts'); else if (me.singerId) sub('singerPrivate', F.doc(D, 'singerPrivate', me.singerId));
    if (regional) sub('examResults'); else if (role === 'area' && L('literacy') >= 2) sub('examResults', W('examResults', 'areaId', area)); else if (L('literacy') >= 2) sub('examResults'); else if (me.singerId) sub('examResults', W('examResults', 'singerId', me.singerId));
    if (regional) sub('progress'); else if (role === 'area') sub('progress', W('progress', 'areaId', area)); else sub('progress', F.doc(D, 'progress', me.id));
    byArea('contributions', 'contributions');
    if (L('expenses') >= 1) ['expenses', 'assets', 'sponsors'].forEach(c => sub(c));
    if (L('tickets') >= 1) ['tickets', 'ticketBooks'].forEach(c => sub(c));
    if (isLeader || L('expenses') >= 1 || L('tickets') >= 1) sub('finance');
    byArea('submissions', 'submissions');
    if (L('submissions') >= 1 || L('concerts') >= 2) sub('links');
    if (isLeader) sub('auditions');
    if (L('reports') >= 1) sub('reports', areaRole ? F.query(F.collection(D, 'reports'), F.where('areaId', 'in', [area, 'region'])) : null);
    if (L('plans') >= 1) { sub('aplan'); sub('programme'); }
    sub('events');
    if (isLeader && L('plans') >= 1) sub('signups'); else if (me.singerId) sub('signups', W('signups', 'singerId', me.singerId));
    if (regional || (isLeader && !areaRole)) sub('ready'); else if (areaRole) sub('ready', W('ready', 'areaId', area)); else if (me.singerId) sub('ready', W('ready', 'singerId', me.singerId));
    if (isLeader && L('plans') >= 1) sub('spend');
  },
  stop() { FIRE.unsubs.forEach(u => { try { u(); } catch (e) { } }); FIRE.unsubs = []; if (ST.mode === 'fire') COLS.forEach(c => ST.data[c].clear()); },

  /* writes: return at once (the change shows straight away and syncs when there is internet) */
  _meta(o, isNew) { const t = nowISO(); const by = ST.acct ? ST.acct.id : ''; return isNew ? { ...o, createdAt: o.createdAt || t, createdBy: o.createdBy || by, updatedAt: t } : { ...o, updatedAt: t, updatedBy: by }; },
  _err(e, what) { console.warn(what, e); toast(e && e.code === 'permission-denied' ? 'You are not allowed to change this.' : 'Could not save: ' + (e && (e.message || e.code) || e)); },
  add(c, obj, id) {
    id = id || uid(20); const o = this._meta(stripUndef(obj), true); delete o.id;
    if (ST.mode === 'local') { ST.data[c].set(id, { id, ...o }); LOCAL.save(); changed(); return id; }
    ST.data[c].set(id, { id, ...o }); changed();
    FBX.setDoc(FBX.doc(FIRE.db, c, id), o).catch(e => { ST.data[c].delete(id); changed(); this._err(e, 'add ' + c); });
    return id;
  },
  set(c, id, obj, merge = true) {
    const o = this._meta(stripUndef(obj), !getDoc(c, id)); delete o.id;
    ST.data[c].set(id, { ...(merge ? deepMerge(getDoc(c, id) || {}, o) : o), id });
    if (ST.mode === 'local') { LOCAL.save(); changed(); return id; }
    changed();
    FBX.setDoc(FBX.doc(FIRE.db, c, id), o, { merge }).catch(e => this._err(e, 'set ' + c));
    return id;
  },
  update(c, id, patch) {
    const p = this._meta(patch, false);
    const cur = getDoc(c, id); if (cur) { ST.data[c].set(id, { ...applyPatch(cur, p), id }); }
    if (ST.mode === 'local') { LOCAL.save(); changed(); return; }
    changed();
    const fp = {}; for (const [k, v] of Object.entries(p)) fp[k] = fireVal(stripUndef(v));
    FBX.updateDoc(FBX.doc(FIRE.db, c, id), fp).catch(e => this._err(e, 'update ' + c));
  },
  remove(c, id) {
    const old = getDoc(c, id); ST.data[c].delete(id); changed();
    if (ST.mode === 'local') { LOCAL.save(); return; }
    FBX.deleteDoc(FBX.doc(FIRE.db, c, id)).catch(e => { if (old) ST.data[c].set(id, old); changed(); this._err(e, 'delete ' + c); });
  },
  /* read one record straight from the database (used before sign-in and for checks) */
  async fetch(c, id) {
    if (ST.mode === 'local') return getDoc(c, id);
    try { const s = await FBX.getDoc(FBX.doc(FIRE.db, c, id)); return s.exists() ? { id: s.id, ...s.data() } : null; } catch (e) { if (e.code === 'permission-denied') return null; throw e; }
  },
  async fetchServer(c, id) {
    if (ST.mode === 'local') return getDoc(c, id);
    const s = await FBX.getDocFromServer(FBX.doc(FIRE.db, c, id)); return s.exists() ? { id: s.id, ...s.data() } : null;
  },
  /* a write that must reach the server now (sign-up, PIN reset) */
  async setNow(c, id, obj, merge = true) {
    const o = this._meta(stripUndef(obj), true); delete o.id;
    if (ST.mode === 'local') { ST.data[c].set(id, { ...(merge ? getDoc(c, id) || {} : {}), id, ...o }); LOCAL.save(); return; }
    await FBX.setDoc(FBX.doc(FIRE.db, c, id), o, { merge });
  },
  /* several writes that must all happen together (first sign-up) */
  async batchNow(list) {
    if (ST.mode === 'local') { for (const [c, id, o] of list) { ST.data[c].set(id, { ...this._meta(o, true), id }); } LOCAL.save(); return; }
    const b = FBX.writeBatch(FIRE.db); for (const [c, id, o] of list) { const m = this._meta(stripUndef(o), true); delete m.id; b.set(FBX.doc(FIRE.db, c, id), m); } await b.commit();
  },
  async updateNow(c, id, patch) {
    const p = this._meta(patch, false);
    if (ST.mode === 'local') { ST.data[c].set(id, { ...applyPatch(getDoc(c, id), p), id }); LOCAL.save(); return; }
    const fp = {}; for (const [k, v] of Object.entries(p)) fp[k] = fireVal(stripUndef(v));
    await FBX.updateDoc(FBX.doc(FIRE.db, c, id), fp);
  },
};

/* ---------- files (receipts, meeting reports, small scores) ----------
   Kept inside the database itself (free Firebase plan – no paid file storage): each file is cut into pieces of
   about 700 KB, so files up to Settings → General → "Biggest file" (5 MB) fit. Bigger files (practice tracks,
   videos) are added as links, or built into the app. Pictures are made smaller first.
   Files wait on the device when there is no internet and go up later. */
const CHUNK = 700000;
const UPQ = {
  list: [], busy: false,
  save() { try { localStorage.setItem('mma.upq', JSON.stringify(this.list.map(({ key, meta, target }) => ({ key, meta, target })))); } catch (e) { } },
  load() { try { this.list = JSON.parse(localStorage.getItem('mma.upq') || '[]'); } catch (e) { this.list = []; } },
  /* target: { col, id, field } – the record whose file list (or single file) is marked done when the upload is finished */
  async add(file, folder, target) {
    if (/^image\//.test(file.type) && file.size > 600000 && typeof shrinkImage === 'function') {   // a photo: make it smaller first
      try { const durl = await shrinkImage(file, 1600); const b = await (await fetch(durl)).blob(); file = new File([b], String(file.name || 'photo').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }); } catch (e) { }
    }
    const max = SET().maxUploadMB || 5;
    if (file.size > max * 1e6) { toast(`That file is bigger than ${max} MB. Add it as a link (Google Drive, YouTube) instead.`, 4200); return null; }
    const key = uid(16); const top = String(folder).split('/')[0];
    const meta = { name: file.name || 'file', type: file.type || '', size: file.size, path: key, folder: top };
    if (ST.mode === 'local') { await LOCAL.putFile(key, file); return { ...meta, url: 'idb:' + key }; }
    await LOCAL.putFile('q:' + key, file);           // keep a copy on the device until it is saved online
    this.list.push({ key, meta, target }); this.save(); setTimeout(() => this.run(), 300); updateSync();
    return { ...meta, url: 'idb:q:' + key, pending: true };
  },
  done(it, url) {
    const t = it.target; if (!t) return;
    const d = getDoc(t.col, t.id); if (!d) return;
    const v = d[t.field];
    if (Array.isArray(v)) DB.update(t.col, t.id, { [t.field]: v.map(f => { if (f && f.path === it.key) { const g = { ...f, url }; delete g.pending; return g; } return f; }) });
    else if (v && v.path === it.key) { const g = { ...v, url }; delete g.pending; DB.update(t.col, t.id, { [t.field]: g }); }
  },
  async run() {
    if (this.busy || !this.list.length || !navigator.onLine || ST.mode !== 'fire' || !ST.acct) return;
    this.busy = true; updateSync();
    while (this.list.length && navigator.onLine) {
      const it = this.list[0];
      try {
        const blob = await LOCAL.getFile('q:' + it.key);
        if (!blob) { this.list.shift(); this.save(); continue; }
        const b64 = await blobB64(blob); const n = Math.max(1, Math.ceil(b64.length / CHUNK));
        for (let i = 0; i < n; i++) {
          await FBX.setDoc(FBX.doc(FIRE.db, 'files', it.key + '_' + i), { folder: it.meta.folder, name: it.meta.name, type: it.meta.type, size: it.meta.size, i, n, data: b64.slice(i * CHUNK, (i + 1) * CHUNK), createdAt: nowISO(), createdBy: ST.acct.id });
          it.prog = (i + 1) / n; updateSync();
        }
        await LOCAL.putFile('c:' + it.key, blob);     // this phone keeps it, no need to download it again
        this.list.shift(); this.save(); this.done(it, 'db:' + it.key + ':' + n);
      } catch (e) { console.warn('upload', e); if (e.code === 'permission-denied') { this.list.shift(); this.save(); toast('Saving the file was refused – you may not add files here.'); continue; } toast('Saving the file paused – it will try again: ' + (e.code || e.message)); break; }
    }
    this.busy = false; updateSync();
  },
};
async function fileURL(f) {
  if (!f || !f.url) return '';
  if (f.url.startsWith('idb:')) { const b = await LOCAL.getFile(f.url.slice(4)); return b ? URL.createObjectURL(b) : ''; }
  if (f.url.startsWith('db:')) {   // a file kept in the database: pieces put together (and kept on this phone)
    const [, key, n] = f.url.split(':'); const have = await LOCAL.getFile('c:' + key); if (have) return URL.createObjectURL(have);
    if (ST.mode !== 'fire') return '';
    toast('Opening the file…');
    try {
      let b64 = ''; for (let i = 0; i < +n; i++) { const d = await DB.fetch('files', key + '_' + i); if (!d) return ''; b64 += d.data; }
      const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const blob = new Blob([u8], { type: f.type || 'application/octet-stream' }); LOCAL.putFile('c:' + key, blob).catch(() => { }); return URL.createObjectURL(blob);
    } catch (e) { console.warn(e); return ''; }
  }
  return f.url;   // a link, or a file built into the app
}
function removeFile(f) {   // remove a file kept in the database
  if (!f || !f.url || !f.url.startsWith('db:') || ST.mode !== 'fire') return;
  const [, key, n] = f.url.split(':'); for (let i = 0; i < +n; i++) FBX.deleteDoc(FBX.doc(FIRE.db, 'files', key + '_' + i)).catch(() => { });
}
let openFile = async function (f) { const u = await fileURL(f); if (!u) return toast('This file is not on this device yet.'); window.open(u, '_blank', 'noopener'); }
function pickFiles(accept, multiple) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept; i.multiple = !!multiple; i.onchange = () => res([...i.files]); i.click(); });
}

/* sync status in the top bar */
function updateSync() {
  $$('.sync').forEach(el => updateSync1(el));
}
function updateSync1(el) {
  if (ST.mode === 'local') { el.textContent = 'Test mode'; el.title = 'Data is kept on this device only'; return; }
  const pend = Object.values(ST.pendingCols || {}).some(Boolean);
  const up = UPQ.list.length;
  if (!navigator.onLine) { el.textContent = (pend || up) ? 'Offline – will sync' : 'Offline'; }
  else if (up) { el.textContent = `Saving ${up} file${up > 1 ? 's' : ''}…`; }
  else if (pend) { el.textContent = 'Syncing…'; }
  else el.textContent = 'Synced';
}

/* ===================== Settings, roles and sign-in (phone number + 6-digit PIN) ===================== */
const ROLES = { admin: 'Regional admin', regional: 'Regional leader', treasurer: 'Treasurer', area: 'Apostle Area leader', singer: 'Singer' };
const ROLE_ICO = { admin: '', regional: '', treasurer: '', area: '', singer: '' };
const PARTS = { S: 'Soprano', A: 'Alto', T: 'Tenor', B: 'Bass' };
// the four Apostle Areas of the Lusaka region (renamable in Settings → Apostle Areas)
const AREA_NAMES = ['Lusaka East – Luangwa', 'Lusaka West – Mumbwa', 'Lusaka North – Chisamba', 'Lusaka South – Kafue'];
const SET_DEF = {
  regionName: 'Lusaka', choirName: "Young People's Choir", currency: 'K', maxUploadMB: 5,
  checkinRadius: 200, checkinBefore: 30, checkinAfter: 60,
  areas: AREA_NAMES.map((name, i) => ({ id: 'a' + (i + 1), name, apostle: '', districts: [] })),
  contribTypes: ['Monthly contribution', 'Concert levy', 'Uniform', 'Transport', 'Donation', 'Pledge payment', 'Other'],
  expenseCats: ['Venue', 'Transport', 'Food & refreshments', 'Sound & lighting', 'Printing', 'Uniforms', 'Music & scores', 'Instruments', 'Publicity', 'Other'],
  assetCats: ['Uniforms', 'Instruments', 'Music stands', 'Sound equipment', 'Music library', 'Furniture', 'Other'],
  payMethods: ['Cash', 'Airtel Money', 'MTN MoMo', 'Zamtel Kwacha', 'Bank transfer', 'Cheque'],
  songStatus: ['New', 'Learning', 'Polishing', 'Ready', 'Performed'],
  remindDays: 1, minAttend: 75,
};
// areas still called "Apostle Area 1…4" (the first version) show the region's real names
const SET = () => { const s = getDoc('settings', 'app') || {}; const areas = (s.areas && s.areas.length ? s.areas : SET_DEF.areas).map((a, i) => { a = /^Apostle Area \d$/.test(a.name || '') && AREA_NAMES[i] ? { ...a, name: AREA_NAMES[i] } : a; return (a.districts && a.districts.length) || typeof PLACES === 'undefined' ? a : { ...a, districts: PLACES[a.id] || [] }; }); return { ...SET_DEF, ...s, areas }; };   // an Area with no district list uses the YPC register's
const areaName = id => { const a = SET().areas.find(x => x.id === id); return a ? a.name : (id ? '(removed area)' : '—'); };
const areaOpts = (blank) => (blank ? [['', blank]] : []).concat(SET().areas.map(a => [a.id, a.name]));

/* who am I */
const ME = () => ST.acct || {};
const role = () => ME().role || '';
const isAdmin = () => role() === 'admin' && ME().status === 'approved';
const isRegional = () => ['admin', 'regional'].includes(role()) && ME().status === 'approved';
const isTreasurer = () => role() === 'treasurer' && ME().status === 'approved';
const isArea = () => role() === 'area' && ME().status === 'approved';
const isLeader = () => isRegional() || isTreasurer() || isArea();
const myArea = () => ME().areaId || '';
const mySinger = () => ME().singerId ? getDoc('singers', ME().singerId) : null;
/* ---------- access controls (Settings → Access, managed by admins) ----------
   Each part of the app has a level per role: 0 none, 1 view, 2 change. Admins always have everything.
   An admin can also give one person extra rights (account.extra). Apostle Area leaders only change their own area.
   The database rules (rules/firestore.rules) hold the same defaults and read the same settings. */
const FEATS = [
  ['singers', 'Singers – names, parts, voice tests', 1], ['contacts', 'Singers – private contact details', 1],
  ['concerts', 'Concerts & concert choir lists', 0], ['rehearsals', 'Rehearsals & attendance registers', 1],
  ['songs', 'Music repertoire (songs, scores, tracks)', 0], ['leadership', 'Leadership team', 0], ['notices', 'Notices', 1],
  ['meetings', 'Meetings & reports', 1], ['literacy', 'Music literacy – classes, exams, marks', 1],
  ['contributions', 'Contributions', 1], ['expenses', 'Expenses, budget, assets & sponsors', 0], ['projects', 'Fundraising projects', 0],
  ['tickets', 'Tickets & door check', 1], ['submissions', 'Auditions & registrations (links)', 1],
  ['reports', 'Quarterly reports', 1], ['plans', 'Action plans & programme of activities', 1],
];
const ACC_ROLES = ['regional', 'treasurer', 'area', 'singer'];
const ACC_DEF = {   // regional, treasurer, area, singer
  singers: [2, 1, 2, 1], contacts: [2, 0, 2, 0], concerts: [2, 1, 1, 1], rehearsals: [2, 1, 2, 1], songs: [2, 1, 1, 1], leadership: [2, 1, 1, 1],
  notices: [2, 1, 2, 1], meetings: [2, 1, 2, 0], literacy: [2, 1, 2, 1], contributions: [1, 2, 2, 0], expenses: [1, 2, 0, 0], projects: [1, 2, 1, 1],
  tickets: [2, 2, 2, 0], submissions: [2, 0, 2, 0], reports: [2, 1, 2, 0], plans: [2, 1, 2, 1],
};
const LVL = ['No access', 'View', 'Change'];
const accDoc = () => getDoc('settings', 'access') || {};
const roleLvl = (r, f) => { const v = ((accDoc()[r] || {})[f]); return v != null ? +v : (ACC_DEF[f] || [])[ACC_ROLES.indexOf(r)] || 0; };
function lvl(f) {
  const a = ME(); if (a.status !== 'approved') return 0; if (a.role === 'admin') return 2;
  return Math.max(roleLvl(a.role, f), +((a.extra || {})[f] || 0));
}
const inA = d => role() !== 'area' || !d || !d.areaId || d.areaId === myArea();   // an area leader works in his/her own area
/* what may I change (the database rules check the same on the server) */
const can = {
  settings: () => isAdmin(),
  approve: a => isAdmin() || (a && (!a.role || a.role === 'singer') && (isRegional() || (isArea() && a.areaId === myArea()))),
  setRole: () => isAdmin(),
  singer: s => lvl('singers') >= 2 && inA(s),
  contacts: s => lvl('contacts') >= 2 && inA(s),
  seeContacts: s => lvl('contacts') >= 1 && inA(s),
  seeSingers: () => lvl('singers') >= 1 && (isLeader() || lvl('contacts') >= 1 || lvl('singers') >= 2),
  mySinger: s => s && ME().singerId === s.id,
  concert: () => lvl('concerts') >= 2,
  rehearsal: r => lvl('rehearsals') >= 2 && (role() !== 'area' || !r || (r.type === 'sectional' && r.areaId === myArea())),
  register: r => lvl('rehearsals') >= 2,
  song: () => lvl('songs') >= 2,
  leaders: () => lvl('leadership') >= 2,
  meeting: m => lvl('meetings') >= 2 && inA(m),
  notice: n => lvl('notices') >= 2 && inA(n),
  literacy: () => lvl('literacy') >= 2,
  examMark: r => lvl('literacy') >= 2 && inA(r),
  seeMoney: () => lvl('contributions') >= 1 || lvl('expenses') >= 1,
  money: () => lvl('expenses') >= 2,
  areaMoney: d => lvl('contributions') >= 2 && inA(d),
  project: () => lvl('projects') >= 2,
  door: () => lvl('tickets') >= 1,
  tickets: () => lvl('tickets') >= 2 && role() !== 'area',
  inbox: () => lvl('submissions') >= 1,
  inboxEdit: d => lvl('submissions') >= 2 && inA(d),
  links: () => isRegional() || (lvl('submissions') >= 2 && role() !== 'area'),
};

/* ---------- sign-in ---------- */
const EMAIL_DOMAIN = 'mma.nacmusic.app';
const authEmail = (phone, v) => `${phone}_${v || 0}@${EMAIL_DOMAIN}`;
const authPass = pin => 'nac-mma#' + pin;
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }

const AUTH = {
  async signIn(phone, pin) {
    const lg = await DB.fetch('logins', phone);
    if (!lg) throw new Error('There is no account with this number yet. Tap “Join” to sign up.');
    if (ST.mode === 'local') {
      const p = getDoc('pins', phone + '_' + (lg.v || 0));
      if (!p || p.h !== await sha(phone + ':' + pin)) throw new Error('Wrong PIN.');
      localStorage.setItem('mma.t.session', phone); await this.loaded(phone); return;
    }
    try { await FBX.signInWithEmailAndPassword(FIRE.auth, authEmail(phone, lg.v), authPass(pin)); }
    catch (e) { throw new Error(/wrong-password|invalid-credential|invalid-login/.test(e.code || '') ? 'Wrong PIN.' : /too-many/.test(e.code || '') ? 'Too many tries. Wait a few minutes and try again.' : /network/.test(e.code || '') ? 'No internet. The first sign-in on a phone needs internet.' : (e.message || e.code)); }
  },
  async signUp(f) {
    const phone = f.phone;
    const lg = await DB.fetch('logins', phone);
    if (lg) throw new Error('This number already has an account. Sign in, or use “Forgot PIN”.');
    if (ST.mode === 'local') { await DB.setNow('pins', phone + '_0', { h: await sha(phone + ':' + f.pin) }); }
    else {
      try { await FBX.createUserWithEmailAndPassword(FIRE.auth, authEmail(phone, 0), authPass(f.pin)); }
      catch (e) { throw new Error(/email-already/.test(e.code || '') ? 'This number already has an account. Sign in, or use “Forgot PIN”.' : /network/.test(e.code || '') ? 'Signing up needs internet.' : (e.message || e.code)); }
    }
    const uidv = ST.mode === 'local' ? 'local-' + phone : FIRE.auth.currentUser.uid;
    await DB.setNow('logins', phone, { v: 0 }, false);
    const settings = await DB.fetch('settings', 'app');
    const acct = { name: f.name, phone, areaId: f.areaId || '', reqRole: f.reqRole || 'singer', role: 'singer', status: 'pending', uid: uidv, v: 0, note: f.note || '' };
    if (!settings) {   // the very first person becomes the Regional admin
      await DB.batchNow([['settings', 'app', { ...SET_DEF, owner: phone }], ['accounts', phone, { ...acct, role: 'admin', status: 'approved', approvedBy: phone }]]);
    } else {
      // already in the choir register (e.g. the YPC register): link to the member record and approve at once
      let reg = null; try { reg = await DB.fetch('reg', phone); } catch (e) { reg = null; }
      if (reg && reg.singerId) Object.assign(acct, { status: 'approved', singerId: reg.singerId, areaId: reg.areaId || acct.areaId, approvedBy: 'register' });
      await DB.setNow('accounts', phone, acct, false);
    }
    if (ST.mode === 'local') localStorage.setItem('mma.t.session', phone);
    await this.loaded(phone);
  },
  /* after a leader allowed a PIN reset: make the new PIN */
  async resetPin(phone, pin) {
    const lg = await DB.fetch('logins', phone);
    const a0 = lg ? lg.v || 0 : 0;
    if (!lg || !lg.resetOpen) throw new Error('A leader must first tap “Allow PIN reset” for your number (Settings → People). Ask your Apostle Area leader.');
    if (ST.mode === 'local') { await DB.setNow('pins', phone + '_' + a0, { h: await sha(phone + ':' + pin) }); await DB.updateNow('logins', phone, { resetOpen: false }); await DB.updateNow('accounts', phone, { uid: 'local-' + phone, v: a0, resetOpen: false }); localStorage.setItem('mma.t.session', phone); await this.loaded(phone); return; }
    try { await FBX.createUserWithEmailAndPassword(FIRE.auth, authEmail(phone, a0), authPass(pin)); }
    catch (e) { if (/email-already/.test(e.code || '')) throw new Error('This reset was already used. Ask the leader to allow a new reset.'); throw new Error(e.message || e.code); }
    await DB.updateNow('accounts', phone, { uid: FIRE.auth.currentUser.uid, v: a0, resetOpen: false });
    await DB.updateNow('logins', phone, { resetOpen: false });
    await this.loaded(phone);
  },
  async changePin(oldPin, newPin) {
    const a = ME();
    if (ST.mode === 'local') { const k = a.id + '_' + (a.v || 0); const p = getDoc('pins', k); if (!p || p.h !== await sha(a.id + ':' + oldPin)) throw new Error('The old PIN is wrong.'); await DB.setNow('pins', k, { h: await sha(a.id + ':' + newPin) }); return; }
    const u = FIRE.auth.currentUser; const cred = FBX.EmailAuthProvider.credential(u.email, authPass(oldPin));
    try { await FBX.reauthenticateWithCredential(u, cred); } catch (e) { throw new Error('The old PIN is wrong.'); }
    await FBX.updatePassword(u, authPass(newPin));
  },
  async signOut() { DB.stop(); ST.acct = null; if (ST.mode === 'local') localStorage.removeItem('mma.t.session'); else await FBX.signOut(FIRE.auth); location.hash = ''; render(); },
  /* signed in: load my account, then start listening */
  async loaded(phone) {
    let a = null;
    for (let i = 0; i < 3 && !a; i++) { try { a = await DB.fetch('accounts', phone); } catch (e) { console.warn(e); await sleep(800); } }
    if (!a) { ST.acct = { id: phone, phone, status: 'missing' }; render(); return; }
    ST.acct = a;
    if (a.status === 'approved') DB.listen();
    else if (ST.mode === 'fire') {   // watch my own account so the app opens as soon as I am approved
      FIRE.unsubs.push(FBX.onSnapshot(FBX.doc(FIRE.db, 'accounts', phone), s => { if (!s.exists()) return; const n = { id: s.id, ...s.data() }; const was = ST.acct && ST.acct.status; ST.acct = n; if (n.status === 'approved' && was !== 'approved') { DB.listen(); toast('Welcome! Your account was approved.'); } render(); }));
    }
    render();
    UPQ.run();
  },
  start() {
    if (ST.mode === 'local') { const p = localStorage.getItem('mma.t.session'); if (p) this.loaded(p); else render(); return; }
    FBX.onAuthStateChanged(FIRE.auth, u => {
      if (!u) { if (ST.acct) { DB.stop(); ST.acct = null; } ST.authChecked = true; render(true); return; }
      const phone = (u.email || '').split('@')[0].split('_')[0];
      ST.authChecked = true; this.loaded(phone);
    });
  },
};
// keep my own account record fresh (role changes by a leader take effect at once)
function refreshMe() {
  if (!ST.acct || ST.mode === 'local') { if (ST.acct) { const a = getDoc('accounts', ST.acct.id); if (a) ST.acct = a; } return; }
  const a = getDoc('accounts', ST.acct.id); if (a && JSON.stringify(a) !== JSON.stringify(ST.acct)) { const roleWas = ST.acct.role, areaWas = ST.acct.areaId, exWas = JSON.stringify(ST.acct.extra || {}); ST.acct = a; if (a.role !== roleWas || a.areaId !== areaWas || JSON.stringify(a.extra || {}) !== exWas) { DB.listen(); return; } }
  // an admin changed Settings → Access: receive what the new levels allow
  if (ST.ready.settings) { const sig = JSON.stringify(getDoc('settings', 'access') || {}); if (ST.accSig != null && sig !== ST.accSig) { ST.accSig = sig; DB.listen(); return; } ST.accSig = sig; }
}

/* ---------- screens before the app opens ---------- */
function viewAuth(mode) {
  mode = mode || ST.authMode || 'in';
  const testBanner = ST.mode === 'local' ? `<div class="note">${ic('info', 18)}<span><b>Test mode.</b> The online database is not connected yet, so what you enter stays on this device.</span></div>` : '';
  const logo = `<div class="brand"><span class="logo"></span><h1>NAC Music Management</h1><div class="mut">${esc(SET().choirName)} · ${esc(SET().regionName)} region</div></div>`;
  const seg = `<div class="seg" style="justify-content:center"><button data-am="in" class="${mode === 'in' ? 'on' : ''}">Sign in</button><button data-am="up" class="${mode === 'up' ? 'on' : ''}">Join</button><button data-am="reset" class="${mode === 'reset' ? 'on' : ''}">Forgot PIN</button></div>`;
  let body = '';
  if (mode === 'in') body = `<form id="af" class="card">${fld('Phone number', `<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="097 123 4567" required autofocus>`)}${fld('PIN (6 digits)', `<input name="pin" class="pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" autocomplete="current-password" required>`)}<button class="btn wide">Sign in</button><p class="err small" style="color:var(--bad)"></p></form>`;
  if (mode === 'up') body = `<form id="af" class="card"><p class="small mut" style="margin-top:0">Fill in your details. A leader will approve you, then the app opens.</p>${fld('Full name', inp('name', '', 'required autocomplete="name"'))}${fld('Phone number', `<input name="phone" type="tel" inputmode="tel" placeholder="097 123 4567" required>`)}${fld('Apostle Area', sel('areaId', areaOpts('Choose…'), '', 'required'))}${fld('I am joining as', sel('reqRole', [['singer', 'Singer'], ['area', 'Apostle Area leader'], ['treasurer', 'Treasurer'], ['regional', 'Regional leader']], 'singer'))}${fld('Choose a 6-digit PIN', `<input name="pin" class="pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" autocomplete="new-password" required>`)}${fld('Type the PIN again', `<input name="pin2" class="pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" autocomplete="new-password" required>`)}<button class="btn wide pink">Join</button><p class="err small" style="color:var(--bad)"></p></form>`;
  if (mode === 'reset') body = `<form id="af" class="card"><p class="small" style="margin-top:0">1. Ask your Apostle Area leader (or any regional leader) to tap <b>Allow PIN reset</b> for your number.<br>2. Then enter your number and a new PIN here.</p>${fld('Phone number', `<input name="phone" type="tel" inputmode="tel" required>`)}${fld('New 6-digit PIN', `<input name="pin" class="pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" required>`)}${fld('Type it again', `<input name="pin2" class="pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" required>`)}<button class="btn wide">Set new PIN</button><p class="err small" style="color:var(--bad)"></p></form>`;
  const apk = ANDROID || ON_HOME ? '' : IOS ? `<div class="card apkcard"><div class="bar" style="align-items:center"><span class="apkic">${ic('phone', 22)}</span><div style="flex:1;min-width:10rem"><b>iPhone or iPad?</b><div class="small mut">Add the app to your home screen – it opens like an app and works without internet.</div></div><button type="button" class="btn sm" id="iosb">${ic('plus', 16)}Show me how</button></div></div>` : `<div class="card apkcard"><div class="bar" style="align-items:center"><span class="apkic">${ic('phone', 22)}</span><div style="flex:1;min-width:10rem"><b>Android phone?</b><div class="small mut">Get the app – it works without internet and updates itself.</div></div><button type="button" class="btn sm" id="apkb">${ic('download', 16)}Download the app</button></div></div>`;
  $('#app').innerHTML = `<div class="auth">${logo}${testBanner}${seg}${body}${apk}<p class="c tiny mut">NAC Music Management App ${MMA_VERSION} · free for the choir · by Kay Media GraphiX</p></div>`;
  $$('[data-am]').forEach(b => b.onclick = () => { ST.authMode = b.dataset.am; viewAuth(b.dataset.am); });
  const ab = $('#apkb'); if (ab) ab.onclick = getAndroidApp; const ib = $('#iosb'); if (ib) ib.onclick = iphoneHowTo;
  const form = $('#af');
  form.onsubmit = async e => {
    e.preventDefault(); const f = formData(form); const err = $('.err', form); err.textContent = '';
    f.phone = normPhone(f.phone);
    if (!f.phone) { err.textContent = 'Please type a full phone number, e.g. 097 123 4567.'; return; }
    if (!/^\d{6}$/.test(f.pin || '')) { err.textContent = 'The PIN must be 6 digits.'; return; }
    if (f.pin2 != null && f.pin !== f.pin2) { err.textContent = 'The two PINs are not the same.'; return; }
    if (/^(\d)\1{5}$|^123456$|^654321$/.test(f.pin)) { err.textContent = 'Please choose a harder PIN (not 000000 or 123456).'; return; }
    const btn = $('button.btn', form); btn.disabled = true; const t = btn.textContent; btn.textContent = 'Please wait…';
    try {
      if (mode === 'in') await AUTH.signIn(f.phone, f.pin);
      else if (mode === 'up') { if (!f.areaId) throw new Error('Choose your Apostle Area.'); await AUTH.signUp(f); }
      else await AUTH.resetPin(f.phone, f.pin);
    } catch (x) { err.textContent = x.message || String(x); btn.disabled = false; btn.textContent = t; }
  };
}
function viewWaiting() {
  const a = ME();
  const msg = a.status === 'blocked' ? 'Your account has been switched off. Please talk to a regional leader.' : a.status === 'missing' ? 'Your account details could not be found. Please join again or ask a leader.' : 'Thank you for joining! A leader will approve your account soon. This page opens by itself when you are approved.';
  $('#app').innerHTML = `<div class="auth"><div class="brand"><span class="logo"></span><h1>${a.status === 'pending' ? 'Waiting for approval' : 'Not available'}</h1></div><div class="card"><p>${esc(msg)}</p>${a.name ? `<p class="small mut">${esc(a.name)} · ${esc(showPhone(a.phone))} · ${esc(areaName(a.areaId))}</p>` : ''}<div class="bar"><button class="btn o" id="wout">Sign out</button>${ST.mode === 'local' ? '<button class="btn g" id="wre">Check again</button>' : ''}</div></div></div>`;
  $('#wout').onclick = () => AUTH.signOut();
  const r = $('#wre'); if (r) r.onclick = () => AUTH.loaded(a.id);
}

/* ===================== Line icons (the clean NAC look) – no emoji in the screens ===================== */
const IC = {
  home: 'M4 11l8-6.5 8 6.5v8.5a1 1 0 0 1-1 1h-4.5v-5.5h-5V20.5H5a1 1 0 0 1-1-1z',
  concert: 'M4 7h12 M4 11h12 M4 15h8 M18 5v11 M18 16a2 2 0 1 1-2-2',
  choir: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3.5 20c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5 M16.5 11a2.5 2.5 0 1 0 0-5 M20.5 20c0-2.5-1.5-4.6-3.7-5.3',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5',
  calendar: 'M4 6h16v14H4z M4 10h16 M8.5 3.5v4 M15.5 3.5v4',
  music: 'M9 17.5V5.5l10.5-2v12 M9 17.5a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0z M19.5 15.5a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0z',
  mic: 'M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3z M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5v3.5 M8.5 21h7',
  book: 'M5 5.5A2 2 0 0 1 7 3.5h12v14H7a2 2 0 0 0-2 2z M5 19.5a2 2 0 0 0 2 2h12v-4 M9 7.5h6',
  school: 'M2.5 9.5L12 5l9.5 4.5L12 14z M6.5 11.5v4.5c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.5 M21.5 9.5v5',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M15.5 8.5l-2 5-5 2 2-5z',
  wallet: 'M4 7.5h15a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18.5z M4 7.5l11-3.5v3.5 M16 13.5h.01',
  settings: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M12 2.5v3 M12 18.5v3 M2.5 12h3 M18.5 12h3 M5.3 5.3l2.1 2.1 M16.6 16.6l2.1 2.1 M5.3 18.7l2.1-2.1 M16.6 7.4l2.1-2.1',
  plus: 'M12 5v14 M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4',
  x: 'M6 6l12 12 M18 6L6 18',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  download: 'M12 4v11 M7.5 10.5L12 15l4.5-4.5 M5 19.5h14',
  upload: 'M12 15V4 M7.5 8.5L12 4l4.5 4.5 M5 19.5h14',
  share: 'M18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M6 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M18 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M8.2 10.8l7.6-4.1 M8.2 13.2l7.6 4.1',
  print: 'M7 9V4h10v5 M7 17H5a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 5 9h14a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 19 17h-2 M7 14h10v6H7z',
  phone: 'M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5V19a1.5 1.5 0 0 1-1.5 1.5C10 20.5 3.5 14 3.5 5.5A1.5 1.5 0 0 1 5 4z',
  chat: 'M4 5h16v11H9l-4.5 3.5V16H4z',
  clip: 'M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17a1.7 1.7 0 0 1-2.4-2.4l7.7-7.7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M15.5 15.5L20.5 20.5',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z M10 20.5a2 2 0 0 0 4 0',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  sun: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z M12 2.5v2 M12 19.5v2 M2.5 12h2 M19.5 12h2 M5.3 5.3l1.4 1.4 M17.3 17.3l1.4 1.4 M5.3 18.7l1.4-1.4 M17.3 6.7l1.4-1.4',
  pin: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  map: 'M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z M9 4.5v13 M15 6.5v13',
  file: 'M6.5 3.5h8l4 4v13h-12z M14 3.5V8h4.5 M9.5 12h6 M9.5 15.5h6',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  play: 'M8 5.5v13l10.5-6.5z',
  stop: 'M6.5 6.5h11v11h-11z',
  camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  box: 'M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z M3.5 7.5L12 11.5l8.5-4 M12 11.5v9',
  handshake: 'M2.5 11l4-4 3.5 1 3-2 3 2h3l2.5 3-6 6.5a1.6 1.6 0 0 1-2.4 0L8 12.5 M2.5 11L8 16.5 M11 10l2.5 2.5',
  receipt: 'M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z M9 8h6 M9 11.5h6 M9 15h4',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z M12 12h.01',
  clipboard: 'M8 4.5H6v16h12v-16h-2 M8.5 3h7v3h-7z M9 11h6 M9 14.5h6',
  award: 'M12 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5',
  ear: 'M7 9.5a5 5 0 0 1 10 0c0 3-3 4-3 6.5a3 3 0 0 1-5.5 1.5 M10 9.5a2 2 0 0 1 4 0c0 1.2-1 1.8-1.5 2.5',
  piano: 'M3.5 5h17v14h-17z M8 5v14 M12 5v14 M16 5v14 M6.5 5v7 M10.5 5v7 M14.5 5v7 M18 5v7',
  chart: 'M4 20h16 M6.5 16v-4 M11 16V8 M15.5 16v-6 M20 16V5',
  lock: 'M6 10.5h12V20H6z M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5',
  alert: 'M12 4l9 16H3z M12 10v4 M12 17h.01',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v5.5 M12 7.5h.01',
  trash: 'M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13M10 11v6M14 11v6',
  back: 'M15 5l-7 7 7 7',
  chev: 'M9 6l6 6-6 6',
  door: 'M5 21V4h10v17 M3 21h18 M12 12.5h.01 M15 6.5h3.5V21',
  ticket: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z M14.5 7v10',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z',
  list: 'M9 7h11 M9 12h11 M9 17h11 M4.5 7h.01 M4.5 12h.01 M4.5 17h.01',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  flask: 'M9.5 3.5h5 M10.5 3.5v5L5 18.5A1.5 1.5 0 0 0 6.3 20.5h11.4a1.5 1.5 0 0 0 1.3-2L13.5 8.5v-5 M7.5 14.5h9',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7.5V12l3 2',
  megaphone: 'M3.5 10v4h3l7.5 4.5v-13L6.5 10z M17 9a4 4 0 0 1 0 6 M8 14l1.5 5.5H12',
  refresh: 'M20 11a8 8 0 0 0-14.5-4.5L4 8 M4 4v4h4 M4 13a8 8 0 0 0 14.5 4.5L20 16 M20 20v-4h-4',
  key: 'M14.5 9.5a4 4 0 1 1-1.2-2.8 M13.3 6.7L20.5 14v3h-3v-2h-2v-2',
  logout: 'M9.5 20.5H5v-17h4.5 M15 16.5l4.5-4.5L15 7.5 M19.5 12H9',
  palette: 'M12 21a9 9 0 1 1 9-9c0 2-1.5 3-3.5 3H16a2 2 0 0 0-1.5 3.3c.5.6.2 2.7-2.5 2.7z M7.5 12h.01 M9.5 8h.01 M14.5 8h.01',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6 M12 17h.01',
  church: 'M12 2.5v4 M10 4.5h4 M5 21V11.5l7-5 7 5V21 M9.5 21v-5h5v5',
  coins: 'M9 10.5c3 0 5.5-1.1 5.5-2.5S12 5.5 9 5.5 3.5 6.6 3.5 8 6 10.5 9 10.5z M3.5 8v4c0 1.4 2.5 2.5 5.5 2.5 M3.5 12v4c0 1.4 2.5 2.5 5.5 2.5 M15 13c3 0 5.5-1.1 5.5-2.5S18 8 15 8 M20.5 10.5v6c0 1.4-2.5 2.5-5.5 2.5s-5.5-1.1-5.5-2.5v-4',
  seat: 'M6 11V5.5h12V11 M4.5 11h15v4h-15z M6 15v5 M18 15v5',
  folder: 'M3.5 6.5h6l2 2h9v10.5h-17z',
  save: 'M5 4h11l3.5 3.5V20H5z M8 4v5h7V4 M8 20v-6h8v6',
  volume: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4z M15.5 9a4 4 0 0 1 0 6 M18 6.5a7.5 7.5 0 0 1 0 11',
  wifioff: 'M3 3l18 18 M8.5 16.5a5 5 0 0 1 7 0 M5 12.5a10 10 0 0 1 4-2.4 M19 12.5a10 10 0 0 0-3.6-2.2 M12 20h.01',
  wifi: 'M8.5 16.5a5 5 0 0 1 7 0 M5 12.5a10 10 0 0 1 14 0 M2 9a14.5 14.5 0 0 1 20 0 M12 20h.01',
  mail: 'M3.5 6h17v12h-17z M3.5 6.5L12 13l8.5-6.5',
  shield: 'M12 3l7.5 3v5.5c0 4.5-3 7.8-7.5 9.5-4.5-1.7-7.5-5-7.5-9.5V6z',
  bulb: 'M9 17.5h6 M10 20.5h4 M12 3.5a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3.5z',
  image: 'M4 4h16v16H4z M4 16l5-5 4 4 2.5-2.5L20 17 M15.5 8.5h.01',
  headphones: 'M4 15v-3a8 8 0 0 1 16 0v3 M4 15h3.5v6H5a1 1 0 0 1-1-1z M20 15h-3.5v6H19a1 1 0 0 0 1-1z',
  ruler: 'M3.5 16.5l13-13 4 4-13 13z M7 13l2 2 M10 10l2 2 M13 7l2 2',
  updown: 'M8 4v16 M4.5 7.5L8 4l3.5 3.5 M16 20V4 M12.5 16.5L16 20l3.5-3.5',
  equals: 'M5 9.5h14 M5 14.5h14',
  zap: 'M13 3L5 13.5h6L10 21l8-10.5h-6z',
  dot: 'M12 12h.01',
};
const ic = (name, size, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" width="${size || 18}" height="${size || 18}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${IC[name] || IC.dot}"/></svg>`;
// a coloured square with an icon, as in the NAC apps' menus
const TILE_COL = { blue: '#2f63c0', purple: '#7c4dcc', pink: '#c2416b', teal: '#0f7b6c', orange: '#c8691c', green: '#2f8a3c', slate: '#4d6688', red: '#c8372d' };
const tileIc = (name, col) => `<span class="itile" style="background:${TILE_COL[col] || col || TILE_COL.blue}">${ic(name, 22)}</span>`;
/* a menu of sections, each a row: coloured icon, title, one line under it, arrow */
function menuRows(items) {
  return `<div class="menu">${items.filter(x => x && (!x.show || x.show())).map(x => `<a class="mrow" href="${x.href}">${tileIc(x.icon, x.color)}<span class="mt"><b>${x.title}</b>${x.sub != null ? `<small>${x.sub}</small>` : ''}</span>${x.badge ? `<span class="chip">${x.badge}</span>` : ''}<span class="mch">${ic('chev', 20)}</span></a>`).join('')}</div>`;
}
/* shortcut tiles on Home */
const shortcut = (href, icon, title, col) => `<a class="sc" href="${href}">${tileIc(icon, col)}<b>${title}</b></a>`;

/* Emoji that may still be in text (lesson notes, older words) become line icons; in headings and labels they are left out. */
const EMO_IC = { '🎤': 'mic', '🎙': 'mic', '➕': 'plus', '✓': 'check', '✔': 'check', '⬇': 'download', '✏': 'edit', '📤': 'share', '🎼': 'concert', '📝': 'note', '🎵': 'music', '🎶': 'music', '👥': 'choir', '🎯': 'target', '👤': 'user', '⏳': 'clock', '🎟': 'ticket', '🤷': 'info', '📎': 'clip', '📅': 'calendar', '🗓': 'calendar', '📆': 'calendar', '📋': 'clipboard', '🖨': 'print', '⬆': 'upload', '📚': 'book', '📖': 'book', '📒': 'book', '📍': 'pin', '📌': 'pin', '✅': 'check', '✗': 'x', '✕': 'x', '📷': 'camera', '🗺': 'map', '🧪': 'flask', '📣': 'megaphone', '👂': 'ear', '🔒': 'lock', '🔐': 'lock', '💬': 'chat', '💰': 'wallet', '⚙': 'settings', '📈': 'chart', '📊': 'chart', '⏰': 'clock', '🕑': 'clock', '⏱': 'clock', '⛪': 'church', '📞': 'phone', '📲': 'phone', '✨': 'star', '⭐': 'star', '🎉': 'star', '🔊': 'volume', '🧑': 'school', '💾': 'save', '🤲': 'coins', '💵': 'coins', '🧾': 'receipt', '📦': 'box', '🤝': 'handshake', '🚪': 'door', '📴': 'wifioff', '📶': 'wifi', '🔄': 'refresh', '🧭': 'compass', '☀': 'sun', '🌙': 'moon', '📭': 'megaphone', '🔔': 'bell', '🔗': 'link', '🪑': 'seat', '📇': 'choir', '🏅': 'award', '🛡': 'shield', '🏠': 'home', '⚡': 'zap', '🆘': 'alert', '☰': 'list', '🔎': 'search', '📄': 'file', '🎧': 'headphones', '🎬': 'camera', '🖼': 'image', '⚠': 'alert', '🪈': 'music', '🗂': 'folder', '🟰': 'equals', '📏': 'ruler', '🎹': 'piano', '🥁': 'music', '✉': 'mail', '🔑': 'key', '⛔': 'x', '🔌': 'link', '🗑': 'trash', '🎨': 'palette', '↕': 'updown', '💡': 'bulb', '🎭': 'choir', '🔹': '', '👋': '', '👏': '', '👍': '', '💪': '', '🙏': '', '▶': 'play', '■': 'stop', '⋯': 'more', '🛡️': 'shield' };
IC.note = IC.file;
const EMO_RE = /(?:[\u{1F000}-\u{1FAFF}\u{2195}\u{2300}-\u{23FF}\u{25A0}-\u{25FF}\u{2600}-\u{2668}\u{2670}-\u{27BF}\u{2B00}-\u{2BFF}\u{22EF}](?:\u{FE0F}|\u{20E3}|\u{200D}[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]\u{FE0F}?)*|[0-9#*]\u{FE0F}?\u{20E3})\s?/gu;
const EMO_TEST = new RegExp(EMO_RE.source, 'u');
function deEmoji(root) {
  if (!root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue && EMO_TEST.test(n.nodeValue) && !n.parentNode.closest('svg,textarea,script,style,.keepemo') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  for (const n of nodes) {
    const par = n.parentNode; if (!par) continue;
    const quiet = par.closest('h1,h2,h3,h4,.chip,.tt,option,label.chip');
    const only = n.nodeValue.replace(EMO_RE, '').trim() === '';
    const html = esc(n.nodeValue).replace(EMO_RE, m => { const k = m.trim().replace(/[\u{FE0F}\u{200D}\u{20E3}]/gu, ''); const name = EMO_IC[k] !== undefined ? EMO_IC[k] : EMO_IC[[...k][0]]; if (quiet || !name) return ''; return ic(name, only ? 22 : 16, 'ei') + (only ? '' : ' '); });
    const span = document.createElement('span'); span.innerHTML = html;
    if (only && par.classList && par.classList.contains('av')) par.classList.add('avi');
    par.replaceChild(span, n); if (span.childNodes.length) span.replaceWith(...span.childNodes); else span.remove();
  }
}
let deEmoT = 0;
const deEmoObs = new MutationObserver(() => { clearTimeout(deEmoT); deEmoT = setTimeout(() => { deEmoji($('#app')); deEmoji($('#sheetbox')); }, 0); });
document.addEventListener('DOMContentLoaded', () => { deEmoObs.observe(document.body, { childList: true, subtree: true, characterData: false }); });

/* The Apostle Areas' Rector Districts and their congregations (from the cleaned YPC register, Dec 2026).
   Used when an Area has no list yet; admins change them in Settings → Apostle Areas. Made by tools/ypc_build.py. */
const PLACES = {"a1": [{"name": "Chelsea","congs": ["Barn","Chainda Main","Chelsea Main","Muluse","Waterfalls"]},{"name": "Chongwe","congs": ["Chalimbana University","Chongwe Main","Matipula","Mwantalasha"]},{"name": "Kabulonga","congs": ["Agriflora","Fairview","Ibex Hill Main","Kabulonga Main","Kalikiliki Main","Riverside","Salama Park","Valley View"]},{"name": "Libala","congs": ["Arakan","Chilenje South","Hill View","Libala Main","Libala South"]},{"name": "Lusaka City","congs": ["Fairview","Lusaka Central","Olympia","Thornpark","UNZA"]},{"name": "Mtendere","congs": ["Chainama College","Chitukuko","Kalingalinga Main","Mass Media","Mtendere Main","Vera"]},{"name": "Nyangwena","congs": ["Mangwalala"]},{"name": "Woodlands","congs": ["Bauleni","Goma","Hill Park Main","Leopards Hill","Rockfield","State Lodge","Woodlands Main"]}],"a2": [{"name": "Kanyama","congs": ["Bethel","Hermon","Kanyama Main","Los Angeles","Lubuto","ZIPAC"]},{"name": "Khola","congs": ["Bethany","Bethsaida","Canaan","Greenbelt","Horeb","Khola Main","Khy","Nyoni"]},{"name": "Lusaka Middle West","congs": ["Garden House","Kalundu","Lusaka Middle West Main","Revelation","Star Cottage","ZESCO Villa"]},{"name": "Lusaka West","congs": ["Apollo Main","Maloni Main","Mayukuyuku","Sekelela"]},{"name": "Makeni","congs": ["Jordan","Makeni Main","Makeni Villa","Maranatha","Senda"]},{"name": "Mumbwa Central","congs": ["Mumbwa Main","Sempe"]},{"name": "Mumbwa North","congs": ["Tumbama"]},{"name": "Mumbwa South","congs": ["Bulungu","Makai","Mumbwa Central"]}],"a3": [{"name": "Chaisa","congs": ["Chaisa Main","Chazanga","Mandevu","North Gate","Tachikanamwine"]},{"name": "Chamba Valley","congs": ["Chamba Valley Main","Kasensa","Kaunda Square Main","Lubomba","Mulundu"]},{"name": "Chelstone","congs": ["Chelstone Green","Chelstone Main"]},{"name": "Chibombo","congs": ["Naluyanda"]},{"name": "Chikumbi","congs": ["Cana","Chikumbi Main","Kalubwe","Malaila","Mwachikoka","Mwachinondo"]},{"name": "Chisamba East","congs": ["Chisamba Main"]},{"name": "Chunga","congs": ["Barlastone","Chunga Main","Daina Kaimba","Forest","Hillside Main","Kabangwa","Mumuni","Mwachindalo","Olympic","Zanimuone West"]},{"name": "Kabanana","congs": ["Chikondi","Fumbelo","Green Villa","Kabanana Main","Mathu Main","Sepo"]},{"name": "Marrapodi","congs": ["Chipiliro","Garden","M'tengo","Marrapodi Main","Ng'ombe Main","Roma Park","Roma West"]},{"name": "Matero","congs": ["Emmasdale","Kasamba","Lilanda","Matero Main"]},{"name": "Mungule","congs": ["Kalabo","Katuba","Moomba","Mulobela","Mungule Main","Shikunku"]},{"name": "Soweto","congs": ["Anderson","Chifundo Main","Chigwirizano","Eden","Kasupe","Paradise","Soweto Main"]}],"a4": [{"name": "Burma","congs": ["Burma Main","Jack Main","Kamulanga","Kamwala South","Lilayi"]},{"name": "Chawama","congs": ["Chawama Main","Chimwemwe","Downtown","Kuomboka","Powerline","Twatasha"]},{"name": "Chilanga","congs": ["Chilanga Main","Linda","Mount Makulu","Munkolo"]},{"name": "Chilileka","congs": ["Chilileka Main"]},{"name": "Chirundu","congs": ["Chibbaketi","Chirundu Main"]},{"name": "Kabemba","congs": ["Chipongwe"]},{"name": "Kafue East","congs": ["Kalundu View","Shikoswe"]},{"name": "Kafue Gorge","congs": ["Chabota","Mulambo","Nanduba"]},{"name": "Kafue West","congs": ["Estates","Lima","Lumumba","Lumuno","Luyando","Nangongwe"]},{"name": "Makangwe","congs": ["Makangwe Main"]},{"name": "Musamba","congs": ["Chandamali","Musamba Main"]},{"name": "Naluama","congs": ["Chilomba","Mukamba","Munali Mine","Musozi","Muyooma","Mwala","Nansenga","Nkalya"]},{"name": "Ngwenya","congs": ["Chibolya Main","Chinika","Ngwenya Main","Tumelo"]},{"name": "Nzimbe","congs": ["Lusitu","Mapambu","Nzimbe Main"]}]};

/* member titles, YPC positions and the District → Congregation drop-downs used by every form */
const TITLES = ['Sister', 'Brother', 'Deacon', 'Priest', 'Evangelist', 'Shepherd'];
const YPC_POS = ['Area YPC Coordinator', 'Assistant Area YPC Coordinator', 'Zonal YPC Coordinator', 'Assistant Zonal YPC Coordinator', 'District YPC Coordinator', 'Assistant District YPC Coordinator', 'Congregation YPC Coordinator', 'Assistant Congregation YPC Coordinator'];
const distsOf = areaId => { const a = SET().areas.find(x => x.id === areaId); return (a && a.districts) || []; };
const congsOf = (areaId, dist) => { const d = distsOf(areaId).find(x => x.name === dist); return d ? (d.congs || []) : []; };
const optList = (L, v, first) => { const o = [['', first]].concat(L.map(x => [x, x])); if (v && !L.includes(v)) o.push([v, v + ' (not in the list)']); return o; };
function placeFields(areaId, d, prefix = '', req = 'required') {
  return `${fld('Rector District', sel(prefix + 'district', optList(distsOf(areaId).map(x => x.name), d.district, areaId ? 'Choose the district…' : 'Choose the Apostle Area first'), d.district, req))}${fld('Congregation', sel(prefix + 'congregation', optList(congsOf(areaId, d.district), d.congregation, d.district ? 'Choose the congregation…' : 'Choose the district first'), d.congregation, req))}`;
}
/* keeps District and Congregation in step with the chosen Apostle Area */
function wirePlace(root, prefix = '', areaOf) {
  if (!root) return;
  const ar = root.querySelector('[name=areaId]'), ds = root.querySelector(`[name="${prefix}district"]`), cs = root.querySelector(`[name="${prefix}congregation"]`); if (!ds || !cs) return;
  const area = () => areaOf ? areaOf() : (ar ? ar.value : '');
  const fill = (el, L, v, first) => { el.innerHTML = optList(L, v, first).map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join(''); };
  const upC = () => { const L = congsOf(area(), ds.value); fill(cs, L, L.includes(cs.value) ? cs.value : '', ds.value ? 'Choose the congregation…' : 'Choose the district first'); };
  const upD = () => { const L = distsOf(area()).map(x => x.name); fill(ds, L, L.includes(ds.value) ? ds.value : '', area() ? 'Choose the district…' : 'Choose the Apostle Area first'); upC(); };
  ds.addEventListener('change', upC); if (ar) ar.addEventListener('change', upD);
  return upD;
}

/* ===================== Phone app (Android) or browser: saving, sharing, printing, links, updates ===================== */
const ANDROID = !!window.NACAndroid;
const SITE_URL = 'https://infinitytimetable.github.io/NAC-Music-Hub/';
const HUB_URL = SITE_URL + 'NAC_Music_Hub.html', REH_URL = SITE_URL + 'NAC_Choir_Rehearsal.html';
// the Android app (.apk) – offered in the browser only; the phone app updates itself
const APK_URL = 'https://github.com/infinitytimetable/NAC-Music-Hub/releases/latest/download/NAC_Music_Management.apk';
// iPhone and iPad: no Android file – the app is added to the home screen from Safari (it then opens full screen, works without internet and updates itself)
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ON_HOME = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
const IOS_SHARE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-label="the Share button" style="vertical-align:-5px;color:#0a84ff"><path d="M12 3v12 M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
function iphoneHowTo() {
  const notSafari = /CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|WhatsApp|Line\//i.test(navigator.userAgent);
  sheet('Add it to your iPhone', `${notSafari ? `<p class="note small">${ic('info', 18)}<span>First open this page in <b>Safari</b>: copy the link below, open Safari and paste it.</span></p>` : ''}
    <ol class="ios-steps"><li><span class="ios-n">1</span><span>Open this page in <b>Safari</b>:<br><a href="${SITE_URL}mma/" class="small">${SITE_URL}mma/</a></span></li>
    <li><span class="ios-n">2</span><span>Tap the <b>Share</b> button ${IOS_SHARE} at the bottom of the screen (at the top on an iPad).</span></li>
    <li><span class="ios-n">3</span><span>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</span></li>
    <li><span class="ios-n">4</span><span>Open <b>NAC Choir MMA</b> from your home screen and sign in with your phone number and PIN.</span></li></ol>
    <p class="small mut">It opens full screen like an app, keeps working without internet and updates itself when you are online.</p>
    <div class="bar"><button type="button" class="btn g sm" id="ioscopy">${ic('link', 16)}Copy the link</button></div>`);
  const c = document.getElementById('ioscopy'); if (c) c.onclick = async () => { try { await navigator.clipboard.writeText(SITE_URL + 'mma/'); toast('Link copied – paste it in Safari'); } catch (e) { toast(SITE_URL + 'mma/'); } };
}
function getAndroidApp() {
  const a = document.createElement('a'); a.href = APK_URL; a.rel = 'noopener'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1500);
  sheet('Install the Android app', `<ol class="small" style="padding-left:1.2rem;margin:.2rem 0 .8rem">
    <li>The download starts now (about 7&nbsp;MB). If it does not, tap <a href="${APK_URL}" rel="noopener">download again</a>.</li>
    <li>Open the downloaded file <b>NAC_Music_Management.apk</b> (from the notification or the Downloads folder).</li>
    <li>If the phone asks, allow installing apps from this source (Chrome or Files), then tap <b>Install</b>.</li>
    <li>Open <b>NAC Music Management</b> and sign in with the same phone number and PIN.</li></ol>
    <p class="small mut">The Android app keeps working without internet and updates itself. For Android phones only – on an iPhone or a computer, keep using this page.</p>`);
}
const blobB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
// files the app makes (CSV lists, backups, ticket pictures, calendar files)
download = function (name, data, type = 'text/plain') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (ANDROID) { blobB64(blob).then(b => NACAndroid.saveFile(name, b, blob.type || type)); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
};
function openLink(url) { if (ANDROID) NACAndroid.openUrl(url); else window.open(url, '_blank', 'noopener'); }
// text for WhatsApp / SMS
shareText = async function (title, text) {
  if (navigator.share && !ANDROID) { try { await navigator.share({ title, text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  if (ANDROID) { openLink('https://wa.me/?text=' + encodeURIComponent(text)); return; }
  try { await navigator.clipboard.writeText(text); toast('Copied – paste it into WhatsApp or SMS'); } catch (e) { sheet(title, `<textarea style="min-height:12rem">${esc(text)}</textarea>`); }
};
async function shareFiles(files, text) {
  if (ANDROID) { for (const f of files) NACAndroid.shareFile(f.name, await blobB64(f), f.type); return true; }
  if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files, text }); return true; } catch (e) { if (e.name === 'AbortError') return true; } }
  return false;
}
// a page to print (programme, certificate, ticket book, plan): a new window in the browser; inside the phone app the page is shown and Android's printing opens
function printDoc(title, css, body) {
  if (ANDROID) {
    const ov = document.createElement('div'); ov.id = 'printov'; ov.innerHTML = `<style>${css}@media screen{#printov{position:fixed;inset:0;z-index:999;background:#fff;overflow:auto}}@media print{body>*:not(#printov){display:none!important}}</style>${body}`;
    document.body.appendChild(ov); setTimeout(() => { NACAndroid.print(title); setTimeout(() => ov.remove(), 4000); }, 500); return;
  }
  const w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print.');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style></head><body>${body}<script>setTimeout(()=>print(),600)<\/script></body></html>`); w.document.close();
}
function printPage() { if (ANDROID) NACAndroid.print(document.title); else window.print(); }
openFile = async function (f) {
  let u = await fileURL(f); if (!u) return toast('This file is not on this device yet.');
  if (f.builtin) { try { u = URL.createObjectURL(await (await fetch(u)).blob()); } catch (e) { return toast('This file could not be opened.'); } }
  if (u.startsWith('blob:')) { if (ANDROID) { const b = await (await fetch(u)).blob(); NACAndroid.saveFile(f.name || 'file', await blobB64(b), f.type || b.type); return; } window.open(u, '_blank'); return; }
  openLink(u);
};
// in-app updates of the phone app (the website updates by itself)
const UPD = { asked: false };   // the leader tapped "Check for an update" – then every step is shown
window.__nacUpd = (what, a, b, c) => {
  if (what === 'checking' && UPD.asked) toast('Checking for an update…');
  if (what === 'none' && UPD.asked) { UPD.asked = false; toast('You have the newest version (' + (a || MMA_VERSION) + ').'); }
  if (what === 'busy' && UPD.asked) toast('Already checking – wait a moment.');
  if (what === 'downloading') toast(`Downloading the update ${b || ''}${c ? ' (' + Math.max(1, Math.round(c / 1e6)) + ' MB)' : ''}…`, 4000);
  if (what === 'progress' && UPD.asked && a % 25 === 0) toast(`Downloading the update… ${a}%`, 2500);
  if (what === 'error') { if (UPD.asked) { const bd = sheet('Update not finished', `<p>${esc(a || 'Something went wrong.')}</p><p class="small mut">Check the internet and try again. If it keeps failing, download the newest app from the choir's download page and install it over this one – your sign-in and data stay.</p><div class="bar end"><button class="btn o" onclick="closeSheet()">Close</button><button class="btn" onclick="closeSheet();checkUpdate()">Try again</button></div>`); } UPD.asked = false; }
  if (what === 'ready') { UPD.asked = false; const bd = sheet('Update ready', `<p>A new version (${esc(a === 'apk' ? 'app ' : '')}${esc(b || '')}) is ready.</p><div class="bar end"><button class="btn o" onclick="closeSheet()">Later</button><button class="btn" onclick="NACAndroid.updApply()">Restart now</button></div>`); }
};
if (ANDROID) setTimeout(() => { try { NACAndroid.updStart(); } catch (e) { } }, 8000);
window.nacBack = () => { if ($('#sheet').classList.contains('on')) { closeSheet(); return true; } const r = route(); if (r.page !== 'home' || r.args.length) { if (history.length > 1) history.back(); else go('home'); return true; } return false; };

/* ===================== The real piano of the NAC apps (recorded grand piano), for the voice test, lessons and ear training ===================== */
const PIANO = { zones: null, loading: null };
function pianoLoad(ctx) {
  if (PIANO.zones) return Promise.resolve(true);
  if (!PIANO.loading) PIANO.loading = fetch('lit/piano.json').then(r => r.json()).then(async j => {
    const out = [];
    for (const z of j.z) { const bin = Uint8Array.from(atob(z.d), c => c.charCodeAt(0)); try { const b = await ctx.decodeAudioData(bin.buffer); out.push({ n: z.n, t: z.t || 0, b }); } catch (e) { } }
    PIANO.zones = out.sort((a, b) => a.n - b.n); return true;
  }).catch(e => { console.warn('piano', e); PIANO.loading = null; return false; });
  return PIANO.loading;
}
/* plays one piano note; false when the piano sound is not ready (the caller then uses a simple tone) */
function pianoNote(ctx, m, t0, dur, vol = .55, dest) {
  if (!PIANO.zones || !PIANO.zones.length) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = midi2hz(m); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol * .45, t0 + .02); g.gain.setTargetAtTime(0, t0 + dur, .08); o.connect(g).connect(dest || ctx.destination); o.start(t0); o.stop(t0 + dur + .5); return o; }
  let z = PIANO.zones[0]; for (const x of PIANO.zones) if (Math.abs(x.n - m) < Math.abs(z.n - m)) z = x;
  const src = ctx.createBufferSource(); src.buffer = z.b; src.playbackRate.value = Math.pow(2, ((m - z.n) * 100 + z.t) / 1200);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .006);
  g.gain.setValueAtTime(vol, t0 + dur); g.gain.setTargetAtTime(0, t0 + dur, .09);
  src.connect(g).connect(dest || ctx.destination); src.start(t0); src.stop(t0 + dur + .6); return src;
}

/* ===================== App shell: top bar, tabs, pages (#/…) and the Back button ===================== */
const NAV = [
  { id: 'home', ico: 'home', name: 'Home' },
  { id: 'concerts', ico: 'concert', name: 'Concerts' },
  { id: 'leadership', ico: 'compass', name: 'Leadership' },
  { id: 'literacy', ico: 'school', name: 'Literacy' },
  { id: 'resources', ico: 'wallet', name: 'Resources' },
];
const NAV2 = [
  { id: 'singers', ico: 'choir', name: 'Singers', show: () => isLeader() },
  { id: 'inbox', ico: 'mail', name: 'Auditions & registrations', show: () => can.inbox() },
  { id: 'me', ico: 'user', name: 'My profile' },
  { id: 'settings', ico: 'settings', name: 'Settings' },
];
const PAGES = {};                 // id → function(args) returning html, set by the page files
const AFTER = [];                 // functions run after a page is drawn (to wire buttons)
const VS = {};                    // remembered choices per page (search text, filters, open sub-tab)
const route = () => { const h = (location.hash || '#/home').replace(/^#\/?/, ''); const [p, ...a] = h.split('/').map(decodeURIComponent); return { page: p || 'home', args: a }; };
const go = (...parts) => { const h = '#/' + parts.map(x => encodeURIComponent(x)).join('/'); if (SHEET.backing || SHEET.needBack) { SHEET.after = h; sheetFlush(); } else location.hash = h; };
const link = (...parts) => '#/' + parts.map(x => encodeURIComponent(x)).join('/');
const darkOn = () => document.documentElement.classList.contains('dark');

function topBar() {
  const s = SET();
  const pend = all('accounts').filter(x => x.status === 'pending' && can.approve(x)).length;
  return `<header class="top"><span class="logo"></span><div class="tt"><b>${esc(s.choirName)}</b><small>${esc(s.regionName)} region · <span class="sync"></span></small></div>
  ${pend ? `<button class="ib" onclick="go('settings','people')" title="Waiting for approval">${ic('bell', 22)}<span class="dot"></span></button>` : ''}
  ${can.inbox() && inboxNew() ? `<button class="ib" onclick="go('inbox')" title="New auditions and registrations">${ic('mail', 22)}<span class="dot"></span></button>` : ''}
  <button class="ib" onclick="toggleDark()" title="${darkOn() ? 'Light mode' : 'Dark mode'}">${ic(darkOn() ? 'sun' : 'moon', 22)}</button>
  ${isLeader() ? `<button class="ib" onclick="go('settings')" title="Settings">${ic('settings', 22)}</button>` : ''}
  <button class="ib" onclick="go('me')" title="My profile">${ic('user', 22)}</button></header>`;
}
function navHtml(cur) {
  const main = cur === 'checkin' ? 'concerts' : cur === 'concert' || cur === 'voicetest' ? 'concerts' : cur === 'singer' ? (isLeader() ? 'singers' : 'me') : cur === 'course' || cur === 'lesson' || cur === 'ear' ? 'literacy' : cur === 'area' ? 'leadership' : cur === 'project' || cur === 'door' ? 'resources' : cur;
  const a = n => `<a href="#/${n.id}" class="${main === n.id ? 'on' : ''}">${ic(n.ico, 22)}<span>${n.name}</span></a>`;
  const pend = all('accounts').filter(x => x.status === 'pending' && can.approve(x)).length;
  return { bar: `<nav class="bar">${NAV.map(a).join('')}</nav>`,
    side: `<nav class="side"><div class="brand"><span class="logo"></span><div>${esc(SET().choirName)}<small>${esc(SET().regionName)} region · <span class="sync"></span></small></div><button class="ib" onclick="toggleDark()" title="${darkOn() ? 'Light mode' : 'Dark mode'}">${ic(darkOn() ? 'sun' : 'moon', 20)}</button></div>
    ${a(NAV[0])}<div class="ng">Choir</div>${a(NAV[1])}${isLeader() ? a(NAV2[0]) : ''}${can.inbox() ? a(NAV2[1]) : ''}<div class="ng">Region</div>${a(NAV[2])}${a(NAV[3])}${a(NAV[4])}<div class="sp"></div>${pend ? `<a href="#/settings/people">${ic('bell', 22)}<span>Waiting for approval (${pend})</span></a>` : ''}${a(NAV2[2])}${a(NAV2[3])}</nav>` };
}
function toggleDark() { const on = !document.documentElement.classList.contains('dark'); document.documentElement.classList.toggle('dark', on); try { localStorage.setItem('mma.dark', on ? '1' : '0'); } catch (e) { } render(); }
try { if (localStorage.getItem('mma.dark') === '1' || (localStorage.getItem('mma.dark') == null && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.classList.add('dark'); } catch (e) { }

let lastPage = '';
const NO_SOFT = new Set(['door', 'voicetest', 'ear', 'lesson']);   // pages with a camera, microphone or game running: not redrawn when data changes
function render(soft) {
  // links that work without signing in: audition, joining the choir, area registers, members from coordinators
  const r0 = route();
  if (r0.page === 'f') { if (soft && $('#pub')) return; viewPublic(r0.args); return; }
  if (ST.mode === 'fire' && !ST.authChecked) return;
  if (!ST.acct) { if (!soft || !$('#af')) viewAuth(); return; }
  refreshMe();
  if (ST.acct.status !== 'approved') { viewWaiting(); return; }
  const r = route();
  if (soft && NO_SOFT.has(r.page) && r.page + '/' + r.args.join('/') === lastPage && $('#view')) { updateSync(); return; }
  const fn = PAGES[r.page] || PAGES.home;
  // keep the place and the text box being typed in when the page is redrawn by new data
  const act = document.activeElement; const actSel = act && act.id && $('#view') && $('#view').contains(act) ? { id: act.id, s: act.selectionStart, e: act.selectionEnd } : null;
  const y = window.scrollY;
  let html;
  try { html = fn(r.args) || ''; } catch (e) { console.error(e); html = `<div class="card"><h2>Something went wrong</h2><p class="small mut">${esc(e.message)}</p><a class="btn" href="#/home">Home</a></div>`; }
  const nav = navHtml(r.page);
  if (!$('#view')) { $('#app').innerHTML = `${topBar()}<div class="layout">${nav.side}<main id="view"></main></div>${nav.bar}`; }
  else { $('header.top').outerHTML = topBar(); $('nav.side').outerHTML = nav.side; $('nav.bar').outerHTML = nav.bar; }
  $('#view').innerHTML = html;
  const key = r.page + '/' + r.args.join('/');
  if (soft && key === lastPage) window.scrollTo(0, y); else if (key !== lastPage) window.scrollTo(0, 0);
  lastPage = key;
  if (actSel) { const el = document.getElementById(actSel.id); if (el) { el.focus(); try { el.setSelectionRange(actSel.s, actSel.e); } catch (e) { } } }
  AFTER.forEach(f => { try { f(r); } catch (e) { console.warn(e); } });
  updateSync();
}
window.addEventListener('hashchange', () => { if (SHEET.skipPop) return; while ($('#sheet').classList.contains('on')) closeSheet(true); render(); });
window.addEventListener('popstate', e => { if (SHEET.skipPop) { SHEET.skipPop = false; afterBack(); return; } if ($('#sheet').classList.contains('on')) closeSheet(true); });

/* page helpers */
const pageHead = (title, sub, actions = '') => `<div class="bar" style="margin-bottom:.7rem"><div class="sp"><h1 style="margin:0">${title}</h1>${sub ? `<div class="mut small">${sub}</div>` : ''}</div>${actions}</div>`;
const segTabs = (tabs, cur, base) => `<div class="seg">${tabs.filter(t => !t.show || t.show()).map(t => `<a href="${base(t.id)}" class="${cur === t.id ? 'on' : ''}">${t.name}</a>`).join('')}</div>`;
const backLink = (href, text) => `<a href="${href}" class="back">${ic('back', 16)}${esc(text)}</a>`;
const fab = () => '';   // the NAC apps put the Add button at the top of the page instead
const addBtn = (onclick, text) => `<button class="btn sm" onclick="${onclick}">${ic('plus', 16)}${esc(text)}</button>`;
function searchBox(id, ph) { return `<div class="search"><input id="${id}" placeholder="${esc(ph)}" value="${esc(VS[id] || '')}" oninput="VS['${id}']=this.value;render(true)"></div>`; }
const match = (q, ...fields) => { q = (q || '').toLowerCase().trim(); if (!q) return true; return fields.join(' ').toLowerCase().includes(q); };

/* ---------- start ---------- */
async function start() {
  await DB.init();
  try { const s = await DB.fetch('settings', 'app'); if (s) ST.data.settings.set('app', s); } catch (e) { }
  AUTH.start();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !ANDROID) navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));
  setInterval(() => { if (ST.acct && ST.acct.status === 'approved') remindersTick(); }, 60000);
}
document.addEventListener('DOMContentLoaded', () => { start().catch(e => { console.error(e); $('#app').innerHTML = `<div class="auth"><div class="card"><h2>The app could not start</h2><p class="small">${esc(e.message || e)}</p></div></div>`; }); });

/* ===================== Home: what is next, notices and quick numbers ===================== */
const partOf = s => (s && (s.part || (s.voice && s.voice.suggest))) || '';
const partChip = p => p ? `<span class="chip ${p}">${PARTS[p] || p}</span>` : '<span class="chip grey">No part yet</span>';
const singerName = id => { const s = getDoc('singers', id); return s ? s.name : '(removed)'; };
const activeSingers = () => all('singers').filter(s => s.status !== 'inactive');
const upcomingConcerts = () => all('concerts').filter(c => c.status !== 'cancelled' && (!c.date || c.date >= today())).sort(by('date'));
const myRehearsals = () => {
  const me = mySinger();
  return all('rehearsals').filter(r => r.date >= today()).filter(r => {
    if (!me || isLeader()) return true;
    const c = getDoc('concerts', r.concertId); if (c && c.members && !c.members[me.id]) return false;
    if (r.type === 'sectional') { if (r.parts && r.parts.length && !r.parts.includes(partOf(me))) return false; if (r.areaId && r.areaId !== me.areaId) return false; }
    return true;
  }).sort(by(r => r.date + (r.start || '')));
};
function noticeFor(n) {
  if (n.expires && n.expires < today()) return false;
  if (isRegional()) return true;
  if (n.areaId && n.areaId !== myArea()) return false;
  if (n.audience === 'leaders' && !isLeader()) return false;
  const me = mySinger();
  if (n.part && me && partOf(me) !== n.part && !isLeader()) return false;
  return true;
}
const noticeCard = n => `<div class="row"><div class="av avi">${ic(n.pinned ? 'pin' : 'megaphone', 20)}</div><div class="grow"><b>${esc(n.title)}</b><div class="small" style="white-space:pre-wrap">${esc(n.body || '')}</div><div class="tiny mut">${fmtDay(n.date)} · ${n.areaId ? esc(areaName(n.areaId)) : 'Whole region'}${n.part ? ' · ' + PARTS[n.part] + 's' : ''}${n.audience === 'leaders' ? ' · leaders' : ''}</div></div></div>`;
const rehRow = r => { const c = getDoc('concerts', r.concertId); return `<a class="row tap" href="${link('concert', r.concertId || '-', 'rehearsals', r.id)}" style="text-decoration:none;color:inherit"><div class="av avi">${parseDay(r.date) ? parseDay(r.date).getDate() : '?'}</div><div class="grow"><b>${r.type === 'sectional' ? 'Sectional' : 'Rehearsal'}${c ? ' – ' + esc(c.name) : ''}</b><div class="small mut">${fmtDay(r.date, 1)} · ${fmtTime(r.start)}${r.end ? '–' + fmtTime(r.end) : ''} · ${esc(r.venue || '')}</div>${r.type === 'sectional' ? `<div class="tiny">${(r.parts || []).map(p => PARTS[p]).join(', ') || 'All parts'}${r.areaId ? ' · ' + esc(areaName(r.areaId)) : ''}</div>` : ''}</div><span class="chip">${relDay(r.date)}</span></a>`; };

PAGES.home = () => {
  const a = ME(); const me = mySinger();
  const hr = new Date().getHours(); const hi = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const d = new Date(); const kick = `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()]}, ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()]} ${d.getDate()}`;
  const nextC = upcomingConcerts()[0];
  const rehs = myRehearsals().slice(0, 4);
  const notices = all('notices').filter(noticeFor).sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) || (y.date || '').localeCompare(x.date || '')).slice(0, 5);
  let html = `<div class="hero"><div class="kick">${kick}</div><h1>${hi}, ${esc((a.name || '').split(' ')[0] || 'friend')}</h1><div class="small mut">${ROLES[a.role] || ''}${a.areaId ? ' · ' + esc(areaName(a.areaId)) : ''}${me ? ' · ' + (PARTS[partOf(me)] || 'voice not tested yet') : ''}</div>
  ${nextC ? `<a class="next" href="${link('concert', nextC.id)}" style="display:block;color:#fff"><div class="kick" style="font-size:.66rem">Next concert</div><b style="font-size:1.08rem">${esc(nextC.name)}</b><div class="small">${fmtDay(nextC.date, 1)}${nextC.time ? ' · ' + fmtTime(nextC.time) : ''}${nextC.venue ? ' · ' + esc(nextC.venue) : ''}</div>${daysFrom(nextC.date) != null && daysFrom(nextC.date) >= 0 ? `<div class="small" style="margin-top:.2rem;font-weight:650">${daysFrom(nextC.date) === 0 ? 'Today' : daysFrom(nextC.date) + ' days to go'}</div>` : ''}</a>` : ''}</div>`;
  html += `<div class="scs">${shortcut('#/concerts', 'concert', 'Concerts', 'blue')}${isLeader() ? shortcut('#/singers', 'choir', 'Singers', 'purple') : shortcut('#/voicetest', 'mic', 'Voice test', 'purple')}${shortcut('#/literacy/courses', 'school', 'Lessons', 'teal')}${shortcut('#/literacy/ear', 'ear', 'Ear training', 'orange')}${can.door() ? shortcut('#/door', 'ticket', 'Door check', 'pink') : shortcut('#/resources/projects', 'target', 'Fundraising', 'pink')}${shortcut('#/leadership', 'compass', 'Leadership', 'slate')}</div>`;
  const ckr = me && myRehearsals().find(r => r.geo && ckOpenNow(r) && !(r.attendance || {})[me.id]);
  if (ckr) html += `<div class="card"><div class="bar">${tileIc('check', 'teal')}<div class="sp"><b>Check in for today's ${ckr.type === 'sectional' ? 'sectional' : 'rehearsal'}</b><div class="small mut">${fmtTime(ckr.start)}${ckr.venue ? ' · ' + esc(ckr.venue) : ''} · location must be on</div></div><a class="btn sm" href="${link('checkin', ckr.id)}">Check in</a></div></div>`;
  if (can.inbox() && inboxNew()) html += `<div class="card"><div class="bar">${tileIc('mail', 'orange')}<div class="sp"><b>${plural(inboxNew(), 'new audition or registration', 'new auditions and registrations')}</b><div class="small mut">Sent through the choir's links</div></div><a class="btn sm" href="#/inbox">Open</a></div></div>`;
  if (me && !me.voice) html += `<div class="card"><div class="bar">${tileIc('mic', 'purple')}<div class="sp"><b>Test your voice</b><div class="small mut">Sing your lowest and highest notes into the phone. The app suggests your part and a leader confirms it.</div></div><a class="btn sm" href="#/voicetest">Start</a></div></div>`;
  if (isLeader()) {
    const sing = activeSingers().filter(x => isRegional() || isTreasurer() || x.areaId === myArea());
    const pend = all('accounts').filter(x => x.status === 'pending' && can.approve(x));
    const parts = ['S', 'A', 'T', 'B'].map(p => [p, sing.filter(x => partOf(x) === p).length]);
    html += `<div class="grid k" style="margin-bottom:1rem"><a class="kpi c1" href="#/singers" style="color:inherit"><b>${sing.length}</b><span>Singers${isArea() ? ' in my area' : ''}</span></a>${parts.map(([p, n]) => `<div class="kpi"><b>${n}</b><span>${PARTS[p]}</span></div>`).join('')}${pend.length ? `<a class="kpi c1" href="#/settings/people" style="color:inherit"><b>${pend.length}</b><span>Waiting for approval</span></a>` : ''}${can.seeMoney() ? (() => { const m = isoDay().slice(0, 7); const t = sum(all('contributions').filter(c => (c.date || '').startsWith(m)), 'amount'); return `<a class="kpi" href="#/resources/contributions" style="color:inherit"><b>${money(t)}</b><span>Contributions this month</span></a>`; })() : ''}</div>`;
  }
  html += `<div class="grid"><div><div class="sec"><h2>Coming up</h2><a href="#/concerts">See all</a></div><div class="card">${rehs.length ? rehs.map(rehRow).join('') : emptyBox('calendar', 'No rehearsals planned yet.')}</div></div>
  <div><div class="sec"><h2>Notices</h2>${can.notice() ? `<a href="#/leadership/notices">Manage</a>` : ''}</div><div class="card">${notices.length ? notices.map(noticeCard).join('') : emptyBox('megaphone', 'No notices.')}</div></div></div>`;
  if (me) {
    const att = attendanceOf(me.id); const prog = all('progress').find(p => p.id === a.id);
    const done = prog && prog.done ? Object.keys(prog.done).length : 0;
    html += `<div class="sec"><h2>My progress</h2></div><div class="grid k"><div class="kpi c1"><b>${att.total ? att.pct + '%' : '–'}</b><span>Attendance (${att.present}/${att.total})</span></div><div class="kpi"><b>${done}</b><span>Lessons done</span></div><div class="kpi"><b>${PARTS[partOf(me)] || '–'}</b><span>My part${me.part ? ' (confirmed)' : me.voice ? ' (suggested)' : ''}</span></div></div>`;
  }
  html += `<p class="small mut" style="margin-top:1.4rem">Practise the hymns with moving scores in the <a href="${HUB_URL}" target="_blank" rel="noopener">NAC Music Hub</a> or the free <a href="${REH_URL}" target="_blank" rel="noopener">NAC Choir Rehearsal</a> app.</p>`;
  return html;
};

/* attendance of one singer over all rehearsals he/she was expected at */
function attendanceOf(singerId, concertId) {
  let present = 0, late = 0, absent = 0, excused = 0, total = 0;
  for (const r of all('rehearsals')) {
    if (concertId && r.concertId !== concertId) continue;
    const v = r.attendance && r.attendance[singerId]; if (!v) continue;
    total++; if (v === 'P') present++; else if (v === 'L') { late++; present++; } else if (v === 'A') absent++; else if (v === 'E') excused++;
  }
  const counted = total - excused;
  return { present, late, absent, excused, total, pct: counted ? Math.round(present * 100 / counted) : 0 };
}

/* rehearsal reminders: a notice on the phone the day before and on the day (when allowed) */
function remindersTick() {
  try {
    const me = mySinger(); if (!me && !isLeader()) return;
    const days = SET().remindDays || 1;
    const seen = JSON.parse(localStorage.getItem('mma.rem') || '{}');
    for (const r of myRehearsals()) {
      const d = daysFrom(r.date); if (d == null || d > days) continue;
      const k = r.id + ':' + d; if (seen[k]) continue; seen[k] = 1;
      const c = getDoc('concerts', r.concertId);
      const msg = `${r.type === 'sectional' ? 'Sectional' : 'Rehearsal'} ${d === 0 ? 'today' : d === 1 ? 'tomorrow' : 'in ' + d + ' days'} at ${fmtTime(r.start)}${r.venue ? ', ' + r.venue : ''}${c ? ' – ' + c.name : ''}`;
      if (window.Notification && Notification.permission === 'granted' && navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(reg => reg.showNotification('NAC Choir reminder', { body: msg, icon: 'icons/mma_192.png', tag: k })).catch(() => toast('' + msg, 6000));
      else toast('' + msg, 6000);
    }
    localStorage.setItem('mma.rem', JSON.stringify(seen));
  } catch (e) { console.warn(e); }
}

/* ===================== Singers: profiles kept once and used for every concert ===================== */
const avatar = (s, size) => `<div class="av"${size ? ` style="width:${size};height:${size}"` : ''}>${s && s.photo ? `<img src="${esc(s.photo)}" alt="">` : esc(initials(s && s.name))}</div>`;

PAGES.singers = () => {
  if (!isLeader()) return `<div class="card">${emptyBox('', 'Only leaders can see the list of singers.')}</div>`;
  const q = VS.sq || '', fa = VS.sfa == null ? (isArea() ? myArea() : '') : VS.sfa, fp = VS.sfp || '', fs = VS.sfs || 'active';
  let list = all('singers').filter(s => (!fa || s.areaId === fa) && (!fp || (fp === '-' ? !partOf(s) : partOf(s) === fp)) && (fs === 'all' || (fs === 'inactive' ? s.status === 'inactive' : s.status !== 'inactive')));
  list = list.filter(s => match(q, s.name, s.congregation, s.district)).sort(by(s => (s.name || '').toLowerCase()));
  const cnt = p => list.filter(s => partOf(s) === p).length; VS._slist = list.map(s => s.id);
  return pageHead('Singers', `${list.length} shown · S ${cnt('S')} · A ${cnt('A')} · T ${cnt('T')} · B ${cnt('B')}`, `<a class="btn g sm" href="#/lists">${ic('list', 16)}Lists &amp; export</a>${can.singer() ? addBtn('editSinger()', 'Add singer') : ''}`) +
    `<div class="bar" style="flex-wrap:wrap;gap:.4rem;margin-bottom:.7rem"><a class="btn o sm" href="#/cleanup">${ic('alert', 16)}Clean-up</a>${lvl('contacts') >= 1 ? `<a class="btn o sm" href="#/messages">${ic('chat', 16)}Messages</a><a class="btn o sm" href="#/birthdays">${ic('star', 16)}Birthdays</a>` : ''}<button class="btn o sm" onclick="cardsSheet(VS._slist || [])">${ic('user', 16)}ID cards</button></div>` +
    `<div class="card"><div class="bar">${searchBox('sq', 'Search name, congregation…')}
    <select onchange="VS.sfa=this.value;render()" style="width:auto">${areaOpts('All areas').map(([v, t]) => `<option value="${v}"${v === fa ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <select onchange="VS.sfp=this.value;render()" style="width:auto">${[['', 'All parts'], ['S', 'Soprano'], ['A', 'Alto'], ['T', 'Tenor'], ['B', 'Bass'], ['-', 'No part yet']].map(([v, t]) => `<option value="${v}"${v === fp ? ' selected' : ''}>${t}</option>`).join('')}</select>
    <select onchange="VS.sfs=this.value;render()" style="width:auto">${[['active', 'Active'], ['inactive', 'Inactive'], ['all', 'All']].map(([v, t]) => `<option value="${v}"${v === fs ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
    ${list.length ? list.map(s => { const at = attendanceOf(s.id); return `<a class="row tap" href="${link('singer', s.id)}" style="text-decoration:none;color:inherit">${avatar(s)}<div class="grow"><b>${esc(s.name)}</b><div class="small mut">${esc(s.congregation || '')}${s.congregation ? ' · ' : ''}${esc(areaName(s.areaId))}</div></div>${at.total ? `<span class="chip ${at.pct >= SET().minAttend ? 'ok' : 'warn'}">${at.pct}%</span>` : ''}${partChip(partOf(s))}</a>`; }).join('') : emptyBox('', 'No singers match.', can.singer() ? '<button class="btn" onclick="editSinger()">Add a singer</button>' : '')}</div>` + (can.singer() ? fab('editSinger()', 'Add a singer') : '');
};

function singerForm(s, p) {
  const st = SET(); const area = st.areas.find(a => a.id === (s.areaId || myArea())) || st.areas[0];
  return `<form id="sform">
  <h3>Basics</h3><div class="f2">${fld('Title', sel('title', optList(TITLES, s.title, '—'), s.title))}${fld('Full name', inp('name', s.name, 'required'))}${fld('Gender', sel('gender', [['', '—'], ['F', 'Female'], ['M', 'Male']], s.gender))}
  ${fld('Date of birth', inp('dob', p.dob, 'type="date"'))}${fld('Phone', inp('phone', p.phone ? showPhone(p.phone) : '', 'type="tel"'))}${fld('Email', inp('email', p.email, 'type="email"'))}
  ${fld('Home address', inp('address', p.address))}${fld('Status', sel('status', [['active', 'Active'], ['inactive', 'Inactive']], s.status || 'active'))}${fld('Voice part (if known)', sel('part', [['', 'Not yet'], ['S', 'Soprano'], ['A', 'Alto'], ['T', 'Tenor'], ['B', 'Bass']], s.part))}</div>
  ${fld('Photo', `<div class="bar"><span id="sphoto">${avatar(s)}</span><button type="button" class="btn g sm" id="sphotob">Choose photo</button></div>`)}
  <h3>Church &amp; school</h3><div class="f2">${fld('Apostle Area', sel('areaId', areaOpts(), s.areaId || myArea(), isArea() && !isRegional() ? 'disabled' : ''))}
  ${placeFields(area ? area.id : '', s, '', '')}
  ${fld('Joined the choir', inp('joined', s.joined, 'type="date"'))}
  ${fld('School / college / work', inp('school', p.school))}${fld('Grade, form or year / occupation', inp('grade', p.grade))}</div>
  <h3>YPC leadership &amp; activities</h3><div class="f2">${fld('YPC position', sel('position', optList(YPC_POS, s.position, 'No position'), s.position, can.singer(s) || !s.id ? '' : 'disabled'))}${fld('Leads which Apostle Area (Area / Zonal positions)', sel('posArea', areaOpts('Same as membership'), s.posArea || '', can.singer(s) || !s.id ? '' : 'disabled'))}${fld('Other church activities', inp('activities', s.activities, 'placeholder="Sunday School teacher, plays an instrument…"'))}</div>
  <h3>Emergency &amp; guardian</h3><div class="f2">${fld('Parent / guardian name', inp('gName', p.gName))}${fld('Relationship', inp('gRel', p.gRel, 'placeholder="Mother, uncle…"'))}${fld('Guardian phone', inp('gPhone', p.gPhone ? showPhone(p.gPhone) : '', 'type="tel"'))}
  ${fld('Emergency contact', inp('eName', p.eName))}${fld('Emergency phone', inp('ePhone', p.ePhone ? showPhone(p.ePhone) : '', 'type="tel"'))}</div>
  ${fld('Notes for leaders (private)', txa('notes', p.notes))}
  <div class="bar end">${s.id && can.singer(s) ? '<button type="button" class="btn o" id="sdel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Save</button></div></form>`;
}
function editSinger(id, selfEdit) {
  const s = id ? getDoc('singers', id) || {} : { areaId: myArea() }; const p = id ? getDoc('singerPrivate', id) || {} : {};
  const bd = sheet(id ? 'Edit ' + (s.name || 'singer') : 'Add a singer', singerForm(s, p));
  const f = $('#sform', bd); let photo = s.photo || '';
  if (selfEdit && !can.singer(s)) { ['part', 'status', 'areaId'].forEach(n => { const el = f.querySelector(`[name=${n}]`); if (el) el.disabled = true; }); }
  wirePlace(f);
  $('[data-cancel]', f).onclick = () => closeSheet();
  $('#sphotob', f).onclick = async () => { const [file] = await pickFiles('image/*'); if (!file) return; photo = await shrinkImage(file, 320); $('#sphoto', f).innerHTML = `<div class="av"><img src="${photo}"></div>`; };
  const del = $('#sdel', f); if (del) del.onclick = async () => { if (!await ask(`Delete <b>${esc(s.name)}</b>? Their attendance marks stay in old registers.`, 'Delete', 1)) return; DB.remove('singers', id); if (can.contacts(s)) { const ph = (getDoc('singerPrivate', id) || {}).phone; DB.remove('singerPrivate', id); if (ph) DB.remove('reg', ph); } toast('Deleted'); go('singers'); };
  f.onsubmit = e => {
    e.preventDefault(); const d = formData(f);
    if (!d.name) return toast('Type the name.');
    const areaId = d.areaId || s.areaId || myArea();
    const pub = { name: d.name, title: d.title || '', gender: d.gender, areaId, district: d.district, congregation: d.congregation, joined: d.joined, status: d.status || s.status || 'active', photo, activities: d.activities || '' };
    if (d.position != null) { pub.position = d.position; pub.posArea = /Area|Zonal/.test(d.position) ? (d.posArea || '') : ''; }
    if (can.singer(s) && d.part !== undefined) pub.part = d.part;
    const priv = { areaId, dob: d.dob, phone: normPhone(d.phone), email: d.email, address: d.address, school: d.school, grade: d.grade, gName: d.gName, gRel: d.gRel, gPhone: normPhone(d.gPhone), eName: d.eName, ePhone: normPhone(d.ePhone), notes: d.notes };
    if (selfEdit && !can.singer(s)) { delete pub.status; delete pub.areaId; priv.areaId = s.areaId; }
    let sid = id;
    const privOK = can.contacts({ areaId }) || can.mySinger(s);   // private details only for those allowed (Settings → Access)
    if (id) { DB.set('singers', id, pub); if (privOK) DB.set('singerPrivate', id, priv); }
    else { sid = DB.add('singers', pub); if (privOK) DB.set('singerPrivate', sid, priv); }
    if (privOK && priv.phone && can.singer({ areaId })) DB.set('reg', priv.phone, { singerId: sid, areaId });   // so this member is recognised when joining the app
    closeSheet(); toast('Saved'); if (!id) go('singer', sid);
  };
}
function shrinkImage(file, max) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); res(c.toDataURL('image/jpeg', .82)); }; img.onerror = rej; img.src = URL.createObjectURL(file); });
}

PAGES.singer = ([id, tab]) => {
  const s = getDoc('singers', id); if (!s) return `<div class="card">${emptyBox('', 'This singer was not found.')}</div>`;
  const p = getDoc('singerPrivate', id) || {}; tab = tab || 'details';
  const mine = can.mySinger(s); const edit = can.singer(s) || mine;
  const at = attendanceOf(id);
  const acct = all('accounts').find(a => a.singerId === id);
  let h = (isLeader() ? backLink('#/singers', 'Singers') : backLink('#/me', 'My profile')) + `<div class="card" style="margin-top:.5rem"><div class="bar">${avatar(s, '4rem')}<div class="sp"><h1 style="margin:0">${esc(s.name)}</h1><div class="small mut">${esc(s.congregation || '')}${s.district ? ' · ' + esc(s.district) : ''} · ${esc(areaName(s.areaId))}</div><div style="margin-top:.3rem">${partChip(partOf(s))} ${s.part ? '' : s.voice ? '<span class="chip warn">suggested</span>' : ''} ${s.status === 'inactive' ? '<span class="chip grey">inactive</span>' : ''} ${acct ? '<span class="chip ok">has the app</span>' : ''}</div></div>
  ${edit ? `<button class="btn g sm" onclick="editSinger('${id}',${mine})">${ic('edit', 16)}Edit</button>` : ''}</div></div>`;
  h += segTabs([{ id: 'details', name: 'Details' }, { id: 'attendance', name: 'Attendance' }, { id: 'concerts', name: 'Concerts' }, { id: 'voice', name: 'Voice' }, { id: 'literacy', name: 'Literacy' }], tab, t => link('singer', id, t));
  if (tab === 'details') {
    const rowI = (k, v) => v ? `<tr><th style="width:40%">${k}</th><td>${v}</td></tr>` : '';
    const ph = x => x ? `${esc(showPhone(x))} <a href="${telLink(x)}">${ic('phone', 18)}</a> <a href="${waLink(x)}" target="_blank" rel="noopener">${ic('chat', 18)}</a>` : '';
    h += `<div class="grid"><div class="card"><h3>Basics</h3><table class="t">${rowI('Gender', { F: 'Female', M: 'Male' }[s.gender] || '')}${rowI('Date of birth', p.dob ? fmtDay(p.dob) + ` (age ${ageOf(p.dob)})` : '')}${rowI('Phone', ph(p.phone))}${rowI('Email', esc(p.email || ''))}${rowI('Address', esc(p.address || ''))}${rowI('Joined', fmtDay(s.joined))}</table>${!p.dob && !p.phone && !isLeader() && !mine ? '<p class="small mut">Private details are only shown to leaders.</p>' : ''}</div>
    <div class="card"><h3>Church &amp; school</h3><table class="t">${rowI('Apostle Area', esc(areaName(s.areaId)))}${rowI('Rector District', esc(s.district || ''))}${rowI('Congregation', esc(s.congregation || ''))}${s.memberNo ? rowI('Member number', `<b>${esc(s.memberNo)}</b>`) : ''}${s.title ? rowI('Title', esc(s.title)) : ''}${s.position ? rowI('YPC position', esc(s.position) + (s.posArea && s.posArea !== s.areaId ? ' – leads ' + esc(areaName(s.posArea)) : '')) : ''}${s.activities ? rowI('Other activities', esc(s.activities)) : ''}${p.otherPhone ? rowI('Other phone', esc(p.otherPhone)) : ''}${rowI('School / work', esc(p.school || ''))}${rowI('Grade / occupation', esc(p.grade || ''))}</table></div>
    <div class="card"><h3>Emergency &amp; guardian</h3><table class="t">${rowI('Guardian', esc((p.gName || '') + (p.gRel ? ' (' + p.gRel + ')' : '')))}${rowI('Guardian phone', ph(p.gPhone))}${rowI('Emergency contact', esc(p.eName || ''))}${rowI('Emergency phone', ph(p.ePhone))}</table>${p.notes ? `<p class="small"><b>Notes:</b> ${esc(p.notes)}</p>` : ''}</div></div>`;
  }
  if (tab === 'attendance') {
    const rs = all('rehearsals').filter(r => r.attendance && r.attendance[id]).sort(by('date', -1));
    const L = { P: ['Present', 'ok'], L: ['Late', 'warn'], A: ['Absent', 'bad'], E: ['Excused', 'grey'] };
    h += `<div class="grid k" style="margin-bottom:1rem"><div class="kpi c1"><b>${at.pct}%</b><span>Attendance</span></div><div class="kpi"><b>${at.present}</b><span>Present (${at.late} late)</span></div><div class="kpi"><b>${at.absent}</b><span>Absent</span></div><div class="kpi"><b>${at.excused}</b><span>Excused</span></div></div>
    <div class="card">${rs.length ? rs.map(r => { const c = getDoc('concerts', r.concertId); const v = L[r.attendance[id]] || ['?', 'grey']; return `<div class="row"><div class="grow"><b>${fmtDay(r.date, 1)}</b><div class="small mut">${r.type === 'sectional' ? 'Sectional' : 'Rehearsal'}${c ? ' · ' + esc(c.name) : ''}</div></div><span class="chip ${v[1]}">${v[0]}</span></div>`; }).join('') : emptyBox('', 'No attendance marked yet.')}</div>`;
  }
  if (tab === 'concerts') {
    const cs = all('concerts').filter(c => c.members && c.members[id]).sort(by('date', -1));
    h += `<div class="card">${cs.length ? cs.map(c => { const m = c.members[id]; const a2 = attendanceOf(id, c.id); return `<a class="row tap" href="${link('concert', c.id)}" style="text-decoration:none;color:inherit"><div class="grow"><b>${esc(c.name)}</b><div class="small mut">${fmtDay(c.date)} · ${esc(c.venue || '')}</div></div>${a2.total ? `<span class="chip">${a2.pct}%</span>` : ''}${partChip(m.part || partOf(s))}</a>`; }).join('') : emptyBox('', 'Not in any concert choir yet.')}</div>`;
  }
  if (tab === 'voice') h += voiceSummary(s);
  if (tab === 'literacy') h += literacySummary(acct ? acct.id : null, id);
  return h;
};
function exportSingers() {
  const rows = [['Name', 'Gender', 'Part', 'Apostle Area', 'District', 'Congregation', 'Status', 'Phone', 'Date of birth', 'School/work', 'Grade', 'Guardian', 'Guardian phone', 'Emergency contact', 'Emergency phone', 'Attendance %', 'Voice low', 'Voice high']];
  all('singers').sort(by('name')).forEach(s => { const p = getDoc('singerPrivate', s.id) || {}; const a = attendanceOf(s.id); rows.push([s.name, s.gender, PARTS[partOf(s)] || '', areaName(s.areaId), s.district, s.congregation, s.status || 'active', showPhone(p.phone), p.dob, p.school, p.grade, p.gName, showPhone(p.gPhone), p.eName, showPhone(p.ePhone), a.total ? a.pct : '', s.voice ? noteName(s.voice.low) : '', s.voice ? noteName(s.voice.high) : '']); });
  download('Singers.csv', csv(rows), 'text/csv'); toast('Saved Singers.csv – it opens in Excel');
}

/* ===================== Concerts: many concerts, each with its own choir, rehearsals and songs ===================== */
const C_STATUS = { planning: ['Planning', 'warn'], confirmed: ['Confirmed', 'ok'], done: ['Done', 'grey'], cancelled: ['Cancelled', 'bad'] };
const CTABS = [{ id: 'overview', name: 'Overview', ico: '' }, { id: 'choir', name: 'Choir', ico: '' }, { id: 'rehearsals', name: 'Rehearsal schedule', ico: '' }, { id: 'repertoire', name: 'Music Repertoire', ico: '' }, { id: 'voice', name: 'Voice Profiling & Placements', ico: '' }, { id: 'tickets', name: 'Tickets', ico: '', show: () => can.seeMoney() }];
const CONCERT_TAB = {};

PAGES.concerts = () => {
  const show = VS.cshow || 'up';
  let cs = all('concerts');
  cs = show === 'up' ? cs.filter(c => c.status !== 'done' && c.status !== 'cancelled' && (!c.date || c.date >= today())).sort(by('date')) : cs.filter(c => !(c.status !== 'done' && c.status !== 'cancelled' && (!c.date || c.date >= today()))).sort(by('date', -1));
  return pageHead('Concerts', 'Choir, rehearsal schedule, music repertoire, voice profiling and placements', can.concert() ? addBtn('editConcert()', 'New concert') : '') +
    `<div class="seg"><button class="${show === 'up' ? 'on' : ''}" onclick="VS.cshow='up';render()">Coming up</button><button class="${show === 'past' ? 'on' : ''}" onclick="VS.cshow='past';render()">Past &amp; cancelled</button></div>` +
    (cs.length ? `<div class="grid">${cs.map(concertCard).join('')}</div>` : `<div class="card">${emptyBox('', show === 'up' ? 'No concerts planned yet.' : 'No past concerts.', can.concert() ? '<button class="btn" onclick="editConcert()">Plan a concert</button>' : '')}</div>`) +
    (can.concert() ? fab('editConcert()', 'Plan a concert') : '');
};
function concertCard(c) {
  const n = Object.keys(c.members || {}).length; const songs = all('songs').filter(s => s.concertId === c.id); const ready = songs.filter(s => ['Ready', 'Performed'].includes(s.status)).length;
  const reh = all('rehearsals').filter(r => r.concertId === c.id); const nextR = reh.filter(r => r.date >= today()).sort(by('date'))[0];
  const st = C_STATUS[c.status || 'planning'];
  return `<a class="card" href="${link('concert', c.id)}" style="color:inherit;display:block"><div class="bar">${tileIc('concert', 'blue')}<h2 class="sp" style="margin:0">${esc(c.name)}</h2><span class="chip ${st[1]}">${st[0]}</span></div>
  <div class="small mut">${c.date ? fmtDay(c.date, 1) : 'Date not set'}${c.time ? ' · ' + fmtTime(c.time) : ''}${c.venue ? ' · ' + esc(c.venue) : ''}</div>
  ${c.date && daysFrom(c.date) >= 0 ? `<div class="small" style="margin:.5rem 0;font-weight:650;color:var(--acct)">${daysFrom(c.date) === 0 ? 'Today' : daysFrom(c.date) + ' days to go'}</div>` : ''}
  <div class="bar small mut" style="margin:.4rem 0"><span>${n} singers</span><span>·</span><span>${ready}/${songs.length} songs ready</span><span>·</span><span>${reh.length} rehearsals</span></div>
  ${songs.length ? progBar(pct(ready, songs.length)) : ''}${nextR ? `<div class="tiny mut" style="margin-top:.4rem">Next rehearsal: ${fmtDay(nextR.date)} ${fmtTime(nextR.start)}</div>` : ''}</a>`;
}
function editConcert(id) {
  const c = id ? getDoc('concerts', id) : { status: 'planning' };
  const bd = sheet(id ? 'Edit concert' : 'Plan a concert', `<form id="cf"><div class="f2">${fld('Concert name', inp('name', c.name, 'required placeholder="e.g. Youth Easter Concert 2027"'))}${fld('Status', sel('status', Object.entries(C_STATUS).map(([k, v]) => [k, v[0]]), c.status))}
  ${fld('Date', inp('date', c.date, 'type="date"'))}${fld('Start time', inp('time', c.time, 'type="time"'))}${fld('Venue', inp('venue', c.venue))}${fld('Theme', inp('theme', c.theme))}
  ${fld('Conductor(s)', inp('conductors', c.conductors))}${fld('Accompanist(s)', inp('accompanists', c.accompanists))}${fld('Organiser / host', inp('host', c.host))}${fld('Guests expected', inp('guests', c.guests, 'type="number" data-num min="0"'))}</div>
  ${fld('Notes', txa('notes', c.notes))}<div class="bar end">${id ? '<button type="button" class="btn o" id="cdel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn o" onclick="closeSheet()">Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#cf', bd);
  const del = $('#cdel', f); if (del) del.onclick = async () => { if (!await ask(`Delete the concert <b>${esc(c.name)}</b>? Its rehearsals and songs are deleted too.`, 'Delete', 1)) return; all('rehearsals').filter(r => r.concertId === id).forEach(r => DB.remove('rehearsals', r.id)); all('songs').filter(s => s.concertId === id).forEach(s => DB.remove('songs', s.id)); DB.remove('concerts', id); closeSheet(); go('concerts'); };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); if (!d.name) return; if (id) DB.update('concerts', id, d); else { const nid = DB.add('concerts', { ...d, members: {} }); closeSheet(); go('concert', nid); return; } closeSheet(); toast('Saved'); };
}

PAGES.concert = ([id, tab, ...rest]) => {
  const c = getDoc('concerts', id);
  if (!c) return backLink('#/concerts', 'Concerts') + `<div class="card">${emptyBox('info', 'This concert was not found.')}</div>`;
  tab = tab || 'overview'; const st = C_STATUS[c.status || 'planning'];
  const head = `<div class="bar" style="margin:.2rem 0 .8rem"><div class="sp"><h1 style="margin:0">${esc(c.name)}</h1><div class="small mut">${c.date ? fmtDay(c.date, 1) : 'Date not set'}${c.time ? ' · ' + fmtTime(c.time) : ''}${c.venue ? ' · ' + esc(c.venue) : ''} · <span class="chip ${st[1]}">${st[0]}</span></div></div>${can.concert() && tab === 'overview' ? `<button class="btn g sm" onclick="editConcert('${id}')">${ic('edit', 16)}Edit</button>` : ''}</div>`;
  if (tab === 'overview') {
    const mem = Object.keys(c.members || {}); const songs = all('songs').filter(x => x.concertId === id); const reh = all('rehearsals').filter(r => r.concertId === id);
    const nextR = reh.filter(r => r.date >= today()).sort(by('date'))[0]; const tested = mem.filter(sid => (getDoc('singers', sid) || {}).voice).length;
    const T = all('tickets').filter(t => t.concertId === id && (t.status === 'sold' || t.status === 'used'));
    return backLink('#/concerts', 'Concerts') + head + menuRows([
      { href: link('concert', id, 'choir'), icon: 'choir', color: 'blue', title: 'Choir', sub: plural(mem.length, 'singer') },
      { href: link('concert', id, 'rehearsals'), icon: 'calendar', color: 'purple', title: 'Rehearsal schedule', sub: nextR ? `Next: ${fmtDay(nextR.date)} ${fmtTime(nextR.start)}` : plural(reh.length, 'rehearsal') },
      { href: link('concert', id, 'repertoire'), icon: 'music', color: 'pink', title: 'Music Repertoire', sub: `${songs.filter(x => ['Ready', 'Performed'].includes(x.status)).length} of ${songs.length} songs ready` },
      { href: link('concert', id, 'voice'), icon: 'mic', color: 'teal', title: 'Voice Profiling & Placements', sub: `${tested} of ${mem.length} voices tested` },
      { href: link('concert', id, 'auditions'), icon: 'award', color: 'purple', title: 'Auditions', sub: (() => { const A = all('auditions').filter(x => x.cid === id); return A.length ? `${A.filter(x => x.status === 'qualified').length} of ${A.length} qualified` : (getDoc('links', 'aud_' + id) || {}).on ? 'Open' : 'Not open yet'; })(), show: () => isLeader() },
      { href: link('concert', id, 'selection'), icon: 'check', color: 'green', title: 'Selection', sub: (() => { const P = Object.values(((c.selection || {}).picks) || {}); const t = sum(Object.values((c.selection || {}).targets || {}), x => +x || 0); return P.length ? `${P.length}${t ? ' of ' + t : ''} selected` : t ? t + ' singers needed' : 'Choose singers from the Areas'; })(), show: () => isLeader() },
      { href: link('concert', id, 'ready'), icon: 'music', color: 'teal', title: 'Song readiness', sub: (() => { const S = all('songs').filter(x => x.concertId === id); const n = mem.length * S.length; const ok = mem.reduce((t, sid) => t + S.filter(g => rdSt(id, sid, g.id) === 'ok').length, 0); return n ? `${Math.round(ok * 100 / n)}% of parts confirmed` : 'Who knows each song'; })() },
      { href: link('concert', id, 'seating'), icon: 'grid', color: 'blue', title: 'Seating chart', sub: c.seating ? 'Made · tap to view or change' : 'Place singers on the stage', show: () => isLeader() },
      { href: link('concert', id, 'tickets'), icon: 'ticket', color: 'orange', title: 'Tickets', sub: `${T.length} sold · ${money(sum(T, 'price'))}`, show: () => isLeader() },
    ]) + CONCERT_TAB.overview(c);
  }
  const t = CTABS.find(x => x.id === tab);
  if (rest.length) return (CONCERT_TAB[tab] || CONCERT_TAB.overview)(c, rest);   // one rehearsal or one song: the page has its own way back
  return backLink(link('concert', id), c.name) + `<h1 style="margin:.2rem 0 .8rem">${t ? t.name : ''}</h1>` + (CONCERT_TAB[tab] || CONCERT_TAB.overview)(c, rest);
};

CONCERT_TAB.overview = c => {
  const mem = Object.entries(c.members || {}); const songs = all('songs').filter(s => s.concertId === c.id);
  const reh = all('rehearsals').filter(r => r.concertId === c.id).sort(by('date'));
  const done = reh.filter(r => r.date < today()); const next = reh.filter(r => r.date >= today());
  const byPart = p => mem.filter(([sid, m]) => (m.part || partOf(getDoc('singers', sid))) === p).length;
  const avg = mem.length ? Math.round(sum(mem, ([sid]) => attendanceOf(sid, c.id).pct) / mem.length) : 0;
  const ready = songs.filter(s => ['Ready', 'Performed'].includes(s.status)).length;
  const dur = sum(songs, s => durSec(s.duration));
  return `<div class="grid k" style="margin-bottom:1rem"><div class="kpi c1"><b>${mem.length}</b><span>Singers</span></div>${['S', 'A', 'T', 'B'].map(p => `<div class="kpi"><b style="color:var(--tx)">${byPart(p)}</b><span>${PARTS[p]}</span></div>`).join('')}<div class="kpi c2"><b>${ready}/${songs.length}</b><span>Songs ready</span></div><div class="kpi c3"><b>${done.length ? avg + '%' : '–'}</b><span>Average attendance</span></div><div class="kpi c4"><b>${next.length}</b><span>Rehearsals left</span></div><div class="kpi"><b style="color:var(--tx)">${dur ? Math.round(dur / 60) + ' min' : '–'}</b><span>Programme length</span></div></div>
  <div class="grid"><div class="card"><h3>Details</h3><table class="t">${[['Theme', c.theme], ['Conductor(s)', c.conductors], ['Accompanist(s)', c.accompanists], ['Organiser', c.host], ['Guests expected', c.guests]].filter(x => x[1]).map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('') || '<tr><td class="mut">No details yet.</td></tr>'}</table>${c.notes ? `<p class="small" style="white-space:pre-wrap">${esc(c.notes)}</p>` : ''}</div>
  <div class="card"><div class="bar"><h3 class="sp">Next rehearsals</h3><a class="small" href="${link('concert', c.id, 'rehearsals')}">All</a></div>${next.slice(0, 4).map(rehRow).join('') || emptyBox('', 'None planned.')}</div>
  <div class="card"><div class="bar"><h3 class="sp">Songs</h3><a class="small" href="${link('concert', c.id, 'repertoire')}">All</a></div>${songs.sort(by('order')).slice(0, 8).map(s => `<div class="row"><div class="grow"><b>${esc(s.title)}</b><div class="tiny mut">${esc(s.composer || '')}</div></div>${songStatusChip(s.status)}</div>`).join('') || emptyBox('', 'No songs yet.')}</div></div>
  <div class="bar"><button class="btn g sm" onclick="shareConcert('${c.id}')">${ic('share', 16)}Share the details</button><button class="btn g sm" onclick="printPage()">${ic('print', 16)}Print</button></div>`;
};
function shareConcert(id) {
  const c = getDoc('concerts', id); const reh = all('rehearsals').filter(r => r.concertId === id && r.date >= today()).sort(by('date'));
  const t = `🎼 *${c.name}*\n📅 ${fmtDay(c.date, 1)}${c.time ? ' at ' + fmtTime(c.time) : ''}\n📍 ${c.venue || ''}${c.theme ? '\n✨ Theme: ' + c.theme : ''}${reh.length ? '\n\n🗓️ Rehearsals:\n' + reh.map(r => `• ${fmtDay(r.date, 1)} ${fmtTime(r.start)}${r.end ? '–' + fmtTime(r.end) : ''}${r.venue ? ', ' + r.venue : ''}${r.type === 'sectional' ? ' (sectional: ' + ((r.parts || []).map(p => PARTS[p]).join(', ') || 'all') + ')' : ''}`).join('\n') : ''}\n\n– ${SET().choirName}, ${SET().regionName}`;
  shareText(c.name, t);
}

/* ---------- Choir: who sings in this concert ---------- */
CONCERT_TAB.choir = c => {
  const mem = c.members || {}; const ids = Object.keys(mem);
  const q = VS.chq || ''; const fa = VS.chfa || '';
  const rows = ids.map(sid => ({ sid, s: getDoc('singers', sid) || { name: '(removed)', id: sid }, m: mem[sid] })).filter(x => match(q, x.s.name, x.s.congregation) && (!fa || x.s.areaId === fa));
  const byP = { S: [], A: [], T: [], B: [], '': [] };
  rows.forEach(x => { const p = x.m.part || partOf(x.s) || ''; (byP[p] || byP['']).push(x); });
  const areaCount = SET().areas.map(a => [a.name, ids.filter(sid => (getDoc('singers', sid) || {}).areaId === a.id).length]);
  const ST2 = { invited: ['Invited', 'warn'], confirmed: ['Confirmed', 'ok'], withdrawn: ['Withdrawn', 'bad'] };
  const edit = can.concert() || isArea();
  let h = `<div class="card"><div class="bar">${searchBox('chq', 'Search the choir…')}<select onchange="VS.chfa=this.value;render()" style="width:auto">${areaOpts('All areas').map(([v, t]) => `<option value="${v}"${v === fa ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
  ${edit ? `<button class="btn sm" onclick="addToChoir('${c.id}')">${ic('plus', 16)}Add singers</button>` : ''}<button class="btn g sm" onclick="exportChoir('${c.id}')">${ic('download', 16)}List</button><button class="btn g sm" onclick="shareChoir('${c.id}')">${ic('share', 16)}Share</button></div>
  <div class="small mut" style="margin-top:.4rem">${ids.length} singers · ${areaCount.map(([n, k]) => `${esc(n)}: ${k}`).join(' · ')}</div></div>`;
  if (!ids.length) return h + `<div class="card">${emptyBox('', 'No singers in this choir yet.', edit ? `<button class="btn" onclick="addToChoir('${c.id}')">Add singers</button>` : '')}</div>`;
  for (const p of ['S', 'A', 'T', 'B', '']) {
    const L = byP[p]; if (!L.length) continue;
    h += `<div class="card"><h3>${p ? PARTS[p] + 's' : 'Part not set'} <span class="chip ${p}">${L.length}</span></h3>${L.sort(by(x => x.s.name)).map(({ sid, s, m }) => { const a = attendanceOf(sid, c.id); const st = ST2[m.status || 'confirmed']; return `<div class="row">${avatar(s)}<div class="grow"><a href="${link('singer', sid)}" style="color:inherit;text-decoration:none"><b>${esc(s.name)}</b></a><div class="tiny mut">${esc(s.congregation || '')} · ${esc(areaName(s.areaId))}</div></div>${a.total ? `<span class="chip ${a.pct >= SET().minAttend ? 'ok' : 'warn'}">${a.pct}%</span>` : ''}<span class="chip ${st[1]}">${st[0]}</span>${edit && (can.concert() || s.areaId === myArea()) ? `<button class="btn o sm" onclick="choirMember('${c.id}','${sid}')">${ic('more', 18)}</button>` : ''}</div>`; }).join('')}</div>`;
  }
  return h;
};
function addToChoir(cid) {
  const c = getDoc('concerts', cid); const mem = c.members || {};
  let cands = activeSingers().filter(s => !mem[s.id]); if (!can.concert()) cands = cands.filter(s => s.areaId === myArea());
  const bd = sheet('Add singers to ' + c.name, `<div class="bar" style="margin-bottom:.5rem"><div class="search"><input id="ach" placeholder="Search…"></div><select id="acp" style="width:auto"><option value="">All parts</option>${Object.entries(PARTS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><select id="aca" style="width:auto">${areaOpts('All areas').map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></div>
  <div class="bar small" style="margin-bottom:.4rem"><label><input type="checkbox" id="acall"> Tick all shown</label><span class="sp"></span><span id="accnt" class="mut"></span></div><div id="aclist" style="max-height:50vh;overflow:auto"></div>
  <div class="bar end" style="margin-top:.8rem"><button class="btn o" onclick="closeSheet()">Cancel</button><button class="btn" id="acgo">Add ticked singers</button></div>`);
  const picked = new Set();
  const draw = () => { const q = $('#ach', bd).value, p = $('#acp', bd).value, a = $('#aca', bd).value; const L = cands.filter(s => match(q, s.name, s.congregation) && (!p || partOf(s) === p) && (!a || s.areaId === a)).sort(by('name'));
    $('#aclist', bd).innerHTML = L.map(s => `<label class="row" style="cursor:pointer"><input type="checkbox" value="${s.id}" ${picked.has(s.id) ? 'checked' : ''}>${avatar(s)}<div class="grow"><b>${esc(s.name)}</b><div class="tiny mut">${esc(areaName(s.areaId))} · ${esc(s.congregation || '')}</div></div>${partChip(partOf(s))}</label>`).join('') || emptyBox('', 'Everyone shown is already in the choir.');
    $$('#aclist input', bd).forEach(i => i.onchange = () => { i.checked ? picked.add(i.value) : picked.delete(i.value); $('#accnt', bd).textContent = picked.size + ' ticked'; }); bd._shown = L; };
  ['#ach', '#acp', '#aca'].forEach(s => $(s, bd).oninput = draw); draw();
  $('#acall', bd).onchange = e => { (bd._shown || []).forEach(s => e.target.checked ? picked.add(s.id) : picked.delete(s.id)); draw(); $('#accnt', bd).textContent = picked.size + ' ticked'; };
  $('#acgo', bd).onclick = () => { if (!picked.size) return toast('Tick some singers first.'); const patch = {}; picked.forEach(sid => patch['members.' + sid] = { part: partOf(getDoc('singers', sid)) || '', status: 'confirmed', added: today() }); DB.update('concerts', cid, patch); closeSheet(); toast(plural(picked.size, 'singer') + ' added'); };
}
function choirMember(cid, sid) {
  const c = getDoc('concerts', cid); const m = (c.members || {})[sid] || {}; const s = getDoc('singers', sid) || {};
  const bd = sheet(s.name || 'Singer', `<form id="cmf">${fld('Part in this concert', sel('part', [['', 'Same as profile'], ...Object.entries(PARTS)], m.part))}${fld('Status', sel('status', [['confirmed', 'Confirmed'], ['invited', 'Invited'], ['withdrawn', 'Withdrawn']], m.status || 'confirmed'))}${fld('Note', inp('note', m.note))}
  <div class="bar end"><button type="button" class="btn o" id="cmrm" style="margin-right:auto">Remove from choir</button><button class="btn">Save</button></div></form>`);
  const f = $('#cmf', bd);
  $('#cmrm', f).onclick = async () => { closeSheet(); if (await ask(`Remove ${esc(s.name)} from this choir?`, 'Remove', 1)) DB.update('concerts', cid, { ['members.' + sid]: DEL }); };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); DB.update('concerts', cid, { ['members.' + sid]: { ...m, ...d } }); closeSheet(); };
}
function exportChoir(cid) {
  const c = getDoc('concerts', cid); const rows = [['Name', 'Part', 'Status', 'Apostle Area', 'Congregation', 'Attendance %']];
  Object.entries(c.members || {}).map(([sid, m]) => [getDoc('singers', sid) || {}, m, sid]).sort((a, b) => (a[1].part || partOf(a[0])).localeCompare(b[1].part || partOf(b[0])) || (a[0].name || '').localeCompare(b[0].name || '')).forEach(([s, m, sid]) => { const a = attendanceOf(sid, cid); rows.push([s.name, PARTS[m.part || partOf(s)] || '', m.status || 'confirmed', areaName(s.areaId), s.congregation, a.total ? a.pct : '']); });
  download(`${c.name} – choir.csv`, csv(rows), 'text/csv');
}
function shareChoir(cid) {
  const c = getDoc('concerts', cid); const mem = c.members || {};
  const t = `👥 *${c.name}* – choir list\n` + ['S', 'A', 'T', 'B'].map(p => { const L = Object.entries(mem).filter(([sid, m]) => (m.part || partOf(getDoc('singers', sid))) === p && m.status !== 'withdrawn').map(([sid]) => singerName(sid)).sort(); return L.length ? `\n*${PARTS[p]}s (${L.length})*\n${L.map((n, i) => `${i + 1}. ${n}`).join('\n')}` : ''; }).join('\n');
  shareText(c.name + ' choir', t);
}
const durSec = d => { if (!d) return 0; const m = /^(\d+)(?::(\d+))?$/.exec(String(d).trim()); return m ? (m[2] != null ? +m[1] * 60 + +m[2] : +m[1] * 60) : 0; };

/* ===================== Rehearsal schedule: calendar, attendance register, reminders, sectionals ===================== */
CONCERT_TAB.rehearsals = (c, [rid]) => {
  if (rid) return rehearsalPage(c, rid);
  const reh = all('rehearsals').filter(r => r.concertId === c.id).sort(by(r => r.date + (r.start || '')));
  const mode = VS.rmode || 'list';
  const ym = VS.rym || (reh.find(r => r.date >= today()) || {}).date || today();
  let h = `<div class="card"><div class="bar"><div class="seg" style="margin:0;padding:0"><button class="${mode === 'list' ? 'on' : ''}" onclick="VS.rmode='list';render()">List</button><button class="${mode === 'cal' ? 'on' : ''}" onclick="VS.rmode='cal';render()">Calendar</button></div><span class="sp"></span>
  ${can.rehearsal() ? `<button class="btn sm" onclick="editRehearsal('${c.id}')">${ic('plus', 16)}Rehearsal</button>` : ''}<button class="btn g sm" onclick="shareConcert('${c.id}')">${ic('share', 16)}Share schedule</button><button class="btn g sm" onclick="icsConcert('${c.id}')">${ic('calendar', 16)}Add to my calendar</button>
  ${window.Notification && Notification.permission !== 'granted' ? `<button class="btn g sm" onclick="askNotify()">${ic('bell', 16)}Reminders</button>` : ''}</div></div>`;
  if (!reh.length) return h + `<div class="card">${emptyBox('', 'No rehearsals yet.', can.rehearsal() ? `<button class="btn" onclick="editRehearsal('${c.id}')">Plan a rehearsal</button>` : '')}</div>`;
  if (mode === 'cal') {
    const d0 = parseDay(ym.slice(0, 7) + '-01'); const y = d0.getFullYear(), m = d0.getMonth();
    const first = new Date(y, m, 1 - new Date(y, m, 1).getDay());
    const cells = []; for (let i = 0; i < 42; i++) { const d = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i); const iso = isoDay(d); const rs = reh.filter(r => r.date === iso);
      cells.push(`<div class="${d.getMonth() !== m ? 'o' : ''} ${iso === today() ? 'td' : ''}" onclick="${rs.length ? `go('concert','${c.id}','rehearsals','${rs[0].id}')` : can.rehearsal() ? `editRehearsal('${c.id}',null,'${iso}')` : ''}"><b>${d.getDate()}</b>${rs.map(r => `<i class="${r.type === 'sectional' ? 'sec' : ''}">${fmtTime(r.start)}</i>`).join('')}</div>`); if (i >= 34 && d.getMonth() !== m) break; }
    const prev = isoDay(new Date(y, m - 1, 1)), next = isoDay(new Date(y, m + 1, 1));
    h += `<div class="card"><div class="bar" style="margin-bottom:.5rem"><button class="btn o sm" onclick="VS.rym='${prev}';render()">‹</button><h3 class="sp c" style="margin:0">${MON[m]} ${y}</h3><button class="btn o sm" onclick="VS.rym='${next}';render()">›</button></div><div class="cal">${DOW.map(d => `<div class="h">${d}</div>`).join('')}${cells.join('')}</div><div class="tiny mut" style="margin-top:.4rem"><span class="chip">full rehearsal</span> <span class="chip" style="background:var(--teal);color:#fff">sectional</span></div></div>`;
    return h;
  }
  const up = reh.filter(r => r.date >= today()), past = reh.filter(r => r.date < today()).reverse();
  const row = r => { const n = Object.keys(r.attendance || {}).length; const pres = Object.values(r.attendance || {}).filter(v => v === 'P' || v === 'L').length; return `<a class="row tap" href="${link('concert', c.id, 'rehearsals', r.id)}" style="text-decoration:none;color:inherit"><div class="av" style="background:${r.type === 'sectional' ? 'var(--teal)' : 'var(--accs)'}">${parseDay(r.date).getDate()}</div><div class="grow"><b>${fmtDay(r.date, 1)} · ${fmtTime(r.start)}${r.end ? '–' + fmtTime(r.end) : ''}</b><div class="small mut">${r.type === 'sectional' ? 'Sectional: ' + ((r.parts || []).map(p => PARTS[p]).join(', ') || 'all parts') + (r.areaId ? ' · ' + esc(areaName(r.areaId)) : '') : 'Full rehearsal'}${r.venue ? ' · ' + esc(r.venue) : ''}</div>${r.focus ? `<div class="tiny">${esc(r.focus)}</div>` : ''}</div>${n ? `<span class="chip ok">${pres}/${n}</span>` : `<span class="chip">${relDay(r.date)}</span>`}</a>`; };
  h += `<div class="card"><h3>Coming up (${up.length})</h3>${up.map(row).join('') || '<p class="mut small">None.</p>'}</div>`;
  if (past.length) h += `<div class="card"><h3>Done (${past.length})</h3>${past.map(row).join('')}</div>`;
  return h;
};
function editRehearsal(cid, id, date) {
  const r = id ? getDoc('rehearsals', id) : { concertId: cid, date: date || today(), start: '14:00', end: '17:00', type: 'full', areaId: isRegional() ? '' : myArea() };
  if (!isRegional()) r.type = 'sectional';
  const songs = all('songs').filter(s => s.concertId === cid);
  const bd = sheet(id ? 'Edit rehearsal' : 'Plan a rehearsal', `<form id="rf"><div class="f2">${fld('Date', inp('date', r.date, 'type="date" required'))}${fld('Start', inp('start', r.start, 'type="time"'))}${fld('End', inp('end', r.end, 'type="time"'))}${fld('Venue', inp('venue', r.venue, 'list="dl-ven"') + `<datalist id="dl-ven">${uniq(all('rehearsals').map(x => x.venue).filter(Boolean)).map(v => `<option value="${esc(v)}">`).join('')}</datalist>`)}
  ${fld('Kind', sel('type', isRegional() ? [['full', 'Full rehearsal'], ['sectional', 'Sectional (some parts / one area)']] : [['sectional', 'Sectional']], r.type))}${fld('Apostle Area (sectional)', sel('areaId', areaOpts('All areas'), r.areaId, isRegional() ? '' : 'disabled'))}</div>
  <div class="fld"><span>Parts (sectional)</span><div class="bar">${Object.entries(PARTS).map(([k, v]) => `<label class="chip ${k}" style="padding:.35rem .7rem"><input type="checkbox" name="parts" data-multi value="${k}" ${(r.parts || []).includes(k) ? 'checked' : ''}> ${v}</label>`).join('')}</div></div>
  ${fld('Songs to work on', songs.length ? `<div class="bar">${songs.map(s => `<label class="chip" style="padding:.35rem .7rem"><input type="checkbox" name="songs" data-multi value="${s.id}" ${(r.songs || []).includes(s.id) ? 'checked' : ''}> ${esc(s.title)}</label>`).join('')}</div>` : '<span class="small mut">Add songs in Music Repertoire first.</span>')}
  ${fld('Focus / plan', txa('focus', r.focus, 'placeholder="Warm-ups 15 min, then…"'))}${fld('Who leads', inp('leader', r.leader))}
  ${!id ? fld('Repeat weekly', sel('repeat', [['0', 'No – just this one'], ...[2, 3, 4, 6, 8, 10, 12].map(n => [String(n), `${n} weeks in a row`])], '0')) : ''}
  <div class="bar end">${id ? '<button type="button" class="btn o" id="rdel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn o" onclick="closeSheet()">Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#rf', bd);
  const del = $('#rdel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this rehearsal and its register?', 'Delete', 1)) { DB.remove('rehearsals', id); go('concert', cid, 'rehearsals'); } };
  f.onsubmit = e => {
    e.preventDefault(); const d = formData(f); const rep = +(d.repeat || 0); delete d.repeat;
    if (!isRegional()) { d.type = 'sectional'; d.areaId = myArea(); }
    if (d.type === 'full') { d.parts = []; d.areaId = ''; }
    d.concertId = cid;
    if (id) DB.update('rehearsals', id, { ...d, ...ckWindow(d) });
    else { const n = Math.max(1, rep); const geo = (all('rehearsals').filter(x => x.geo && x.venue && x.venue === d.venue).sort(by('date', -1))[0] || {}).geo; for (let i = 0; i < n; i++) { const dt = parseDay(d.date); dt.setDate(dt.getDate() + 7 * i); const one = { ...d, date: isoDay(dt), attendance: {} }; if (geo) one.geo = geo; DB.add('rehearsals', { ...one, ...ckWindow(one) }); } toast(n > 1 ? `${n} rehearsals added` : 'Rehearsal added'); }
    closeSheet();
  };
}
/* who is expected at a rehearsal */
function expectedAt(r) {
  const c = getDoc('concerts', r.concertId); const mem = c ? c.members || {} : {};
  let ids = Object.keys(mem).filter(sid => mem[sid].status !== 'withdrawn');
  if (!c) ids = activeSingers().map(s => s.id);
  if (r.type === 'sectional') { ids = ids.filter(sid => { const s = getDoc('singers', sid) || {}; const p = (mem[sid] && mem[sid].part) || partOf(s); return (!r.parts || !r.parts.length || r.parts.includes(p)) && (!r.areaId || s.areaId === r.areaId); }); }
  Object.keys(r.attendance || {}).forEach(sid => { if (!ids.includes(sid)) ids.push(sid); });
  return ids;
}
function rehearsalPage(c, rid) {
  const r = getDoc('rehearsals', rid); if (!r) return `<div class="card">${emptyBox('', 'This rehearsal was not found.')}</div>`;
  const ids = expectedAt(r); const att = r.attendance || {}; const regOK = can.register(r);
  const q = VS.regq || ''; const fp = VS.regp || '';
  const L = { P: 'Present', L: 'Late', A: 'Absent', E: 'Excused' };
  const cnt = k => Object.values(att).filter(v => v === k).length;
  const mem = c.members || {};
  const people = ids.map(sid => ({ sid, s: getDoc('singers', sid) || { name: '(removed)' } })).filter(x => match(q, x.s.name) && (!fp || ((mem[x.sid] && mem[x.sid].part) || partOf(x.s)) === fp) && (isRegional() || !isArea() || x.s.areaId === myArea() || r.type !== 'full' || true)).sort(by(x => ((mem[x.sid] && mem[x.sid].part) || partOf(x.s) || 'Z') + x.s.name));
  const songs = (r.songs || []).map(id => getDoc('songs', id)).filter(Boolean);
  let h = backLink(link('concert', c.id, 'rehearsals'), 'Rehearsal schedule') + `<div class="card" style="margin-top:.5rem"><div class="bar"><div class="sp"><h2 style="margin:0">${r.type === 'sectional' ? 'Sectional' : 'Full rehearsal'}</h2><div class="small mut">${fmtDay(r.date, 1)} · ${fmtTime(r.start)}${r.end ? '–' + fmtTime(r.end) : ''}${r.venue ? ' · ' + esc(r.venue) : ''}</div>${r.type === 'sectional' ? `<div class="small">${(r.parts || []).map(p => PARTS[p]).join(', ') || 'All parts'}${r.areaId ? ' · ' + esc(areaName(r.areaId)) : ''}</div>` : ''}</div>${can.rehearsal(r) ? `<button class="btn g sm" onclick="editRehearsal('${c.id}','${r.id}')">${ic('edit', 16)}Edit</button>` : ''}</div>
  ${r.leader ? `<p class="small">Led by ${esc(r.leader)}</p>` : ''}${r.focus ? `<p class="small" style="white-space:pre-wrap">${esc(r.focus)}</p>` : ''}${songs.length ? `<div class="bar small">${songs.map(s => `<a class="chip" href="${link('concert', c.id, 'repertoire', s.id)}">${esc(s.title)}</a>`).join('')}</div>` : ''}
  <div class="bar" style="margin-top:.6rem"><button class="btn g sm" onclick="shareRehearsal('${r.id}')">${ic('share', 16)}Remind on WhatsApp</button><button class="btn g sm" onclick="icsOne('${r.id}')">${ic('calendar', 16)}Calendar</button></div></div>`;
  h += checkinCard(r);
  h += `<div class="grid k" style="margin-bottom:1rem"><div class="kpi c3"><b>${cnt('P') + cnt('L')}</b><span>Present (${cnt('L')} late)</span></div><div class="kpi"><b style="color:var(--bad)">${cnt('A')}</b><span>Absent</span></div><div class="kpi"><b>${cnt('E')}</b><span>Excused</span></div><div class="kpi"><b>${ids.length - Object.keys(att).length}</b><span>Not marked</span></div></div>`;
  h += `<div class="card"><div class="bar" style="margin-bottom:.4rem"><h3 class="sp" style="margin:0">Attendance register</h3>${regOK ? `<button class="btn o sm" onclick="markAll('${r.id}','P')">All present</button><button class="btn o sm" onclick="markAll('${r.id}','A')">Rest absent</button>` : ''}<button class="btn g sm" onclick="exportRegister('${r.id}')">${ic('download', 18)}</button></div>
  <div class="bar">${searchBox('regq', 'Find a name…')}<select onchange="VS.regp=this.value;render()" style="width:auto"><option value="">All parts</option>${Object.entries(PARTS).map(([k, v]) => `<option value="${k}"${k === fp ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
  ${people.length ? people.map(({ sid, s }) => `<div class="row">${avatar(s)}<div class="grow"><b>${esc(s.name)}</b><div class="tiny mut">${PARTS[(mem[sid] && mem[sid].part) || partOf(s)] || ''} · ${esc(areaName(s.areaId))}${(r.checkins || {})[sid] ? ` · checked in ${esc(hm(r.checkins[sid].at))}${r.checkins[sid].dist != null ? ', ' + r.checkins[sid].dist + ' m' : ''}` : ''}</div></div><div class="reg">${['P', 'L', 'A', 'E'].map(k => `<button title="${L[k]}" class="${k} ${att[sid] === k ? 'on' : ''}" ${regOK && (isRegional() || s.areaId === myArea()) ? `onclick="mark('${r.id}','${sid}','${k}')"` : 'disabled'}>${k}</button>`).join('')}</div></div>`).join('') : emptyBox('', 'Nobody is expected – add singers to the concert choir first.')}
  <p class="tiny mut">P present · L late · A absent · E excused. ${regOK ? 'Marks save at once, also without internet. Your location is noted with your marks.' : ''}</p>${leaderLocInfo(r)}</div>`;
  return h;
}
function mark(rid, sid, k) { leaderLocOnce(rid); const r = getDoc('rehearsals', rid); const cur = (r.attendance || {})[sid]; DB.update('rehearsals', rid, { ['attendance.' + sid]: cur === k ? DEL : k }); }
function markAll(rid, k) { leaderLocOnce(rid); const r = getDoc('rehearsals', rid); const att = r.attendance || {}; const patch = {}; expectedAt(r).forEach(sid => { const s = getDoc('singers', sid) || {}; if (!isRegional() && s.areaId !== myArea()) return; if (k === 'P' ? true : !att[sid]) patch['attendance.' + sid] = k; }); if (k === 'P') Object.keys(patch).forEach(x => { if (att[x.slice(11)]) delete patch[x]; }); if (Object.keys(patch).length) DB.update('rehearsals', rid, patch); }
function exportRegister(rid) { const r = getDoc('rehearsals', rid); const c = getDoc('concerts', r.concertId) || {}; const L = { P: 'Present', L: 'Late', A: 'Absent', E: 'Excused' }; const rows = [['Name', 'Part', 'Apostle Area', 'Mark']]; expectedAt(r).forEach(sid => { const s = getDoc('singers', sid) || {}; rows.push([s.name, PARTS[partOf(s)] || '', areaName(s.areaId), L[(r.attendance || {})[sid]] || '']); }); download(`Register ${r.date} ${c.name || ''}.csv`, csv(rows), 'text/csv'); }
function shareRehearsal(rid) { const r = getDoc('rehearsals', rid); const c = getDoc('concerts', r.concertId) || {}; const songs = (r.songs || []).map(id => (getDoc('songs', id) || {}).title).filter(Boolean);
  shareText('Rehearsal reminder', `⏰ *Rehearsal reminder*${c.name ? ' – ' + c.name : ''}\n📅 ${fmtDay(r.date, 1)} (${relDay(r.date)})\n🕑 ${fmtTime(r.start)}${r.end ? ' – ' + fmtTime(r.end) : ''}\n📍 ${r.venue || 'venue to be confirmed'}${r.type === 'sectional' ? '\n🔹 Sectional: ' + ((r.parts || []).map(p => PARTS[p] + 's').join(', ') || 'all parts') + (r.areaId ? ' (' + areaName(r.areaId) + ')' : '') : ''}${songs.length ? '\n🎵 ' + songs.join(', ') : ''}${r.focus ? '\n🎯 ' + r.focus : ''}\n\nPlease come on time. – ${SET().choirName}`); }
function icsEvent(r) { const c = getDoc('concerts', r.concertId) || {}; const d = r.date.replace(/-/g, ''); const t = x => (x || '00:00').replace(':', '') + '00'; return `BEGIN:VEVENT\r\nUID:${r.id}@mma\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z\r\nDTSTART:${d}T${t(r.start)}\r\nDTEND:${d}T${t(r.end || r.start)}\r\nSUMMARY:${(r.type === 'sectional' ? 'Sectional' : 'Rehearsal') + (c.name ? ' – ' + c.name : '')}\r\nLOCATION:${r.venue || ''}\r\nBEGIN:VALARM\r\nTRIGGER:-PT2H\r\nACTION:DISPLAY\r\nDESCRIPTION:Rehearsal\r\nEND:VALARM\r\nEND:VEVENT\r\n`; }
const icsWrap = ev => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//NAC MMA//EN\r\n${ev}END:VCALENDAR\r\n`;
function icsOne(rid) { download('rehearsal.ics', icsWrap(icsEvent(getDoc('rehearsals', rid))), 'text/calendar'); }
function icsConcert(cid) { const rs = all('rehearsals').filter(r => r.concertId === cid && r.date >= today()); if (!rs.length) return toast('No coming rehearsals.'); download('rehearsals.ics', icsWrap(rs.map(icsEvent).join('')), 'text/calendar'); toast('Open the file to add the rehearsals to your calendar'); }
async function askNotify() { try { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Reminders are on – you get a notice the day before.' : 'Reminders stay inside the app.'); render(); } catch (e) { toast('This phone does not allow notices.'); } }

/* ===================== Music Repertoire: songs, status, scores & practice files, NAC hymns, words ===================== */
const SONG_COL = { New: 'grey', Learning: 'warn', Polishing: '', Ready: 'ok', Performed: 'ok' };
const songStatusChip = st => `<span class="chip ${SONG_COL[st || 'New'] || ''}">${esc(st || 'New')}</span>`;
const HYMN_BOOKS = { NEH: 'New English Hymnal (NAC)', CHC: 'Church Hymnal Choir (CHC)', MCHC: 'Male Choir Hymn Collection' };
let HYMNS = null;
/* songs built into the app (scores and practice tracks sent to Kay Media GraphiX) – songs/library.json */
let SONGLIB = null;
async function loadLibrary() { if (SONGLIB) return SONGLIB; try { const r = await fetch('songs/library.json', { cache: 'no-cache' }); SONGLIB = (await r.json()).songs || []; } catch (e) { SONGLIB = []; } return SONGLIB; }
async function pickLibrary() {
  const L = await loadLibrary();
  if (!L.length) { sheet('Song library', emptyBox('music', 'No songs are built into the app yet. Send the scores and practice tracks (one folder per song) to Kay Media GraphiX and they come with the next update.')); return null; }
  return new Promise(res => { let done = false;
    const bd = sheet('Song library', `<div class="search" style="margin-bottom:.5rem"><input id="slq" placeholder="Search…" autofocus></div><div id="sll" style="max-height:60vh;overflow:auto"></div>`, { onClose: () => { if (!done) res(null); } });
    const draw = () => { const q = $('#slq', bd).value; const M = L.filter(x => match(q, x.title, x.composer, x.arranger, x.language)); $('#sll', bd).innerHTML = M.map(x => `<div class="row tap" data-id="${esc(x.id)}">${tileIc('music', 'blue')}<div class="grow"><b>${esc(x.title)}</b><div class="tiny mut">${esc([x.composer, x.arranger && 'arr. ' + x.arranger, x.voicing].filter(Boolean).join(' · '))} · ${plural((x.files || []).length, 'file')}</div></div></div>`).join('') || emptyBox('', 'Nothing found.');
      $$('#sll [data-id]', bd).forEach(r => r.onclick = () => { done = true; closeSheet(); res(L.find(x => x.id === r.dataset.id)); }); };
    $('#slq', bd).oninput = draw; draw(); });
}
const libFiles = x => (x.files || []).map(f => ({ name: f.name || f.path.split('/').pop(), label: f.label || f.name || f.path.split('/').pop().replace(/\.[^.]+$/, ''), part: f.part || '', type: f.type || (/\.pdf$/i.test(f.path) ? 'application/pdf' : /\.(mp3|m4a|ogg|wav)$/i.test(f.path) ? 'audio/mpeg' : /\.(mp4|webm)$/i.test(f.path) ? 'video/mp4' : ''), size: f.size || 0, url: 'songs/' + f.path, builtin: 1 }));
async function loadHymns() { if (HYMNS) return HYMNS; try { const r = await fetch('lit/hymns.json'); HYMNS = await r.json(); } catch (e) { toast('The hymn list needs internet the first time.'); HYMNS = {}; } return HYMNS; }

CONCERT_TAB.repertoire = (c, [sid]) => {
  if (sid) return songPage(c, sid);
  const songs = all('songs').filter(s => s.concertId === c.id).sort(by(s => (s.order || 999) + '|' + s.title));
  const ready = songs.filter(s => ['Ready', 'Performed'].includes(s.status)).length; const dur = sum(songs, s => durSec(s.duration));
  let h = `<div class="card"><div class="bar"><div class="sp"><b>${songs.length} songs</b> · ${ready} ready${dur ? ` · about ${Math.round(dur / 60)} minutes` : ''}</div>${can.song() ? `<button class="btn sm" onclick="editSong('${c.id}')">${ic('plus', 16)}Song</button><button class="btn g sm" onclick="copySongs('${c.id}')">${ic('clipboard', 16)}Copy from another concert</button>` : ''}<button class="btn g sm" onclick="printProgramme('${c.id}')">${ic('print', 16)}Programme</button></div>${songs.length ? `<div style="margin-top:.6rem">${progBar(pct(ready, songs.length))}</div>` : ''}</div>`;
  if (!songs.length) return h + `<div class="card">${emptyBox('', 'No songs yet.', can.song() ? `<button class="btn" onclick="editSong('${c.id}')">Add the first song</button>` : '')}</div>`;
  h += `<div class="card">${songs.map((s, i) => `<a class="row tap" href="${link('concert', c.id, 'repertoire', s.id)}" style="text-decoration:none;color:inherit"><div class="av" style="background:var(--accs);color:var(--acct)">${s.order || i + 1}</div><div class="grow"><b>${esc(s.title)}</b><div class="small mut">${esc([s.composer, s.arranger && 'arr. ' + s.arranger, s.language, s.key && 'Key ' + s.key, s.voicing].filter(Boolean).join(' · '))}</div><div class="tiny">${s.hymn ? '' + s.hymn.book + ' ' + s.hymn.n + ' ' : ''}${(s.files || []).length ? '' + s.files.length + ' ' : ''}${s.words ? 'words ' : ''}${s.duration ? '' + esc(s.duration) : ''}</div></div>${songStatusChip(s.status)}</a>`).join('')}</div>`;
  return h;
};
function editSong(cid, id) {
  const s = id ? getDoc('songs', id) : { concertId: cid, status: 'New', voicing: 'SATB', order: all('songs').filter(x => x.concertId === cid).length + 1 };
  const bd = sheet(id ? 'Edit song' : 'Add a song', `<form id="sgf"><div class="bar" style="margin-bottom:.6rem"><button type="button" class="btn g sm" id="sglib">${ic('music', 16)}From the song library</button><button type="button" class="btn g sm" id="sghym">Pick an NAC hymn</button><span class="small mut" id="sghymt">${s.hymn ? esc(s.hymn.book + ' ' + s.hymn.n) : ''}</span></div>
  <div class="f2">${fld('Title', inp('title', s.title, 'required'))}${fld('Status', sel('status', SET().songStatus, s.status))}${fld('Composer / words', inp('composer', s.composer))}${fld('Arranger', inp('arranger', s.arranger))}
  ${fld('Language', inp('language', s.language, 'list="dl-lang"') + '<datalist id="dl-lang"><option value="English"><option value="Bemba"><option value="Nyanja"><option value="Tonga"><option value="Lozi"><option value="Afrikaans"><option value="German"></datalist>')}${fld('Key', inp('key', s.key, 'placeholder="e.g. G major"'))}${fld('Voicing', inp('voicing', s.voicing, 'placeholder="SATB, SSA, TTBB…"'))}${fld('Length (min:sec)', inp('duration', s.duration, 'placeholder="3:30"'))}
  ${fld('Order in the programme', inp('order', s.order, 'type="number" data-num min="1"'))}${fld('Conductor', inp('conductor', s.conductor))}${fld('Soloist(s)', inp('soloists', s.soloists))}${fld('Accompaniment', inp('accomp', s.accomp, 'placeholder="Piano, organ, a cappella…"'))}</div>
  ${fld('Words', txa('words', s.words, 'style="min-height:9rem"'))}${fld('Notes for the choir', txa('notes', s.notes))}
  <div class="bar end">${id ? '<button type="button" class="btn o" id="sgdel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn o" onclick="closeSheet()">Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#sgf', bd); let hymn = s.hymn || null;
  let lib = null;
  $('#sglib', f).onclick = async () => { const x = await pickLibrary(); if (!x) return; lib = x; $('#sghymt', f).textContent = 'Library: ' + x.title + ' (' + plural((x.files || []).length, 'file') + ')'; const set = (n, v) => { const el = f.querySelector(`[name=${n}]`); if (el && !el.value && v) el.value = v; }; ['title', 'composer', 'arranger', 'language', 'key', 'voicing', 'duration', 'words'].forEach(k => set(k, x[k])); };
  $('#sghym', f).onclick = async () => { const h = await pickHymn(); if (!h) return; hymn = { book: h.book, n: h.n }; $('#sghymt', f).textContent = h.book + ' ' + h.n; const set = (n, v) => { const el = f.querySelector(`[name=${n}]`); if (el && !el.value && v) el.value = v; }; set('title', h.t); set('composer', [h.w, h.m].filter(Boolean).join(' / ')); set('language', h.lang || 'English'); set('words', (h.v || []).map((v, i) => `${i + 1}. ${v}`).join('\n\n')); };
  const del = $('#sgdel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask(`Delete <b>${esc(s.title)}</b>?`, 'Delete', 1)) { DB.remove('songs', id); go('concert', cid, 'repertoire'); } };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); d.hymn = hymn; d.concertId = cid; if (lib) { d.libId = lib.id; const old = id ? (getDoc('songs', id).files || []).filter(x => !x.builtin) : []; d.files = [...old, ...libFiles(lib)]; } if (id) DB.update('songs', id, d); else DB.add('songs', { files: [], links: [], ...d }); closeSheet(); toast('Saved'); };
}
async function pickHymn() {
  const H = await loadHymns(); const books = Object.keys(H); if (!books.length) return null;
  return new Promise(res => {
    let done = false;
    const bd = sheet('Pick an NAC hymn', `<div class="bar" style="margin-bottom:.5rem"><select id="phb" style="width:auto">${books.map(b => `<option value="${b}">${esc(HYMN_BOOKS[b] || b)}</option>`).join('')}</select><div class="search"><input id="phq" placeholder="Number or words…" autofocus></div></div><div id="phl" style="max-height:60vh;overflow:auto"></div>`, { onClose: () => { if (!done) res(null); } });
    const draw = () => { const b = $('#phb', bd).value, q = $('#phq', bd).value.trim().toLowerCase(); const L = (H[b] || []).filter(h => !q || String(h.n) === q || (h.t || '').toLowerCase().includes(q) || (q.length > 3 && (h.v || []).join(' ').toLowerCase().includes(q))).slice(0, 80);
      $('#phl', bd).innerHTML = L.map(h => `<div class="row tap" data-n="${h.n}"><div class="av" style="background:var(--accs);color:var(--acct)">${h.n}</div><div class="grow"><b>${esc(h.t)}</b><div class="tiny mut">${esc(((h.v || [])[0] || '').slice(0, 90))}…</div></div></div>`).join('') || emptyBox('', 'No hymn found.');
      $$('#phl [data-n]', bd).forEach(r => r.onclick = () => { done = true; const h = H[b].find(x => String(x.n) === r.dataset.n); closeSheet(); res({ ...h, book: b }); }); };
    $('#phb', bd).onchange = draw; $('#phq', bd).oninput = draw; draw();
  });
}
function songPage(c, id) {
  const s = getDoc('songs', id); if (!s) return `<div class="card">${emptyBox('', 'Song not found.')}</div>`;
  const edit = can.song();
  let h = backLink(link('concert', c.id, 'repertoire'), 'Music Repertoire') + `<div class="card" style="margin-top:.5rem"><div class="bar"><div class="sp"><h2 style="margin:0">${esc(s.title)}</h2><div class="small mut">${esc([s.composer, s.arranger && 'arr. ' + s.arranger].filter(Boolean).join(' · '))}</div></div>${songStatusChip(s.status)}${edit ? `<button class="btn g sm" onclick="editSong('${c.id}','${s.id}')">${ic('edit', 18)}</button>` : ''}</div>
  <table class="t" style="margin-top:.5rem">${[['Language', s.language], ['Key', s.key], ['Voicing', s.voicing], ['Length', s.duration], ['Order', s.order], ['Conductor', s.conductor], ['Soloist(s)', s.soloists], ['Accompaniment', s.accomp], ['NAC hymn', s.hymn && (HYMN_BOOKS[s.hymn.book] || s.hymn.book) + ' no. ' + s.hymn.n]].filter(x => x[1]).map(([k, v]) => `<tr><th style="width:35%">${k}</th><td>${esc(v)}</td></tr>`).join('')}</table>
  ${edit ? `<div class="bar" style="margin-top:.6rem"><span class="small mut">Status:</span>${SET().songStatus.map(st => `<button class="btn ${s.status === st ? '' : 'o'} sm" onclick="DB.update('songs','${s.id}',{status:'${st}'})">${st}</button>`).join('')}</div>` : ''}
  ${s.hymn ? `<p class="small">Practise this hymn with moving scores and parts in the <a href="${HUB_URL}" target="_blank" rel="noopener">NAC Music Hub</a> or the free <a href="${REH_URL}" target="_blank" rel="noopener">NAC Choir Rehearsal</a> app (${esc(s.hymn.book)} ${s.hymn.n}).</p>` : ''}</div>`;
  h += `<div class="card"><div class="bar"><h3 class="sp" style="margin:0">Scores &amp; practice files</h3>${edit ? `<button class="btn sm" onclick="addSongFiles('${s.id}')">${ic('upload', 16)}Add a file</button><button class="btn g sm" onclick="addSongLink('${s.id}')">${ic('link', 16)}Link</button>` : ''}</div>
  ${(s.files || []).length || (s.links || []).length ? (s.files || []).map((f, i) => `<div class="row"><div class="av" style="background:var(--accs);color:var(--acct)">${fileIco(f)}</div><div class="grow"><b>${esc(f.label || f.name)}</b><div class="tiny mut">${esc(f.part ? PARTS[f.part] || f.part : 'All parts')} · ${f.builtin ? 'built into the app' : Math.round((f.size || 0) / 1024) + ' KB'}${f.pending ? ' · waiting to be saved' : ''}</div></div>${/audio/.test(f.type) ? `<button class="btn g sm" onclick="playSongFile('${s.id}',${i})">${ic('play', 16)}Play</button>` : ''}<button class="btn g sm" onclick="openSongFile('${s.id}',${i})">Open</button>${edit ? `<button class="btn o sm" onclick="rmSongFile('${s.id}',${i})">${ic('x', 18)}</button>` : ''}</div>`).join('') + (s.links || []).map((l, i) => `<div class="row"><div class="av" style="background:var(--accs);color:var(--acct)">${ic('link', 18)}</div><div class="grow"><b>${esc(l.label || l.url)}</b><div class="tiny mut">${esc(l.part ? PARTS[l.part] : 'All parts')}</div></div><a class="btn g sm" href="${esc(l.url)}" target="_blank" rel="noopener">Open</a>${edit ? `<button class="btn o sm" onclick="rmSongLink('${s.id}',${i})">${ic('x', 18)}</button>` : ''}</div>`).join('') : `<p class="small mut">No files yet. Files up to ${SET().maxUploadMB || 5} MB (PDF scores, small tracks) are kept in the app. Add bigger practice tracks and videos as links (Google Drive, YouTube) – or send them to Kay Media GraphiX to build into the app's song library.</p>`}</div>`;
  if (s.words) h += `<div class="card"><div class="bar"><h3 class="sp" style="margin:0">📝 Words</h3><button class="btn g sm" onclick="shareText(${esc(JSON.stringify(s.title))}, getDoc('songs','${s.id}').words)">📤</button></div><div style="white-space:pre-wrap;font-size:1.05rem;line-height:1.6;margin-top:.5rem">${esc(s.words)}</div></div>`;
  if (s.notes) h += `<div class="card"><h3>Notes</h3><div style="white-space:pre-wrap">${esc(s.notes)}</div></div>`;
  const reh = all('rehearsals').filter(r => (r.songs || []).includes(s.id)).sort(by('date'));
  if (reh.length) h += `<div class="card"><h3>Rehearsed on</h3>${reh.map(rehRow).join('')}</div>`;
  return h;
}
const fileIco = f => /pdf/.test(f.type) ? '' : /audio/.test(f.type) ? '' : /video/.test(f.type) ? '' : /image/.test(f.type) ? '' : '';
async function addSongFiles(sid) {
  const files = await pickFiles('.pdf,audio/*,video/*,image/*,.mid,.midi,.musicxml,.mxl', true); if (!files.length) return;
  const bd = sheet('Upload ' + plural(files.length, 'file'), `<form id="uf">${files.map((f, i) => `<div class="card" style="padding:.7rem"><b class="small">${esc(f.name)}</b><div class="f2">${fld('Label', inp('l' + i, f.name.replace(/\.[^.]+$/, '')))}${fld('For', sel('p' + i, [['', 'All parts'], ...Object.entries(PARTS)], (/sop/i.test(f.name) ? 'S' : /alt/i.test(f.name) ? 'A' : /ten/i.test(f.name) ? 'T' : /bas/i.test(f.name) ? 'B' : '')))}</div></div>`).join('')}<div class="bar end"><button class="btn">Upload</button></div></form>`);
  $('#uf', bd).onsubmit = async e => { e.preventDefault(); const d = formData($('#uf', bd)); closeSheet(); toast('Uploading…');
    const s = getDoc('songs', sid); const list = [...(s.files || [])];
    for (let i = 0; i < files.length; i++) { const m = await UPQ.add(files[i], 'songs/' + sid, { col: 'songs', id: sid, field: 'files' }); if (m) list.push({ ...m, label: d['l' + i], part: d['p' + i] }); }
    DB.update('songs', sid, { files: list }); toast(ST.mode === 'local' ? 'Saved on this device' : navigator.onLine ? 'Saving – it shows for everyone when done' : 'Saved – it goes online when there is internet'); };
}
function openSongFile(sid, i) { const f = (getDoc('songs', sid).files || [])[i]; if (f) openFile(f); }
async function playSongFile(sid, i) { const f = (getDoc('songs', sid).files || [])[i]; if (!f) return; const u = await fileURL(f); if (!u) return toast('This file is not on this device yet.'); const bd = sheet(f.label || f.name, `<audio controls autoplay style="width:100%" src="${esc(u)}"></audio><p class="tiny mut">${esc(PARTS[f.part] || 'All parts')}</p>`, { onClose: () => { const a = $('audio', bd); if (a) a.pause(); } }); }
async function rmSongFile(sid, i) { const s = getDoc('songs', sid); const f = s.files[i]; if (!await ask(`Remove <b>${esc(f.label || f.name)}</b>?`, 'Remove', 1)) return; const L = s.files.filter((_, k) => k !== i); DB.update('songs', sid, { files: L }); removeFile(f); }
function addSongLink(sid) {
  const bd = sheet('Add a link', `<form id="lf">${fld('Web address (YouTube, Google Drive…)', inp('url', '', 'type="url" required placeholder="https://"'))}${fld('Label', inp('label', ''))}${fld('For', sel('part', [['', 'All parts'], ...Object.entries(PARTS)], ''))}<div class="bar end"><button class="btn">Add</button></div></form>`);
  $('#lf', bd).onsubmit = e => { e.preventDefault(); const d = formData($('#lf', bd)); if (!/^https?:\/\//.test(d.url)) return toast('The address must start with https://'); const s = getDoc('songs', sid); DB.update('songs', sid, { links: [...(s.links || []), d] }); closeSheet(); };
}
function rmSongLink(sid, i) { const s = getDoc('songs', sid); DB.update('songs', sid, { links: (s.links || []).filter((_, k) => k !== i) }); }
function copySongs(cid) {
  const others = all('concerts').filter(c => c.id !== cid && all('songs').some(s => s.concertId === c.id)).sort(by('date', -1));
  if (!others.length) return toast('No other concert has songs yet.');
  const bd = sheet('Copy songs', `<form id="csf">${fld('From concert', sel('from', others.map(c => [c.id, c.name + ' (' + fmtDay(c.date) + ')'])))}<p class="small mut">The songs are copied with their files, links and words. Status starts at “Learning”.</p><div class="bar end"><button class="btn">Copy</button></div></form>`);
  $('#csf', bd).onsubmit = e => { e.preventDefault(); const from = formData($('#csf', bd)).from; const L = all('songs').filter(s => s.concertId === from); L.forEach(s => { const { id, createdAt, createdBy, updatedAt, updatedBy, ...rest } = s; DB.add('songs', { ...rest, concertId: cid, status: 'Learning' }); }); closeSheet(); toast(plural(L.length, 'song') + ' copied'); };
}
function printProgramme(cid) {
  const c = getDoc('concerts', cid); const songs = all('songs').filter(s => s.concertId === cid).sort(by(s => s.order || 999));
  printDoc(c.name + ' – programme', `body{font-family:Georgia,serif;max-width:40rem;margin:2rem auto;padding:0 1rem;color:#222}h1{text-align:center;margin-bottom:.2rem}.s{text-align:center;color:#555}ol{line-height:1.9;font-size:1.1rem}small{color:#666}`, `<h1>${esc(c.name)}</h1><p class="s">${esc(SET().choirName)} · ${esc(SET().regionName)} region<br>${fmtDay(c.date, 1)}${c.time ? ' · ' + fmtTime(c.time) : ''}${c.venue ? ' · ' + esc(c.venue) : ''}</p>${c.theme ? `<p class="s"><i>${esc(c.theme)}</i></p>` : ''}<ol>${songs.map(s => `<li><b>${esc(s.title)}</b>${s.composer ? ` <small>– ${esc(s.composer)}</small>` : ''}${s.soloists ? `<br><small>Soloist: ${esc(s.soloists)}</small>` : ''}</li>`).join('')}</ol>${c.conductors ? `<p class="s">Conductor(s): ${esc(c.conductors)}${c.accompanists ? '<br>Accompanist(s): ' + esc(c.accompanists) : ''}</p>` : ''}`);
}

/* ===================== Voice Profiling (singers test their own range) and Placements (seating) ===================== */
const NOTE_N = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const noteName = m => m == null || isNaN(m) ? '' : NOTE_N[((Math.round(m) % 12) + 12) % 12] + (Math.floor(Math.round(m) / 12) - 1);
const hz2midi = f => 69 + 12 * Math.log2(f / 440);
const midi2hz = m => 440 * Math.pow(2, (m - 69) / 12);
/* typical comfortable ranges (MIDI numbers) used for the suggestion */
const RANGES = { S: [60, 81], A: [55, 74], T: [48, 69], B: [40, 64] };
function suggestPart(low, high, gender) {
  if (low == null || high == null) return '';
  const fit = p => { const [a, b] = RANGES[p]; const cover = Math.max(0, Math.min(high, b) - Math.max(low, a)); return cover / (b - a) - Math.abs((low + high) / 2 - (a + b) / 2) / 24; };
  const cand = gender === 'F' ? ['S', 'A'] : gender === 'M' ? ['T', 'B'] : ['S', 'A', 'T', 'B'];
  return cand.sort((x, y) => fit(y) - fit(x))[0];
}
function voiceSummary(s) {
  const v = s.voice; const mine = can.mySinger(s);
  let h = `<div class="card"><h3>Voice profile</h3>`;
  if (!v) h += `<p class="mut">Not tested yet.</p>`;
  else h += `<div class="grid k"><div class="kpi c1"><b>${noteName(v.low)}–${noteName(v.high)}</b><span>Full range</span></div>${v.comfLow != null ? `<div class="kpi"><b>${noteName(v.comfLow)}–${noteName(v.comfHigh)}</b><span>Comfortable range</span></div>` : ''}<div class="kpi c3"><b>${PARTS[v.suggest] || '–'}</b><span>Suggested part</span></div><div class="kpi c4"><b>${PARTS[s.part] || '–'}</b><span>Confirmed part</span></div></div>
    ${rangeBar(v.low, v.high, v.comfLow, v.comfHigh)}<p class="small mut">${v.method === 'piano' ? 'Piano test' : v.method === 'leader' ? 'Entered by a leader' : 'Tested'} ${fmtDay((v.at || '').slice(0, 10))}${v.by && v.by !== ME().id ? ' with a leader' : ''}${v.quality ? ' · voice quality: ' + esc(v.quality) : ''}${s.partBy ? ' · part confirmed by a leader' : ''}</p>${v.note ? `<p class="small">${esc(v.note)}</p>` : ''}`;
  h += `<div class="bar">${mine || can.singer(s) ? `<a class="btn pink sm" href="${link('voicetest', s.id)}">${ic('mic', 16)}${v ? 'Test again' : 'Test the voice'}</a>` : ''}${can.singer(s) ? `<button class="btn sm" onclick="confirmPart('${s.id}')">${ic('check', 16)}Confirm the part</button>` : ''}</div></div>`;
  return h;
}
function rangeBar(low, high, cl, ch) {
  const lo = 36, hi = 86, w = x => ((x - lo) / (hi - lo)) * 100;
  return `<div style="position:relative;height:3.2rem;margin:.8rem 0;border-radius:10px;background:var(--sf2);overflow:hidden">${Object.entries(RANGES).map(([p, [a, b]], i) => `<div title="${PARTS[p]}" style="position:absolute;left:${w(a)}%;width:${w(b) - w(a)}%;top:${i * .7 + .15}rem;height:.5rem;border-radius:4px;opacity:.35" class="seat ${p}"></div>`).join('')}${low != null ? `<div title="full range" style="position:absolute;left:${w(low)}%;width:${Math.max(1, w(high) - w(low))}%;bottom:.2rem;height:.6rem;border-radius:4px;background:var(--accs)"></div>` : ''}${cl != null ? `<div title="comfortable range" style="position:absolute;left:${w(cl)}%;width:${Math.max(1, w(ch) - w(cl))}%;bottom:.2rem;height:.6rem;border-radius:4px;background:var(--acc)"></div>` : low != null ? `<div style="position:absolute;left:${w(low)}%;width:${Math.max(1, w(high) - w(low))}%;bottom:.2rem;height:.6rem;border-radius:4px;background:var(--acc)"></div>` : ''}<div class="tiny mut" style="position:absolute;left:.3rem;bottom:.9rem">C2</div><div class="tiny mut" style="position:absolute;right:.3rem;bottom:.9rem">D6</div></div>`;
}
function confirmPart(sid) {
  const s = getDoc('singers', sid); const v = s.voice || {};
  const bd = sheet('Confirm the part – ' + s.name, `<form id="cpf">${v.low != null ? `<p class="small">Range ${noteName(v.low)} – ${noteName(v.high)} · suggested: <b>${PARTS[v.suggest] || '–'}</b></p>` : ''}<div class="bar" style="margin-bottom:.8rem">${Object.entries(PARTS).map(([k, n]) => `<label class="chip ${k}" style="padding:.5rem .9rem;font-size:.9rem"><input type="radio" name="part" value="${k}" ${(s.part || v.suggest) === k ? 'checked' : ''}> ${n}</label>`).join('')}</div>
  <div class="f2">${fld('Lowest note (if you tested at a piano)', sel('low', [['', '—'], ...Array.from({ length: 41 }, (_, i) => [String(36 + i), noteName(36 + i)])], v.low != null ? String(v.low) : ''))}${fld('Highest note', sel('high', [['', '—'], ...Array.from({ length: 41 }, (_, i) => [String(50 + i), noteName(50 + i)])], v.high != null ? String(v.high) : ''))}</div>
  ${fld('Voice quality (optional)', sel('quality', ['', 'Light', 'Lyric', 'Warm', 'Rich / dark', 'Powerful', 'Needs training'], v.quality))}${fld('Note', inp('note', v.note))}<div class="bar end"><button class="btn">Confirm</button></div></form>`);
  $('#cpf', bd).onsubmit = e => { e.preventDefault(); const d = formData($('#cpf', bd)); if (!d.part) return toast('Choose a part.'); const patch = { part: d.part, partBy: ME().id, partAt: nowISO(), 'voice.quality': d.quality, 'voice.note': d.note };
    if (d.low && d.high && (+d.low !== v.low || +d.high !== v.high)) Object.assign(patch, { 'voice.low': +d.low, 'voice.high': +d.high, 'voice.comfLow': DEL, 'voice.comfHigh': DEL, 'voice.suggest': suggestPart(+d.low, +d.high, s.gender), 'voice.method': 'leader', 'voice.at': nowISO(), 'voice.by': ME().id });
    DB.update('singers', sid, patch); closeSheet(); toast('Part confirmed: ' + PARTS[d.part]); };
}

/* ---------- the voice test: the piano plays a short pattern, the singer sings it back, one step higher each time ----------
   Call and answer (not singing along), so the microphone hears only the singer. Going up from the middle note until the top
   note is missed twice (or "That's my limit"), then down from the middle note the same way. */
const VT = { step: 'intro', stream: null, raf: 0, run: 0 };
const VT_UP = [0, 2, 4, 2, 0], VT_DOWN = [0, -1, -3, -1, 0], VT_SOLFA_UP = ['do', 're', 'mi', 're', 'do'], VT_SOLFA_DOWN = ['do', 'ti', 'la', 'ti', 'do'];
const VT_BEAT = .52;                       // seconds per note
const VT_LIMIT = { F: [48, 86], M: [34, 74], '': [34, 86] };
const vtStart0 = g => g === 'M' ? 48 : 60;  // C3 for men, C4 for ladies
PAGES.voicetest = ([sid]) => {
  const me = mySinger(); const s = sid ? getDoc('singers', sid) : me;
  if (!s) return `<div class="card">${emptyBox('mic', isLeader() ? 'Open a singer’s page and tap “Test the voice”.' : 'Your account is not linked to a singer profile yet. Ask your leader.')}</div>`;
  if (!(can.mySinger(s) || can.singer(s))) return `<div class="card">${emptyBox('lock', 'You may only test your own voice.')}</div>`;
  if (VT.sid !== s.id) { VT.sid = s.id; VT.step = 'intro'; VT.gender = s.gender || ''; }
  const back = backLink(can.mySinger(s) ? '#/home' : link('singer', s.id, 'voice'), 'Back');
  return back + `<div class="hero" style="margin-top:.4rem"><div class="kick">Voice profiling</div><h1>Voice test</h1><div class="small mut">${esc(s.name)} · about 3 minutes · a quiet room</div></div>` + vtBody('save');
};
/* the test itself – also used inside the public audition form (mode 'aud') */
function vtBody(mode) {
  let h = '';
  if (VT.step === 'intro') h += `<div class="card"><h3>How it works</h3><ol class="small" style="padding-left:1.2rem;margin:.3rem 0 .8rem;line-height:1.6"><li>The piano plays five notes: <b>do re mi re do</b>.</li><li>When it stops, <b>sing the same five notes back</b> on “ah”.</li><li>If you were in tune, the piano starts one step higher. Keep going until it gets too high – it stops by itself, or tap <b>That’s my limit</b>.</li><li>Then it does the same going <b>down</b> from the middle.</li></ol>
    <div class="note">${ic('headphones', 18)}<span>Earphones make the test more exact. Without them, hold the phone about an arm’s length away. Never force or shout – sing gently.</span></div>
    ${fld('I am', sel('vtg', [['', 'Choose…'], ['F', 'Female'], ['M', 'Male']], VT.gender, 'id="vtg" onchange="VT.gender=this.value"'))}
    <div class="bar"><button class="btn g" onclick="vtHear()">${ic('volume', 16)}Hear the pattern</button><span class="sp"></span><button class="btn" onclick="vtBegin()">${ic('play', 16)}Start the test</button></div></div>`;
  if (VT.step === 'run') h += `<div class="card"><div class="bar"><b class="sp" id="vtphase">Going up</b><span class="chip" id="vtkey"></span></div>
    <div id="vtstatus" style="font-size:1.25rem;font-weight:700;margin:.6rem 0 .2rem">Get ready…</div><div class="small mut" id="vthint">Listen to the piano first.</div>
    <div id="vtdots" class="bar" style="margin:.8rem 0;gap:.4rem"></div>
    <div class="meter" id="vtm"><canvas id="vtc" style="width:100%;height:100%"></canvas><div style="position:absolute;right:.7rem;top:.5rem;text-align:right"><b style="font-size:1.6rem" id="vtnote">–</b><div class="tiny mut">what I hear</div></div></div>
    <div class="bar" style="margin-top:.8rem"><button class="btn g" id="vtlimit" onclick="vtLimit()">That’s my limit</button><span class="sp"></span><button class="btn o" onclick="vtAbort()">Stop the test</button></div>
    <div id="vtlog" class="bar" style="margin-top:.8rem;gap:.3rem"></div></div>`;
  if (VT.step === 'result') {
    const R = VT.res;
    if (!R || R.high == null || R.low == null) h += `<div class="card">${emptyBox('mic', 'I could not hear enough singing to find your range. Try again in a quieter place, a little louder, or closer to the phone.', `<button class="btn" onclick="VT.step='intro';render()">Try again</button>`)}</div>`;
    else h += `<div class="card"><h3>Your result</h3><div class="grid k"><div class="kpi c1"><b>${PARTS[R.suggest] || '–'}</b><span>Suggested part</span></div><div class="kpi"><b>${noteName(R.comfLow)}–${noteName(R.comfHigh)}</b><span>Comfortable range</span></div><div class="kpi"><b>${noteName(R.low)}–${noteName(R.high)}</b><span>Full range</span></div><div class="kpi"><b>${Math.round(R.high - R.low)}</b><span>semitones</span></div></div>${rangeBar(R.low, R.high, R.comfLow, R.comfHigh)}
      <p class="small">${R.high - R.low < 10 ? 'Your range is still small – that is normal and it grows with practice and warm-ups. ' : ''}${mode !== 'save' ? 'The leaders see this result and confirm your part.' : 'A leader will listen to you and confirm your part.'}</p>
      <div class="bar"><button class="btn g" onclick="VT.step='intro';render()">Test again</button><span class="sp"></span>${mode === 'aud' ? `<button class="btn" onclick="audUseVoice()">Use this result</button>` : mode === 'prof' ? `<button class="btn" onclick="audSaveProfile()">Save my profile</button>` : `<button class="btn" onclick="vtSave()">Save the result</button>`}</div></div>`;
  }
  return h;
}
AFTER.push(r => { if (r.page !== 'voicetest' || VT.step !== 'run') { vtStopMic(); VT.run++; } });
function vtHear() { if (!VT.gender) return toast('Choose female or male first.'); const c = audioCtx(); pianoLoad(c).then(() => { const b = vtStart0(VT.gender); VT_UP.forEach((d, i) => pianoNote(c, b + d, c.currentTime + .1 + i * VT_BEAT, VT_BEAT * .9)); }); }
async function vtBegin() {
  if (!VT.gender) return toast('Choose female or male first.');
  const ctx = audioCtx();
  try { VT.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); }
  catch (e) { toast('The microphone is not allowed. Allow it in the phone settings, or ask a leader to enter your range.'); return; }
  await pianoLoad(ctx);
  const start = vtStart0(VT.gender);
  Object.assign(VT, { step: 'run', phase: 'up', start, base: start, misses: 0, steps: [], top: null, bottom: null, comfTop: null, comfBottom: null, limit: false, shifted: false, capture: null, hear: [] });
  const my = ++VT.run; render(); vtMicLoop(ctx);
  await sleep(500); vtRound(my);
}
function vtLimit() { VT.limit = true; const b = $('#vtlimit'); if (b) { b.disabled = true; b.textContent = 'OK – finishing this side'; } }
function vtAbort() { VT.run++; vtStopMic(); VT.step = 'intro'; render(); }
const vtSet = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
function vtDots(notes, names, lit, mode) { vtSet('vtdots', notes.map((m, i) => `<span class="chip" style="padding:.35rem .6rem;font-size:.85rem;${i === lit ? (mode === 'sing' ? 'background:var(--acc);color:#fff' : 'background:var(--accs);color:var(--acct)') : ''}">${names[i]}<br><span class="tiny">${noteName(m)}</span></span>`).join('')); }
async function vtRound(my) {
  if (my !== VT.run) return;
  const ctx = audioCtx(); const up = VT.phase === 'up';
  const pat = up ? VT_UP : VT_DOWN, names = up ? VT_SOLFA_UP : VT_SOLFA_DOWN;
  const notes = pat.map(d => VT.base + d); const edge = VT.base + (up ? Math.max(...pat) : Math.min(...pat));
  const [lo, hi] = VT_LIMIT[VT.gender] || VT_LIMIT[''];
  if (edge > hi || edge < lo || VT.limit) return vtEndPhase(my);
  vtSet('vtphase', up ? 'Going up' : 'Going down'); vtSet('vtkey', (up ? 'Top note ' : 'Lowest note ') + noteName(edge));
  vtSet('vtstatus', 'Listen…'); vtSet('vthint', 'The piano plays the pattern.');
  VT.target = notes;
  const t0 = ctx.currentTime + .15;
  notes.forEach((m, i) => pianoNote(ctx, m, t0 + i * VT_BEAT, VT_BEAT * .92));
  for (let i = 0; i < notes.length; i++) { const wait = (t0 + i * VT_BEAT - ctx.currentTime) * 1000; if (wait > 0) await sleep(wait); if (my !== VT.run) return; vtDots(notes, names, i, 'listen'); }
  await sleep(VT_BEAT * 1000 + 380); if (my !== VT.run) return;
  // the singer's turn: a dot moves at the same speed as a guide; the app listens the whole time
  vtSet('vtstatus', 'Your turn – sing it back'); vtSet('vthint', names.join(' – ') + ' on “ah”');
  VT.capture = []; const s0 = ctx.currentTime;
  for (let i = 0; i < notes.length; i++) { vtDots(notes, names, i, 'sing'); await sleep(VT_BEAT * 1000); if (my !== VT.run) return; }
  await sleep(1100); if (my !== VT.run) return;
  const got = VT.capture || []; VT.capture = null; vtDots(notes, names, -1);
  // did the singer reach the edge note in tune, and was it steady?
  const near = got.filter(m => Math.abs(m - edge) <= .75); const start = got.filter(m => Math.abs(m - VT.base) <= .75);
  const ok = near.length >= 4 && start.length >= 2;
  const around = got.filter(m => Math.abs(m - edge) <= 1.2); const mean = around.length ? sum(around) / around.length : 0;
  const sd = around.length ? Math.sqrt(sum(around, m => (m - mean) * (m - mean)) / around.length) : 9; const steady = ok && sd < .35;
  VT.steps.push({ phase: VT.phase, edge, ok, steady });
  $('#vtlog') && $('#vtlog').insertAdjacentHTML('beforeend', `<span class="chip ${ok ? (steady ? 'ok' : 'warn') : 'bad'}">${noteName(edge)}</span>`);
  if (!got.length) { vtSet('vtstatus', 'I did not hear you'); vtSet('vthint', 'Sing a little louder, or come closer to the phone.'); }
  else if (ok) { vtSet('vtstatus', steady ? 'Good!' : 'Good – a little wobbly'); vtSet('vthint', up ? 'One step higher…' : 'One step lower…'); }
  else { vtSet('vtstatus', 'Not quite'); vtSet('vthint', VT.misses ? 'That was the second miss.' : 'Let’s try that once more.'); }
  if (ok) {
    VT.misses = 0;
    if (up) { VT.top = Math.max(VT.top ?? -1, edge); if (steady) VT.comfTop = Math.max(VT.comfTop ?? -1, edge); VT.base++; }
    else { VT.bottom = Math.min(VT.bottom ?? 999, edge); if (steady) VT.comfBottom = Math.min(VT.comfBottom ?? 999, edge); VT.base--; }
  } else {
    VT.misses++;
    if (VT.misses >= 2) {
      // nothing sung at the very start: the middle note may not suit this voice – move it once and try again
      const none = !VT.steps.some(x => x.phase === VT.phase && x.ok);
      if (none && !VT.shifted) { VT.shifted = true; VT.misses = 0; VT.base += up ? -3 : 3; VT.start = VT.base; }
      else return setTimeout(() => vtEndPhase(my), 900);
    }
  }
  setTimeout(() => vtRound(my), 1000);
}
async function vtEndPhase(my) {
  if (my !== VT.run) return;
  if (VT.phase === 'up') {
    VT.phase = 'down'; VT.base = VT.start; VT.misses = 0; VT.limit = false; VT.shifted = false;
    const b = $('#vtlimit'); if (b) { b.disabled = false; b.textContent = 'That’s my limit'; }
    vtSet('vtstatus', 'Now going down'); vtSet('vthint', 'Back to the middle note, then lower each time.'); vtDots([], [], -1);
    await sleep(1800); return vtRound(my);
  }
  vtStopMic();
  const comfHigh = VT.comfTop ?? VT.top, comfLow = VT.comfBottom ?? VT.bottom;
  VT.res = { low: VT.bottom, high: VT.top, comfLow, comfHigh, suggest: VT.top != null && VT.bottom != null ? suggestPart(comfLow, comfHigh, VT.gender) : '' };
  VT.step = 'result'; render();
}
function vtSave() {
  const R = VT.res; const s = getDoc('singers', VT.sid); const old = s.voice || {};
  const hist = (old.history || []).slice(-4); if (old.low != null) hist.push({ low: old.low, high: old.high, at: old.at });
  DB.update('singers', VT.sid, { voice: { low: R.low, high: R.high, comfLow: R.comfLow, comfHigh: R.comfHigh, suggest: R.suggest, at: nowISO(), by: ME().id, method: 'piano', history: hist, quality: old.quality || '', note: old.note || '' }, ...(VT.gender && !s.gender ? { gender: VT.gender } : {}) });
  toast('Saved – a leader will confirm the part'); VT.step = 'intro';
  if (can.mySinger(s)) go('home'); else go('singer', s.id, 'voice');
}
/* the microphone: always listening during the test; notes count only in the singer's turn */
function vtMicLoop(ctx) {
  cancelAnimationFrame(VT.raf);
  const src = ctx.createMediaStreamSource(VT.stream); const an = ctx.createAnalyser(); an.fftSize = 2048; src.connect(an);
  const buf = new Float32Array(an.fftSize); const hist = []; let last = 0;
  const loop = now => {
    VT.raf = requestAnimationFrame(loop); if (!VT.stream) return;
    if (now - last < 30) return; last = now;
    an.getFloatTimeDomainData(buf); const f = detectPitch(buf, ctx.sampleRate);
    const m = f ? hz2midi(f) : null; const ok = m != null && m > 30 && m < 96;
    if (ok && VT.capture) VT.capture.push(m);
    hist.push(VT.capture ? (ok ? m : null) : null); if (hist.length > 200) hist.shift();
    const nEl = $('#vtnote'); if (nEl) nEl.textContent = ok && VT.capture ? noteName(m) : '–';
    const cv = $('#vtc'); if (!cv) return; const W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== W) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    const tg = VT.target || [VT.base || 60]; const mid = sum(tg) / tg.length; const lo = mid - 9, hi = mid + 9; const y = mm => H - (mm - lo) / (hi - lo) * H;
    g.font = '11px sans-serif';
    [...new Set(tg)].forEach(mm => { g.strokeStyle = 'rgba(31,78,156,.35)'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, y(mm)); g.lineTo(W, y(mm)); g.stroke(); g.fillStyle = 'rgba(93,102,118,.9)'; g.fillText(noteName(mm), 6, y(mm) - 7); });
    g.strokeStyle = '#1f4e9c'; g.lineWidth = 3; g.beginPath(); let pen = false;
    hist.forEach((v, i) => { const x = i / 200 * W; if (v == null) { pen = false; return; } if (!pen) { g.moveTo(x, y(v)); pen = true; } else g.lineTo(x, y(v)); }); g.stroke();
  };
  VT.raf = requestAnimationFrame(loop);
}
function vtStopMic() { cancelAnimationFrame(VT.raf); if (VT.stream) { VT.stream.getTracks().forEach(t => t.stop()); VT.stream = null; } }
function audioCtx() { if (!VT.actx || VT.actx.state === 'closed') VT.actx = new (window.AudioContext || window.webkitAudioContext)(); if (VT.actx.state === 'suspended') VT.actx.resume(); return VT.actx; }
/* pitch from a block of samples (autocorrelation with parabolic refinement); null when too quiet or unclear */
function detectPitch(buf, sr) {
  const n = buf.length; let rms = 0; for (let i = 0; i < n; i++) rms += buf[i] * buf[i]; rms = Math.sqrt(rms / n); if (rms < .012) return null;
  const minLag = Math.floor(sr / 1100), maxLag = Math.min(Math.floor(sr / 60), n >> 1);
  const c = new Float32Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) { let s = 0, e1 = 0, e2 = 0; for (let i = 0; i < n - lag; i++) { s += buf[i] * buf[i + lag]; e1 += buf[i] * buf[i]; e2 += buf[i + lag] * buf[i + lag]; } c[lag] = s / Math.sqrt(e1 * e2 + 1e-12); }
  let best = -1, bl = -1; for (let lag = minLag + 1; lag < maxLag; lag++) if (c[lag] > c[lag - 1] && c[lag] >= c[lag + 1] && c[lag] > best) { best = c[lag]; bl = lag; }
  if (bl < 0 || best < .85) return null;
  // prefer the first strong peak (avoids octave-low mistakes)
  for (let lag = minLag + 1; lag < bl; lag++) if (c[lag] > c[lag - 1] && c[lag] >= c[lag + 1] && c[lag] > best * .93) { bl = lag; break; }
  const a = c[bl - 1], b = c[bl], d = c[bl + 1]; const shift = (a - d) / (2 * (a - 2 * b + d) || 1);
  return sr / (bl + (isFinite(shift) ? shift : 0));
}

/* ---------- concert tab: voice profiles of the choir + placements (seating plan) ---------- */
CONCERT_TAB.voice = c => {
  const mem = c.members || {}; const ids = Object.keys(mem).filter(sid => mem[sid].status !== 'withdrawn');
  const view = VS.vview || 'profiles';
  let h = `<div class="seg"><button class="${view === 'profiles' ? 'on' : ''}" onclick="VS.vview='profiles';render()">Voice profiles</button><button class="${view === 'place' ? 'on' : ''}" onclick="VS.vview='place';render()">Placements</button></div>`;
  if (!ids.length) return h + `<div class="card">${emptyBox('', 'Add singers to the choir first.')}</div>`;
  if (view === 'profiles') {
    const rows = ids.map(sid => getDoc('singers', sid)).filter(Boolean).sort(by(s => (partOf(s) || 'Z') + s.name));
    const tested = rows.filter(s => s.voice).length, conf = rows.filter(s => s.part).length, diff = rows.filter(s => s.part && s.voice && s.voice.suggest && s.voice.suggest !== s.part).length;
    h += `<div class="grid k" style="margin-bottom:1rem"><div class="kpi c1"><b>${tested}/${rows.length}</b><span>Tested</span></div><div class="kpi c3"><b>${conf}</b><span>Part confirmed</span></div><div class="kpi c4"><b>${rows.length - tested}</b><span>Not tested yet</span></div><div class="kpi"><b style="color:var(--tx)">${diff}</b><span>Part differs from test</span></div></div>
    <div class="card"><div class="bar" style="margin-bottom:.4rem"><h3 class="sp" style="margin:0">Choir voices</h3>${rows.length - tested ? `<button class="btn g sm" onclick="nudgeVoiceTest('${c.id}')">📤 Remind untested</button>` : ''}</div><div class="tw"><table class="t"><tr><th>Name</th><th>Range</th><th>Suggested</th><th>Part</th><th></th></tr>${rows.map(s => `<tr><td><a href="${link('singer', s.id, 'voice')}">${esc(s.name)}</a><div class="tiny mut">${esc(areaName(s.areaId))}</div></td><td class="nowrap">${s.voice ? noteName(s.voice.low) + '–' + noteName(s.voice.high) : '<span class="mut">–</span>'}</td><td>${s.voice && s.voice.suggest ? partChip(s.voice.suggest) : ''}</td><td>${s.part ? partChip(s.part) : '<span class="chip grey">not confirmed</span>'}</td><td class="nowrap">${can.singer(s) ? `<button class="btn g sm" onclick="confirmPart('${s.id}')">✅</button> <a class="btn o sm" href="${link('voicetest', s.id)}">🎤</a>` : ''}</td></tr>`).join('')}</table></div></div>`;
    return h;
  }
  return h + placementView(c, ids);
};
function nudgeVoiceTest(cid) { const c = getDoc('concerts', cid); const L = Object.keys(c.members || {}).map(sid => getDoc('singers', sid)).filter(s => s && !s.voice).map(s => s.name); shareText('Voice test', `🎤 Hello choir! Please do the *voice test* in the NAC Music Management App (Home → Test your voice) before the next rehearsal.\n\nStill to do: ${L.join(', ')}`); }

const getRows = c => (((c || {}).placement || {}).rows || []).map(r => Array.isArray(r) ? r : (r.s || []));
const packRows = rows => rows.map(r => ({ s: r.map(x => x || '') }));   // Firestore cannot keep a list inside a list
function placementView(c, ids) {
  const rows = getRows(c);
  const placed = new Set(rows.flat().filter(Boolean)); const left = ids.filter(sid => !placed.has(sid));
  const edit = can.concert();
  const pick = VS.placePick || '';
  let h = `<div class="card"><p class="small mut" style="margin-top:0">Audience side is at the bottom. ${edit ? 'Tap a name below, then tap a seat. Tap a seated singer to move them.' : ''}</p><div class="bar"><span class="sp"></span>${edit ? `<button class="btn sm" onclick="autoPlace('${c.id}')">${ic('star', 16)}Auto-arrange</button><button class="btn g sm" onclick="placeRows('${c.id}')">${ic('settings', 16)}Rows</button>` : ''}<button class="btn g sm" onclick="printPage()">${ic('print', 18)}</button></div></div>`;
  if (!rows.length) return h + `<div class="card">${emptyBox('', 'No seating plan yet.', edit ? `<button class="btn" onclick="autoPlace('${c.id}')">Make one automatically</button>` : '')}</div>`;
  h += `<div class="card"><div class="placewrap"><div class="place">${rows.map((row, ri) => `<div class="pr"><span class="tiny mut" style="align-self:center;width:2.2rem">Row ${rows.length - ri}</span>${row.map((sid, si) => { const s = sid ? getDoc('singers', sid) : null; const p = s ? ((c.members[sid] || {}).part || partOf(s) || 'x') : 'x'; return `<div class="seat ${s ? p : 'x'}" ${edit ? `onclick="placeTap('${c.id}',${ri},${si})"` : ''} style="${pick && pick === sid ? 'outline:3px solid var(--accs)' : ''}">${s ? esc(s.name.split(' ')[0]) + '<br><span style="opacity:.8">' + esc((s.name.split(' ')[1] || '').slice(0, 1)) + '</span>' : '·'}</div>`; }).join('')}</div>`).join('')}</div></div><div class="c tiny mut" style="margin-top:.5rem">Audience · Conductor in front</div></div>`;
  if (edit) h += `<div class="card"><h3>Not seated yet (${left.length})</h3><div class="bar">${left.map(sid => { const s = getDoc('singers', sid) || {}; const p = (c.members[sid] || {}).part || partOf(s) || 'x'; return `<button class="seat ${p}" style="border:0;${pick === sid ? 'outline:3px solid var(--accs)' : ''}" onclick="VS.placePick=VS.placePick==='${sid}'?'':'${sid}';render()">${esc(s.name || '?')}</button>`; }).join('') || '<span class="small mut">Everyone has a seat.</span>'}</div></div>`;
  return h;
}
function placeTap(cid, ri, si) {
  const c = getDoc('concerts', cid); const rows = JSON.parse(JSON.stringify(getRows(c))); const cur = rows[ri][si]; const pick = VS.placePick;
  if (pick) { for (const r of rows) for (let k = 0; k < r.length; k++) if (r[k] === pick) r[k] = cur || ''; rows[ri][si] = pick; VS.placePick = ''; }
  else if (cur) { VS.placePick = cur; render(); return; }
  else return;
  DB.update('concerts', cid, { 'placement.rows': packRows(rows) });
}
function placeRows(cid) {
  const c = getDoc('concerts', cid); const rows = getRows(c);
  const bd = sheet('Rows', `<form id="prf">${fld('Number of rows', inp('n', rows.length || 3, 'type="number" data-num min="1" max="12"'))}${fld('Seats per row', inp('w', rows[0] ? rows[0].length : 12, 'type="number" data-num min="2" max="40"'))}<p class="small mut">Changing the size keeps the singers who still fit.</p><div class="bar end"><button class="btn">Save</button></div></form>`);
  $('#prf', bd).onsubmit = e => { e.preventDefault(); const d = formData($('#prf', bd)); const out = []; for (let i = 0; i < d.n; i++) { const r = rows[i] || []; out.push(Array.from({ length: d.w }, (_, k) => r[k] || '')); } DB.update('concerts', cid, { 'placement.rows': packRows(out) }); closeSheet(); };
}
async function autoPlace(cid) {
  const c = getDoc('concerts', cid); const mem = c.members || {}; const ids = Object.keys(mem).filter(sid => mem[sid].status !== 'withdrawn');
  if ((c.placement || {}).rows && !await ask('Make a new seating plan? The current one is replaced.', 'Replace')) return;
  const bd = sheet('Auto-arrange', `<form id="apf">${fld('Layout', sel('lay', [['blocks', 'Blocks: Sopranos & Altos in front, Tenors & Basses behind'], ['cols', 'Columns: S – T – B – A from left to right'], ['mixed', 'Mixed quartets (S A T B side by side)']], 'blocks'))}${fld('Seats per row', inp('w', Math.min(16, Math.max(6, Math.ceil(ids.length / 3))), 'type="number" data-num min="3" max="40"'))}${fld('Within each part', sel('ord', [['height', 'Keep the order of the list (edit later)'], ['area', 'Group by Apostle Area'], ['name', 'By name']], 'area'))}<div class="bar end"><button class="btn">Arrange</button></div></form>`);
  $('#apf', bd).onsubmit = e => {
    e.preventDefault(); const d = formData($('#apf', bd)); const W = d.w;
    const P = p => ids.filter(sid => (mem[sid].part || partOf(getDoc('singers', sid))) === p).sort(by(sid => { const s = getDoc('singers', sid) || {}; return d.ord === 'area' ? (s.areaId || '') + s.name : d.ord === 'name' ? s.name : ''; }));
    const S = P('S'), A = P('A'), T = P('T'), B = P('B'); const X = ids.filter(sid => !['S', 'A', 'T', 'B'].includes(mem[sid].part || partOf(getDoc('singers', sid))));
    let seq = [];
    const fill = (list) => { const rows = []; for (let i = 0; i < list.length; i += W) rows.push(list.slice(i, i + W)); return rows; };
    let rows;
    if (d.lay === 'blocks') { const back = []; const half = (l, r) => { const out = []; const n = Math.max(Math.ceil(l.length / Math.ceil(W / 2)), Math.ceil(r.length / Math.floor(W / 2))); for (let i = 0; i < n; i++) { const L = l.slice(i * Math.ceil(W / 2), (i + 1) * Math.ceil(W / 2)); const R = r.slice(i * Math.floor(W / 2), (i + 1) * Math.floor(W / 2)); out.push([...L, ...Array(Math.ceil(W / 2) - L.length).fill(''), ...R, ...Array(Math.floor(W / 2) - R.length).fill('')]); } return out; };
      rows = [...half(T, B), ...half(S, A)]; if (X.length) rows.unshift(...fill(X)); }
    else if (d.lay === 'cols') { const parts = [S, T, B, A]; const cw = Math.floor(W / 4); const n = Math.max(...parts.map(l => Math.ceil(l.length / cw))); rows = []; for (let i = 0; i < n; i++) rows.push(parts.flatMap(l => { const L = l.slice(i * cw, (i + 1) * cw); return [...L, ...Array(cw - L.length).fill('')]; })); rows.reverse(); if (X.length) rows.unshift(...fill(X)); }
    else { const q = []; const m = Math.max(S.length, A.length, T.length, B.length); for (let i = 0; i < m; i++) q.push(S[i] || '', A[i] || '', T[i] || '', B[i] || ''); seq = q.filter(Boolean).concat(X); rows = fill(seq); }
    rows = rows.map(r => [...r, ...Array(Math.max(0, W - r.length)).fill('')].slice(0, W)).filter(r => r.some(Boolean));
    DB.update('concerts', cid, { placement: { rows: packRows(rows), layout: d.lay, at: nowISO() } }); closeSheet(); toast('Seating plan made – tap seats to adjust');
  };
}

/* ===================== Attendance by phone: singers check themselves in at the venue (location checked),
   leaders' marks record where the leader was ===================== */
const hm = iso => { const d = new Date(iso); return isNaN(d) ? '' : fmtTime(pad2(d.getHours()) + ':' + pad2(d.getMinutes())); };   // local clock time
const tsMs = v => v == null ? NaN : v.toMillis ? v.toMillis() : v.seconds != null ? v.seconds * 1000 : Date.parse(v);
const startMs = r => { const d = parseDay(r.date); if (!d) return NaN; const [h, m] = (r.start || '00:00').split(':').map(Number); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); };
/* the time when checking in is open: from "before" minutes before the start to "after" minutes after it (Settings → General) */
function ckWindow(r) { const s = startMs(r); if (isNaN(s)) return {}; const st = SET(); return { ckFrom: new Date(s - (st.checkinBefore ?? 30) * 60000), ckTo: new Date(s + (st.checkinAfter ?? 60) * 60000) }; }
const ckOpenNow = r => { const a = tsMs(r.ckFrom), b = tsMs(r.ckTo), t = Date.now(); return !isNaN(a) && t >= a && t <= b; };
const ckLink = rid => appLink() + '#/checkin/' + rid;
function distM(a, b) { const R = 6371000, k = Math.PI / 180; const dLa = (b.lat - a.lat) * k, dLo = (b.lng - a.lng) * k; const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * k) * Math.cos(b.lat * k) * Math.sin(dLo / 2) ** 2; return Math.round(2 * R * Math.asin(Math.sqrt(x))); }
function whereAmI() {
  return new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error('This phone cannot share its location.'));
    navigator.geolocation.getCurrentPosition(p => res({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }), e => rej(new Error(e.code === 1 ? 'Location is not allowed. Allow location for this app in the phone settings, then try again.' : e.code === 3 ? 'Finding your location took too long. Turn on location (GPS), step outside if you can, and try again.' : 'Your location could not be found. Turn on location (GPS) and try again.')), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }); });
}
const mapsLink = g => `https://www.google.com/maps?q=${g.lat},${g.lng}`;

/* leaders: the check-in card on a rehearsal page */
function checkinCard(r) {
  const g = r.geo; const lead = can.rehearsal(r) || can.register(r); const me = mySinger(); const mark = me && (r.attendance || {})[me.id];
  const win = !isNaN(tsMs(r.ckFrom)) ? `${fmtTime(new Date(tsMs(r.ckFrom)).toTimeString().slice(0, 5))} – ${fmtTime(new Date(tsMs(r.ckTo)).toTimeString().slice(0, 5))}` : '';
  let h = `<div class="card"><div class="bar">${tileIc('map', 'teal')}<div class="sp"><b>Check in by phone</b><div class="small mut">${g ? `Venue location set · within ${g.r || SET().checkinRadius} m` : 'The venue location is not set yet'}${win ? ' · open ' + win + ' on the day' : ''}</div></div></div>`;
  if (me && g && r.date === today()) h += `<div class="bar" style="margin-top:.6rem">${mark ? `<span class="chip ok">${mark === 'L' ? 'You are marked late' : mark === 'P' ? 'You are marked present' : 'Marked: ' + mark}</span>` : `<a class="btn" href="${link('checkin', r.id)}">${ic('check', 16)}Check me in</a>`}</div>`;
  if (lead) h += `<div class="bar" style="margin-top:.6rem">${can.rehearsal(r) ? `<button class="btn g sm" onclick="setVenue('${r.id}')">${ic('map', 16)}${g ? 'Change' : 'Set'} venue location</button>` : ''}${g ? `<button class="btn g sm" onclick="shareCheckin('${r.id}')">${ic('share', 16)}Share check-in link</button><button class="btn g sm" onclick="qrLink(ckLink('${r.id}'),'Check in – ${esc(fmtDay(r.date)).replace(/'/g, '')}')">${ic('grid', 16)}Show QR code</button><a class="btn g sm" href="${mapsLink(g)}" target="_blank" rel="noopener">${ic('pin', 16)}Map</a>` : ''}</div>`;
  return h + '</div>';
}
function setVenue(rid) {
  const r = getDoc('rehearsals', rid); const g = r.geo || {}; let pos = g.lat != null ? { lat: g.lat, lng: g.lng } : null;
  const others = uniq(all('rehearsals').filter(x => x.geo && x.venue).map(x => x.venue + '|' + x.geo.lat + '|' + x.geo.lng)).map(s => s.split('|'));
  const bd = sheet('Venue location', `<p class="small" style="margin-top:0">Singers can check in only when their phone is this close to the venue.</p>
  <div class="bar"><button class="btn" id="vgme">${ic('map', 16)}Use my location now (I am at the venue)</button></div>
  ${others.length ? `<div class="fld"><span>Or a venue used before</span><select id="vgold"><option value="">Choose…</option>${others.map(([v, la, lo]) => `<option value="${la},${lo}">${esc(v)}</option>`).join('')}</select></div>` : ''}
  ${fld('Or paste a Google Maps link or the numbers (latitude, longitude)', `<input id="vgtxt" placeholder="-15.4167, 28.2833">`)}
  <p class="small" id="vgshow">${pos ? `Set: ${pos.lat}, ${pos.lng}` : 'Not set yet.'}</p>
  ${fld('Distance allowed (metres)', `<input id="vgr" type="number" min="30" max="3000" value="${g.r || SET().checkinRadius}">`)}
  <div class="bar end"><button class="btn o" onclick="closeSheet()">Cancel</button><button class="btn" id="vgsave">Save</button></div>`);
  const show = () => { $('#vgshow', bd).innerHTML = pos ? `Set: ${pos.lat}, ${pos.lng} · <a href="${mapsLink(pos)}" target="_blank" rel="noopener">check on the map</a>` : 'Not set yet.'; };
  $('#vgme', bd).onclick = async () => { const b = $('#vgme', bd); b.disabled = true; b.textContent = 'Finding you…'; try { const p = await whereAmI(); pos = { lat: p.lat, lng: p.lng }; show(); if (p.acc > 100) toast(`Found, but only accurate to about ${p.acc} m – step outside for a better fix.`, 4000); } catch (e) { toast(e.message, 4500); } b.disabled = false; b.innerHTML = ic('map', 16) + 'Use my location now (I am at the venue)'; };
  const old = $('#vgold', bd); if (old) old.onchange = () => { const [la, lo] = old.value.split(',').map(Number); if (!isNaN(la)) { pos = { lat: la, lng: lo }; show(); } };
  $('#vgtxt', bd).oninput = e => { const m = /(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)/.exec(decodeURIComponent(e.target.value)); if (m) { pos = { lat: +(+m[1]).toFixed(6), lng: +(+m[2]).toFixed(6) }; show(); } };
  $('#vgsave', bd).onclick = () => { if (!pos) return toast('Set the location first.'); const rr = Math.max(30, Math.min(3000, +$('#vgr', bd).value || SET().checkinRadius)); DB.update('rehearsals', rid, { geo: { lat: pos.lat, lng: pos.lng, r: rr }, ...ckWindow(r) }); closeSheet(); toast('Venue location saved'); };
}
function shareCheckin(rid) { const r = getDoc('rehearsals', rid); shareText('Check in', `✅ *Check in for today's ${r.type === 'sectional' ? 'sectional' : 'rehearsal'}*\n📅 ${fmtDay(r.date, 1)} · ${fmtTime(r.start)}${r.venue ? '\n📍 ' + r.venue : ''}\nWhen you arrive, open this link and tap *Check me in* (location must be on):\n${ckLink(rid)}`); }

/* the singer's check-in page */
PAGES.checkin = ([rid]) => {
  const r = getDoc('rehearsals', rid); if (!r) return `<div class="card">${emptyBox('calendar', ST.ready.rehearsals ? 'This rehearsal was not found.' : 'Loading…')}</div>`;
  const me = mySinger(); const c = getDoc('concerts', r.concertId);
  let h = backLink(link('concert', r.concertId || '-', 'rehearsals', r.id), 'Rehearsal') + `<div class="hero" style="margin-top:.4rem"><div class="kick">Check in</div><h1>${r.type === 'sectional' ? 'Sectional' : 'Rehearsal'}${c ? ' – ' + esc(c.name) : ''}</h1><div class="small mut">${fmtDay(r.date, 1)} · ${fmtTime(r.start)}${r.venue ? ' · ' + esc(r.venue) : ''}</div></div>`;
  if (!me) return h + `<div class="card">${emptyBox('user', 'Your account is not linked to a singer profile yet, so you cannot check in. Ask your leader to link it (Settings → People).')}</div>`;
  const mark = (r.attendance || {})[me.id]; const ci = (r.checkins || {})[me.id];
  if (mark === 'P' || mark === 'L') return h + `<div class="card">${emptyBox('check', `<b>You are checked in${mark === 'L' ? ' (late)' : ''}.</b>${ci ? `<br>${esc(hm(ci.at))}${ci.dist != null ? ' · ' + ci.dist + ' m from the venue' : ''}` : ''}`)}</div>`;
  if (!r.geo) return h + `<div class="card">${emptyBox('map', 'The leader has not set the venue location yet, so checking in by phone is not open. A leader can mark you on the register.')}</div>`;
  const a = tsMs(r.ckFrom), b = tsMs(r.ckTo), t = Date.now();
  if (isNaN(a)) return h + `<div class="card">${emptyBox('clock', 'Checking in is not set up for this rehearsal. Ask the leader to open the rehearsal and save the venue location again.')}</div>`;
  if (t < a) return h + `<div class="card">${emptyBox('clock', `Checking in opens at <b>${fmtTime(new Date(a).toTimeString().slice(0, 5))}</b>${r.date !== today() ? ' on ' + fmtDay(r.date, 1) : ''}.`)}</div>`;
  if (t > b) return h + `<div class="card">${emptyBox('clock', 'Checking in for this rehearsal has closed. A leader can still mark you on the register.')}</div>`;
  const late = t > startMs(r);
  return h + `<div class="card"><p>${late ? 'The rehearsal has started – you will be marked <b>late</b>.' : 'You are in time.'} Your phone's location must be within <b>${r.geo.r || SET().checkinRadius} m</b> of the venue.</p><div class="note">${ic('info', 18)}<span>Turn on location (GPS). Inside a building it can take a little longer.</span></div><button class="btn wide" id="ckgo" onclick="doCheckin('${r.id}')">${ic('check', 18)}Check me in</button><p class="small" id="ckmsg"></p></div>`;
};
async function doCheckin(rid) {
  const r = getDoc('rehearsals', rid); const me = mySinger(); const b = $('#ckgo'); const msg = $('#ckmsg');
  b.disabled = true; b.textContent = 'Finding your location…'; msg.textContent = '';
  try {
    const p = await whereAmI(); const R = r.geo.r || SET().checkinRadius; const d = distM(p, r.geo);
    if (p.acc > Math.max(300, R * 2)) throw new Error(`Your location is not exact enough (about ${p.acc} m). Turn on GPS / high accuracy, step outside if you can, and try again.`);
    if (d - Math.min(p.acc, 100) > R) throw new Error(`You seem to be about ${d} m from the venue (allowed: ${R} m). Check in when you arrive.`);
    if (!ckOpenNow(r)) throw new Error('Checking in is closed now.');
    const k = Date.now() > startMs(r) ? 'L' : 'P';
    DB.update('rehearsals', rid, { ['attendance.' + me.id]: k, ['checkins.' + me.id]: { at: nowISO(), lat: p.lat, lng: p.lng, acc: p.acc, dist: d, by: 'self' } });
    toast(k === 'L' ? 'Checked in (late)' : 'Checked in – welcome!'); render();
  } catch (e) { msg.textContent = e.message; msg.style.color = 'var(--bad)'; b.disabled = false; b.innerHTML = ic('check', 18) + 'Try again'; }
}

/* leaders' marks: where the leader was when marking (once per rehearsal on this phone) */
const LEADLOC = {};
function leaderLocOnce(rid) {
  if (LEADLOC[rid]) return; LEADLOC[rid] = 1;
  whereAmI().then(p => { const r = getDoc('rehearsals', rid); const d = r && r.geo ? distM(p, r.geo) : null; DB.update('rehearsals', rid, { ['leaderLoc.' + ME().id]: { at: nowISO(), lat: p.lat, lng: p.lng, acc: p.acc, dist: d, name: ME().name || ME().id } }); })
    .catch(e => { LEADLOC[rid] = 0; toast('Marks saved. Your location could not be recorded: ' + e.message, 4200); });
}
function leaderLocInfo(r) {
  const L = Object.values(r.leaderLoc || {}); if (!L.length) return '';
  return `<p class="tiny mut">${L.map(x => `Marked by ${esc(x.name)} · ${esc(hm(x.at))} · ${x.dist != null ? x.dist + ' m from the venue' : `<a href="${mapsLink(x)}" target="_blank" rel="noopener">location</a>`}`).join('<br>')}</p>`;
}

/* ===================== Leadership: 4 Apostle Areas, leaders directory, area dashboards, meetings & reports, announcements ===================== */
const LTABS = [{ id: 'areas', name: 'Apostle Areas', ico: '' }, { id: 'leaders', name: 'Leaders directory', ico: '' }, { id: 'meetings', name: 'Meetings & reports', ico: '' }, { id: 'notices', name: 'Announcements', ico: '' }];
PAGES.leadership = ([tab]) => {
  if (!tab) {
    const L = all('leaders'); const meets = all('meetings'); const open = meets.flatMap(m => (m.actions || []).filter(x => !x.done)).length; const nn = all('notices').filter(noticeFor).length;
    return pageHead('Leadership', `${esc(SET().regionName)} region · ${SET().areas.length} Apostle Areas`) + menuRows([
      { href: '#/leadership/areas', icon: 'map', color: 'blue', title: 'Apostle Areas', sub: SET().areas.map(a => a.name).join(' · ') },
      { href: '#/leadership/leaders', icon: 'choir', color: 'purple', title: 'Leaders directory', sub: plural(L.length, 'leader') },
      { href: '#/dash', icon: 'chart', color: 'teal', title: 'Dashboards', sub: 'Area and region numbers, charts and analytics' },
      { href: '#/reports', icon: 'clipboard', color: 'blue', title: 'Quarterly reports', sub: repHomeSub(), show: () => lvl('reports') >= 1 },
      { href: '#/plans', icon: 'target', color: 'purple', title: 'Action plans', sub: 'Yearly plans for each Area and the region', show: () => lvl('plans') >= 1 },
      { href: '#/programme', icon: 'calendar', color: 'pink', title: 'Programme of activities', sub: progHomeSub(), show: () => lvl('plans') >= 1 },
      { href: '#/events', icon: 'ticket', color: 'teal', title: 'Events & sign-ups', sub: (() => { const E = all('events').filter(e => (e.end || e.date || '') >= today()).sort(by('date')); return E.length ? `Next: ${E[0].title} · ${suOf(E[0].id).length} coming` : 'Rallies, workshops, transport, check-in'; })() },
      { href: '#/spending', icon: 'coins', color: 'green', title: 'Budget & spending', sub: 'Spending against the action plan budgets', show: () => lvl('plans') >= 1 },
      { href: '#/leadership/ypc', icon: 'award', color: 'orange', title: 'YPC coordinators', sub: plural(all('singers').filter(s => s.position).length, 'coordinator') },
      { href: '#/leadership/meetings', icon: 'clipboard', color: 'teal', title: 'Meetings & reports', sub: `${plural(meets.length, 'meeting')}${open ? ' · ' + open + ' action points open' : ''}` },
      { href: '#/leadership/notices', icon: 'megaphone', color: 'pink', title: 'Announcements', sub: plural(nn, 'announcement') },
    ]) + `<div class="grid">${SET().areas.map(areaCard).join('')}</div>`;
  }
  const t = LTABS.find(x => x.id === tab) || LTABS[0];
  let h = backLink('#/leadership', 'Leadership') + `<h1 style="margin:.2rem 0 .8rem">${t.name}</h1>`;
  if (tab === 'areas') h += `<div class="grid">${SET().areas.map(areaCard).join('')}</div>`;
  if (tab === 'leaders') h += leadersDir();
  if (tab === 'ypc') h += ypcLeaders();
  if (tab === 'meetings') h += meetingsList();
  if (tab === 'notices') h += noticesAdmin();
  return h;
};
function areaStats(aid) {
  const sing = activeSingers().filter(s => s.areaId === aid);
  const parts = Object.fromEntries(Object.keys(PARTS).map(p => [p, sing.filter(s => partOf(s) === p).length]));
  const att = sing.map(s => attendanceOf(s.id)).filter(a => a.total); const avg = att.length ? Math.round(sum(att, 'pct') / att.length) : null;
  const tested = sing.filter(s => s.voice).length;
  const accts = all('accounts').filter(a => a.areaId === aid && a.status === 'approved');
  const prog = all('progress').filter(p => p.areaId === aid); const lessons = sum(prog, p => Object.keys(p.done || {}).length);
  const contrib = all('contributions').filter(c => c.areaId === aid); const ym = today().slice(0, 4);
  return { sing, parts, avg, tested, accts, lessons, contribYear: sum(contrib.filter(c => (c.date || '').startsWith(ym)), 'amount'), leaders: all('leaders').filter(l => l.areaId === aid) };
}
function areaCard(a) {
  const st = areaStats(a.id);
  return `<a class="card" href="${link('area', a.id)}" style="text-decoration:none;color:inherit;display:block"><div class="bar">${tileIc('map', 'blue')}<div class="sp"><h2 style="margin:0">${esc(a.name)}</h2><div class="small mut">${a.apostle ? 'Apostle ' + esc(a.apostle) + ' · ' : ''}${(a.districts || []).length} districts</div></div></div>
  <div class="grid k" style="margin-top:.7rem"><div class="kpi c1"><b>${st.sing.length}</b><span>Singers</span></div><div class="kpi c3"><b>${st.avg == null ? '–' : st.avg + '%'}</b><span>Attendance</span></div></div>
  <div class="bar small" style="margin-top:.5rem">${Object.entries(st.parts).map(([p, n]) => `<span class="chip ${p}">${p} ${n}</span>`).join('')}</div>${st.leaders.length ? `<div class="tiny mut" style="margin-top:.5rem">Leaders: ${st.leaders.map(l => esc(l.name)).join(', ')}</div>` : ''}</a>`;
}
PAGES.area = ([aid]) => {
  const a = SET().areas.find(x => x.id === aid); if (!a) return `<div class="card">${emptyBox('', 'Area not found.')}</div>`;
  const st = areaStats(aid);
  const congs = {}; st.sing.forEach(s => { const k = s.congregation || '(not set)'; congs[k] = (congs[k] || 0) + 1; });
  const low = st.sing.map(s => ({ s, a: attendanceOf(s.id) })).filter(x => x.a.total >= 3 && x.a.pct < SET().minAttend).sort(by(x => x.a.pct));
  const meets = all('meetings').filter(m => m.areaId === aid).sort(by('date', -1)).slice(0, 5);
  let h = backLink('#/leadership/areas', 'Apostle Areas') + `<div class="bar end" style="margin:.3rem 0"><a class="btn g sm" href="#/dash/${aid}">${ic('chart', 16)}Dashboard</a>${lvl('reports') >= 1 ? `<a class="btn g sm" href="#/reports">${ic('clipboard', 16)}Reports</a>` : ''}${lvl('plans') >= 1 ? `<a class="btn g sm" href="#/plans/${aid}">${ic('target', 16)}Action plan</a>` : ''}</div><div class="hero" style="margin-top:.4rem"><div class="kick">Apostle Area</div><h1>${esc(a.name)}</h1><div class="small mut">${a.apostle ? 'Apostle ' + esc(a.apostle) + ' · ' : ''}${(a.districts || []).map(d => esc(d.name)).join(', ') || 'Districts can be added in Settings → Areas'}</div></div>
  <div class="grid k" style="margin-bottom:1rem"><div class="kpi c1"><b>${st.sing.length}</b><span>Active singers</span></div>${Object.entries(st.parts).map(([p, n]) => `<div class="kpi"><b style="color:var(--tx)">${n}</b><span>${PARTS[p]}</span></div>`).join('')}<div class="kpi c3"><b>${st.avg == null ? '–' : st.avg + '%'}</b><span>Average attendance</span></div><div class="kpi c2"><b>${st.tested}</b><span>Voices tested</span></div><div class="kpi"><b style="color:var(--tx)">${st.accts.length}</b><span>Using the app</span></div><div class="kpi"><b style="color:var(--tx)">${st.lessons}</b><span>Lessons done</span></div>${can.seeMoney() ? `<div class="kpi c4"><b>${money(st.contribYear)}</b><span>Contributions ${today().slice(0, 4)}</span></div>` : ''}</div>
  <div class="grid"><div class="card"><h3>Singers by congregation</h3>${Object.entries(congs).sort((x, y) => y[1] - x[1]).map(([k, n]) => `<div class="row"><div class="grow">${esc(k)}</div><b>${n}</b></div>`).join('') || emptyBox('', 'No singers yet.')}</div>
  <div class="card"><h3>Low attendance (below ${SET().minAttend}%)</h3>${low.slice(0, 12).map(x => `<a class="row tap" href="${link('singer', x.s.id, 'attendance')}" style="text-decoration:none;color:inherit">${avatar(x.s)}<div class="grow"><b>${esc(x.s.name)}</b><div class="tiny mut">${esc(x.s.congregation || '')}</div></div><span class="chip warn">${x.a.pct}%</span></a>`).join('') || '<p class="small mut">Everyone is doing well. </p>'}</div>
  <div class="card"><h3>YPC Area leadership</h3>${ypcCoordsOf(aid).top.map(ypcRow).join('') || '<p class="small mut">Not set yet.</p>'}<a class="small" href="#/leadership/ypc">All YPC coordinators →</a></div>
  <div class="card"><h3>Leaders</h3>${st.leaders.map(leaderRow).join('') || '<p class="small mut">No leaders listed for this area.</p>'}</div>
  <div class="card"><div class="bar"><h3 class="sp">Recent meetings</h3>${can.meeting({ areaId: aid }) ? `<button class="btn g sm" onclick="editMeeting(null,'${aid}')">${ic('plus', 18)}</button>` : ''}</div>${meets.map(meetingRow).join('') || '<p class="small mut">None yet.</p>'}</div></div>`;
  return h;
};

/* ---------- leaders directory ---------- */
const POSITIONS = ['Regional choir conductor', 'Assistant conductor', 'Regional coordinator', 'Secretary', 'Treasurer', 'Music literacy coordinator', 'Area choir conductor', 'Area coordinator', 'Section leader – Soprano', 'Section leader – Alto', 'Section leader – Tenor', 'Section leader – Bass', 'Accompanist', 'Patron / adviser'];
const leaderRow = l => `<div class="row">${avatar(l)}<div class="grow"><b>${esc(l.name)}</b><div class="small mut">${esc(l.position || '')}${l.areaId ? ' · ' + esc(areaName(l.areaId)) : ' · Region'}</div></div>${l.phone ? `<a class="btn g sm" href="${telLink(l.phone)}">${ic('phone', 18)}</a><a class="btn g sm" href="${waLink(l.phone)}" target="_blank" rel="noopener">${ic('chat', 18)}</a>` : ''}${can.leaders() ? `<button class="btn o sm" onclick="editLeader('${l.id}')">${ic('edit', 18)}</button>` : ''}</div>`;
function leadersDir() {
  const q = VS.lq || ''; const L = all('leaders').filter(l => match(q, l.name, l.position, areaName(l.areaId)));
  const groups = [['', 'Regional leadership'], ...SET().areas.map(a => [a.id, a.name])];
  let h = `<div class="card"><div class="bar">${searchBox('lq', 'Search leaders…')}${can.leaders() ? '<button class="btn sm" onclick="editLeader()">' + ic('plus', 16) + 'Leader</button>' : ''}<button class="btn g sm" onclick="exportLeaders()">${ic('download', 18)}</button></div></div>`;
  for (const [aid, name] of groups) { const G = L.filter(l => (l.areaId || '') === aid).sort(by(l => (l.order || 99) + l.name)); if (G.length) h += `<div class="card"><h3>${esc(name)}</h3>${G.map(leaderRow).join('')}</div>`; }
  if (!L.length) h += `<div class="card">${emptyBox('', 'No leaders listed yet.', can.leaders() ? '<button class="btn" onclick="editLeader()">Add a leader</button>' : '')}</div>`;
  return h;
}
function editLeader(id) {
  const l = id ? getDoc('leaders', id) : {};
  const bd = sheet(id ? 'Edit leader' : 'Add a leader', `<form id="lf"><div class="f2">${fld('Name', inp('name', l.name, 'required'))}${fld('Position', `<input name="position" list="dl-pos" value="${esc(l.position || '')}"><datalist id="dl-pos">${POSITIONS.map(p => `<option value="${esc(p)}">`).join('')}</datalist>`)}${fld('Level', sel('areaId', [['', 'Region'], ...areaOpts()], l.areaId))}${fld('Phone', inp('phone', l.phone ? showPhone(l.phone) : '', 'type="tel"'))}${fld('Email', inp('email', l.email, 'type="email"'))}${fld('Serving since', inp('since', l.since, 'type="date"'))}${fld('Order in the list', inp('order', l.order, 'type="number" data-num'))}</div>${fld('Responsibilities', txa('duties', l.duties))}
  ${fld('Photo', `<div class="bar"><span id="lph">${avatar(l)}</span><button type="button" class="btn g sm" id="lphb">Choose</button></div>`)}<div class="bar end">${id ? '<button type="button" class="btn o" id="ldel" style="margin-right:auto">Delete</button>' : ''}<button class="btn">Save</button></div></form>`);
  const f = $('#lf', bd); let photo = l.photo || '';
  $('#lphb', f).onclick = async () => { const [file] = await pickFiles('image/*'); if (!file) return; photo = await shrinkImage(file, 320); $('#lph', f).innerHTML = `<div class="av"><img src="${photo}"></div>`; };
  const del = $('#ldel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this leader from the directory?', 'Delete', 1)) DB.remove('leaders', id); };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); d.phone = normPhone(d.phone); d.photo = photo; if (id) DB.update('leaders', id, d); else DB.add('leaders', d); closeSheet(); };
}
function exportLeaders() { const rows = [['Name', 'Position', 'Level', 'Phone', 'Email', 'Since']]; all('leaders').forEach(l => rows.push([l.name, l.position, l.areaId ? areaName(l.areaId) : 'Region', showPhone(l.phone), l.email, l.since])); download('Leaders.csv', csv(rows), 'text/csv'); }

/* ---------- meetings & reports ---------- */
const meetingRow = m => { const open = (m.actions || []).filter(a => !a.done).length; return `<div class="row tap" onclick="viewMeeting('${m.id}')"><div class="av avi">${ic('clipboard', 20)}</div><div class="grow"><b>${esc(m.title)}</b><div class="small mut">${fmtDay(m.date)} · ${m.areaId ? esc(areaName(m.areaId)) : 'Regional'}${m.kind ? ' · ' + esc(m.kind) : ''}</div></div>${open ? `<span class="chip warn">${open} to do</span>` : ''}${(m.files || []).length ? '' : ''}</div>`; };
function meetingsList() {
  const fa = VS.mfa || ''; const L = all('meetings').filter(m => !fa || (fa === 'reg' ? !m.areaId : m.areaId === fa)).sort(by('date', -1));
  const actions = all('meetings').flatMap(m => (m.actions || []).map((a, i) => ({ ...a, m, i }))).filter(a => !a.done && (!fa || (fa === 'reg' ? !a.m.areaId : a.m.areaId === fa)));
  let h = `<div class="card"><div class="bar"><select onchange="VS.mfa=this.value;render()" style="width:auto"><option value="">All meetings</option><option value="reg"${fa === 'reg' ? ' selected' : ''}>Regional</option>${SET().areas.map(a => `<option value="${a.id}"${fa === a.id ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</select><span class="sp"></span>${can.meeting() ? '<button class="btn sm" onclick="editMeeting()">' + ic('plus', 16) + 'Meeting / report</button>' : ''}</div></div>`;
  if (actions.length) h += `<div class="card"><h3>Action points still open (${actions.length})</h3>${actions.sort(by(a => a.due || '9')).map(a => `<div class="row"><input type="checkbox" ${can.meeting(a.m) ? `onchange="toggleAction('${a.m.id}',${a.i})"` : 'disabled'}><div class="grow"><b>${esc(a.task)}</b><div class="tiny mut">${esc(a.who || '')}${a.due ? ' · by ' + fmtDay(a.due) : ''} · ${esc(a.m.title)}</div></div>${a.due && a.due < today() ? '<span class="chip bad">late</span>' : ''}</div>`).join('')}</div>`;
  h += `<div class="card">${L.map(meetingRow).join('') || emptyBox('', 'No meetings or reports yet.')}</div>`;
  return h;
}
function editMeeting(id, aid) {
  const m = id ? getDoc('meetings', id) : { date: today(), areaId: aid != null ? aid : (isRegional() ? '' : myArea()), kind: 'Meeting', actions: [], open: false };
  const acts = (m.actions || []).map(a => `${a.task}${a.who ? ' | ' + a.who : ''}${a.due ? ' | ' + a.due : ''}`).join('\n');
  const bd = sheet(id ? 'Edit meeting' : 'New meeting / report', `<form id="mf"><div class="f2">${fld('Title', inp('title', m.title, 'required placeholder="e.g. Leaders meeting – March"'))}${fld('Kind', sel('kind', ['Meeting', 'Report', 'Planning session', 'Workshop'], m.kind))}${fld('Date', inp('date', m.date, 'type="date"'))}${fld('Time', inp('time', m.time, 'type="time"'))}${fld('Venue / online', inp('venue', m.venue))}${fld('Level', sel('areaId', isRegional() ? [['', 'Regional'], ...areaOpts()] : [[myArea(), areaName(myArea())]], m.areaId))}</div>
  ${fld('Present', txa('present', m.present, 'placeholder="Names, one per line or separated by commas"'))}${fld('Agenda', txa('agenda', m.agenda))}${fld('Minutes / report', txa('minutes', m.minutes, 'style="min-height:9rem"'))}${fld('Decisions', txa('decisions', m.decisions))}
  ${fld('Action points – one per line: task | who | due date (YYYY-MM-DD)', txa('acts', acts, 'placeholder="Book the venue | Chanda | 2027-03-01"'))}
  <label class="bar small" style="margin-bottom:.8rem"><input type="checkbox" name="open" ${m.open ? 'checked' : ''}> Singers may read this (minutes of an open meeting)</label>
  <div class="bar end">${id ? '<button type="button" class="btn o" id="mdel" style="margin-right:auto">Delete</button>' : ''}<button class="btn">Save</button></div></form>`);
  const f = $('#mf', bd);
  const del = $('#mdel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this meeting?', 'Delete', 1)) DB.remove('meetings', id); };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); const old = m.actions || [];
    d.actions = d.acts.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const [task, who, due] = x.split('|').map(y => (y || '').trim()); const prev = old.find(o => o.task === task); return { task, who: who || '', due: /^\d{4}-\d\d-\d\d$/.test(due || '') ? due : '', done: prev ? !!prev.done : false }; }); delete d.acts;
    if (!isRegional()) d.areaId = myArea();
    if (id) DB.update('meetings', id, d); else DB.add('meetings', { ...d, files: [] }); closeSheet(); toast('Saved'); };
}
function viewMeeting(id) {
  const m = getDoc('meetings', id); if (!m) return; const edit = can.meeting(m);
  const sec = (t, v) => v ? `<h3>${t}</h3><div style="white-space:pre-wrap">${esc(v)}</div>` : '';
  const bd = sheet(m.title, `<div class="small mut">${m.kind || 'Meeting'} · ${fmtDay(m.date, 1)}${m.time ? ' · ' + fmtTime(m.time) : ''}${m.venue ? ' · ' + esc(m.venue) : ''} · ${m.areaId ? esc(areaName(m.areaId)) : 'Regional'}</div>
  ${sec('Present', m.present)}${sec('Agenda', m.agenda)}${sec('Minutes / report', m.minutes)}${sec('Decisions', m.decisions)}
  ${(m.actions || []).length ? `<h3>Action points</h3>${m.actions.map((a, i) => `<label class="row"><input type="checkbox" ${a.done ? 'checked' : ''} ${edit ? `onchange="toggleAction('${id}',${i})"` : 'disabled'}><div class="grow"><b style="${a.done ? 'text-decoration:line-through' : ''}">${esc(a.task)}</b><div class="tiny mut">${esc(a.who)}${a.due ? ' · by ' + fmtDay(a.due) : ''}</div></div></label>`).join('')}` : ''}
  <h3>Reports &amp; files</h3>${(m.files || []).map((f, i) => `<div class="row"><div class="grow"><b>${fileIco(f)} ${esc(f.name)}</b>${f.pending ? '<div class="tiny mut">waiting to upload</div>' : ''}</div><button class="btn g sm" onclick="openFile(getDoc('meetings','${id}').files[${i}])">Open</button></div>`).join('') || '<p class="small mut">No files.</p>'}
  <div class="bar" style="margin-top:.8rem">${edit ? `<button class="btn g sm" onclick="addMeetingFile('${id}')">${ic('upload', 16)}Attach a file</button><button class="btn g sm" onclick="closeSheet();editMeeting('${id}')">${ic('edit', 16)}Edit</button>` : ''}<button class="btn g sm" onclick="shareMeeting('${id}')">${ic('share', 16)}Share</button></div>`);
}
function toggleAction(id, i) { const m = getDoc('meetings', id); const acts = (m.actions || []).map((a, k) => k === i ? { ...a, done: !a.done } : a); DB.update('meetings', id, { actions: acts }); }
async function addMeetingFile(id) { const files = await pickFiles('', true); if (!files.length) return; const m = getDoc('meetings', id); const L = [...(m.files || [])]; for (const f of files) { const x = await UPQ.add(f, 'meetings/' + id, { col: 'meetings', id, field: 'files' }); if (x) L.push(x); } DB.update('meetings', id, { files: L }); closeSheet(); viewMeeting(id); }
function shareMeeting(id) { const m = getDoc('meetings', id); shareText(m.title, `📝 *${m.title}*\n${fmtDay(m.date, 1)}${m.venue ? ' · ' + m.venue : ''}\n${m.decisions ? '\n*Decisions*\n' + m.decisions : ''}${(m.actions || []).length ? '\n\n*Action points*\n' + m.actions.map(a => `${a.done ? '✅' : '◻️'} ${a.task}${a.who ? ' – ' + a.who : ''}${a.due ? ' (by ' + fmtDay(a.due) + ')' : ''}`).join('\n') : ''}`); }

/* ---------- announcements ---------- */
function noticesAdmin() {
  const L = all('notices').filter(n => isRegional() || noticeFor(n) || n.areaId === myArea()).sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) || (y.date || '').localeCompare(x.date || ''));
  return `<div class="card"><div class="bar"><div class="sp small mut">Announcements show on everyone’s Home page${isArea() ? ' (yours go to your area)' : ''}.</div>${can.notice() ? '<button class="btn sm" onclick="editNotice()">' + ic('plus', 16) + 'Announcement</button>' : ''}</div></div><div class="card">${L.map(n => `<div class="bar" style="align-items:flex-start"><div class="sp">${noticeCard(n)}</div>${can.notice(n) ? `<button class="btn o sm" style="margin-top:.6rem" onclick="editNotice('${n.id}')">${ic('edit', 18)}</button>` : ''}</div>`).join('') || emptyBox('', 'No announcements yet.')}</div>`;
}
function editNotice(id) {
  const n = id ? getDoc('notices', id) : { date: today(), areaId: isRegional() ? '' : myArea() };
  const bd = sheet(id ? 'Edit announcement' : 'New announcement', `<form id="nf">${fld('Title', inp('title', n.title, 'required'))}${fld('Message', txa('body', n.body, 'required'))}<div class="f2">${fld('Who sees it', sel('areaId', isRegional() ? [['', 'Whole region'], ...areaOpts()] : [[myArea(), areaName(myArea())]], n.areaId))}${fld('Voice part', sel('part', [['', 'Everyone'], ...Object.entries(PARTS).map(([k, v]) => [k, v + 's only'])], n.part))}${fld('Audience', sel('audience', [['', 'Singers and leaders'], ['leaders', 'Leaders only']], n.audience))}${fld('Date', inp('date', n.date, 'type="date"'))}${fld('Hide after', inp('expires', n.expires, 'type="date"'))}</div>
  <label class="bar small" style="margin-bottom:.8rem"><input type="checkbox" name="pinned" ${n.pinned ? 'checked' : ''}> Pin to the top</label><div class="bar end">${id ? '<button type="button" class="btn o" id="ndel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn g" id="nshare">${ic('share', 16)}Also share</button><button class="btn">Save</button></div></form>`);
  const f = $('#nf', bd);
  const del = $('#ndel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this announcement?', 'Delete', 1)) DB.remove('notices', id); };
  const save = () => { const d = formData(f); if (!d.title) { toast('Type a title.'); return null; } if (!isRegional()) d.areaId = myArea(); if (id) DB.update('notices', id, d); else DB.add('notices', d); closeSheet(); return d; };
  f.onsubmit = e => { e.preventDefault(); save(); };
  $('#nshare', f).onclick = () => { const d = save(); if (d) shareText(d.title, `📣 *${d.title}*\n\n${d.body}\n\n– ${SET().choirName}`); };
}

/* Leadership → YPC coordinators: from each singer's YPC position (no app roles are given by this) */
LTABS.splice(2, 0, { id: 'ypc', name: 'YPC coordinators', ico: '' });
const POS_RANK = p => { const i = YPC_POS.indexOf(p); return i < 0 ? 99 : i; };
const leadArea = s => /Area|Zonal/.test(s.position || '') ? (s.posArea || s.areaId) : s.areaId;
function ypcRow(s) {
  const lives = s.posArea && s.posArea !== s.areaId ? ` · member at ${esc(s.congregation || '')} (${esc(areaName(s.areaId).replace(/^Lusaka /, ''))})` : (s.congregation ? ' · ' + esc(s.congregation) : '');
  return `<a class="row tap" href="${link('singer', s.id)}" style="text-decoration:none;color:inherit">${avatar(s)}<div class="grow"><b>${esc((s.title ? s.title + ' ' : '') + s.name)}</b><div class="tiny mut">${esc(s.position)}${lives}</div></div>${partOf(s) ? `<span class="chip ${partOf(s)}">${partOf(s)}</span>` : ''}</a>`;
}
function ypcCoordsOf(aid, q) {
  const L = all('singers').filter(s => s.position && s.status !== 'inactive' && leadArea(s) === aid && match(q || '', s.name, s.congregation, s.district, s.position));
  const top = L.filter(s => /Area|Zonal/.test(s.position)).sort(by(s => POS_RANK(s.position)));
  const byD = {}; L.filter(s => !/Area|Zonal/.test(s.position)).forEach(s => (byD[s.district || '(district not set)'] = byD[s.district || '(district not set)'] || []).push(s));
  return { top, byD, n: L.length };
}
function ypcLeaders() {
  const A = SET().areas; const q = VS.yq || '';
  return `<div class="card small mut">Taken from each member's <b>YPC position</b> (edit a singer to change it). This list does not change what anyone can do in the app.</div>
  <div class="card">${searchBox('yq', 'Search name, congregation, position…')}</div>
  ${A.map(a => { const C = ypcCoordsOf(a.id, q); return `<div class="card"><h2 style="margin-top:0">${esc(a.name)} <span class="chip">${C.n}</span></h2>
    <h3>Area &amp; zonal leadership</h3>${C.top.map(ypcRow).join('') || '<p class="small mut">Not set yet.</p>'}
    ${Object.keys(C.byD).sort().map(d => `<details><summary class="row tap"><b class="grow">${esc(d)}</b><span class="chip">${C.byD[d].length}</span></summary>${C.byD[d].sort(by(s => POS_RANK(s.position) + ' ' + (s.congregation || '') + s.name)).map(ypcRow).join('')}</details>`).join('')}</div>`; }).join('')}`;
}

/* ===================== Links: auditions, joining the choir, area registers, members from coordinators =====================
   Leaders share a link (WhatsApp, QR code). The person opens it – no account or sign-in needed – fills in the form and
   sends it. It arrives in "Auditions & registrations" for the leaders to accept. Each link carries a secret code; turning
   a link off or making a new code stops old links working (the database rules check the code). */
const LINK_TYPES = {
  profile: { name: 'Profiling & voice placement', ico: 'mic', color: 'purple', area: 1, desc: 'Send it whenever you want to know a member’s voice part: they sing the guided range test and the app suggests the part.' },
  join: { name: 'Join the choir register', ico: 'user', color: 'teal', area: 0, desc: 'New members fill in their registration details.' },
  register: { name: 'Area attendance register', ico: 'clipboard', color: 'blue', area: 1, desc: 'Apostle Area coordinators send in the register of a practice.' },
  members: { name: 'Selected members (coordinators)', ico: 'choir', color: 'orange', area: 1, desc: 'Coordinators type the details of each member they selected.' },
};
const SUB_ST = { new: ['New', 'warn'], accepted: ['Accepted', 'ok'], filed: ['Filed', 'ok'], declined: ['Declined', 'grey'] };
const inboxNew = () => all('submissions').filter(x => x.status === 'new' && inA(x)).length;
const linkURL = (type, code, areaId) => appLink() + '#/f/' + type + '/' + code + (areaId ? '/' + areaId : '');
const subName = x => (x.data || {}).name || (x.data || {}).coordinator || '(no name)';

/* ---------- the public pages ---------- */
const PUB = { type: '', stage: 'form', data: {}, rows: null, voice: null, photo: '', sent: false };
function viewPublic([type, code, areaId]) {
  const T = type === 'aud' ? { name: 'Audition' } : type === 'event' ? { name: 'Sign up' } : LINK_TYPES[type]; const st = SET();
  if (PUB.type !== type + '/' + code) Object.assign(PUB, { type: type + '/' + code, stage: 'form', data: { areaId: areaId || '' }, rows: null, voice: null, photo: '', sent: false });
  const head = `<div class="brand"><span class="logo"></span><h1>${esc(T ? T.name : 'Link')}</h1><div class="mut">${esc(st.choirName)} · ${esc(st.regionName)} region</div></div>`;
  let body;
  if (!T || !code) body = `<div class="card">${emptyBox('alert', 'This link is not complete. Ask the leader who sent it for the full link.')}</div>`;
  else if (PUB.sent) body = `<div class="card">${emptyBox('check', `<b>Thank you – it has been sent.</b><br>${type === 'profile' ? 'The leaders will look at your result and confirm your voice part.' : type === 'join' ? 'A leader will check your details and add you to the choir register.' : type === 'update' ? 'A leader will check the changes and save them.' : 'The leaders have received it.'}`, type === 'members' || type === 'register' ? `<button class="btn" onclick="PUB.sent=false;PUB.rows=null;PUB.data={areaId:'${esc(areaId || '')}'};PUB.photo='';render()">Send another</button>` : '')}</div>`;
  else if (type === 'aud') body = pubAud(code, areaId);
  else if (type === 'event') body = pubEvent(code, areaId);
  else body = ({ profile: pubProfile, join: pubJoin, register: pubRegister, members: pubMembers, update: pubUpdate })[type](areaId);
  $('#app').innerHTML = `<div class="auth" id="pub" style="max-width:40rem">${head}${ST.mode === 'local' ? `<div class="note">${ic('info', 18)}<span><b>Test mode</b> – what is sent stays on this device.</span></div>` : ''}${body}<p class="c tiny mut">NAC Music Management App ${MMA_VERSION} · ${esc(st.choirName)}</p></div>`;
  const f = $('#pubf'); if (f) { wirePlace(f); (PUB.rows || []).forEach((r, i) => wirePlace(f, 'm' + i + '_', () => (f.querySelector('[name=areaId]') || {}).value || '')); }
  if (f) f.onsubmit = e => { e.preventDefault(); if (type === 'aud') { if (AP.stage === 'details') audDetails(f); return; } if (type === 'event') { pubEventSend(code, areaId, f); return; } pubNext(type, code, areaId, f); };
  const ph = $('#pubph'); if (ph) ph.onclick = async () => { const [x] = await pickFiles('image/*'); if (!x) return; PUB.photo = await shrinkImage(x, type === 'register' ? 1200 : 360); render(); };
}
const pubKeep = f => { if (f) Object.assign(PUB.data, formData(f)); };
const areaSel = (areaId, v) => areaId ? `<input type="hidden" name="areaId" value="${esc(areaId)}"><div class="fld"><span>Apostle Area</span><b>${esc(areaName(areaId))}</b></div>` : fld('Apostle Area', sel('areaId', areaOpts('Choose…'), v, 'required'));
const congFields = d => placeFields(d.areaId || (PUB.data && PUB.data.areaId) || '', d);   // Rector District then Congregation drop-downs (Settings → Apostle Areas)

function pubProfile(areaId) {
  const d = PUB.data;
  if (PUB.stage === 'voice') return `<div class="card"><div class="bar"><b class="sp">Range test – ${esc(d.name || '')}</b><button class="btn o sm" onclick="vtAbort();PUB.stage='form';render()">Back</button></div></div>${vtBody('aud')}`;
  if (PUB.stage === 'send') { const R = PUB.voice; return `<form id="pubf" class="card"><h3>Ready to send</h3><p class="small"><b>${esc(d.name)}</b> · ${esc(showPhone(normPhone(d.phone)))} · ${esc(areaName(d.areaId))}</p>${R ? `<p class="small">Suggested part: <b>${PARTS[R.suggest] || '–'}</b> · comfortable ${noteName(R.comfLow)}–${noteName(R.comfHigh)} · full range ${noteName(R.low)}–${noteName(R.high)}.</p>` : ''}<div class="bar end"><button type="button" class="btn o" onclick="PUB.stage='voice';VT.step='intro';render()">Test again</button><button class="btn">Send my result</button></div><p class="err small" style="color:var(--bad)"></p></form>`; }
  return `<form id="pubf" class="card"><p class="small" style="margin-top:0">Fill in your details, then sing the do-re-mi range test (about 3 minutes, in a quiet place). The app suggests your voice part and a leader confirms it.</p>
  <div class="f2">${fld('Full name', inp('name', d.name, 'required autocomplete="name"'))}${fld('Phone number', inp('phone', d.phone, 'type="tel" inputmode="tel" required placeholder="097 123 4567"'))}${fld('Gender', sel('gender', [['', 'Choose…'], ['F', 'Female'], ['M', 'Male']], d.gender, 'required'))}
  ${areaSel(areaId, d.areaId)}${congFields(d)}${fld('I usually sing', sel('part', [['', 'Not sure'], ...Object.entries(PARTS)], d.part))}</div>
  <div class="bar end"><button class="btn">Next: range test</button></div><p class="err small" style="color:var(--bad)"></p></form>`;
}
function audUseVoice() { PUB.voice = VT.res; VT.step = 'intro'; PUB.stage = 'send'; render(); }

function pubJoin(areaId) {
  const d = PUB.data;
  return `<form id="pubf" class="card"><p class="small" style="margin-top:0">Fill in your details for the choir register. A leader checks them and adds you.</p>
  <h3>About you</h3><div class="f2">${fld('Full name', inp('name', d.name, 'required autocomplete="name"'))}${fld('Phone number', inp('phone', d.phone, 'type="tel" inputmode="tel" required'))}${fld('Gender', sel('gender', [['', 'Choose…'], ['F', 'Female'], ['M', 'Male']], d.gender, 'required'))}${fld('Date of birth', inp('dob', d.dob, 'type="date"'))}${fld('Email (if any)', inp('email', d.email, 'type="email"'))}${fld('Home address', inp('address', d.address))}</div>
  <h3>Church</h3><div class="f2">${areaSel(areaId, d.areaId)}${congFields(d)}${fld('Voice part (if known)', sel('part', [['', 'Not sure'], ...Object.entries(PARTS)], d.part))}</div>
  <h3>School / work</h3><div class="f2">${fld('School, college or work', inp('school', d.school))}${fld('Grade, year or occupation', inp('grade', d.grade))}</div>
  <h3>Parent / guardian and emergency</h3><div class="f2">${fld('Parent / guardian name', inp('gName', d.gName))}${fld('Guardian phone', inp('gPhone', d.gPhone, 'type="tel"'))}${fld('Emergency contact', inp('eName', d.eName))}${fld('Emergency phone', inp('ePhone', d.ePhone, 'type="tel"'))}</div>
  ${fld('Photo (optional)', `<div class="bar">${PUB.photo ? `<div class="av"><img src="${PUB.photo}"></div>` : ''}<button type="button" class="btn g sm" id="pubph">${ic('camera', 16)}${PUB.photo ? 'Change photo' : 'Add a photo'}</button></div>`)}
  <label class="small" style="display:flex;gap:.5rem;align-items:flex-start;margin:.6rem 0"><input type="checkbox" name="agree" required style="width:auto;margin-top:.2rem"> I agree that the choir leaders keep these details for the choir's work.</label>
  <div class="bar end"><button class="btn">Send</button></div><p class="err small" style="color:var(--bad)"></p></form>`;
}

function pubRegister(areaId) {
  const d = PUB.data;
  return `<form id="pubf" class="card"><p class="small" style="margin-top:0">Send the attendance register of a practice in your Apostle Area.</p>
  <div class="f2">${areaSel(areaId, d.areaId)}${fld('Your name (coordinator)', inp('coordinator', d.coordinator, 'required'))}${fld('Your phone', inp('phone', d.phone, 'type="tel" required'))}${fld('Date of the practice', inp('date', d.date || today(), 'type="date" required'))}${fld('Kind', sel('kind', [['sectional', 'Sectional / area practice'], ['full', 'Full rehearsal'], ['other', 'Other']], d.kind))}${fld('Venue', inp('venue', d.venue))}${fld('Started at', inp('start', d.start, 'type="time"'))}${fld('Led by', inp('leader', d.leader))}</div>
  <h3>How many came</h3><div class="f2">${Object.entries(PARTS).map(([k, v]) => fld(v, inp('n' + k, d['n' + k], 'type="number" min="0" inputmode="numeric"'))).join('')}</div>
  ${fld('Names of those present (one per line)', txa('present', d.present, 'style="min-height:8rem" placeholder="Mary Banda\nJohn Phiri"'))}${fld('Absent (one per line, optional)', txa('absent', d.absent))}${fld('Notes', txa('notes', d.notes))}
  ${fld('Photo of the paper register (optional)', `<div class="bar">${PUB.photo ? `<img src="${PUB.photo}" style="height:4rem;border-radius:8px">` : ''}<button type="button" class="btn g sm" id="pubph">${ic('camera', 16)}${PUB.photo ? 'Change photo' : 'Take / add a photo'}</button></div>`)}
  <div class="bar end"><button class="btn">Send the register</button></div><p class="err small" style="color:var(--bad)"></p></form>`;
}

function pubMembers(areaId) {
  const d = PUB.data; const rows = PUB.rows || (PUB.rows = [{}, {}, {}]);
  return `<form id="pubf" class="card"><p class="small" style="margin-top:0">Type the details of each member you selected. Add as many rows as you need.</p>
  <div class="f2">${areaSel(areaId, d.areaId)}${fld('Your name (coordinator)', inp('coordinator', d.coordinator, 'required'))}${fld('Your phone', inp('phone', d.phone, 'type="tel" required'))}${fld('Selected for', inp('purpose', d.purpose, 'placeholder="e.g. Easter concert, regional choir"'))}</div>
  ${rows.map((r, i) => `<div class="card" style="padding:.7rem;margin:.5rem 0"><div class="bar"><b class="sp small">Member ${i + 1}</b>${rows.length > 1 ? `<button type="button" class="btn o sm" onclick="pubRowDel(${i})">${ic('x', 16)}</button>` : ''}</div><div class="f2">${fld('Full name', inp('m' + i + '_name', r.name, i === 0 ? 'required' : ''))}${fld('Phone', inp('m' + i + '_phone', r.phone, 'type="tel"'))}${fld('Gender', sel('m' + i + '_gender', [['', '—'], ['F', 'Female'], ['M', 'Male']], r.gender))}${fld('Voice part', sel('m' + i + '_part', [['', 'Not sure'], ...Object.entries(PARTS)], r.part))}${placeFields(areaId || PUB.data.areaId || '', r, 'm' + i + '_', '')}</div></div>`).join('')}
  <div class="bar"><button type="button" class="btn g" onclick="pubRowAdd()">${ic('plus', 16)}Add a member</button><span class="sp"></span><button class="btn">Send ${plural(rows.length, 'member')}</button></div><p class="err small" style="color:var(--bad)"></p></form>`;
}
const pubRowsKeep = () => { const f = $('#pubf'); if (!f) return; const d = formData(f); PUB.rows = PUB.rows.map((r, i) => { const o = {}; ['name', 'phone', 'gender', 'part', 'congregation', 'district'].forEach(k => o[k] = d['m' + i + '_' + k] || ''); return o; }); ['coordinator', 'phone', 'purpose', 'areaId'].forEach(k => { if (d[k] != null) PUB.data[k] = d[k]; }); };
function pubRowAdd() { pubRowsKeep(); if (PUB.rows.length >= 80) return toast('80 members at most per sending – send the rest in another.'); PUB.rows.push({}); render(); setTimeout(() => { const el = document.querySelector(`[name=m${PUB.rows.length - 1}_name]`); if (el) el.focus(); }, 50); }
function pubRowDel(i) { pubRowsKeep(); PUB.rows.splice(i, 1); render(); }

async function pubNext(type, code, areaId, f) {
  const err = $('.err', f); err.textContent = '';
  if (type === 'members') pubRowsKeep(); else pubKeep(f);
  const d = PUB.data;
  if (type === 'profile' && PUB.stage === 'form') {
    if (!normPhone(d.phone)) { err.textContent = 'Please type a full phone number, e.g. 097 123 4567.'; return; }
    if (!d.gender) { err.textContent = 'Choose female or male.'; return; }
    VT.sid = 'aud'; VT.step = 'intro'; VT.gender = d.gender; PUB.stage = 'voice'; render(); return;
  }
  if (!normPhone(d.phone)) { err.textContent = 'Please type a full phone number, e.g. 097 123 4567.'; return; }
  if (!d.areaId) { err.textContent = 'Choose the Apostle Area.'; return; }
  const data = {}; const keep = { update: ['name', 'phone', 'newPhone', 'title', 'gender', 'dob', 'areaId', 'district', 'congregation', 'part', 'email', 'activities', 'note'], profile: ['name', 'phone', 'gender', 'congregation', 'district', 'part'], join: ['name', 'phone', 'gender', 'dob', 'email', 'address', 'congregation', 'district', 'part', 'school', 'grade', 'gName', 'gPhone', 'eName', 'ePhone'], register: ['coordinator', 'phone', 'date', 'kind', 'venue', 'start', 'leader', 'nS', 'nA', 'nT', 'nB', 'present', 'absent', 'notes'], members: ['coordinator', 'phone', 'purpose'] }[type];
  keep.forEach(k => { const v = d[k]; if (v != null && v !== '') data[k] = String(v).slice(0, 3000); });
  ['phone', 'gPhone', 'ePhone', 'newPhone'].forEach(k => { if (data[k]) data[k] = normPhone(data[k]) || data[k]; });
  const doc = { type, code, areaId: d.areaId, status: 'new', data };
  if (type === 'members') { const rows = PUB.rows.filter(r => r.name); if (!rows.length) { err.textContent = 'Type at least one member.'; return; } doc.rows = rows.map(r => ({ ...r, phone: normPhone(r.phone) || r.phone || '' })); }
  if (type === 'profile' && !PUB.voice) { err.textContent = 'Do the range test first.'; return; }
  if (type === 'profile' && PUB.voice) { const R = PUB.voice; doc.voice = { low: R.low, high: R.high, comfLow: R.comfLow, comfHigh: R.comfHigh, suggest: R.suggest || '' }; }
  if (PUB.photo && (type === 'join' || type === 'register')) doc.photo = PUB.photo;
  const btn = f.querySelector('button.btn:not(.o):not(.g)') || f.querySelector('button[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
  try {
    if (ST.mode === 'fire' && !navigator.onLine) throw { code: 'offline' };
    await Promise.race([DB.setNow('submissions', uid(20), doc, false), sleep(25000).then(() => { throw { code: 'slow' }; })]);
    PUB.sent = true; PUB.stage = 'form'; render(); window.scrollTo(0, 0);
  } catch (e) {
    console.warn(e); if (btn) { btn.disabled = false; btn.textContent = 'Try again'; }
    err.textContent = e.code === 'permission-denied' ? 'This link is switched off or out of date. Ask the leader for the new link.' : e.code === 'offline' ? 'There is no internet. Connect and tap the button again.' : e.code === 'slow' ? 'The internet is very slow. It may still arrive – wait a moment, or try again.' : 'Could not send: ' + (e.message || e.code || e);
  }
}

/* ---------- leaders: "Auditions & registrations" ---------- */
PAGES.inbox = ([tab]) => {
  if (!can.inbox()) return `<div class="card">${emptyBox('lock', 'You have no access to auditions and registrations. An admin can give it in Settings → Access.')}</div>`;
  tab = tab || 'new';
  const S = all('submissions').filter(x => inA(x)).sort(by(x => x.createdAt || '', -1));
  const tabs = [{ id: 'new', name: `New (${S.filter(x => x.status === 'new').length})` }, ...Object.entries(LINK_TYPES).map(([k, t]) => ({ id: k, name: t.name.replace(' (coordinators)', '') })), { id: 'links', name: 'Links', show: () => can.links() }];
  let h = pageHead('Auditions & registrations', 'What people sent through the links') + segTabs(tabs, tab, t => link('inbox', t));
  if (tab === 'links') return h + linksPage();
  const L = S.filter(x => tab === 'new' ? x.status === 'new' : x.type === tab);
  h += `<div class="card">${L.length ? L.map(x => { const T = LINK_TYPES[x.type] || {}; const [stn, stc] = SUB_ST[x.status] || SUB_ST.new; return `<div class="row tap" onclick="viewSub('${x.id}')">${tileIc(T.ico || 'file', T.color || 'slate')}<div class="grow"><b>${esc(subName(x))}</b><div class="small mut">${esc(T.name || x.type)} · ${esc(areaName(x.areaId))} · ${fmtDay(isoDay(x.createdAt || Date.now()))}</div><div class="tiny">${x.type === 'members' ? plural((x.rows || []).length, 'member') + (x.data.purpose ? ' · ' + esc(x.data.purpose) : '') : x.type === 'register' ? esc(fmtDay(x.data.date)) + ' · ' + (sum(['S', 'A', 'T', 'B'], k => +x.data['n' + k] || 0) || (x.data.present || '').split('\n').filter(Boolean).length) + ' present' : x.voice ? 'Voice test: ' + (PARTS[x.voice.suggest] || '–') + ' · ' + noteName(x.voice.low) + '–' + noteName(x.voice.high) : esc(x.data.congregation || '')}</div></div><span class="chip ${stc}">${stn}</span></div>`; }).join('') : emptyBox(tab === 'new' ? 'check' : 'mail', tab === 'new' ? 'Nothing new.' : 'Nothing here yet.', can.links() ? `<a class="btn" href="${link('inbox', 'links')}">Share the links</a>` : '')}</div>`;
  if (tab === 'register' && L.length) h += `<div class="bar"><button class="btn g sm" onclick="exportRegisters()">${ic('download', 16)}Export registers</button></div>`;
  return h;
};
function viewSub(id) {
  const x = getDoc('submissions', id); if (!x) return; const d = x.data || {}; const T = LINK_TYPES[x.type] || {}; const edit = can.inboxEdit(x);
  const row = (k, v) => v ? `<tr><th style="width:38%">${k}</th><td style="white-space:pre-wrap">${esc(v)}</td></tr>` : '';
  let body = `<div class="small mut">${esc(T.name)} · ${esc(areaName(x.areaId))} · sent ${fmtDay(isoDay(x.createdAt || Date.now()))} ${esc(hm(x.createdAt))}${x.handledBy ? ' · handled by ' + esc(x.handledBy) : ''}</div>`;
  if (x.photo) body += `<div style="margin:.6rem 0"><img src="${x.photo}" style="max-width:100%;max-height:22rem;border-radius:10px"></div>`;
  if (x.type === 'profile' || x.type === 'join') {
    body += `<table class="t" style="margin-top:.5rem">${row('Name', d.name)}${row('Phone', showPhone(d.phone))}${row('Gender', { F: 'Female', M: 'Male' }[d.gender])}${row('Date of birth', d.dob && fmtDay(d.dob) + (ageOf(d.dob) !== '' ? ' (' + ageOf(d.dob) + ')' : ''))}${row('Congregation', d.congregation)}${row('District', d.district)}${row('Voice part given', PARTS[d.part])}${row('Email', d.email)}${row('Address', d.address)}${row('School / work', [d.school, d.grade].filter(Boolean).join(' · '))}${row('Guardian', [d.gName, showPhone(d.gPhone)].filter(Boolean).join(' · '))}${row('Emergency', [d.eName, showPhone(d.ePhone)].filter(Boolean).join(' · '))}${row('Experience', d.experience)}${row('Why join', d.why)}</table>`;
    if (x.voice) { const R = x.voice; body += `<h3>Voice test</h3><div class="grid k"><div class="kpi c1"><b>${PARTS[R.suggest] || '–'}</b><span>Suggested part</span></div><div class="kpi"><b>${noteName(R.comfLow)}–${noteName(R.comfHigh)}</b><span>Comfortable</span></div><div class="kpi"><b>${noteName(R.low)}–${noteName(R.high)}</b><span>Full range</span></div></div>${rangeBar(R.low, R.high, R.comfLow, R.comfHigh)}`; }
  }
  if (x.type === 'register') body += `<table class="t" style="margin-top:.5rem">${row('Coordinator', d.coordinator + (d.phone ? ' · ' + showPhone(d.phone) : ''))}${row('Date', fmtDay(d.date, 1) + (d.start ? ' · ' + fmtTime(d.start) : ''))}${row('Kind', { sectional: 'Sectional / area practice', full: 'Full rehearsal', other: 'Other' }[d.kind])}${row('Venue', d.venue)}${row('Led by', d.leader)}${row('Numbers', ['S', 'A', 'T', 'B'].map(k => PARTS[k] + ' ' + (d['n' + k] || 0)).join(' · '))}${row('Present', d.present)}${row('Absent', d.absent)}${row('Notes', d.notes)}</table>`;
  if (x.type === 'update') body += updViewBody(x);
  if (x.type === 'members') body += `<table class="t" style="margin-top:.5rem">${row('Coordinator', d.coordinator + (d.phone ? ' · ' + showPhone(d.phone) : ''))}${row('Selected for', d.purpose)}</table><h3>${plural((x.rows || []).length, 'member')}</h3>${(x.rows || []).map((r, i) => { const ex = findSinger(r); return `<label class="row" style="cursor:pointer">${edit && x.status === 'new' ? `<input type="checkbox" data-mr="${i}" ${ex ? '' : 'checked'} style="width:auto">` : ''}<div class="grow"><b>${esc(r.name)}</b><div class="tiny mut">${esc([showPhone(r.phone), { F: 'Female', M: 'Male' }[r.gender], r.congregation, r.district].filter(Boolean).join(' · '))}</div>${ex ? `<div class="tiny"><span class="chip ok">already a singer: ${esc(ex.name)}</span></div>` : ''}</div>${partChip(r.part)}</label>`; }).join('')}`;
  const acts = [];
  if (edit && x.status === 'new') {
    if (x.type === 'profile') { const ex = findSinger(d); acts.push(ex ? `<button class="btn ok" id="sbok">Save to ${esc(ex.name)}’s profile</button>` : `<button class="btn ok" id="sbok">Not in the register – add as singer</button>`); }
    if (x.type === 'join') acts.push(`<button class="btn ok" id="sbok">Accept – add to the register</button>`);
    if (x.type === 'update') acts.push(`<button class="btn ok" id="sbok">Save the ticked changes</button>`);
    if (x.type === 'members') acts.push(`${all('concerts').filter(c => c.status !== 'cancelled' && (!c.date || c.date >= today())).length ? `<select id="sbcon" style="width:auto"><option value="">Not in a concert</option>${upcomingConcerts().map(c => `<option value="${c.id}">Add to: ${esc(c.name)}</option>`).join('')}</select>` : ''}<button class="btn ok" id="sbok">Add the ticked members</button>`);
    if (x.type === 'register') acts.push(`<button class="btn ok" id="sbok">File the register</button>`);
    acts.push(`<button class="btn o" id="sbno">Decline</button>`);
  }
  const ph = d.phone; if (ph) acts.push(`<a class="btn g sm" href="${waLink(ph, '')}" target="_blank" rel="noopener">${ic('chat', 16)}WhatsApp</a>`);
  if (edit) acts.push(`<button class="btn o sm" id="sbdel">${ic('trash', 16)}Delete</button>`);
  const bd = sheet(subName(x), body + `<div class="bar" style="margin-top:.9rem">${acts.join('')}</div>`);
  const ok = $('#sbok', bd); if (ok) ok.onclick = () => acceptSub(id, bd);
  const no = $('#sbno', bd); if (no) no.onclick = () => { DB.update('submissions', id, { status: 'declined', handledBy: ME().name || ME().id, handledAt: nowISO() }); closeSheet(); toast('Declined'); };
  const del = $('#sbdel', bd); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this permanently? It cannot be undone.', 'Delete', 1)) DB.remove('submissions', id); };
}
const findSinger = r => { const p = normPhone(r.phone); return all('singers').find(s => (p && (getDoc('singerPrivate', s.id) || {}).phone === p) || (r.name && s.name.trim().toLowerCase() === String(r.name).trim().toLowerCase())); };
function newSingerFrom(d, areaId, extra = {}) {
  const pub = { name: d.name, gender: d.gender || '', areaId, district: d.district || '', congregation: d.congregation || '', joined: today(), status: 'active', ...extra };
  if (d.part) pub.part = d.part;
  const sid = DB.add('singers', pub);
  if (can.contacts({ areaId })) DB.set('singerPrivate', sid, { areaId, dob: d.dob || '', phone: normPhone(d.phone) || '', email: d.email || '', address: d.address || '', school: d.school || '', grade: d.grade || '', gName: d.gName || '', gPhone: normPhone(d.gPhone) || '', eName: d.eName || '', ePhone: normPhone(d.ePhone) || '' });
  return sid;
}
function acceptSub(id, bd) {
  const x = getDoc('submissions', id); const d = x.data || {}; const done = { handledBy: ME().name || ME().id, handledAt: nowISO() };
  if (x.type === 'register') { DB.update('submissions', id, { status: 'filed', ...done }); closeSheet(); toast('Register filed'); return; }
  if (x.type === 'update') return acceptUpdate(id, bd);
  if (!can.singer({ areaId: x.areaId })) return toast('You may not add singers in this Apostle Area (Settings → Access).');
  if (x.type === 'members') {
    const pick = $$('[data-mr]', bd).filter(i => i.checked).map(i => +i.dataset.mr); const con = ($('#sbcon', bd) || {}).value;
    const ids = []; (x.rows || []).forEach((r, i) => { const ex = findSinger(r); if (pick.includes(i)) ids.push(newSingerFrom(r, x.areaId)); else if (ex && con) ids.push(ex.id); });
    if (con && ids.length) { const patch = {}; ids.forEach(sid => patch['members.' + sid] = { part: (getDoc('singers', sid) || {}).part || '', status: 'confirmed', added: today() }); DB.update('concerts', con, patch); }
    DB.update('submissions', id, { status: 'accepted', singerIds: ids, ...done }); closeSheet(); toast(plural(pick.length, 'singer') + ' added' + (con ? ' and put in the concert choir' : '')); return;
  }
  const ex = findSinger(d);
  const go2 = sid => { DB.update('submissions', id, { status: 'accepted', singerIds: [sid], ...done }); closeSheet();
    const msg = `Hello ${(d.name || '').split(' ')[0]}, welcome to the ${SET().choirName}! 🎶\nInstall the choir app and tap *Join* with this phone number:\n${appLink()}`;
    sheet('Accepted', `<p><b>${esc(d.name)}</b> is now in the choir register.</p><p class="small">Send them the app link so they can join with their phone number and a PIN:</p><div class="bar"><a class="btn" href="${waLink(d.phone, msg)}" target="_blank" rel="noopener">${ic('chat', 16)}Send on WhatsApp</a><a class="btn g" href="${link('singer', sid)}" onclick="closeSheet()">Open the profile</a></div>`); };
  const voice = x.voice ? { voice: { ...x.voice, at: x.createdAt || nowISO(), method: 'piano', by: 'link', history: [], quality: '', note: '' } } : {};
  if (x.type === 'profile' && ex) { const old = ex.voice || {}; const hist = (old.history || []).slice(-4); if (old.low != null) hist.push({ low: old.low, high: old.high, at: old.at }); DB.update('singers', ex.id, { voice: { ...voice.voice, history: hist }, ...(d.gender && !ex.gender ? { gender: d.gender } : {}) }); DB.update('submissions', id, { status: 'accepted', singerIds: [ex.id], ...done }); closeSheet(); toast('Saved – confirm the part on ' + ex.name + '’s page'); go('singer', ex.id, 'voice'); return; }
  if (ex) { ask(`<b>${esc(ex.name)}</b> is already a singer${ex.areaId !== x.areaId ? ' in ' + esc(areaName(ex.areaId)) : ''}. Add the new details to that profile instead of making a second one?`, 'Use the existing profile').then(yes => { if (yes) { DB.update('singers', ex.id, { ...voice, ...(x.photo && !ex.photo ? { photo: x.photo } : {}) }); go2(ex.id); } else go2(newSingerFrom(d, x.areaId, { ...voice, ...(x.photo ? { photo: x.photo } : {}) })); }); return; }
  go2(newSingerFrom(d, x.areaId, { ...voice, ...(x.photo ? { photo: x.photo } : {}) }));
}
function exportRegisters() {
  const L = all('submissions').filter(x => x.type === 'register' && inA(x)).sort(by(x => x.data.date || ''));
  const rows = [['Date', 'Apostle Area', 'Kind', 'Venue', 'Coordinator', 'Soprano', 'Alto', 'Tenor', 'Bass', 'Names present', 'Absent', 'Status']];
  L.forEach(x => { const d = x.data; rows.push([d.date, areaName(x.areaId), d.kind, d.venue, d.coordinator, d.nS, d.nA, d.nT, d.nB, (d.present || '').split('\n').filter(Boolean).join('; '), (d.absent || '').split('\n').filter(Boolean).join('; '), (SUB_ST[x.status] || [''])[0]]); });
  download('Area registers.csv', csv(rows), 'text/csv');
}

/* ---------- managing the links (who can open them, sharing, QR codes) ---------- */
function linksPage() {
  return `<div class="card small mut">Share a link on WhatsApp or show its QR code. People open it without an account. Switch a link off, or make a new code, to stop an old link working.</div>` + Object.entries(LINK_TYPES).map(([k, T]) => {
    const L = getDoc('links', k) || {}; const on = L.on && L.code;
    const urls = on ? (T.area ? SET().areas.map(a => [a.name, linkURL(k, L.code, a.id)]).concat([['Any area (they choose)', linkURL(k, L.code)]]) : [['', linkURL(k, L.code)]]) : [];
    return `<div class="card"><div class="bar">${tileIc(T.ico, T.color)}<div class="sp"><b>${esc(T.name)}</b><div class="small mut">${esc(T.desc)}</div></div><span class="chip ${on ? 'ok' : 'grey'}">${on ? 'On' : 'Off'}</span></div>
    ${on ? urls.map(([nm, u]) => `<div class="row">${nm ? `<div class="grow"><b class="small">${esc(nm)}</b></div>` : '<div class="grow"></div>'}<button class="btn g sm" onclick="shareLink('${k}',${JSON.stringify(u).replace(/"/g, '&quot;')},${JSON.stringify(nm).replace(/"/g, '&quot;')})">${ic('share', 16)}Share</button><button class="btn g sm" onclick="qrLink(${JSON.stringify(u).replace(/"/g, '&quot;')},${JSON.stringify(T.name + (nm ? ' – ' + nm : '')).replace(/"/g, '&quot;')})">${ic('grid', 16)}QR</button><button class="btn g sm" onclick="copyText(${JSON.stringify(u).replace(/"/g, '&quot;')})">${ic('link', 16)}Copy</button></div>`).join('') : ''}
    <div class="bar" style="margin-top:.5rem">${on ? `<button class="btn o sm" onclick="setLink('${k}',false)">Switch off</button><button class="btn o sm" onclick="setLink('${k}','new')">${ic('refresh', 16)}New code (old links stop)</button>` : `<button class="btn sm" onclick="setLink('${k}',true)">Switch on</button>`}</div></div>`;
  }).join('');
}
async function setLink(k, v) {
  const L = getDoc('links', k) || {};
  if (v === 'new' && !await ask('Make a new code? Everyone with the old link will need the new one.', 'New code')) return;
  const patch = v === false ? { on: false } : { on: true, code: v === 'new' || !L.code ? uid(10) : L.code };
  if (getDoc('links', k)) DB.update('links', k, patch); else DB.set('links', k, patch);
  toast(v === false ? 'Link switched off' : 'Link is on');
}
function shareLink(k, u, nm) {
  const T = LINK_TYPES[k]; const st = SET();
  const txt = { profile: `🎤 *${st.choirName} – voice profiling*${nm ? ' (' + nm + ')' : ''}\nPlease open this link and sing the short do-re-mi range test on your phone (quiet place, about 3 minutes). The app suggests your voice part:\n${u}`,
    join: `📝 *${st.choirName} – choir register*\nPlease fill in your details for the choir register:\n${u}`,
    register: `📋 *${st.choirName} – attendance register*${nm ? ' (' + nm + ')' : ''}\nCoordinators: send the register of each practice here:\n${u}`,
    members: `👥 *${st.choirName} – selected members*${nm ? ' (' + nm + ')' : ''}\nCoordinators: type the details of the members you selected here:\n${u}` }[k];
  shareText(T.name, txt);
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Link copied'); } catch (e) { sheet('Link', `<textarea style="min-height:6rem" onclick="this.select()">${esc(t)}</textarea>`); } }
function qrLink(u, title) {
  const c = qrCanvas(u, 10); const bd = sheet(title, `<div class="c"><div id="qrb" style="display:inline-block;background:#fff;padding:.5rem;border-radius:10px"></div><p class="small mut" style="word-break:break-all">${esc(u)}</p><div class="bar" style="justify-content:center"><button class="btn g" id="qrdl">${ic('download', 16)}Save picture</button><button class="btn g" id="qrpr">${ic('print', 16)}Print</button></div></div>`);
  c.style.width = 'min(70vw,18rem)'; $('#qrb', bd).appendChild(c);
  $('#qrdl', bd).onclick = () => c.toBlob(b => download(title.replace(/[^\w –-]+/g, '') + ' QR.png', b, 'image/png'));
  $('#qrpr', bd).onclick = () => printDoc(title, 'body{font-family:sans-serif;text-align:center;padding:2rem}img{width:12cm}h1{font-size:1.6rem}', `<h1>${esc(title)}</h1><p>${esc(SET().choirName)}</p><img src="${c.toDataURL()}"><p style="font-size:.8rem;word-break:break-all">${esc(u)}</p>`);
}

/* ===================== Concert auditions: sing a test part to the instrumental, the app scores it out of 100 =====================
   For each concert the leaders choose audition songs per voice part (NEH / CHC hymns – a challenging part for each voice)
   and a qualifying mark. The singer opens the concert's audition link (no account), picks the part and song, and sings
   with earphones while the other three parts play. The app listens and scores: accuracy (right notes), pitch (in tune),
   note values (on time, held long enough) and phrasing (steady, phrases held through). 5 tries in the first sitting,
   3 more from the next day. Who reaches the mark goes on to Profiling (voice placement) and can be selected for the concert. */
const AUD_DEF = { mark: 65, markPart: {}, songs: { S: [], A: [], T: [], B: [] }, w: { acc: 35, pit: 25, val: 25, phr: 15 }, tries1: 5, tries2: 3, gap: 1 };
const AUDCRIT = [['acc', 'Accuracy', 'the right notes'], ['pit', 'Pitch', 'in tune'], ['val', 'Note values', 'on time, held long enough'], ['phr', 'Phrasing', 'steady, phrases held through']];
const AUDLIB = {};
const audLib = book => AUDLIB[book] || (AUDLIB[book] = fetch('aud/aud_' + book + '.json').then(r => r.json()).catch(() => { delete AUDLIB[book]; return {}; }));
const audCfg = c => ({ ...AUD_DEF, ...((c && c.audition) || {}), songs: { ...AUD_DEF.songs, ...(((c && c.audition) || {}).songs || {}) }, w: { ...AUD_DEF.w, ...(((c && c.audition) || {}).w || {}) } });
const audMark = (cfg, part) => +((cfg.markPart || {})[part] || cfg.mark || 65);
const audId = async (cid, phone) => cid + '_' + (await sha(normPhone(phone) + ':' + cid)).slice(0, 24);
const songLabel = s => `${s.book} ${s.n}${s.t ? ' – ' + s.t : ''}`;
const pctC = x => Math.round(Math.max(0, Math.min(1, x)) * 100);

/* ---------- the scoring (also tested on its own) ----------
   ref: [[start, length, midi], …] of the singer's part; frames: [{t, m}] heard (m = null when no clear note) */
function audScore(ref, frames, w) {
  w = w || AUD_DEF.w;
  const fold = (m, n) => { let d = (m - n) % 12; if (d > 6) d -= 12; if (d < -6) d += 12; return d * 100; };   // cents away, octave left out
  const voiced = frames.filter(f => f.m != null);
  // the singer hears the music a little late on some phones: find the best small shift first
  let off = 0, bestHit = -1;
  // only the delay a phone can add is allowed for – a singer who is late stays late
  for (let o = -0.12; o <= 0.22; o += 0.02) { let h = 0; let j = 0;
    for (const f of voiced) { const t = f.t - o; while (j < ref.length && ref[j][0] + ref[j][1] < t) j++; for (let k = Math.max(0, j - 1); k < Math.min(ref.length, j + 2); k++) { const [s, d, n] = ref[k]; if (t >= s && t < s + d && Math.abs(fold(f.m, n)) <= 60) { h++; break; } } }
    if (h > bestHit) { bestHit = h; off = o; } }
  const F = frames.map(f => ({ t: f.t - off, m: f.m }));
  const dt = F.length > 1 ? Math.max(0.01, (F[F.length - 1].t - F[0].t) / (F.length - 1)) : 0.03;
  const notes = ref.map(([s, d, n]) => {
    const a = s + Math.min(0.07, d * 0.2), b = s + d - Math.min(0.06, d * 0.15);
    const inW = F.filter(f => f.t >= a && f.t <= b); const expect = Math.max(1, Math.round((b - a) / dt));
    const good = inW.filter(f => f.m != null && Math.abs(fold(f.m, n)) <= 50);
    const near = inW.filter(f => f.m != null && Math.abs(fold(f.m, n)) <= 100);
    const hitFrac = good.length / expect; const hit = hitFrac >= 0.4;
    const errs = near.map(f => Math.abs(fold(f.m, n))).sort((x, y) => x - y); const med = errs.length ? errs[errs.length >> 1] : 100;
    const on = F.find(f => f.t >= s - 0.25 && f.t <= s + Math.min(0.35, d) && f.m != null && Math.abs(fold(f.m, n)) <= 60);
    const onErr = on ? Math.abs(on.t - s) : 0.35;
    const g2 = F.filter(f => f.t >= s - 0.1 && f.t <= s + d + 0.1 && f.m != null && Math.abs(fold(f.m, n)) <= 60);
    const held = g2.length ? Math.min(1, (g2[g2.length - 1].t - g2[0].t + dt) / d) : 0;
    const mean = good.length ? good.reduce((x, f) => x + fold(f.m, n), 0) / good.length : 0;
    const sd = good.length > 2 ? Math.sqrt(good.reduce((x, f) => x + (fold(f.m, n) - mean) ** 2, 0) / good.length) : 40;
    return { s, d, n, hit, med, onErr, held, sd, cover: Math.min(1, inW.filter(f => f.m != null).length / expect) };
  });
  const D = notes.reduce((x, q) => x + q.d, 0) || 1;
  const acc = notes.reduce((x, q) => x + (q.hit ? q.d : 0), 0) / D;
  const hits = notes.filter(q => q.hit); const Dh = hits.reduce((x, q) => x + q.d, 0);
  const pit = Dh ? hits.reduce((x, q) => x + q.d * Math.max(0, Math.min(1, 1 - (q.med - 12) / 38)), 0) / Dh * acc * acc : 0;   // wrong notes also spoil the tuning mark
  const val = notes.reduce((x, q) => x + q.d * (q.hit ? 0.5 * Math.max(0, Math.min(1, 1 - (q.onErr - 0.05) / 0.17)) + 0.5 * Math.min(1, q.held / 0.8) : 0), 0) / D;
  // phrases: notes joined without a rest; inside a phrase the voice should not drop out, the last note should be held, the tone steady
  const phrases = []; let cur = [];
  notes.forEach((q, i) => { cur.push(q); const nx = notes[i + 1]; if (!nx || nx.s - (q.s + q.d) > 0.18) { phrases.push(cur); cur = []; } });
  const phr = phrases.length ? phrases.reduce((x, P) => { const cont = P.reduce((y, q) => y + q.cover * q.d, 0) / (P.reduce((y, q) => y + q.d, 0) || 1); const last = P[P.length - 1]; const hold = last.hit ? Math.min(1, last.held / 0.8) : 0; const st = P.filter(q => q.hit); const steady = st.length ? st.reduce((y, q) => y + Math.max(0, Math.min(1, 1 - (q.sd - 10) / 30)), 0) / st.length : 0; return x + (0.4 * cont + 0.3 * hold + 0.3 * steady); }, 0) / phrases.length * acc * acc : 0;
  const sumW = (w.acc + w.pit + w.val + w.phr) || 100;
  const total = Math.round((acc * w.acc + pit * w.pit + val * w.val + phr * w.phr) / sumW * 100);
  return { total, acc: pctC(acc), pit: pctC(pit), val: pctC(val), phr: pctC(phr), off: Math.round(off * 100) / 100, notes: notes.map(q => q.hit ? (q.med <= 25 ? 2 : 1) : 0) };
}

/* ---------- live singing: instrumental (other parts), count-in, microphone, recording ---------- */
const AUS = { run: 0, stream: null, ctx: null, raf: 0 };
async function audMic() {
  if (AUS.stream && AUS.stream.active) return AUS.stream;
  AUS.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); return AUS.stream;
}
function audStop() { AUS.run++; cancelAnimationFrame(AUS.raf); try { AUS.rec && AUS.rec.state !== 'inactive' && AUS.rec.stop(); } catch (e) { } (AUS.nodes || []).forEach(n => { try { n.stop(); } catch (e) { } }); AUS.nodes = []; }
function audRelease() { audStop(); if (AUS.stream) { AUS.stream.getTracks().forEach(t => t.stop()); AUS.stream = null; } }
const audCtx = () => { if (!AUS.ctx || AUS.ctx.state === 'closed') AUS.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (AUS.ctx.state === 'suspended') AUS.ctx.resume(); return AUS.ctx; };
/* earphone check: a tone plays; if the microphone hears it clearly, the music would spoil the score */
async function audEarCheck() {
  const ctx = audCtx(); const st = await audMic(); const src = ctx.createMediaStreamSource(st); const an = ctx.createAnalyser(); an.fftSize = 4096; src.connect(an);
  const bin = Math.round(1000 / (ctx.sampleRate / an.fftSize)); const f = new Float32Array(an.frequencyBinCount);
  const level = async ms => { let mx = -200; const t = performance.now(); while (performance.now() - t < ms) { an.getFloatFrequencyData(f); mx = Math.max(mx, f[bin], f[bin - 1], f[bin + 1]); await sleep(40); } return mx; };
  const quiet = await level(500);
  const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 1000; g.gain.value = 0.25; o.connect(g).connect(ctx.destination); o.start(); const loud = await level(900); o.stop();
  src.disconnect(); return loud - quiet < 18;   // true = earphones (the phone did not hear the tone)
}
async function audSing(song, part, onFrame) {
  const my = ++AUS.run; const ctx = audCtx(); await pianoLoad(ctx); const st = await audMic();
  const ref = song[part]; const q = song.q || 0.6, beats = song.m || 4;
  const lead = beats * q + 0.6; const t0 = ctx.currentTime + lead;   // the song starts after one bar of count-in
  AUS.nodes = [];
  // count-in clicks + the singer's starting note
  for (let i = 0; i < beats; i++) { const tt = t0 - (beats - i) * q; const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = i === 0 ? 1600 : 1200; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(.25, tt + .005); g.gain.exponentialRampToValueAtTime(.001, tt + .06); o.connect(g).connect(ctx.destination); o.start(tt); o.stop(tt + .08); AUS.nodes.push(o); }
  AUS.nodes.push(pianoNote(ctx, ref[0][2], t0 - beats * q, beats * q * 0.9, .5));
  // the other three parts
  'SATB'.split('').filter(p => p !== part).forEach(p => (song[p] || []).forEach(([s, d, n]) => { const x = pianoNote(ctx, n, t0 + s, Math.max(.12, d * .95), .3); if (x) AUS.nodes.push(x); }));
  // recording (kept for the leaders)
  let chunks = []; AUS.rec = null;
  try { const mt = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (mt) { AUS.rec = new MediaRecorder(st, { mimeType: mt, audioBitsPerSecond: 24000 }); AUS.rec.ondataavailable = e => e.data.size && chunks.push(e.data); AUS.rec.start(1000); } } catch (e) { AUS.rec = null; }
  const src = ctx.createMediaStreamSource(st); const an = ctx.createAnalyser(); an.fftSize = 2048; src.connect(an); const buf = new Float32Array(an.fftSize);
  const lat = (ctx.outputLatency || 0.04) + (ctx.baseLatency || 0.01) + 0.03;
  const frames = []; const end = song.d + 0.6;
  return new Promise(res => {
    let last = 0;
    const loop = now => {
      if (my !== AUS.run) { src.disconnect(); return res(null); }
      AUS.raf = requestAnimationFrame(loop);
      const t = ctx.currentTime - t0 - lat;
      if (now - last >= 28) { last = now; an.getFloatTimeDomainData(buf); const f = detectPitch(buf, ctx.sampleRate); const m = f ? hz2midi(f) : null; const okm = m != null && m > 33 && m < 90 ? m : null; if (t >= -0.3) frames.push({ t, m: okm }); onFrame && onFrame(t, okm, frames); }
      if (t > end) { cancelAnimationFrame(AUS.raf); src.disconnect();
        const fin = blob => res({ frames, blob });
        if (AUS.rec && AUS.rec.state !== 'inactive') { AUS.rec.onstop = () => fin(chunks.length ? new Blob(chunks, { type: AUS.rec.mimeType }) : null); AUS.rec.stop(); } else fin(null); }
    };
    AUS.raf = requestAnimationFrame(loop);
  });
}
/* the moving picture: the part's notes as bars, what the singer sings as a line, the words below */
function audDraw(song, part, t, frames) {
  const cv = $('#audcv'); if (!cv) return; const W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== W) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
  const ref = song[part]; const lo = Math.min(...ref.map(x => x[2])) - 3, hi = Math.max(...ref.map(x => x[2])) + 3;
  const span = 6, x0 = t - 1.5; const X = s => (s - x0) / span * W, Y = m => H - (m - lo) / (hi - lo) * H;
  g.fillStyle = 'rgba(31,78,156,.08)'; for (let m = Math.ceil(lo); m <= hi; m++) if ([1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12)) g.fillRect(0, Y(m + .5), W, (H / (hi - lo)));
  ref.forEach(([s, d, n]) => { if (s + d < x0 || s > x0 + span) return; g.fillStyle = s <= t && t < s + d ? '#1f4e9c' : 'rgba(31,78,156,.45)'; g.fillRect(X(s), Y(n) - 5, Math.max(3, d / span * W - 2), 10); });
  g.strokeStyle = '#e0457b'; g.lineWidth = 3; g.beginPath(); let pen = false;
  frames.forEach(f => { if (f.t < x0 || f.m == null) { pen = false; return; } const near = ref.find(r => f.t >= r[0] - .3 && f.t <= r[0] + r[1] + .3); let m = f.m; if (near) { while (m - near[2] > 6) m -= 12; while (near[2] - m > 6) m += 12; } const x = X(f.t), y = Y(m); if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y); }); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(t), 0); g.lineTo(X(t), H); g.stroke();
  const wEl = $('#audw'); if (wEl && song.w) { const i = song.w.findIndex(x => x[0] > t) - 1; const k = i < 0 ? -1 : i; const a = Math.max(0, k - 3), b = Math.min(song.w.length, k + 6); wEl.innerHTML = song.w.slice(a, b).map((x, j) => `<span style="${a + j === k ? 'color:var(--acc);font-weight:800' : 'opacity:.6'}">${esc(x[1])}</span>`).join(' '); }
  const cEl = $('#audcount'); if (cEl) cEl.textContent = t < 0 ? (Math.ceil(-t / (song.q || .6)) || '') : '';
}

/* ---------- the public audition page (#/f/aud/<code>/<concert id>) ---------- */
const AP = { key: '', cfg: null, err: '', stage: 'details', d: {}, rec: null, part: '', song: null, res: null, busy: false };
function pubAud(code, cid) {
  if (AP.key !== code + '/' + cid) { Object.assign(AP, { key: code + '/' + cid, cfg: null, err: '', stage: 'details', d: {}, rec: null, part: '', song: null, res: null }); DB.fetch('pub', 'aud_' + cid).then(c => { AP.cfg = c || { off: 1 }; render(); }).catch(e => { AP.cfg = { off: 1 }; AP.err = e.message; render(); }); }
  const c = AP.cfg;
  if (!c) return `<div class="card">${emptyBox('clock', 'Loading the audition…')}</div>`;
  if (c.off || !c.on) return `<div class="card">${emptyBox('lock', 'This audition is closed or the link is out of date. Ask the leader for the current link.')}</div>`;
  const cfg = audCfg({ audition: c }); const head = `<div class="card"><b>${esc(c.name || 'Concert')}</b><div class="small mut">${c.date ? fmtDay(c.date, 1) : ''} · qualifying mark ${cfg.mark}%</div></div>`;
  const d = AP.d; const R = AP.rec || { tries: [] };
  const used = R.tries.length, first = R.first || '', day1 = !first || first === today();
  const left = day1 ? cfg.tries1 - used : cfg.tries1 + cfg.tries2 - used;
  const nextDay = first ? isoDay(new Date(parseDay(first).getTime() + (cfg.gap || 1) * 864e5)) : '';
  if (AP.stage === 'details') return head + `<form id="pubf" class="card"><p class="small" style="margin-top:0">Fill in your details. Then choose your voice part and one of the audition songs and sing it with the instrumental. <b>Earphones are needed.</b></p>
    <div class="f2">${fld('Full name', inp('name', d.name, 'required autocomplete="name"'))}${fld('Phone number', inp('phone', d.phone, 'type="tel" inputmode="tel" required placeholder="097 123 4567"'))}${fld('Gender', sel('gender', [['', 'Choose…'], ['F', 'Female'], ['M', 'Male']], d.gender, 'required'))}${fld('Date of birth', inp('dob', d.dob, 'type="date"'))}${fld('Apostle Area', sel('areaId', areaOpts('Choose…'), d.areaId, 'required'))}${congFields(d)}</div>
    <div class="bar end"><button class="btn">Next</button></div><p class="err small" style="color:var(--bad)"></p></form>`;
  if (R.status === 'qualified' && AP.stage !== 'profile' && AP.stage !== 'done') AP.stage = 'passed';
  if (AP.stage === 'passed') return head + `<div class="card">${emptyBox('award', `<b>Congratulations, ${esc((d.name || R.name || '').split(' ')[0])} – you qualified!</b><br>Your best score: <b>${R.best}%</b>${R.bestSong ? ' (' + esc(R.bestSong) + ')' : ''}.`, R.profile ? '<p class="small">Your voice profile is done. The leaders will tell you if you are selected.</p>' : `<p class="small">Next: <b>Profiling</b> – a short range test so the app can find your right voice part.</p><button class="btn" onclick="VT.sid='aud';VT.step='intro';VT.gender=AP.d.gender||AP.rec.gender||'';AP.stage='profile';render()">Start profiling</button>`)}</div>`;
  if (AP.stage === 'profile') return head + `<div class="card"><b>Profiling and voice placement</b><div class="small mut">Sing the do-re-mi pattern up and down. It takes about 3 minutes.</div></div>${vtBody('prof')}`;
  if (AP.stage === 'done') return head + `<div class="card">${emptyBox('check', '<b>Thank you – all done.</b><br>The leaders will look at your audition and voice profile and tell you if you are selected for the concert.')}</div>`;
  if (left <= 0) return head + `<div class="card">${emptyBox('clock', day1 && used >= cfg.tries1 && cfg.tries2 ? `You have used your ${cfg.tries1} tries for today (best: <b>${R.best || 0}%</b>). You can try ${cfg.tries2} more times from <b>${fmtDay(nextDay, 1)}</b> – open this link again.` : `You have used all your tries. Your best score was <b>${R.best || 0}%</b>; the qualifying mark is ${audMark(cfg, R.part || AP.part)}%. Thank you for auditioning.`)}</div>`;
  if (!day1 && today() < nextDay) return head + `<div class="card">${emptyBox('clock', `Your next tries open on <b>${fmtDay(nextDay, 1)}</b>.`)}</div>`;
  if (AP.stage === 'choose') {
    const parts = Object.keys(PARTS).filter(p => (cfg.songs[p] || []).length);
    if (!parts.length) return head + `<div class="card">${emptyBox('music', 'No audition songs are set yet. Please try again later.')}</div>`;
    const p = AP.part && parts.includes(AP.part) ? AP.part : (d.gender === 'M' ? (parts.includes('T') ? 'T' : parts[0]) : (parts.includes('S') ? 'S' : parts[0]));
    return head + `<div class="card"><h3>Your voice part</h3><div class="bar">${parts.map(k => `<button class="btn ${k === p ? '' : 'o'} sm" onclick="AP.part='${k}';render()">${PARTS[k]}</button>`).join('')}</div>
      <h3>Choose a song you know</h3>${cfg.songs[p].map((s, i) => `<div class="row tap" onclick="audPick('${p}',${i})">${tileIc('music', 'blue')}<div class="grow"><b>${esc(songLabel(s))}</b><div class="tiny mut">${PARTS[p]} part · first verse · pass mark ${audMark(cfg, p)}%</div></div>${ic('chev', 18)}</div>`).join('')}
      <p class="small mut">Tries left ${day1 ? 'today' : ''}: <b>${left}</b>${used ? ` · best so far ${R.best || 0}%` : ''}</p></div>`;
  }
  if (AP.stage === 'ready' || AP.stage === 'sing' || AP.stage === 'result') {
    const s = AP.song; const S = s && s.music;
    if (!S) return head + `<div class="card">${emptyBox('clock', 'Loading the music…')}</div>`;
    let h = head + `<div class="card"><div class="bar"><div class="sp"><b>${esc(songLabel(s))}</b><div class="small mut">${PARTS[AP.part]} part · ${left} ${left === 1 ? 'try' : 'tries'} left</div></div>${AP.stage !== 'sing' ? `<button class="btn o sm" onclick="audStop();AP.stage='choose';render()">Change song</button>` : ''}</div>
      <div style="position:relative;margin-top:.6rem"><canvas id="audcv" style="width:100%;height:13rem;background:var(--card2,rgba(0,0,0,.03));border-radius:12px"></canvas><b id="audcount" style="position:absolute;right:.8rem;top:.4rem;font-size:2rem;color:var(--acc)"></b></div>
      <div id="audw" style="min-height:1.6rem;margin:.5rem 0;font-size:1.1rem;text-align:center">${S.w ? '' : esc(((s.words || '').split(/(?<=[.,;!?])\s+/).slice(0, 4).join(' ')))}</div>`;
    if (AP.stage === 'ready') h += `<div class="note">${ic('headphones', 18)}<span><b>Plug in earphones.</b> You hear the other parts and a count-in of one bar with your starting note. Then sing your part on the words (or on “ah”). Sing in a quiet place.</span></div><p class="small" id="audear"></p><div class="bar"><button class="btn g" id="audchk" onclick="audCheckEar()">${ic('headphones', 16)}Check my earphones</button><span class="sp"></span><button class="btn" onclick="audGo()">${ic('play', 16)}Start singing</button></div>`;
    if (AP.stage === 'sing') h += `<div class="bar"><span class="small mut sp">Listening… sing your part.</span><button class="btn o" onclick="audStop();AP.stage='ready';render()">Stop</button></div>`;
    if (AP.stage === 'result') { const r = AP.res; const mark = audMark(cfg, AP.part); const ok = r.total >= mark;
      h += `<div class="grid k" style="margin:.6rem 0"><div class="kpi ${ok ? 'c3' : 'c1'}"><b>${r.total}%</b><span>${ok ? 'Qualified' : 'Score (mark ' + mark + '%)'}</span></div>${AUDCRIT.map(([k, n]) => `<div class="kpi"><b>${r[k]}%</b><span>${n}</span></div>`).join('')}</div>
        <div style="display:flex;gap:2px;margin:.3rem 0 .6rem">${r.notes.map(v => `<i style="flex:1;height:.5rem;border-radius:2px;background:${['#d64545', '#e8a33d', '#2e9e5b'][v]}"></i>`).join('')}</div><p class="tiny mut">Each bar is one note: green in tune, orange a little off, red missed.</p>
        ${ok ? `<div class="bar end"><button class="btn" onclick="AP.stage='passed';render()">Continue</button></div>` : left > 0 ? `<div class="bar"><button class="btn o" onclick="AP.stage='choose';render()">Another song</button><span class="sp"></span><button class="btn" onclick="AP.stage='ready';render()">Try again (${left} left)</button></div>` : `<div class="bar end"><button class="btn" onclick="render()">OK</button></div>`}`; }
    return h + '</div>';
  }
  return head;
}
async function audDetails(f) {
  const d = formData(f); const err = $('.err', f); err.textContent = '';
  if (!normPhone(d.phone)) { err.textContent = 'Please type a full phone number, e.g. 097 123 4567.'; return; }
  if (!d.gender || !d.areaId) { err.textContent = 'Choose your gender and Apostle Area.'; return; }
  AP.d = d; const [, cid] = AP.key.split('/'); AP.id = await audId(cid, d.phone);
  try { AP.rec = await DB.fetch('auditions', AP.id); } catch (e) { AP.rec = null; }
  if (AP.rec && AP.rec.part) AP.part = AP.rec.part;
  AP.stage = 'choose'; render();
}
async function audPick(part, i) {
  const cfg = audCfg({ audition: AP.cfg }); const s = { ...cfg.songs[part][i] }; AP.part = part; AP.song = s; AP.stage = 'ready'; render();
  const L = await audLib(s.book); s.music = L[String(s.n)] || null;
  if (!s.music) { AP.stage = 'choose'; toast('This song’s music is not available – choose another.'); }
  try { const H = await loadHymns(); const h = (H[s.book] || []).find(x => String(x.n) === String(s.n)); if (h) s.words = (h.v || [])[0] || ''; } catch (e) { }
  render(); setTimeout(() => s.music && audDraw(s.music, part, -1, []), 50);
}
async function audCheckEar() { const el = $('#audear'); const b = $('#audchk'); b.disabled = true; el.textContent = 'Listening for a short beep…'; try { const ok = await audEarCheck(); el.innerHTML = ok ? '<span style="color:var(--ok)">Earphones OK.</span>' : '<span style="color:var(--bad)">The phone can hear the music – please plug in earphones, or the score will be wrong.</span>'; } catch (e) { el.textContent = 'The microphone is not allowed. Allow it in the phone settings.'; } b.disabled = false; }
async function audGo() {
  try { await audMic(); } catch (e) { return toast('The microphone is not allowed. Allow it in the phone settings.', 4000); }
  AP.stage = 'sing'; render(); const s = AP.song, part = AP.part;
  const out = await audSing(s.music, part, (t, m, fr) => audDraw(s.music, part, t, fr));
  if (!out) return;
  const cfg = audCfg({ audition: AP.cfg }); const r = audScore(s.music[part], out.frames, cfg.w); AP.res = r; AP.stage = 'result'; render();
  await audSave(r, out.blob);
}
async function audSave(r, blob) {
  const [code, cid] = AP.key.split('/'); const d = AP.d; const R = AP.rec || {}; const cfg = audCfg({ audition: AP.cfg });
  const tries = [...(R.tries || []), { at: nowISO(), song: songLabel(AP.song), part: AP.part, score: r.total, acc: r.acc, pit: r.pit, val: r.val, phr: r.phr }];
  const better = !R.best || r.total > R.best;
  const best = Math.max(R.best || 0, r.total); const bestPart = better ? AP.part : R.part || AP.part;
  const doc = { cid, code, phone: normPhone(d.phone), name: d.name, gender: d.gender, dob: d.dob || '', areaId: d.areaId, congregation: d.congregation || '', district: d.district || '', part: bestPart, tries, best, bestSong: better ? songLabel(AP.song) : (R.bestSong || ''), first: R.first || today(), status: best >= audMark(cfg, bestPart) ? 'qualified' : 'trying' };
  if (R.createdAt) doc.createdAt = R.createdAt;
  try { await DB.setNow('auditions', AP.id, doc); AP.rec = { ...R, ...doc }; if (doc.status === 'qualified') render(); }
  catch (e) { console.warn(e); toast(e.code === 'permission-denied' ? 'This audition link is closed or out of date.' : 'Your score could not be saved – check the internet and try again.', 4500); }
  if (better && blob && blob.size < 650000) { try { const b64 = await blobB64(blob); await DB.setNow('audrec', AP.id, { cid, code, type: blob.type, data: b64, score: r.total, song: songLabel(AP.song), part: AP.part }, false); } catch (e) { console.warn('recording', e); } }
}
async function audSaveProfile() {
  const R = VT.res; if (!R) return; const [code, cid] = AP.key.split('/');
  try { await DB.setNow('auditions', AP.id, { cid, code, phone: normPhone(AP.d.phone || AP.rec.phone), profile: { low: R.low, high: R.high, comfLow: R.comfLow, comfHigh: R.comfHigh, suggest: R.suggest || '', at: nowISO() } }); AP.rec = { ...AP.rec, profile: R }; AP.stage = 'done'; VT.step = 'intro'; render(); }
  catch (e) { toast('Could not save – check the internet and try again.'); }
}

/* ---------- leaders: the concert's Auditions tab ---------- */
CTABS.splice(CTABS.findIndex(t => t.id === 'voice') + 1, 0, { id: 'auditions', name: 'Auditions', ico: '', show: () => isLeader() }, { id: 'selection', name: 'Selection', ico: '', show: () => isLeader() });
CONCERT_TAB.auditions = c => {
  const cfg = audCfg(c); const L = getDoc('links', 'aud_' + c.id) || {}; const on = L.on && L.code; const edit = can.concert();
  const A = all('auditions').filter(a => a.cid === c.id);
  const fp = VS.audp || ''; const list = A.filter(a => !fp || a.part === fp).sort(by(a => -(a.best || 0)));
  let h = `<div class="card"><div class="bar">${tileIc('mic', 'purple')}<div class="sp"><b>Audition link</b><div class="small mut">${on ? 'Open – people sing and get a score' : 'Closed'} · mark ${cfg.mark}%${Object.keys(cfg.markPart || {}).filter(k => cfg.markPart[k]).length ? ' (some parts differ)' : ''} · ${cfg.tries1} tries, then ${cfg.tries2} more from the next day</div></div><span class="chip ${on ? 'ok' : 'grey'}">${on ? 'Open' : 'Closed'}</span></div>
    ${on ? `<div class="bar" style="margin-top:.5rem"><button class="btn g sm" onclick="audShare('${c.id}')">${ic('share', 16)}Share</button><button class="btn g sm" onclick="qrLink(audURL('${c.id}'),'Audition – ${esc(c.name).replace(/'/g, '')}')">${ic('grid', 16)}QR</button><button class="btn g sm" onclick="copyText(audURL('${c.id}'))">${ic('link', 16)}Copy</button></div>` : ''}
    ${edit ? `<div class="bar" style="margin-top:.5rem"><button class="btn sm" onclick="audSetup('${c.id}')">${ic('settings', 16)}Songs, mark &amp; tries</button>${on ? `<button class="btn o sm" onclick="audOpen('${c.id}',false)">Close</button><button class="btn o sm" onclick="audOpen('${c.id}','new')">${ic('refresh', 16)}New link</button>` : `<button class="btn sm" onclick="audOpen('${c.id}',true)">Open the audition</button>`}</div>` : ''}
    <div class="small" style="margin-top:.6rem">${Object.entries(PARTS).map(([k, v]) => `<div><b>${v}:</b> ${(cfg.songs[k] || []).map(songLabel).map(esc).join(' · ') || '<span class="mut">no song yet</span>'}</div>`).join('')}</div></div>`;
  const q = A.filter(a => a.status === 'qualified').length;
  h += `<div class="grid k" style="margin-bottom:1rem"><div class="kpi c1"><b>${A.length}</b><span>Auditioned</span></div><div class="kpi c3"><b>${q}</b><span>Qualified</span></div>${['S', 'A', 'T', 'B'].map(p => `<div class="kpi"><b>${A.filter(a => a.status === 'qualified' && audPartOf(a) === p).length}</b><span>${PARTS[p]}</span></div>`).join('')}</div>`;
  h += `<div class="card"><div class="bar" style="margin-bottom:.4rem"><h3 class="sp" style="margin:0">Results</h3><select onchange="VS.audp=this.value;render()" style="width:auto"><option value="">All parts</option>${Object.entries(PARTS).map(([k, v]) => `<option value="${k}"${k === fp ? ' selected' : ''}>${v}</option>`).join('')}</select><button class="btn g sm" onclick="audExport('${c.id}')">${ic('download', 16)}</button></div>
    ${list.length ? list.map(a => `<div class="row tap" onclick="audView('${a.id}')"><div class="av" style="background:${a.status === 'qualified' ? 'var(--ok)' : 'var(--accs)'};color:${a.status === 'qualified' ? '#fff' : 'var(--acct)'}">${a.best || 0}</div><div class="grow"><b>${esc(a.name)}</b><div class="small mut">${esc(areaName(a.areaId))} · ${PARTS[a.part] || ''} · ${plural((a.tries || []).length, 'try', 'tries')}</div><div class="tiny">${a.profile ? 'Profiled: ' + (PARTS[a.profile.suggest] || '–') + ' · ' : ''}${audMember(a) ? 'member' : 'not yet a member'}${a.decision ? ' · ' + esc(a.decision) : ''}</div></div><span class="chip ${a.status === 'qualified' ? 'ok' : 'grey'}">${a.status === 'qualified' ? 'Qualified' : 'Below mark'}</span></div>`).join('') : emptyBox('mic', 'No auditions yet.')}</div>`;
  return h;
};
const audURL = cid => { const L = getDoc('links', 'aud_' + cid) || {}; return appLink() + '#/f/aud/' + L.code + '/' + cid; };
const audPartOf = a => (a.profile && a.profile.suggest) || a.part || '';
const audMember = a => { const p = normPhone(a.phone); return a.singerId ? getDoc('singers', a.singerId) : all('singers').find(s => p && (getDoc('singerPrivate', s.id) || {}).phone === p) || null; };
function audShare(cid) { const c = getDoc('concerts', cid); shareText('Audition', `🎤 *Audition – ${c.name}*\nSing your part with the instrumental and the app gives your score. Qualifying mark: ${audCfg(c).mark}%.\nYou need earphones and a quiet place. Open:\n${audURL(cid)}`); }
function audPub(c) {   // what the public audition page may see (no code, no results)
  const cfg = audCfg(c); const L = getDoc('links', 'aud_' + c.id) || {};
  DB.set('pub', 'aud_' + c.id, { on: !!(L.on && L.code), name: c.name, date: c.date || '', mark: cfg.mark, markPart: cfg.markPart || {}, songs: cfg.songs, w: cfg.w, tries1: cfg.tries1, tries2: cfg.tries2, gap: cfg.gap || 1 }, false);
}
async function audOpen(cid, v) {
  if (v === 'new' && !await ask('Make a new audition link? The old link stops working.', 'New link')) return;
  const L = getDoc('links', 'aud_' + cid) || {}; const patch = v === false ? { on: false } : { on: true, cid, code: v === 'new' || !L.code ? uid(10) : L.code };
  if (getDoc('links', 'aud_' + cid)) DB.update('links', 'aud_' + cid, patch); else DB.set('links', 'aud_' + cid, patch);
  setTimeout(() => audPub(getDoc('concerts', cid)), 50); toast(v === false ? 'Audition closed' : 'Audition open');
}
function audSetup(cid) {
  const c = getDoc('concerts', cid); const cfg = audCfg(c); const songs = JSON.parse(JSON.stringify(cfg.songs));
  const draw = bd => { $('#ausongs', bd).innerHTML = Object.entries(PARTS).map(([k, v]) => `<div class="card" style="padding:.7rem"><div class="bar"><b class="sp">${v}</b><button type="button" class="btn g sm" data-add="${k}">${ic('plus', 16)}Song</button></div>${(songs[k] || []).map((s, i) => `<div class="row"><div class="grow small">${esc(songLabel(s))}</div><button type="button" class="btn o sm" data-rm="${k}.${i}">${ic('x', 16)}</button></div>`).join('') || '<p class="tiny mut">No song yet – choose a hymn with a challenging ' + v.toLowerCase() + ' part.</p>'}</div>`).join('');
    $$('[data-add]', bd).forEach(b => b.onclick = async () => { const h = await pickHymn(); if (!h) return; if (!['NEH', 'CHC'].includes(h.book)) return toast('Choose an NEH or CHC hymn.'); const L = await audLib(h.book); if (!L[String(h.n)]) return toast('This hymn has no separate voice parts – choose another.'); (songs[b.dataset.add] = songs[b.dataset.add] || []).push({ book: h.book, n: h.n, t: h.t }); draw(bd); });
    $$('[data-rm]', bd).forEach(b => b.onclick = () => { const [k, i] = b.dataset.rm.split('.'); songs[k].splice(+i, 1); draw(bd); }); };
  const bd = sheet('Audition – songs, mark & tries', `<form id="ausf"><p class="small" style="margin-top:0">Give each voice part one or more songs (first verse). Singers choose their part and a song. The other three parts play while they sing.</p><div id="ausongs"></div>
    <h3>Qualifying mark</h3><div class="f2">${fld('Mark for everybody (%)', inp('mark', cfg.mark, 'type="number" data-num min="1" max="100"'))}${Object.entries(PARTS).map(([k, v]) => fld(v + ' (leave empty = same)', inp('mp' + k, (cfg.markPart || {})[k] || '', 'type="number" data-num min="1" max="100"'))).join('')}</div>
    <h3>Tries</h3><div class="f2">${fld('Tries in the first sitting', inp('tries1', cfg.tries1, 'type="number" data-num min="1" max="10"'))}${fld('More tries later', inp('tries2', cfg.tries2, 'type="number" data-num min="0" max="10"'))}${fld('Later tries open after (days)', inp('gap', cfg.gap || 1, 'type="number" data-num min="1" max="30"'))}</div>
    <h3>How the score is made (weights)</h3><div class="f2">${AUDCRIT.map(([k, n, s]) => fld(`${n} – ${s}`, inp('w' + k, cfg.w[k], 'type="number" data-num min="0" max="100"'))).join('')}</div>
    <div class="bar end"><button type="button" class="btn o" onclick="closeSheet()">Cancel</button><button class="btn">Save</button></div></form>`);
  draw(bd);
  $('#ausf', bd).onsubmit = e => { e.preventDefault(); const d = formData($('#ausf', bd)); const mp = {}; Object.keys(PARTS).forEach(k => { if (d['mp' + k]) mp[k] = d['mp' + k]; });
    const a = { mark: d.mark || 65, markPart: mp, songs, tries1: d.tries1 || 5, tries2: d.tries2 ?? 3, gap: d.gap || 1, w: { acc: d.wacc ?? 35, pit: d.wpit ?? 25, val: d.wval ?? 25, phr: d.wphr ?? 15 } };
    DB.update('concerts', cid, { audition: a }); setTimeout(() => audPub(getDoc('concerts', cid)), 50); closeSheet(); toast('Audition settings saved'); };
}
async function audView(id) {
  const a = getDoc('auditions', id); if (!a) return; const m = audMember(a); const c = getDoc('concerts', a.cid) || {}; const cfg = audCfg(c);
  const bd = sheet(a.name, `<div class="small mut">${esc(showPhone(a.phone))} · ${esc(areaName(a.areaId))} · ${esc(a.congregation || '')}${a.dob ? ' · age ' + ageOf(a.dob) : ''}</div>
    <div class="grid k" style="margin:.6rem 0"><div class="kpi ${a.status === 'qualified' ? 'c3' : 'c1'}"><b>${a.best || 0}%</b><span>Best (mark ${audMark(cfg, a.part)}%)</span></div><div class="kpi"><b>${PARTS[a.part] || '–'}</b><span>Part sung</span></div><div class="kpi"><b>${a.profile ? PARTS[a.profile.suggest] || '–' : '–'}</b><span>Profiling</span></div></div>
    ${a.profile ? rangeBar(a.profile.low, a.profile.high, a.profile.comfLow, a.profile.comfHigh) : ''}
    <div id="aurec" class="small mut">Loading the recording…</div>
    <h3>Tries</h3><table class="t">${(a.tries || []).map((t, i) => `<tr><td>${i + 1}</td><td class="small">${esc(fmtDay(isoDay(t.at)))} ${esc(hm(t.at))}<br>${esc(t.song)} · ${PARTS[t.part] || ''}</td><td><b>${t.score}%</b><div class="tiny mut">${AUDCRIT.map(([k, n]) => n + ' ' + t[k] + '%').join(' · ')}</div></td></tr>`).join('')}</table>
    <p class="small">${m ? `Member: <a href="${link('singer', m.id)}" onclick="closeSheet()">${esc(m.name)}</a>` : 'Not yet a member of the choir register.'}</p>
    ${can.concert() || (isArea() && a.areaId === myArea()) ? `<div class="bar">${a.status !== 'qualified' ? `<button class="btn g sm" onclick="audDecide('${id}','qualified')">Let qualify anyway</button>` : `<button class="btn o sm" onclick="audDecide('${id}','trying')">Remove qualification</button>`}${!m ? `<button class="btn g sm" onclick="audRegister('${id}')">${ic('user', 16)}Add to the choir register</button>` : ''}<a class="btn g sm" href="${waLink(a.phone)}" target="_blank" rel="noopener">${ic('chat', 16)}WhatsApp</a></div>` : ''}`);
  try { const r = ST.mode === 'fire' ? await DB.fetch('audrec', id) : getDoc('audrec', id); const el = $('#aurec', bd); if (!el) return; el.innerHTML = r && r.data ? `<audio controls style="width:100%" src="data:${esc(r.type)};base64,${r.data}"></audio><div class="tiny mut">Best try: ${esc(r.song || '')} · ${r.score}%</div>` : 'No recording.'; } catch (e) { const el = $('#aurec', bd); if (el) el.textContent = 'No recording.'; }
}
function audDecide(id, st) { DB.update('auditions', id, { status: st, decision: st === 'qualified' ? 'qualified by ' + (ME().name || 'a leader') : 'qualification removed by ' + (ME().name || 'a leader') }); closeSheet(); toast('Saved'); }
function audRegister(id) {
  const a = getDoc('auditions', id); if (!can.singer({ areaId: a.areaId })) return toast('You may not add singers in this Apostle Area.');
  const ex = findSinger(a); if (ex) { DB.update('auditions', id, { singerId: ex.id }); closeSheet(); return toast('Linked to ' + ex.name); }
  const sid = newSingerFrom({ ...a, part: audPartOf(a) }, a.areaId, a.profile ? { voice: { ...a.profile, method: 'piano', by: 'audition', history: [], quality: '', note: '' } } : {});
  DB.update('auditions', id, { singerId: sid }); closeSheet(); toast(a.name + ' added to the choir register');
}
function audExport(cid) { const rows = [['Name', 'Phone', 'Apostle Area', 'Part sung', 'Best %', 'Qualified', 'Tries', 'Profiling part', 'Member']]; all('auditions').filter(a => a.cid === cid).sort(by(a => -(a.best || 0))).forEach(a => rows.push([a.name, showPhone(a.phone), areaName(a.areaId), PARTS[a.part] || '', a.best || 0, a.status === 'qualified' ? 'yes' : 'no', (a.tries || []).length, a.profile ? PARTS[a.profile.suggest] || '' : '', audMember(a) ? 'yes' : 'no'])); download('Auditions ' + ((getDoc('concerts', cid) || {}).name || '') + '.csv', csv(rows), 'text/csv'); }

/* ===================== Concert selection: choosing e.g. 120 singers from the four Apostle Areas =====================
   Area members are not put into a concert by themselves. For each concert the leaders set how many singers each voice
   part needs (and, if wanted, an even spread over the Areas). Singers come in two ways: by audition score ("Fill by
   scores" takes the best qualified singers of each part) and chosen by their leaders (Area leaders pick from their own
   Area). A regional leader then confirms the list and the singers join the concert choir. */
const SELV = { aud: 'Audition score', leader: 'Chosen by leader' };
const selOf = c => ({ targets: {}, perArea: false, picks: {}, ...(c.selection || {}) });
CONCERT_TAB.selection = c => {
  const S = selOf(c); const P = S.picks || {}; const edit = can.concert(); const areaL = isArea();
  const picks = Object.entries(P).map(([k, p]) => ({ k, ...p }));
  const tot = sum(Object.values(S.targets || {}), x => +x || 0);
  let h = `<div class="card small mut">Members of the Apostle Areas are not in this concert until they are selected. Singers are chosen by <b>audition score</b> (qualified in the Auditions tab) and <b>by their leaders</b>. A regional leader confirms the list.</div>`;
  h += `<div class="card"><div class="bar"><h3 class="sp" style="margin:0">Singers needed${tot ? ': ' + tot : ''}</h3>${edit ? `<button class="btn g sm" onclick="selTargets('${c.id}')">${ic('edit', 16)}Numbers</button>` : ''}</div>
    <div class="grid k" style="margin-top:.6rem">${Object.entries(PARTS).map(([k, v]) => { const n = picks.filter(p => p.part === k).length, t = +(S.targets || {})[k] || 0; return `<div class="kpi ${t && n >= t ? 'c3' : ''}"><b>${n}${t ? '/' + t : ''}</b><span>${v}</span></div>`; }).join('')}</div>
    ${S.perArea ? `<p class="tiny mut">Spread evenly over the ${SET().areas.length} Apostle Areas.</p>` : ''}
    <div class="bar" style="margin-top:.6rem">${edit ? `<button class="btn sm" onclick="selFill('${c.id}')">${ic('award', 16)}Fill by scores</button>` : ''}${isLeader() ? `<button class="btn g sm" onclick="selPickMembers('${c.id}')">${ic('choir', 16)}${areaL ? 'Pick from my area' : 'Pick members'}</button>` : ''}${edit && picks.some(p => !p.done) ? `<button class="btn ok sm" onclick="selConfirm('${c.id}')">${ic('check', 16)}Confirm &amp; add to the choir</button>` : ''}${picks.length ? `<button class="btn g sm" onclick="selShare('${c.id}')">${ic('share', 16)}Share the list</button>` : ''}</div></div>`;
  Object.entries(PARTS).forEach(([k, v]) => {
    const L = picks.filter(p => p.part === k).sort(by(p => -(p.score || 0)));
    h += `<div class="card"><h3>${v} (${L.length}${(S.targets || {})[k] ? ' of ' + S.targets[k] : ''})</h3>${L.map(p => `<div class="row"><div class="av" style="background:var(--accs);color:var(--acct)">${p.score != null ? p.score : '–'}</div><div class="grow"><b>${esc(p.name)}</b><div class="tiny mut">${esc(areaName(p.areaId))} · ${SELV[p.via] || ''}${p.by ? ' (' + esc(p.by) + ')' : ''}${p.done ? ' · in the choir' : ' · waiting for confirmation'}</div></div>${(edit || (areaL && p.areaId === myArea() && !p.done)) ? `<button class="btn o sm" onclick="selRemove('${c.id}','${p.k}')">${ic('x', 16)}</button>` : ''}</div>`).join('') || '<p class="small mut">Nobody yet.</p>'}</div>`;
  });
  return h;
};
function selTargets(cid) {
  const c = getDoc('concerts', cid); const S = selOf(c);
  const bd = sheet('Singers needed', `<form id="stf"><div class="f2">${Object.entries(PARTS).map(([k, v]) => fld(v, inp(k, (S.targets || {})[k] || '', 'type="number" data-num min="0" max="500"'))).join('')}</div><label class="small" style="display:flex;gap:.5rem;align-items:center;margin:.5rem 0"><input type="checkbox" name="perArea" ${S.perArea ? 'checked' : ''} style="width:auto"> Spread evenly over the Apostle Areas when filling by scores</label><div class="bar end"><button class="btn">Save</button></div></form>`);
  $('#stf', bd).onsubmit = e => { e.preventDefault(); const d = formData($('#stf', bd)); const t = {}; Object.keys(PARTS).forEach(k => t[k] = d[k] || 0); DB.update('concerts', cid, { 'selection.targets': t, 'selection.perArea': !!d.perArea }); closeSheet(); };
}
/* the best qualified singers of each part, up to the number needed (and each Area's share when spread evenly) */
function selFill(cid) {
  const c = getDoc('concerts', cid); const S = selOf(c); const P = S.picks || {}; const nA = SET().areas.length || 4;
  const Q = all('auditions').filter(a => a.cid === cid && a.status === 'qualified');
  if (!Q.length) return toast('Nobody has qualified in the auditions yet.');
  if (!Object.values(S.targets || {}).some(x => +x > 0)) return selTargets(cid);
  const patch = {}; let added = 0;
  Object.keys(PARTS).forEach(k => {
    const target = +(S.targets || {})[k] || 0; if (!target) return;
    const have = Object.values(P).filter(p => p.part === k); let n = have.length;
    const perA = {}; have.forEach(p => perA[p.areaId] = (perA[p.areaId] || 0) + 1); const cap = Math.ceil(target / nA);
    const cands = Q.filter(a => audPartOf(a) === k && !P['a_' + a.id] && !(audMember(a) && P['s_' + audMember(a).id])).sort(by(a => -(a.best || 0)));
    for (const pass of S.perArea ? [1, 2] : [2]) for (const a of cands) {   // with an even spread: first each Area's share, then the best of the rest
      if (n >= target) break; if (patch['selection.picks.a_' + a.id]) continue; if (pass === 1 && (perA[a.areaId] || 0) >= cap) continue;
      const m = audMember(a); patch['selection.picks.a_' + a.id] = { via: 'aud', aid: a.id, sid: m ? m.id : '', name: a.name, areaId: a.areaId, part: k, score: a.best || 0, by: ME().name || '', at: nowISO() };
      perA[a.areaId] = (perA[a.areaId] || 0) + 1; n++; added++;
    }
  });
  if (!added) return toast('No more qualified singers for the numbers set.');
  DB.update('concerts', cid, patch); toast(plural(added, 'singer') + ' added by score – check and confirm the list');
}
function selPickMembers(cid) {
  const c = getDoc('concerts', cid); const P = selOf(c).picks || {}; const mine = isArea() && !isRegional();
  const cands = activeSingers().filter(s => (!mine || s.areaId === myArea()) && !P['s_' + s.id] && !Object.values(P).some(p => p.sid === s.id));
  const best = sid => { const a = all('auditions').filter(x => x.cid === cid && audMember(x) && audMember(x).id === sid).sort(by(x => -(x.best || 0)))[0]; return a ? a.best : null; };
  const picked = new Set();
  const bd = sheet(mine ? 'Pick from ' + areaName(myArea()) : 'Pick members', `<div class="bar" style="margin-bottom:.5rem"><div class="search"><input id="spq" placeholder="Find a name…"></div><select id="spp" style="width:auto"><option value="">All parts</option>${Object.entries(PARTS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>${mine ? '' : `<select id="spa" style="width:auto">${areaOpts('All areas').map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>`}</div><div id="spl" style="max-height:55vh;overflow:auto"></div><div class="bar end" style="margin-top:.6rem"><span class="small mut sp" id="spn">0 ticked</span><button class="btn" id="spgo">Add</button></div>`);
  const draw = () => { const q = $('#spq', bd).value, p = $('#spp', bd).value, ar = mine ? '' : ($('#spa', bd) || {}).value;
    $('#spl', bd).innerHTML = cands.filter(s => match(q, s.name, s.congregation) && (!p || partOf(s) === p) && (!ar || s.areaId === ar)).sort(by('name')).map(s => { const sc = best(s.id); return `<label class="row" style="cursor:pointer"><input type="checkbox" value="${s.id}" ${picked.has(s.id) ? 'checked' : ''} style="width:auto">${avatar(s)}<div class="grow"><b>${esc(s.name)}</b><div class="tiny mut">${esc(areaName(s.areaId))} · ${esc(s.congregation || '')}${sc != null ? ' · audition ' + sc + '%' : ''}</div></div>${partChip(partOf(s))}</label>`; }).join('') || emptyBox('', 'Nobody to add.');
    $$('#spl input', bd).forEach(i => i.onchange = () => { i.checked ? picked.add(i.value) : picked.delete(i.value); $('#spn', bd).textContent = picked.size + ' ticked'; }); };
  ['#spq', '#spp', '#spa'].forEach(x => { const el = $(x, bd); if (el) el.oninput = draw; }); draw();
  $('#spgo', bd).onclick = () => { if (!picked.size) return toast('Tick some singers first.'); const patch = {}; picked.forEach(sid => { const s = getDoc('singers', sid); if (!partOf(s)) return; patch['selection.picks.s_' + sid] = { via: 'leader', sid, name: s.name, areaId: s.areaId, part: partOf(s), score: best(sid), by: ME().name || '', at: nowISO() }; });
    const skip = picked.size - Object.keys(patch).length; if (Object.keys(patch).length) DB.update('concerts', cid, patch); closeSheet(); toast(plural(Object.keys(patch).length, 'singer') + ' picked' + (skip ? ` · ${skip} without a voice part left out – do their profiling first` : '')); };
}
function selRemove(cid, k) { DB.update('concerts', cid, { ['selection.picks.' + k]: DEL }); }
async function selConfirm(cid) {
  const c = getDoc('concerts', cid); const P = selOf(c).picks || {}; const L = Object.entries(P).filter(([, p]) => !p.done);
  if (!await ask(`Add ${plural(L.length, 'selected singer')} to the choir of <b>${esc(c.name)}</b>? People who are not yet in the choir register are added to it.`, 'Confirm')) return;
  const patch = {}; let made = 0;
  for (const [k, p] of L) {
    let sid = p.sid;
    if (!sid && p.aid) { const a = getDoc('auditions', p.aid); const m = a && audMember(a); if (m) sid = m.id; else if (a) { sid = newSingerFrom({ ...a, part: p.part }, a.areaId, a.profile ? { voice: { ...a.profile, method: 'piano', by: 'audition', history: [], quality: '', note: '' } } : {}); DB.update('auditions', a.id, { singerId: sid }); made++; } }
    if (!sid) continue;
    patch['members.' + sid] = { part: p.part, status: 'confirmed', added: today(), via: p.via, score: p.score ?? null };
    patch['selection.picks.' + k + '.done'] = true; patch['selection.picks.' + k + '.sid'] = sid;
  }
  DB.update('concerts', cid, patch); toast(plural(L.length, 'singer') + ' added to the choir' + (made ? ` (${made} new in the register)` : ''));
}
function selShare(cid) {
  const c = getDoc('concerts', cid); const P = Object.values(selOf(c).picks || {});
  shareText('Selected singers', `🎶 *${c.name}* – selected singers\n` + Object.entries(PARTS).map(([k, v]) => { const L = P.filter(p => p.part === k).sort(by('name')); return L.length ? `\n*${v} (${L.length})*\n` + L.map(p => `• ${p.name} – ${areaName(p.areaId)}`).join('\n') : ''; }).join('') + `\n\nCongratulations! Details of rehearsals follow. – ${SET().choirName}`);
}

/* ===================== Music Literacy: courses from the NAC apps, ear training, progress, classes, exams ===================== */
const LIT = { index: null, courses: {}, loading: {} };
const LIT_GROUPS = [['theory', 'Music theory and practice', 'Grades 1–8 (ABRSM level): notes to four-part harmony; then Grade 9 counterpoint, 10 advanced harmony, 11 form and analysis, 12 arranging and orchestration'], ['musicianship', 'Rhythm & ear training', 'Rhythm patterns you tap on the screen, and listening drills for intervals, chords, cadences and more'], ['solfa', 'Tonic sol-fa & sight singing', 'Read and sing at sight with sol-fa and Curwen hand signs'], ['singing', 'Singing & warm-ups', 'Choir warm-ups with piano, the singing voice (range, resonance, registers, tone, colour, texture) and children’s choir'], ['recorder', 'Recorder training', 'Descant and treble recorder, step by step with fingering charts'], ['directing', 'Directing', 'Conducting: beat patterns, starting and stopping, cues, leading a choir'], ['managing', 'Managing', 'Choir preparation and event management']];
const LITTABS = [{ id: 'courses', name: 'Courses', ico: '' }, { id: 'ear', name: 'Ear training', ico: '' }, { id: 'progress', name: 'Progress', ico: '' }, { id: 'levels', name: 'Levels', ico: '' }, { id: 'classes', name: 'Classes', ico: '' }, { id: 'exams', name: 'Exams', ico: '' }];
async function litIndex() { if (LIT.index) return LIT.index; if (!LIT.loading.index) LIT.loading.index = fetch('lit/index.json').then(r => r.json()).then(j => { LIT.index = j; render(); return j; }).catch(e => { LIT.loading.index = null; LIT.err = 'The lessons need internet the first time they open.'; render(); }); return null; }
function litCourse(id) { if (LIT.courses[id]) return LIT.courses[id]; if (!LIT.loading[id]) LIT.loading[id] = fetch('lit/' + id + '.json').then(r => r.json()).then(j => { LIT.courses[id] = j; render(); }).catch(() => { LIT.loading[id] = null; toast('This course needs internet the first time it opens.'); }); return null; }
const myProg = () => getDoc('progress', ME().id) || { done: {}, quiz: {}, ear: {} };
function saveProg(patch) { const a = ME(); DB.set('progress', a.id, { areaId: a.areaId || '', singerId: a.singerId || '', name: a.name || '', ...patch }); }

PAGES.literacy = ([tab]) => {
  if (!tab) {
    const ix = LIT.index || (litIndex(), null); const P = myProg();
    const nL = ix ? sum(ix.courses, c => c.lessons.length) : 0; const done = Object.keys(P.done || {}).length;
    return pageHead('Music Literacy', 'Lessons from the NAC Music apps, ear training, classes and exams') + menuRows([
      { href: '#/literacy/courses', icon: 'book', color: 'blue', title: 'Courses', sub: ix ? `${ix.courses.length} courses · ${done} of ${nL} lessons done` : 'Theory, sol-fa, recorder, directing, managing' },
      { href: '#/literacy/ear', icon: 'ear', color: 'orange', title: 'Ear training', sub: `${EAR_EX.length} listening games` },
      { href: '#/literacy/levels', icon: 'award', color: 'green', title: 'Levels', sub: ix ? LADDERS.map(L => { const st = ladderState(P, L); return st.lvs.length ? L.short + ' ' + st.reached + '/' + st.lvs.length : ''; }).filter(Boolean).join(' · ') : 'Move up level by level, with certificates' },
      { href: '#/literacy/progress', icon: 'chart', color: 'teal', title: 'Progress', sub: can.literacy() ? 'Lessons, quizzes and games per singer' : 'My lessons, quizzes and exams' },
      { href: '#/literacy/classes', icon: 'school', color: 'purple', title: 'Classes', sub: plural(all('classes').filter(c => c.date >= today()).length, 'class', 'classes') + ' coming up' },
      { href: '#/literacy/exams', icon: 'award', color: 'pink', title: 'Exams & certificates', sub: plural(all('exams').length, 'exam') },
    ]);
  }
  const t = LITTABS.find(x => x.id === tab) || LITTABS[0];
  let h = backLink('#/literacy', 'Music Literacy') + `<h1 style="margin:.2rem 0 .8rem">${t.name}</h1>`;
  if (tab === 'courses') h += litCoursesView();
  if (tab === 'ear') h += earHome();
  if (tab === 'progress') h += litProgressView();
  if (tab === 'levels') h += levelsView();
  if (tab === 'classes') h += classesView();
  if (tab === 'exams') h += examsView();
  return h;
};
function litCoursesView() {
  const ix = LIT.index || (litIndex(), null);
  if (!ix) return `<div class="card">${LIT.err ? emptyBox('', esc(LIT.err), '<button class="btn" onclick="LIT.err=null;render()">Try again</button>') : emptyBox('', 'Loading the courses…')}</div>`;
  const P = myProg();
  return LIT_GROUPS.map(([g, title, blurb]) => { const cs = ix.courses.filter(c => c.group === g); if (!cs.length) return '';
    return `<div class="sec"><h2>${title}</h2></div><div class="small mut" style="margin:-.4rem 0 .7rem">${blurb}</div><div class="grid">${cs.map(c => { const n = c.lessons.length, d = c.lessons.filter(l => (P.done || {})[l.id]).length; return `<a class="card" href="${link('course', c.id)}" style="color:inherit;display:block"><div class="bar">${c.pic ? `<img src="${c.pic}" alt="" style="width:3.2rem;height:3.2rem;border-radius:12px;object-fit:cover">` : tileIc({ theory: 'music', solfa: 'mic', recorder: 'music', directing: 'concert', managing: 'clipboard' }[c.group] || 'book', { theory: 'blue', solfa: 'purple', recorder: 'teal', directing: 'pink', managing: 'slate' }[c.group])}<div class="sp"><b>${esc(c.name)}</b><div class="small mut">${n} lessons · ${d} done</div></div></div><div style="margin-top:.6rem">${progBar(pct(d, n))}</div><div class="tiny mut" style="margin-top:.4rem">${esc(c.blurb.slice(0, 140))}${c.blurb.length > 140 ? '…' : ''}</div></a>`; }).join('')}</div>`; }).join('');
}
PAGES.course = ([cid]) => {
  const ix = LIT.index || (litIndex(), null); if (!ix) return `<div class="card">${emptyBox('', 'Loading…')}</div>`;
  const c = ix.courses.find(x => x.id === cid); if (!c) return `<div class="card">${emptyBox('', 'Course not found.')}</div>`;
  const P = myProg(); const d = c.lessons.filter(l => (P.done || {})[l.id]).length;
  const nextL = c.lessons.find(l => !(P.done || {})[l.id]);
  return backLink('#/literacy/courses', 'Courses') + `<div class="hero" style="margin-top:.4rem"><div class="bar">${c.pic ? `<img src="${c.pic}" alt="" style="width:4rem;height:4rem;border-radius:14px;object-fit:cover">` : ''}<div class="sp"><div class="kick">Course</div><h1 style="margin:.1rem 0">${esc(c.name)}</h1><div class="small mut">${d} of ${c.lessons.length} lessons done</div></div></div><p class="small" style="margin-bottom:.4rem">${esc(c.blurb)}</p>${nextL ? `<a class="btn" style="background:#fff;color:#1f4e9c;white-space:normal;text-align:left" href="${link('lesson', cid, nextL.id)}">${d ? 'Continue' : 'Start'}: ${esc(nextL.title)}</a>` : '<b>Course finished</b>'}</div>
  <div class="card">${c.lessons.map((l, i) => { const dn = (P.done || {})[l.id]; const q = (P.quiz || {})[l.id]; return `<a class="row tap" href="${link('lesson', cid, l.id)}" style="text-decoration:none;color:inherit"><div class="av" style="${dn ? 'background:var(--ok);color:#fff' : ''}">${dn ? ic('check', 18) : i + 1}</div><div class="grow"><b>${esc(l.title)}</b><div class="tiny mut">${l.n} pages${l.q ? ' · quiz of ' + l.q : ''}</div></div>${q != null ? `<span class="chip ${q >= 70 ? 'ok' : 'warn'}">${q}%</span>` : ''}</a>`; }).join('')}</div>`;
};
const LP = { page: 0, quiz: null };
PAGES.lesson = ([cid, lid, pg]) => {
  const c = litCourse(cid); if (!c) return backLink(link('course', cid), 'Back') + `<div class="card">${emptyBox('', 'Loading the lesson…')}</div>`;
  const li = c.lessons.findIndex(l => l.id === lid); const l = c.lessons[li]; if (!l) return `<div class="card">${emptyBox('', 'Lesson not found.')}</div>`;
  const n = l.slides.length; const page = Math.max(0, Math.min(+(pg || 0), n + (l.quiz.length ? 0 : -1)));
  const next = c.lessons[li + 1];
  let body;
  if (page < n) { const s = l.slides[page]; body = `<h2>${esc(s.t)}</h2><div class="slide">${s.b}</div>`; }
  else body = quizHtml(l);
  const nav = `<div class="bar" style="margin-top:1rem"><a class="btn o" href="${page > 0 ? link('lesson', cid, lid, page - 1) : link('course', cid)}">‹ ${page > 0 ? 'Back' : 'Lessons'}</a><span class="sp c small mut">${page < n ? `Page ${page + 1} of ${n}` : 'Quiz'}</span>${page < n - 1 ? `<a class="btn" href="${link('lesson', cid, lid, page + 1)}">Next ›</a>` : page === n - 1 ? (l.quiz.length ? `<a class="btn pink" href="${link('lesson', cid, lid, n)}">Quiz ›</a>` : `<button class="btn ok" onclick="lessonDone('${cid}','${lid}',null)">Done </button>`) : ''}</div>`;
  return backLink(link('course', cid), c.name) + `<div class="card lesson" style="margin-top:.5rem"><div class="tiny mut">${esc(c.name)} · lesson ${li + 1}</div><h1 style="margin-top:.1rem">${esc(l.title)}</h1>${progBar(pct(page + 1, n + (l.quiz.length ? 1 : 0)))}<div style="margin-top:1rem">${body}</div>${nav}</div>${page >= n && next ? `<a class="card" style="display:block;text-decoration:none;color:inherit" href="${link('lesson', cid, next.id)}"><span class="small mut">Next lesson</span><br><b>${esc(next.title)} ›</b></a>` : ''}`;
};
function quizHtml(l) {
  return `<h2>Quiz</h2><p class="small mut">Tap the right answer. You can try the quiz again any time.</p>${l.quiz.map((q, i) => `<div class="card" style="padding:.8rem" data-qi="${i}"><b>${i + 1}. ${q.q}</b><div class="qo">${q.o.map((o, k) => `<button type="button" data-k="${k}" onclick="quizPick(this,${i},${k},${q.a})">${o}</button>`).join('')}</div><div class="small qx-e hide">${q.e || ''}</div></div>`).join('')}<div class="bar"><button class="btn ok" id="qdone" onclick="quizFinish()">Finish the quiz </button></div><p id="qres" class="small"></p>`;
}
const QZ = { ans: {} };
function quizPick(btn, i, k, a) {
  const box = btn.closest('[data-qi]'); if (box.dataset.done) return; box.dataset.done = 1; QZ.ans[i] = k === a;
  $$('button', box).forEach((b, j) => { if (j === a) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
  const e = box.querySelector('.qx-e'); if (e && e.textContent.trim()) e.classList.remove('hide');
}
function quizFinish() {
  const r = route(); const [cid, lid] = r.args; const c = LIT.courses[cid]; const l = c.lessons.find(x => x.id === lid);
  const n = l.quiz.length; const got = Object.values(QZ.ans).filter(Boolean).length; const answered = Object.keys(QZ.ans).length;
  if (answered < n && !confirm(`You answered ${answered} of ${n}. Finish anyway?`)) return;
  const score = Math.round(got * 100 / n); QZ.ans = {};
  lessonDone(cid, lid, score);
}
function lessonDone(cid, lid, score) {
  const P = myProg(); const best = Math.max(score == null ? 0 : score, (P.quiz || {})[lid] || 0);
  const patch = { done: { [lid]: today() } }; if (score != null) patch.quiz = { [lid]: best };
  saveProg(patch);
  toast(score != null ? `Score: ${score}%${score >= 70 ? ' – well done! ' : ' – read the lesson again and retry.'}` : 'Lesson done ', 3500);
  const c = LIT.courses[cid]; const i = c.lessons.findIndex(l => l.id === lid); const nx = c.lessons[i + 1];
  setTimeout(() => nx ? go('lesson', cid, nx.id) : go('course', cid), score != null ? 1200 : 300);
}
/* lesson tools: play the music examples, conductor's beat, planning sheets, tuner */
AFTER.push(r => {
  if (r.page === 'lesson' || r.page === 'ear') pianoLoad(audioCtx());
  if (r.page !== 'lesson') { lsStop(); if (typeof mtStop === 'function') mtStop(document); return; }
  if (typeof mtMount === 'function') $$('.lesson').forEach(el => mtMount(el));
  if (typeof gwMount === 'function') $$('.lesson').forEach(el => gwMount(el));
  $$('.lesson .sch-rex').forEach(el => { if (el.querySelector('.rexb')) return; const b = document.createElement('div'); b.className = 'bar rexb'; b.style.margin = '.3rem 0 .8rem'; b.innerHTML = `<button class="btn g sm rexplay">${ic('play', 16)}Play</button><button class="btn g sm rexchk">${ic('mic', 16)}Check me</button><label class="small">Speed <input type="range" min="50" max="140" value="100" style="width:7rem;min-height:0;vertical-align:middle"></label><span class="small rexres"></span>`; el.appendChild(b); const [btn, chk] = b.children; btn.onclick = () => rexPlay(el, btn, +b.querySelector('input').value / 100); chk.onclick = () => rexCheck(el, chk, +b.querySelector('input').value / 100); });
  $$('.lesson .sch-qx').forEach(el => { if (el.dataset.w) return; el.dataset.w = 1; const a = +el.dataset.a; $$('.qx-o button', el).forEach(b => b.onclick = () => { if (el.dataset.done) return; el.dataset.done = 1; $$('.qx-o button', el).forEach((x, j) => { x.classList.remove('g'); if (j === a) { x.style.background = 'var(--ok)'; x.style.color = '#fff'; } else if (x === b) { x.style.background = 'var(--bad)'; x.style.color = '#fff'; } }); const w = el.querySelector('.qx-why'); if (w) w.style.display = 'block'; }); const w = el.querySelector('.qx-why'); if (w) w.style.display = 'none'; });
  $$('.lesson .cd-beat').forEach(el => { if (!el.dataset.w) { el.dataset.w = 1; mountBeat(el); } });
  $$('.lesson .sch-plan').forEach(el => { if (el.dataset.w) return; if (!LIT.index) { litIndex(); return; } el.dataset.w = 1; mountPlan(el); });
  $$('.lesson .sch-tuner').forEach(el => { if (!el.dataset.w) { el.dataset.w = 1; el.innerHTML = `<div class="card" style="padding:.7rem"><b>Pitch meter</b><p class="small mut">Sing or play a note; the app shows which note it hears.</p><a class="btn g sm" href="#/voicetest">Open the voice meter</a></div>`; } });
  $$('.lesson .sch-rhy,.lesson .cd-tap,.lesson .cd-hymn,.lesson .cd-cam,.lesson .sch-vp').forEach(el => { if (!el.dataset.w) { el.dataset.w = 1; el.innerHTML = `<div class="sch-tip">This practice tool is in the <a href="${HUB_URL}" target="_blank" rel="noopener">NAC Music Hub</a> (Music School). ${el.classList.contains('sch-vp') ? 'For voice profiling use the Concert → Voice Profiling tab here.' : ''}</div>`; } });
});
const LS = { nodes: [], timer: 0 };
const noteEl = (el, id) => id ? el.querySelector(`[data-id="${CSS.escape(id)}"]`) || el.querySelector('#' + CSS.escape(id)) : null;   // a note in the drawn music
function lsStop() { LS.nodes.forEach(n => { try { n.stop(); } catch (e) { } }); LS.nodes = []; clearInterval(LS.timer); $$('.sch-rex .playing').forEach(x => x.classList.remove('playing')); $$('.rexb .rexplay').forEach(b => b.textContent = 'Play'); }
function synthNote(ctx, m, t0, dur, vol = .22, type = 'triangle') {
  if (type !== 'square' && PIANO.zones) { const n = pianoNote(ctx, m, t0, dur, Math.min(.8, vol * 2.4)); LS.nodes.push(n); return n; } const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = midi2hz(m); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .015); g.gain.exponentialRampToValueAtTime(vol * .45, t0 + Math.min(.25, dur * .6)); g.gain.setValueAtTime(vol * .45, t0 + Math.max(.02, dur - .05)); g.gain.linearRampToValueAtTime(0, t0 + dur); o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + .02); LS.nodes.push(o); return o; }
function clickAt(ctx, t0, strong) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = strong ? 1600 : 1100; g.gain.setValueAtTime(.3, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .05); o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + .06); LS.nodes.push(o); }
function rexPlay(el, btn, speed) {
  if (btn.textContent === 'Stop') { lsStop(); return; }
  lsStop(); const notes = JSON.parse(el.dataset.notes || '[]'); if (!notes.length) return toast('Nothing to play.');
  const ctx = audioCtx(); const bpm = (+el.dataset.bpm || 80) * speed; const k = (+el.dataset.q || 120) / bpm; const beat = 60 / bpm;
  const t0 = ctx.currentTime + .15 + beat * 4; for (let i = 0; i < 4; i++) clickAt(ctx, ctx.currentTime + .15 + i * beat, i === 0);
  const inst = el.dataset.inst; const shift = inst === 'rd' ? 12 : 0;
  notes.forEach(([t, d, p]) => synthNote(ctx, p + shift, t0 + t * k, Math.max(.08, d * k * .95), .2, inst && inst.startsWith('r') ? 'sine' : 'triangle'));
  btn.textContent = 'Stop';
  const end = t0 + Math.max(...notes.map(n => n[0] + n[1])) * k;
  LS.timer = setInterval(() => { const now = ctx.currentTime; notes.forEach(([t, d, p, id]) => { const g = noteEl(el, id); if (!g) return; const on = now >= t0 + t * k && now < t0 + (t + d) * k; g.style.fill = on ? '#1f4e9c' : ''; g.querySelectorAll('*').forEach(x => x.style.fill = on ? '#1f4e9c' : ''); }); if (now > end + .2) lsStop(); }, 40);
}
function mountBeat(el) {
  const meter = el.dataset.meter || '4/4'; let bpm = +el.dataset.bpm || 72;
  el.innerHTML = `<div class="card" style="padding:.8rem"><div class="bar"><b class="sp">Beat pattern ${esc(meter)}</b><label class="small">♩= <input type="number" value="${bpm}" min="40" max="160" style="width:4.5rem;min-height:0"></label><button class="btn g sm">${ic('play', 16)}Start</button></div><canvas style="width:100%;height:14rem;background:var(--bg);border-radius:10px;margin-top:.5rem"></canvas><div class="tiny mut">Follow the moving dot with your right hand; the click is beat 1.</div></div>`;
  const cv = el.querySelector('canvas'), btn = el.querySelector('button'), inp2 = el.querySelector('input');
  const PAT = { '2/4': [[.5, .85], [.5, .3]], '3/4': [[.5, .85], [.85, .6], [.5, .3]], '4/4': [[.5, .85], [.2, .6], [.85, .6], [.5, .3]], '6/8': [[.5, .85], [.38, .65], [.25, .55], [.65, .6], [.78, .5], [.5, .3]], '3/2': [[.5, .85], [.85, .6], [.5, .3]], '2/2': [[.5, .85], [.5, .3]], '6/4': [[.5, .85], [.38, .65], [.25, .55], [.65, .6], [.78, .5], [.5, .3]] };
  const pts = PAT[meter] || PAT['4/4']; let raf = 0, t0 = 0, run = false, lastB = -1;
  const drawF = now => { const W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== W) { cv.width = W; cv.height = H; } const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(128,128,170,.35)'; g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], i) => { const X = x * W, Y = y * H; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.lineTo(pts[0][0] * W, pts[0][1] * H); g.stroke();
    pts.forEach(([x, y], i) => { g.fillStyle = 'rgba(128,128,170,.8)'; g.font = 'bold 14px sans-serif'; g.fillText(String(i + 1), x * W + 8, y * H - 6); });
    if (!run) return; const beat = 60 / bpm; const el2 = (now - t0) / 1000 / beat; const b = Math.floor(el2) % pts.length; const f = el2 % 1; const [x1, y1] = pts[b], [x2, y2] = pts[(b + 1) % pts.length];
    const e = f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; const bounce = Math.sin(f * Math.PI) * .12;
    const X = (x1 + (x2 - x1) * e) * W, Y = (y1 + (y2 - y1) * e - bounce) * H;
    g.fillStyle = '#1f4e9c'; g.beginPath(); g.arc(X, Y, 11, 0, 7); g.fill();
    if (Math.floor(el2) !== lastB) { lastB = Math.floor(el2); const c = audioCtx(); clickAt(c, c.currentTime + .005, b === 0); }
    raf = requestAnimationFrame(drawF); };
  drawF(0);
  btn.onclick = () => { run = !run; btn.textContent = run ? 'Stop' : 'Start'; if (run) { bpm = +inp2.value || 72; t0 = performance.now(); lastB = -1; raf = requestAnimationFrame(drawF); } else { cancelAnimationFrame(raf); drawF(0); } };
}
function mountPlan(el) {
  const pid = el.dataset.plan; const P = (LIT.index && LIT.index.plans || {})[pid]; if (!P) { el.innerHTML = ''; return; }
  const key = ME().id + '_' + pid; const doc = getDoc('plans', key) || {}; const data = doc.data || {};
  const fieldHtml = f => { const [kind, name, label, cols, n] = f; const v = data[name];
    if (kind === 'table') { const rows = Array.from({ length: Math.max(n || 5, (v || []).length) }, (_, i) => ((v || [])[i] || {}).r || []); return fld(label, `<div class="tw"><table class="t"><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map((r, i) => `<tr>${cols.map((c, j) => `<td style="padding:.2rem"><input data-t="${name}" data-r="${i}" data-c="${j}" value="${esc(r[j] || '')}" style="min-height:2.1rem;padding:.3rem .4rem"></td>`).join('')}</tr>`).join('')}</table></div>`); }
    if (kind === 'area' || kind === 'textarea') return fld(label, `<textarea data-f="${name}">${esc(v || '')}</textarea>`);
    if (kind === 'check') return fld(label, (cols || []).map((x, i) => `<label class="bar small" style="margin:.25rem 0"><input type="checkbox" data-c="${name}" data-i="${i}" ${(v || [])[i] ? 'checked' : ''}> ${esc(x)}</label>`).join(''));
    return fld(label, `<input data-f="${name}" value="${esc(v || '')}" ${kind === 'date' ? 'type="date"' : ''}>`); };
  el.innerHTML = `<div class="card" style="padding:.9rem;border-color:var(--acct)"><b>${esc(P.title)}</b>${P.intro ? `<p class="small mut">${P.intro}</p>` : ''}${P.fields.map(fieldHtml).join('')}<div class="bar"><button class="btn sm">${ic('save', 16)}Save my plan</button><button class="btn g sm">${ic('print', 16)}Print</button><span class="tiny mut">${doc.updatedAt ? 'Saved ' + fmtDay(doc.updatedAt.slice(0, 10)) : ''}</span></div></div>`;
  const [save, print] = el.querySelectorAll('.bar .btn');
  const collect = () => { const d = {}; el.querySelectorAll('[data-f]').forEach(i => d[i.dataset.f] = i.type === 'checkbox' ? i.checked : i.value); el.querySelectorAll('[data-c]').forEach(i => { const t = d[i.dataset.c] = d[i.dataset.c] || []; t[+i.dataset.i] = i.checked; }); el.querySelectorAll('[data-t]').forEach(i => { const t = d[i.dataset.t] = d[i.dataset.t] || []; t[+i.dataset.r] = t[+i.dataset.r] || []; t[+i.dataset.r][+i.dataset.c] = i.value; }); Object.keys(d).forEach(k => { if (Array.isArray(d[k]) && d[k].some(r => Array.isArray(r))) d[k] = Array.from(d[k], r => ({ r: Array.from(r || [], x => x || '') })); else if (Array.isArray(d[k])) d[k] = Array.from(d[k], x => !!x); }); return d; };  // Firestore cannot keep a list inside a list
  save.onclick = () => { DB.set('plans', key, { owner: ME().id, areaId: myArea(), planId: pid, title: P.title, data: collect() }, false); toast('Plan saved'); };
  print.onclick = () => { const d = collect(); printDoc(P.title, `body{font-family:sans-serif;max-width:50rem;margin:1.5rem auto}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:.3rem}`, `<h2>${esc(P.title)}</h2>${P.fields.map(([k, n, l, cols]) => k === 'check' ? `<h4>${esc(l)}</h4>${(cols || []).map((x, i) => `<div>${(d[n] || [])[i] ? '' : ''} ${esc(x)}</div>`).join('')}` : k === 'table' ? `<h4>${esc(l)}</h4><table><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${(d[n] || []).map(x => x.r || []).filter(r => r.some(Boolean)).map(r => `<tr>${cols.map((c, j) => `<td>${esc(r[j] || '')}</td>`).join('')}</tr>`).join('')}</table>` : `<p><b>${esc(l)}:</b> ${esc(d[n] === true ? '' : d[n] || '')}</p>`).join('')}`); };
}

/* Check me: play or sing along after four clicks; each note turns green (right) or red */
async function rexCheck(el, btn, speed) {
  if (btn.textContent === 'Stop') { LS.checkStop && LS.checkStop(); return; }
  lsStop(); const notes = JSON.parse(el.dataset.notes || '[]'); if (!notes.length) return;
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); } catch (e) { toast('The microphone is not allowed.'); return; }
  const ctx = audioCtx(); const src = ctx.createMediaStreamSource(stream); const an = ctx.createAnalyser(); an.fftSize = 2048; src.connect(an); const buf = new Float32Array(2048);
  const bpm = (+el.dataset.bpm || 80) * speed; const k = (+el.dataset.q || 120) / bpm; const beat = 60 / bpm;
  const start = ctx.currentTime + .15; for (let i = 0; i < 4; i++) clickAt(ctx, start + i * beat, i === 0);
  const t0 = start + beat * 4; const end = t0 + Math.max(...notes.map(n => n[0] + n[1])) * k;
  const heard = notes.map(() => []); const res = el.querySelector('.rexres'); res.textContent = 'Get ready…';
  const paint = (id, col) => { const g = noteEl(el, id); if (!g) return; g.style.fill = col; g.querySelectorAll('*').forEach(x => x.style.fill = col); };
  notes.forEach(n => paint(n[3], ''));
  btn.textContent = 'Stop'; let stop = false; LS.checkStop = () => { stop = true; };
  const tick = () => {
    const now = ctx.currentTime;
    if (now >= t0) { res.textContent = 'Play / sing now…'; an.getFloatTimeDomainData(buf); const f = detectPitch(buf, ctx.sampleRate); if (f) { const m = hz2midi(f); notes.forEach(([t, d], i) => { const a = t0 + (t + d * .15) * k, b = t0 + (t + d * .85) * k; if (now >= a && now <= b) heard[i].push(m); }); } }
    notes.forEach(([t, d, p, id], i) => { const ne = noteEl(el, id); if (!ne || ne.dataset.done) return; if (now > t0 + (t + d) * k) { const h = heard[i].sort((x, y) => x - y); const med = h.length ? h[h.length >> 1] : null; const diff = med == null ? 9 : Math.abs(((med - p) % 12 + 18) % 12 - 6); const good = diff < .6; paint(id, good ? '#16a34a' : '#dc2626'); ne.dataset.done = good ? 'y' : 'n'; } });
    if (now > end + .2 || stop) {
      stream.getTracks().forEach(t => t.stop()); btn.textContent = 'Check me';
      const ids = notes.map(n => n[3]).filter(id => noteEl(el, id)); const good = ids.filter(id => noteEl(el, id).dataset.done === 'y').length;
      ids.forEach(id => { delete noteEl(el, id).dataset.done; });
      if (!stop) { const sc = Math.round(good * 100 / Math.max(1, ids.length)); res.innerHTML = `<b>${sc}%</b> of the notes right`; const key = (route().args[1] || '') + ' ' + (el.dataset.title || '').replace(/[^\w ]+/g, '').slice(0, 40); const P = myProg().rex || {}; const rid = el.dataset.id; const best = rid ? (myProg().rexid || {})[rid] : null; const patch = {}; if (!P[key] || P[key].best < sc) patch.rex = { [key]: { best: sc, at: today() } }; if (rid && (best == null || best < sc)) patch.rexid = { [rid]: sc }; if (Object.keys(patch).length) { saveProg(patch); if (patch.rexid) GWA.done(); } } else res.textContent = '';
      return;
    }
    setTimeout(tick, 40);
  };
  tick();
}

/* ---------- progress ---------- */
function literacySummary(acctId, singerId) {
  const p = acctId ? getDoc('progress', acctId) : null; const res = all('examResults').filter(r => r.singerId === singerId);
  const ix = LIT.index || (litIndex(), null);
  let h = `<div class="card"><h3>Lessons</h3>`;
  if (!acctId) h += '<p class="small mut">This singer does not use the app yet, so lesson progress is not known.</p>';
  else if (!p) h += '<p class="small mut">No lessons done yet.</p>';
  else if (ix) h += ix.courses.map(c => { const d = c.lessons.filter(l => (p.done || {})[l.id]).length; if (!d) return ''; const qs = c.lessons.map(l => (p.quiz || {})[l.id]).filter(x => x != null); return `<div class="row"><div class="grow"><b>${esc(c.name)}</b><div style="margin-top:.3rem">${progBar(pct(d, c.lessons.length))}</div></div><span class="small">${d}/${c.lessons.length}</span>${qs.length ? `<span class="chip">${Math.round(sum(qs) / qs.length)}%</span>` : ''}</div>`; }).join('') || '<p class="small mut">No lessons done yet.</p>';
  if (p && p.ear && Object.keys(p.ear).length) h += `<h3>Ear training</h3><div class="bar">${Object.entries(p.ear).map(([k, v]) => `<span class="chip">${esc((EAR_EX.find(e => e.id === k) || {}).name || k)}: best ${v.best}%</span>`).join('')}</div>`;
  if (p && ix) h += `</div><h3 style="margin:.8rem 0 .4rem">Levels</h3>${myLevelsCards(p, { id: acctId }, true)}<div>`;
  h += `</div><div class="card"><h3>Exams</h3>${res.length ? res.map(r => { const e = getDoc('exams', r.examId) || {}; return `<div class="row"><div class="grow"><b>${esc(e.name || 'Exam')}</b><div class="tiny mut">${fmtDay(e.date)}</div></div><b>${r.score != null ? r.score + (e.maxScore ? '/' + e.maxScore : '') : '–'}</b>${r.pass ? '<span class="chip ok">Pass</span>' : r.score != null ? '<span class="chip bad">Not yet</span>' : ''}${r.pass ? `<button class="btn g sm" onclick="printCert('${r.id}')">${ic('award', 18)}</button>` : ''}</div>`; }).join('') : '<p class="small mut">No exam results.</p>'}</div>`;
  return h;
}
function litProgressView() {
  const ix = LIT.index || (litIndex(), null);
  if (!can.literacy()) { const a = ME(); return literacySummary(a.id, a.singerId); }
  if (!ix) return `<div class="card">${emptyBox('', 'Loading…')}</div>`;
  const fa = VS.lpa == null ? (isArea() ? myArea() : '') : VS.lpa;
  const L = all('progress').filter(p => !fa || p.areaId === fa).sort(by('name'));
  const grp = g => ix.courses.filter(c => c.group === g).flatMap(c => c.lessons.map(l => l.id));
  const G = LIT_GROUPS.map(([g]) => [g, { theory: 'Theory', musicianship: 'Rhythm & ear', solfa: 'Sol-fa', singing: 'Singing', recorder: 'Recorder', directing: 'Directing', managing: 'Managing' }[g], grp(g)]);
  return `<div class="card"><div class="bar"><select onchange="VS.lpa=this.value;render()" style="width:auto">${areaOpts('All areas').map(([v, t]) => `<option value="${v}"${v === fa ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><span class="sp small mut">${L.length} people have started lessons</span><button class="btn g sm" onclick="exportProgress()">${ic('download', 18)}</button></div></div>
  <div class="card tw"><table class="t"><tr><th>Name</th>${G.map(([g, ico]) => `<th class="c" title="${g}">${ico}</th>`).join('')}<th class="c">Quiz avg</th><th class="c">${ic('ear', 18)}</th></tr>${L.map(p => { const qs = Object.values(p.quiz || {}); const ear = Object.values(p.ear || {}); return `<tr><td>${p.singerId ? `<a href="${link('singer', p.singerId, 'literacy')}">${esc(p.name)}</a>` : esc(p.name)}<div class="tiny mut">${esc(areaName(p.areaId))}</div></td>${G.map(([g, ico, ids]) => { const d = ids.filter(id => (p.done || {})[id]).length; return `<td class="c">${d ? d + '<span class="tiny mut">/' + ids.length + '</span>' : '<span class="mut">–</span>'}</td>`; }).join('')}<td class="c">${qs.length ? Math.round(sum(qs) / qs.length) + '%' : '–'}</td><td class="c">${ear.length ? Math.round(sum(ear, 'best') / ear.length) + '%' : '–'}</td></tr>`; }).join('') || `<tr><td colspan="9">${emptyBox('', 'Nobody has started yet.')}</td></tr>`}</table></div>`;
}
function exportProgress() { const ix = LIT.index; const rows = [['Name', 'Apostle Area', ...ix.courses.map(c => c.name), 'Quiz average', 'Ear training average']]; all('progress').forEach(p => { const qs = Object.values(p.quiz || {}), ear = Object.values(p.ear || {}); rows.push([p.name, areaName(p.areaId), ...ix.courses.map(c => c.lessons.filter(l => (p.done || {})[l.id]).length), qs.length ? Math.round(sum(qs) / qs.length) : '', ear.length ? Math.round(sum(ear, 'best') / ear.length) : '']); }); download('Music literacy progress.csv', csv(rows), 'text/csv'); }

/* ---------- classes ---------- */
function classesView() {
  const fa = VS.cla || ''; const L = all('classes').filter(c => !fa || c.areaId === fa || !c.areaId).sort(by('date', -1));
  const up = L.filter(c => c.date >= today()).reverse(), past = L.filter(c => c.date < today());
  const row = c => { const n = Object.values(c.attendance || {}).filter(v => v === 'P' || v === 'L').length; return `<div class="row tap" onclick="viewClass('${c.id}')"><div class="av avi">${ic('school', 20)}</div><div class="grow"><b>${esc(c.title)}</b><div class="small mut">${fmtDay(c.date, 1)} ${fmtTime(c.start)} · ${esc(c.venue || '')} · ${c.areaId ? esc(areaName(c.areaId)) : 'Region'}</div><div class="tiny">${esc(c.course || '')}${c.teacher ? ' · ' + esc(c.teacher) : ''}</div></div>${n ? `<span class="chip ok">${n} came</span>` : ''}</div>`; };
  return `<div class="card"><div class="bar"><select onchange="VS.cla=this.value;render()" style="width:auto">${areaOpts('All areas').map(([v, t]) => `<option value="${v}"${v === fa ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><span class="sp"></span>${can.literacy() ? '<button class="btn sm" onclick="editClass()">' + ic('plus', 16) + 'Class</button>' : ''}</div></div>
  <div class="card"><h3>Coming up</h3>${up.map(row).join('') || '<p class="small mut">No classes planned.</p>'}</div>${past.length ? `<div class="card"><h3>Done</h3>${past.map(row).join('')}</div>` : ''}`;
}
function courseNames() { return LIT.index ? LIT.index.courses.map(c => c.name) : ['Theory Grade 1', 'Sol-fa and Sight Singing', 'Recorder', 'Conducting']; }
function editClass(id) {
  const c = id ? getDoc('classes', id) : { date: today(), start: '14:00', areaId: isRegional() ? '' : myArea() };
  const bd = sheet(id ? 'Edit class' : 'Plan a class', `<form id="clf"><div class="f2">${fld('Title / topic', inp('title', c.title, 'required placeholder="e.g. Sol-fa lesson 3: so and mi"'))}${fld('Course', `<input name="course" list="dl-crs" value="${esc(c.course || '')}"><datalist id="dl-crs">${courseNames().map(n => `<option value="${esc(n)}">`).join('')}<option value="Ear training"><option value="Recorder group"></datalist>`)}${fld('Date', inp('date', c.date, 'type="date"'))}${fld('Start', inp('start', c.start, 'type="time"'))}${fld('End', inp('end', c.end, 'type="time"'))}${fld('Venue', inp('venue', c.venue))}${fld('Teacher', inp('teacher', c.teacher))}${fld('For', sel('areaId', isRegional() ? [['', 'Whole region'], ...areaOpts()] : [[myArea(), areaName(myArea())]], c.areaId))}</div>${fld('Notes / homework', txa('notes', c.notes))}
  <div class="bar end">${id ? '<button type="button" class="btn o" id="cldel" style="margin-right:auto">Delete</button>' : ''}<button class="btn">Save</button></div></form>`);
  const f = $('#clf', bd); const del = $('#cldel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this class?', 'Delete', 1)) DB.remove('classes', id); };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); if (!isRegional()) d.areaId = myArea(); if (id) DB.update('classes', id, d); else DB.add('classes', { ...d, attendance: {} }); closeSheet(); };
}
function viewClass(id) {
  const c = getDoc('classes', id); const edit = can.literacy() && (isRegional() || c.areaId === myArea());
  const people = activeSingers().filter(s => !c.areaId || s.areaId === c.areaId || (c.attendance || {})[s.id]).sort(by('name'));
  const bd = sheet(c.title, `<div class="small mut">${fmtDay(c.date, 1)} · ${fmtTime(c.start)}${c.end ? '–' + fmtTime(c.end) : ''} · ${esc(c.venue || '')}${c.teacher ? ' · ' + esc(c.teacher) : ''}</div>${c.notes ? `<p style="white-space:pre-wrap">${esc(c.notes)}</p>` : ''}
  <div class="bar" style="margin:.6rem 0">${edit ? `<button class="btn g sm" onclick="closeSheet();editClass('${id}')">✏️ Edit</button>` : ''}<button class="btn g sm" onclick="shareText('Class', ${esc(JSON.stringify(`🧑‍🏫 *${c.title}*\n📅 ${fmtDay(c.date, 1)} ${fmtTime(c.start)}\n📍 ${c.venue || ''}${c.teacher ? '\n👤 ' + c.teacher : ''}${c.notes ? '\n\n' + c.notes : ''}`))})">📤 Share</button></div>
  ${can.literacy() ? `<h3>Register</h3><div class="search" style="margin-bottom:.4rem"><input id="clq" placeholder="Find a name…"></div><div id="clreg">${people.map(s => `<div class="row" data-n="${esc(s.name.toLowerCase())}">${avatar(s)}<div class="grow"><b>${esc(s.name)}</b><div class="tiny mut">${esc(areaName(s.areaId))}</div></div><div class="reg">${['P', 'L', 'A', 'E'].map(k => `<button class="${k} ${(c.attendance || {})[s.id] === k ? 'on' : ''}" ${edit ? `data-s="${s.id}" data-k="${k}"` : 'disabled'}>${k}</button>`).join('')}</div></div>`).join('')}</div>` : ''}`);
  const q = $('#clq', bd); if (q) q.oninput = () => $$('#clreg .row', bd).forEach(r => r.style.display = r.dataset.n.includes(q.value.toLowerCase()) ? '' : 'none');
  $$('[data-s]', bd).forEach(b => b.onclick = () => { const cur = (getDoc('classes', id).attendance || {})[b.dataset.s]; DB.update('classes', id, { ['attendance.' + b.dataset.s]: cur === b.dataset.k ? DEL : b.dataset.k }); $$(`[data-s="${b.dataset.s}"]`, bd).forEach(x => x.classList.toggle('on', x === b && cur !== b.dataset.k)); });
}

/* ---------- exams & certificates ---------- */
function examsView() {
  const L = all('exams').sort(by('date', -1));
  return `<div class="card"><div class="bar"><span class="sp small mut">Exams for theory grades, sol-fa, recorder or conducting. Results give printable certificates.</span>${can.literacy() ? '<button class="btn sm" onclick="editExam()">' + ic('plus', 16) + 'Exam</button>' : ''}</div></div><div class="card">${L.map(e => { const R = all('examResults').filter(r => r.examId === e.id); const pass = R.filter(r => r.pass).length; return `<div class="row tap" onclick="viewExam('${e.id}')"><div class="av avi">${ic('award', 20)}</div><div class="grow"><b>${esc(e.name)}</b><div class="small mut">${fmtDay(e.date)} · ${esc(e.course || '')}${e.areaId ? ' · ' + esc(areaName(e.areaId)) : ''}</div></div>${R.length ? `<span class="chip ok">${pass}/${R.length} passed</span>` : ''}</div>`; }).join('') || emptyBox('', 'No exams yet.')}</div>`;
}
function editExam(id) {
  const e = id ? getDoc('exams', id) : { date: today(), maxScore: 100, passMark: 50, areaId: isRegional() ? '' : myArea() };
  const bd = sheet(id ? 'Edit exam' : 'New exam', `<form id="exf"><div class="f2">${fld('Name', inp('name', e.name, 'required placeholder="e.g. Theory Grade 1 – June"'))}${fld('Course', `<input name="course" list="dl-crs2" value="${esc(e.course || '')}"><datalist id="dl-crs2">${courseNames().map(n => `<option value="${esc(n)}">`).join('')}</datalist>`)}${fld('Date', inp('date', e.date, 'type="date"'))}${fld('Highest score', inp('maxScore', e.maxScore, 'type="number" data-num min="1"'))}${fld('Pass mark', inp('passMark', e.passMark, 'type="number" data-num min="0"'))}${fld('For', sel('areaId', isRegional() ? [['', 'Whole region'], ...areaOpts()] : [[myArea(), areaName(myArea())]], e.areaId))}${fld('Examiner', inp('examiner', e.examiner))}${fld('Signed by (certificate)', inp('signer', e.signer))}</div>
  <div class="bar end">${id ? '<button type="button" class="btn o" id="exdel" style="margin-right:auto">Delete</button>' : ''}<button class="btn">Save</button></div></form>`);
  const f = $('#exf', bd); const del = $('#exdel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this exam and its results?', 'Delete', 1)) { all('examResults').filter(r => r.examId === id).forEach(r => DB.remove('examResults', r.id)); DB.remove('exams', id); } };
  f.onsubmit = ev => { ev.preventDefault(); const d = formData(f); if (!isRegional()) d.areaId = myArea(); if (id) DB.update('exams', id, d); else DB.add('exams', d); closeSheet(); };
}
function viewExam(id) {
  const e = getDoc('exams', id); const R = Object.fromEntries(all('examResults').filter(r => r.examId === id).map(r => [r.singerId, r]));
  const people = activeSingers().filter(s => (!e.areaId || s.areaId === e.areaId || R[s.id]) && (can.examMark(s) || R[s.id])).sort(by('name'));
  const bd = sheet(e.name, `<div class="small mut">${fmtDay(e.date, 1)} · ${esc(e.course || '')} · pass mark ${e.passMark}/${e.maxScore}</div><div class="bar" style="margin:.5rem 0">${can.literacy() ? `<button class="btn g sm" onclick="closeSheet();editExam('${id}')">${ic('edit', 16)}Edit</button>` : ''}<button class="btn g sm" onclick="exportExam('${id}')">${ic('download', 16)}Results</button></div>
  <div class="search" style="margin-bottom:.4rem"><input id="exq" placeholder="Find a name…"></div><div id="exl">${people.map(s => { const r = R[s.id] || {}; return `<div class="row" data-n="${esc(s.name.toLowerCase())}">${avatar(s)}<div class="grow"><b>${esc(s.name)}</b><div class="tiny mut">${esc(areaName(s.areaId))}</div></div>${can.examMark(s) ? `<input type="number" min="0" max="${e.maxScore}" value="${r.score != null ? r.score : ''}" data-s="${s.id}" style="width:5rem">` : `<b>${r.score != null ? r.score : '–'}</b>`}<span class="chip ${r.pass ? 'ok' : r.score != null ? 'bad' : 'grey'}" id="exc-${s.id}">${r.pass ? 'Pass' : r.score != null ? 'Not yet' : '–'}</span>${r.pass ? `<button class="btn g sm" onclick="printCert('${r.id}')">${ic('award', 18)}</button>` : ''}</div>`; }).join('') || emptyBox('', 'No singers.')}</div><p class="tiny mut">Type the score – it saves when you leave the box.</p>`);
  const q = $('#exq', bd); q.oninput = () => $$('#exl .row', bd).forEach(r => r.style.display = r.dataset.n.includes(q.value.toLowerCase()) ? '' : 'none');
  $$('input[data-s]', bd).forEach(i => i.onchange = () => { const sid = i.dataset.s; const s = getDoc('singers', sid); const rid = id + '_' + sid; if (i.value === '') { DB.remove('examResults', rid); return; } const score = +i.value; const pass = score >= (e.passMark || 0); DB.set('examResults', rid, { examId: id, singerId: sid, areaId: s.areaId || '', score, pass, cert: pass ? (getDoc('examResults', rid) || {}).cert || ('MMA-' + (e.date || '').slice(0, 4) + '-' + uid(5).toUpperCase()) : '' }); const ch = $('#exc-' + sid, bd); if (ch) { ch.className = 'chip ' + (pass ? 'ok' : 'bad'); ch.textContent = pass ? 'Pass' : 'Not yet'; } });
}
function exportExam(id) { const e = getDoc('exams', id); const rows = [['Name', 'Apostle Area', 'Score', 'Out of', 'Result', 'Certificate no.']]; all('examResults').filter(r => r.examId === id).forEach(r => { const s = getDoc('singers', r.singerId) || {}; rows.push([s.name, areaName(s.areaId), r.score, e.maxScore, r.pass ? 'Pass' : 'Not yet', r.cert || '']); }); download(`${e.name} results.csv`, csv(rows), 'text/csv'); }
function printCert(rid) {
  const r = getDoc('examResults', rid); const e = getDoc('exams', r.examId) || {}; const s = getDoc('singers', r.singerId) || {}; const st = SET();
  printDoc('Certificate – ' + s.name, `@page{size:A4 landscape;margin:0}body{margin:0;font-family:Georgia,serif}.c{width:297mm;height:210mm;box-sizing:border-box;padding:18mm;background:#f5f7fb}.b{border:6px double #1f4e9c;height:100%;box-sizing:border-box;padding:14mm;text-align:center;position:relative}h1{font-size:44pt;color:#1f4e9c;margin:6mm 0 2mm;letter-spacing:2px}.n{font-size:34pt;color:#1f4e9c;margin:8mm 0;font-style:italic}.s{font-size:15pt;color:#333}.f{position:absolute;bottom:14mm;left:14mm;right:14mm;display:flex;justify-content:space-between;font-size:11pt}.f div{border-top:1px solid #555;padding-top:2mm;min-width:60mm}img{height:22mm}`, `<div class="c"><div class="b"><img src="${new URL('icons/mma_192.png', location.href).href}" alt=""><div class="s">${esc(st.choirName)} · ${esc(st.regionName)} region · New Apostolic Church</div><h1>CERTIFICATE</h1><div class="s">This is to certify that</div><div class="n">${esc(s.name)}</div><div class="s">has passed<br><b style="font-size:20pt">${esc(e.name || '')}</b><br>${esc(e.course || '')}${r.score != null ? ` with ${r.score} out of ${e.maxScore}` : ''}</div><div class="f"><div>${fmtDay(e.date, 1)}<br>Date</div><div>${esc(e.signer || e.examiner || '')}<br>Signature</div><div>No. ${esc(r.cert || '')}</div></div></div></div>`);
}

/* ===================== Ear training: listening games that keep a score ===================== */
const EAR_EX = [
  { id: 'hl', ico: 'updown', name: 'Higher or lower', blurb: 'Two notes – is the second one higher or lower?', lv: true },
  { id: 'same', ico: 'equals', name: 'Same or different', blurb: 'Two short tunes – are they the same?', lv: true },
  { id: 'solfa', ico: 'music', name: 'Sol-fa names', blurb: 'Hear “do”, then name the next note (d r m f s l t).', lv: true },
  { id: 'int', ico: 'ruler', name: 'Intervals', blurb: 'Name the distance between two notes.', lv: true },
  { id: 'chord', ico: 'piano', name: 'Major or minor', blurb: 'Is the chord happy (major) or sad (minor)?', lv: true },
  { id: 'rhythm', ico: 'clock', name: 'Clap it back', blurb: 'Listen to a rhythm, then tap it on the big button.', lv: true },
  { id: 'sing', ico: 'mic', name: 'Sing it back', blurb: 'Hear a note and sing it – the app checks you.', lv: false },
];
const INTS = [[1, 'minor 2nd'], [2, 'major 2nd'], [3, 'minor 3rd'], [4, 'major 3rd'], [5, 'perfect 4th'], [7, 'perfect 5th'], [8, 'minor 6th'], [9, 'major 6th'], [10, 'minor 7th'], [11, 'major 7th'], [12, 'octave']];
const SOLFA = [[0, 'd', 'do'], [2, 'r', 're'], [4, 'm', 'mi'], [5, 'f', 'fa'], [7, 's', 'so'], [9, 'l', 'la'], [11, 't', 'ti'], [12, "d'", "do'"]];
const EAR = { ex: null, lv: 1, q: null, n: 0, right: 0, total: 10, answered: false };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pickOne = a => a[Math.floor(Math.random() * a.length)];

function earHome() {
  const P = myProg().ear || {};
  return `<div class="card"><p class="small mut" style="margin:0">Ten questions each. Use earphones if it is noisy. Your best score is saved.</p></div><div class="grid">${EAR_EX.map(e => `<a class="card" href="${link('ear', e.id)}" style="color:inherit;display:block"><div class="bar">${tileIc(e.ico, 'orange')}<div class="sp"><b>${e.name}</b><div class="small mut">${e.blurb}</div></div>${P[e.id] ? `<span class="chip ${P[e.id].best >= 80 ? 'ok' : ''}">${P[e.id].best}%</span>` : ''}</div></a>`).join('')}</div>`;
}
PAGES.ear = ([id]) => {
  const e = EAR_EX.find(x => x.id === id); if (!e) return earHome();
  if (EAR.ex !== id) { EAR.ex = id; EAR.n = 0; EAR.right = 0; EAR.q = null; EAR.done = false; }
  let h = backLink('#/literacy/ear', 'Ear training') + `<div class="hero" style="margin-top:.4rem"><div class="bar"><div class="sp"><div class="kick">Ear training</div><h1 style="margin:.1rem 0">${e.name}</h1><div class="small mut">${e.blurb}</div></div></div></div>`;
  if (EAR.done) { const sc = Math.round(EAR.right * 100 / EAR.total); return h + `<div class="card c"><h2>${sc >= 80 ? 'Excellent!' : sc >= 50 ? 'Good work' : 'Keep practising'}</h2><p style="font-size:2.4rem;margin:.2rem 0"><b>${sc}%</b></p><p class="mut">${EAR.right} of ${EAR.total} right</p><div class="bar" style="justify-content:center"><button class="btn" onclick="earRestart()">Play again</button>${e.lv && EAR.lv < 3 && sc >= 80 ? `<button class="btn pink" onclick="EAR.lv++;earRestart()">Next level </button>` : ''}<a class="btn o" href="#/literacy/ear">Other games</a></div></div>`; }
  h += `<div class="card"><div class="bar">${e.lv ? `<span class="small mut">Level</span>${[1, 2, 3].map(l => `<button class="btn ${EAR.lv === l ? '' : 'o'} sm" onclick="EAR.lv=${l};earRestart()">${l}</button>`).join('')}` : ''}<span class="sp"></span><b>${EAR.n + (EAR.q ? 1 : 0)}/${EAR.total}</b><span class="chip ok">${EAR.right}</span></div><div style="margin:.6rem 0">${progBar(pct(EAR.n, EAR.total))}</div>
  <div id="earq" class="c" style="padding:1rem 0">${EAR.q ? earQuestion(e) : `<button class="btn" style="font-size:1.1rem;padding:.9rem 2rem" onclick="earNext()">${ic('play', 18)}Start</button>`}</div></div>`;
  return h;
};
function earRestart() { EAR.n = 0; EAR.right = 0; EAR.q = null; EAR.done = false; render(); }
function earNext() { if (EAR.n >= EAR.total) { earFinish(); return; } EAR.q = earMake(EAR.ex, EAR.lv); EAR.answered = false; render(); setTimeout(earPlay, 250); }
function earFinish() { EAR.done = true; EAR.q = null; const sc = Math.round(EAR.right * 100 / EAR.total); const P = myProg().ear || {}; const cur = P[EAR.ex] || { best: 0, tries: 0 }; saveProg({ ear: { [EAR.ex]: { best: Math.max(cur.best || 0, sc), tries: (cur.tries || 0) + 1, last: sc, lv: EAR.lv, at: today() } } }); render(); }
function earMake(id, lv) {
  const base = rnd(55, 67);
  if (id === 'hl') { const gap = lv === 1 ? rnd(4, 9) : lv === 2 ? rnd(2, 4) : rnd(1, 2); const up = Math.random() < .5; return { notes: [[base], [base + (up ? gap : -gap)]], ans: up ? 'Higher' : 'Lower', opts: ['Higher', 'Lower'] }; }
  if (id === 'same') { const len = lv + 2; const a = [base]; for (let i = 1; i < len; i++) a.push(a[i - 1] + pickOne([-4, -3, -2, -1, 1, 2, 3, 4])); const same = Math.random() < .5; const b = [...a]; if (!same) { const k = rnd(1, len - 1); b[k] += pickOne(lv === 3 ? [-1, 1] : [-3, -2, 2, 3]); } return { seq: [a, b], ans: same ? 'Same' : 'Different', opts: ['Same', 'Different'] }; }
  if (id === 'solfa') { const pool = lv === 1 ? SOLFA.filter(x => ['d', 'm', 's', "d'"].includes(x[1])) : lv === 2 ? SOLFA.filter(x => x[1] !== 't') : SOLFA; const x = pickOne(pool.filter(p => p[1] !== 'd') ); const doN = rnd(55, 62); return { notes: [[doN], [doN + x[0]]], ans: x[2], opts: pool.map(p => p[2]), lead: [doN, doN + 4, doN + 7, doN + 12, doN + 7, doN + 4, doN] }; }
  if (id === 'int') { const pool = lv === 1 ? INTS.filter(x => [4, 7, 12].includes(x[0])) : lv === 2 ? INTS.filter(x => [2, 3, 4, 5, 7, 12].includes(x[0])) : INTS; const x = pickOne(pool); const harm = lv === 3 && Math.random() < .5; return { notes: harm ? [[base, base + x[0]]] : [[base], [base + x[0]]], ans: x[1], opts: pool.map(p => p[1]) }; }
  if (id === 'chord') { const maj = Math.random() < .5; const r = rnd(52, 62); const inv = lv >= 2 ? rnd(0, 2) : 0; let ch = maj ? [r, r + 4, r + 7] : [r, r + 3, r + 7]; for (let i = 0; i < inv; i++) ch = [...ch.slice(1), ch[0] + 12]; const opts = lv === 3 ? ['Major', 'Minor', 'Diminished'] : ['Major', 'Minor']; let ans = maj ? 'Major' : 'Minor'; if (lv === 3 && Math.random() < .3) { ch = [r, r + 3, r + 6]; ans = 'Diminished'; } return { notes: [ch], ans, opts, broken: lv === 1 }; }
  if (id === 'rhythm') { const pats = lv === 1 ? [[1, 1, 2], [2, 1, 1], [1, 1, 1, 1], [2, 2], [1, .5, .5, 2]] : lv === 2 ? [[1, .5, .5, 1, 1], [.5, .5, 1, .5, .5, 1], [1.5, .5, 1, 1], [1, 1, .5, .5, 1]] : [[.75, .25, 1, .5, .5, 1], [.5, 1, .5, 1, 1], [.25, .25, .5, 1, .5, .5, 1], [1.5, .5, .5, .5, 1]]; const p = pickOne(pats); return { rhythm: p, bpm: 80 }; }
  if (id === 'sing') { const n = rnd(VT.gender === 'M' || (mySinger() || {}).gender === 'M' ? 47 : 59, VT.gender === 'M' || (mySinger() || {}).gender === 'M' ? 57 : 69); return { target: n }; }
}
function earQuestion(e) {
  const q = EAR.q;
  const play = `<button class="btn g" onclick="earPlay()">${ic('volume', 18)}Play again</button>`;
  if (e.id === 'rhythm') return `<p>Listen, then tap the same rhythm.</p>${play}<div style="margin:1rem 0"><button id="taparea" class="btn" style="width:100%;max-width:22rem;height:9rem;font-size:1.4rem;border-radius:24px" onpointerdown="earTap()">Tap</button></div><div id="tapfb" class="small mut">${q.taps ? q.taps.length + ' taps' : ''}</div><div class="bar" style="justify-content:center;margin-top:.6rem"><button class="btn o sm" onclick="EAR.q.taps=[];$('#tapfb').textContent=''">↺ Clear</button><button class="btn sm" onclick="earCheckTaps()">Check </button></div>`;
  if (e.id === 'sing') return `<p>Listen to the note, then sing it on “ah” and hold it.</p>${play}<div style="margin:1rem auto;max-width:22rem"><div style="font-size:2.6rem;font-weight:800" id="singn">–</div><div class="prog" style="height:1rem;margin:.6rem 0"><i id="singbar" style="width:0%"></i></div><div class="small mut" id="singhint">Tap “Sing now” and hold the note for 2 seconds.</div></div><button class="btn" onclick="earSing()">${ic('mic', 18)}Sing now</button> <button class="btn o" onclick="earAnswer(false)">Skip</button>`;
  return `${play}<div class="qo" style="max-width:26rem;margin:1rem auto">${q.opts.map(o => `<button onclick="earAnswer('${o.replace(/'/g, "\\'")}',this)">${esc(o)}</button>`).join('')}</div><div id="earfb" class="small"></div>`;
}
function earPlay() {
  const q = EAR.q; if (!q) return; lsStop(); const ctx = audioCtx(); let t = ctx.currentTime + .1;
  if (q.lead) { q.lead.forEach(n => { synthNote(ctx, n, t, .28, .16, 'sine'); t += .26; }); t += .4; }
  if (q.notes) q.notes.forEach(ch => { if (EAR.ex === 'chord' && q.broken) { ch.forEach(n => { synthNote(ctx, n, t, .5, .16); t += .35; }); ch.forEach(n => synthNote(ctx, n, t, 1.2, .14)); t += 1.3; } else { ch.forEach(n => synthNote(ctx, n, t, .9, ch.length > 1 ? .14 : .22)); t += 1.0; } });
  if (q.seq) q.seq.forEach(m => { m.forEach(n => { synthNote(ctx, n, t, .4, .2); t += .42; }); t += .6; });
  if (q.rhythm) { const b = 60 / q.bpm; for (let i = 0; i < 4; i++) clickAt(ctx, t + i * b, i === 0); t += 4 * b; q.start = t; q.rhythm.forEach(d => { synthNote(ctx, 72, t, Math.min(.18, d * b * .8), .3, 'square'); t += d * b; }); }
  if (q.target != null) synthNote(ctx, q.target, t, 1.6, .25, 'triangle');
}
function earAnswer(a, btn) {
  if (EAR.answered) return; EAR.answered = true; const q = EAR.q; const ok = a === q.ans || a === true; if (ok) EAR.right++;
  if (btn) $$('#earq .qo button').forEach(b => { if (b.textContent === q.ans) b.classList.add('right'); else if (b === btn) b.classList.add('wrong'); });
  const fb = $('#earfb'); if (fb) fb.innerHTML = ok ? '<b style="color:var(--ok)">Right!</b>' : `<b style="color:var(--bad)">It was: ${esc(q.ans || '')}</b>`;
  EAR.n++; setTimeout(() => { if (EAR.n >= EAR.total) earFinish(); else earNext(); }, ok ? 900 : 1800);
}
function earTap() { const q = EAR.q; q.taps = q.taps || []; q.taps.push(audioCtx().currentTime); synthNote(audioCtx(), 76, audioCtx().currentTime, .08, .2, 'square'); const fb = $('#tapfb'); if (fb) fb.textContent = q.taps.length + ' taps'; }
function earCheckTaps() {
  const q = EAR.q; const t = q.taps || []; const want = q.rhythm.length;
  if (t.length !== want) { toast(`You tapped ${t.length} times – the rhythm has ${want} notes.`); EAR.answered = false; earAnswerRhythm(false); return; }
  const gaps = t.slice(1).map((x, i) => x - t[i]); const unit = gaps.reduce((a, b) => a + b, 0) / q.rhythm.slice(0, -1).reduce((a, b) => a + b, 0);
  const err = gaps.map((g, i) => Math.abs(g / unit - q.rhythm[i]) / q.rhythm[i]); const ok = Math.max(...err, 0) < .35;
  earAnswerRhythm(ok);
}
function earAnswerRhythm(ok) { if (EAR.answered) return; EAR.answered = true; if (ok) EAR.right++; const fb = $('#tapfb'); if (fb) fb.innerHTML = ok ? '<b style="color:var(--ok)">Well clapped!</b>' : '<b style="color:var(--bad)">Not quite – listen again next time.</b>'; EAR.n++; setTimeout(() => { if (EAR.n >= EAR.total) earFinish(); else earNext(); }, 1400); }
async function earSing() {
  const q = EAR.q; let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }); } catch (e) { toast('The microphone is not allowed.'); return; }
  const ctx = audioCtx(); const src = ctx.createMediaStreamSource(stream); const an = ctx.createAnalyser(); an.fftSize = 2048; src.connect(an); const buf = new Float32Array(2048);
  let good = 0; const t0 = performance.now(); let last = 0;
  const step = () => {
    if (!$('#singn') || EAR.answered) { stream.getTracks().forEach(t => t.stop()); return; }
    const now = performance.now(); if (now - last > 45) { last = now; an.getFloatTimeDomainData(buf); const f = detectPitch(buf, ctx.sampleRate);
      if (f) { const m = hz2midi(f); let d = ((m - q.target) % 12 + 18) % 12 - 6; $('#singn').textContent = noteName(m); const close = Math.abs(d) < .5; good = close ? good + 1 : Math.max(0, good - 1); $('#singhint').textContent = close ? 'Yes! Hold it…' : d > 0 ? 'A little lower ' : 'A little higher '; }
      $('#singbar').style.width = Math.min(100, good * 100 / 40) + '%'; }
    if (good >= 40) { stream.getTracks().forEach(t => t.stop()); earAnswer(true); const fb = $('#singhint'); if (fb) fb.innerHTML = '<b style="color:var(--ok)">Spot on!</b>'; return; }
    if (now - t0 > 12000) { stream.getTracks().forEach(t => t.stop()); $('#singhint').textContent = 'Time is up – try the next one.'; earAnswer(false); return; }
    requestAnimationFrame(step);
  };
  step();
}

/* ===================== 1.7.0 Musicianship tools in Music Literacy: sound and progress for this app =====================
   The rhythm tapper, warm-ups with piano and ear-training drills come from the NAC Music Hub (src/52a, copied at build time).
   Here they use this app's piano and clicks, and keep each person's best scores with their lesson progress. */
const MTA = {
  async ready() { try { await pianoLoad(audioCtx()); } catch (e) { } },
  ctx() { return audioCtx(); },
  out(ctx) { return ctx.destination; },
  play(ctx, out, notes, at) { notes.forEach(n => synthNote(ctx, n.n, at + n.s, Math.max(.06, n.e - n.s), .2 * (n.v || 1))); },
  click(ctx, out, t, strong) { clickAt(ctx, t, strong); },
  stop() { lsStop(); },
  best(id) { const p = myProg(); const v = (p.mt || {})[id]; return v == null ? null : v; },
  save(id, sc) { saveProg({ mt: { [id]: sc } }); },
};
(() => {
  const s = document.createElement('style');
  s.textContent = `.sch-rtap .btn,.sch-wup .btn,.sch-ear .btn{padding:.3rem .7rem;min-height:2.1rem;font-size:.86rem;border-radius:9px}
.sch-rtap .btn:not(.primary),.sch-wup .btn:not(.primary),.sch-ear .btn:not(.primary){background:var(--sf2);color:var(--tx)}
.sch-ear .mt-o{white-space:normal;text-align:left;justify-content:flex-start}.sch-rtap .muted,.sch-wup .muted,.sch-ear .muted{opacity:.7}
.sch-rtap,.sch-wup,.sch-ear{background:var(--sf,#fff);color:var(--tx)}.mt-mus svg.mus{max-width:100%}.mt-bar select{min-height:2.1rem}`;
  document.head.appendChild(s);
})();

/* copied from the NAC Music Hub (src/44y-musicianship-tools.js) by build.py – do not edit here */
(() => {
/* ===================== 3.12.0 Musicianship tools for the Music School =====================
   rtap – read a rhythm, hear it, then tap it: the app checks every note against the beat
   wup  – warm-ups and voice exercises with piano: the pattern is played in one key, then a semitone higher, and so on,
          in the range of the voice you choose (children, soprano, alto, tenor, bass or everyone)
   ear  – ear-training drills: ten questions a round, the app plays and you choose what you heard
   The same file is used by the NAC Music Hub / Choir Rehearsal and by the NAC Music Management App; MTA (defined by each
   app) gives the sounds, the clicks and where the best scores are kept. Patterns are written in a small text form, so the
   same lesson text works in both apps (the Music Management App gets the music drawn in advance). */

/* ---------- rhythms: "q q e e h | qr q h" ----------
   w h q e s = semibreve, minim, crotchet, quaver, semiquaver; a dot after it = dotted; r = rest; ~ = tied to the next note;
   tr = three quavers in a crotchet (triplet), tq = three crotchets in a minim. Lengths are counted in crotchets. */
const MT_DUR = { w: 4, h: 2, q: 1, e: .5, s: .25 };
function mtTokens(pat) {
  return String(pat).replace(/\|/g, ' ').trim().split(/\s+/).filter(Boolean).map(t => {
    if (t === 'tr' || t === 'tq') return { trip: t, d: t === 'tr' ? 1 : 2 };
    const m = /^([whqes])(\.?)(r?)(~?)$/.exec(t); if (!m) throw new Error('rhythm: ' + t);
    return { d: MT_DUR[m[1]] * (m[2] ? 1.5 : 1), rest: !!m[3], tie: !!m[4] };
  });
}
const mtCompound = meter => /^(6|9|12)\/8$/.test(meter);
function mtMeter(meter) { const [n, d] = String(meter || '4/4').split('/').map(Number); return { bar: n * 4 / d, beat: mtCompound(meter) ? 1.5 : 4 / d, n, d }; }
// the ABC text for drawing and the times of the notes (in crotchets)
function mtRhythm(pat, meter = '4/4') {
  const M = mtMeter(meter); const T = mtTokens(pat); let pos = 0, abc = '', tied = false; const on = [];
  const L16 = d => { const x = Math.round(d * 4); return x === 1 ? '' : String(x); };
  T.forEach((t, i) => {
    if (t.trip) { const u = t.trip === 'tr' ? 2 : 4; abc += `(3B${u}B${u}B${u}`; for (let k = 0; k < 3; k++) on.push(pos + k * t.d / 3); pos += t.d; tied = false; }
    else { if (t.rest) abc += 'z' + L16(t.d); else { abc += 'B' + L16(t.d) + (t.tie ? '-' : ''); if (!tied) on.push(pos); } tied = !t.rest && t.tie; pos += t.d; }
    const eps = 1e-6; if (Math.abs(pos / M.bar - Math.round(pos / M.bar)) < eps && i < T.length - 1) abc += ' | ';
    else if (Math.abs(pos / M.beat - Math.round(pos / M.beat)) < eps) abc += ' ';
  });
  return { abc: `X:1\nM:${meter}\nL:1/16\nK:C\n${abc.trim()} |]`, on, len: pos, M };
}
const rtap = (id, pat, o = {}) => { const r = mtRhythm(pat, o.m || '4/4'); return `<div class="sch-rtap" data-id="${esc(id)}" data-pat="${esc(pat)}" data-m="${o.m || '4/4'}" data-bpm="${o.bpm || 72}" data-title="${esc(o.t || '')}" data-abc="${esc(r.abc)}"></div>`; };

/* ---------- melodies by scale degree: "1 2 3:2 l5 8 b3 r" ----------
   1–15 = degrees of the major scale from do (8 = do an octave up), l in front = an octave lower, b / # = a semitone lower /
   higher, :2 = two beats (default one), r = rest. */
const MT_MAJ = [0, 2, 4, 5, 7, 9, 11];
function mtDeg(tok) {
  const m = /^(l?)([b#]?)(\d+)(?::([\d.]+))?$/.exec(tok); if (!m) { const r = /^r(?::([\d.]+))?$/.exec(tok); if (r) return { rest: true, d: +(r[1] || 1) }; throw new Error('degree: ' + tok); }
  const n = +m[3] - 1; const semi = MT_MAJ[n % 7] + 12 * Math.floor(n / 7) + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) - (m[1] ? 12 : 0);
  return { semi, d: m[4] ? +m[4] : 1, idx: n % 7, oct: Math.floor(n / 7) - (m[1] ? 1 : 0), acc: m[2] };
}
// ABC for a melody in C (middle C = degree 1), with words under it
function mtMelody(pat, o = {}) {
  const N = String(pat).trim().split(/\s+/).map(mtDeg); const meter = o.m || '4/4'; const M = mtMeter(meter);
  let pos = 0, abc = ''; const notes = [];
  N.forEach((x, i) => {
    const len = x.d * 2; const L = len === 1 ? '' : (Number.isInteger(len) ? String(len) : len === 1.5 ? '3/2' : len === .5 ? '/' : String(len));
    if (x.rest) abc += 'z' + L;
    else { const letter = 'CDEFGAB'[x.idx]; const acc = x.acc === 'b' ? '_' : x.acc === '#' ? '^' : ''; const oc = 4 + x.oct; const name = oc >= 5 ? letter.toLowerCase() + "'".repeat(oc - 5) : letter + ','.repeat(4 - oc); abc += acc + name + L; notes.push({ semi: x.semi, s: pos, d: x.d }); }
    pos += x.d;
    if (o.bars !== false && Math.abs(pos / M.bar - Math.round(pos / M.bar)) < 1e-6 && i < N.length - 1) abc += ' | '; else if (o.beam === false || Math.abs(pos - Math.round(pos)) < 1e-6) abc += ' ';
  });
  let w = '';
  if (o.syl) { const sy = String(o.syl).trim().split(/\s+/); w = '\nw: ' + (sy.length >= notes.length ? sy.slice(0, notes.length) : sy.concat(Array(Math.max(0, notes.length - sy.length)).fill('_'))).join(' '); }
  const head = o.slur ? '(' : ''; const tail = o.slur ? ')' : '';
  return { abc: `X:1\n${o.bars === false ? 'M:none' : 'M:' + meter}\nL:1/8\nK:C\n${head}${abc.trim()}${tail} |]${w}`, notes, len: pos, lo: Math.min(...notes.map(n => n.semi)), hi: Math.max(...notes.map(n => n.semi)) };
}
// voice ranges (MIDI): where the pattern may go for each choice
const MT_RANGE = { M: [60, 77, 'Everyone (men an octave lower)'], K: [60, 74, 'Children'], S: [60, 79, 'Soprano'], A: [55, 74, 'Alto'], T: [48, 67, 'Tenor'], B: [41, 62, 'Bass'] };
const wup = (id, title, pat, o = {}) => { const r = mtMelody(pat, { syl: o.syl, slur: o.slur, m: o.m, bars: o.bars, beam: o.beam }); return `<div class="sch-wup" data-id="${esc(id)}" data-title="${esc(title)}" data-pat="${esc(pat)}" data-o="${esc(JSON.stringify({ steps: o.steps || 6, bpm: o.bpm || 88, dir: o.dir || 'updown', minor: !!o.minor, v: o.v || 'M', hold: o.hold || 0, how: o.how || '' }))}" data-abc="${esc(r.abc)}"></div>`; };

/* ---------- ear training ---------- */
const ear = (id, kind, o = {}) => {
  let bank = '';
  if (o.bank) bank = ` data-bank="${esc(JSON.stringify(o.bank.map(p => kind === 'rhythm' ? mtRhythm(p, o.m || '4/4').abc : mtMelody(p, { m: o.m || '4/4' }).abc)))}"`;
  return `<div class="sch-ear" data-id="${esc(id)}" data-kind="${kind}" data-title="${esc(o.t || '')}" data-o="${esc(JSON.stringify({ ...o, t: undefined }))}"${bank}></div>`;
};
const MT_INT = { m2: [1, 'minor 2nd (semitone)', 'ti–do'], M2: [2, 'major 2nd (tone)', 'do–re'], m3: [3, 'minor 3rd', 'mi–so'], M3: [4, 'major 3rd', 'do–mi'], P4: [5, 'perfect 4th', 'so–do'], TT: [6, 'tritone (augmented 4th)', 'fa–ti'], P5: [7, 'perfect 5th', 'do–so'], m6: [8, 'minor 6th', 'mi–do′'], M6: [9, 'major 6th', 'do–la'], m7: [10, 'minor 7th', 'so–fa′'], M7: [11, 'major 7th', 'do–ti'], P8: [12, 'octave', 'do–do′'] };
const MT_CH = { maj: [[0, 4, 7], 'major', 'bright and settled'], min: [[0, 3, 7], 'minor', 'darker, sadder'], dim: [[0, 3, 6], 'diminished', 'tense and small'], aug: [[0, 4, 8], 'augmented', 'strange, stretched'],
  maj7: [[0, 4, 7, 11], 'major 7th', 'soft and dreamy'], dom7: [[0, 4, 7, 10], 'dominant 7th', 'wants to go home'], min7: [[0, 3, 7, 10], 'minor 7th', 'mellow'], dim7: [[0, 3, 6, 9], 'diminished 7th', 'very tense, like a film'], hdim7: [[0, 3, 6, 10], 'half-diminished 7th', 'sad and questioning'] };
const MT_SC = { major: [[2, 2, 1, 2, 2, 2, 1], 'major'], nmin: [[2, 1, 2, 2, 1, 2, 2], 'natural minor'], hmin: [[2, 1, 2, 2, 1, 3, 1], 'harmonic minor'], mmin: [[2, 1, 2, 2, 2, 2, 1], 'melodic minor (going up)'],
  pent: [[2, 2, 3, 2, 3], 'major pentatonic'], mpent: [[3, 2, 2, 3, 2], 'minor pentatonic'], chrom: [Array(12).fill(1), 'chromatic'], whole: [Array(6).fill(2), 'whole-tone'],
  dorian: [[2, 1, 2, 2, 2, 1, 2], 'Dorian mode'], mixo: [[2, 2, 1, 2, 2, 1, 2], 'Mixolydian mode'], lydian: [[2, 2, 2, 1, 2, 2, 1], 'Lydian mode'], phryg: [[1, 2, 2, 2, 1, 2, 2], 'Phrygian mode'] };
const MT_SOLFA = { d: [0, 'do'], r: [2, 're'], m: [4, 'mi'], f: [5, 'fa'], s: [7, 'so'], l: [9, 'la'], t: [11, 'ti'], D: [12, 'do′'] };
// SATB chords in C (MIDI) for the cadences and for setting the key
const MT_SATB = { I: [48, 64, 67, 72], IV: [53, 65, 69, 72], V: [43, 62, 67, 71], V7: [43, 62, 65, 71], vi: [45, 64, 69, 72], ii: [50, 65, 69, 74], Ic: [43, 64, 67, 72] };
const MT_CAD = { perfect: [['I', 'IV', 'Ic', 'V', 'I'], 'perfect (V–I)', 'finished, like a full stop'], plagal: [['I', 'V', 'IV', 'I'], 'plagal (IV–I)', 'the “Amen” cadence'], imperfect: [['I', 'vi', 'IV', 'V'], 'imperfect (ends on V)', 'unfinished, like a comma'], interrupted: [['I', 'IV', 'V', 'vi'], 'interrupted (V–vi)', 'a surprise: you expect home but it goes elsewhere'] };
const mtPick = a => a[Math.floor(Math.random() * a.length)];
const mtShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// one question: { play: [{n, s, e, v}] (seconds at the speed given), opts: [...], a: index, why, svgs? }
function mtQuestion(kind, o, el) {
  const R = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1)); const B = .55; const nt = (n, s, d, v = .8) => ({ n, s, e: s + d, v });
  const seq = (ns, d = B, s0 = 0) => ns.map((n, i) => nt(n, s0 + i * d, d * .95));
  const block = (ns, s, d) => ns.map(n => nt(n, s, d, .7));
  if (kind === 'hl') { const a = R(57, 74); let k = R(o.min || 2, o.max || 12) * (Math.random() < .5 ? 1 : -1); const same = o.same && Math.random() < .25; if (same) k = 0; const opts = o.same ? ['Higher', 'Lower', 'The same'] : ['Higher', 'Lower']; return { play: seq([a, a + k], .8), opts, a: k > 0 ? 0 : k < 0 ? 1 : 2, why: k ? `The second note was ${Math.abs(k)} semitone${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'higher' : 'lower'}.` : 'Both notes were the same.' }; }
  if (kind === 'dyn') { const a = R(60, 72); const loud = Math.random() < .5; return { play: [nt(a, 0, .8, loud ? .25 : .95), nt(a, 1, .8, loud ? .95 : .25)], opts: ['Louder', 'Softer'], a: loud ? 0 : 1, why: loud ? 'The second note was louder (forte).' : 'The second note was softer (piano).' }; }
  if (kind === 'tempo') { const r = Array.from({ length: 6 }, (_, i) => 60 + MT_MAJ[[0, 2, 4, 2, 0, 4][i]]); const f = Math.random() < .5; const d1 = .42, d2 = f ? .28 : .62; return { play: [...seq(r, d1), ...seq(r, d2, 6 * d1 + .8)], opts: ['Faster', 'Slower'], a: f ? 0 : 1, why: f ? 'The second time was faster (quicker beat).' : 'The second time was slower.' }; }
  if (kind === 'steps') { const a = R(60, 72); const t = mtPick(['same', 'step', 'leap']); const k = t === 'same' ? 0 : t === 'step' ? R(1, 2) : R(4, 9); const s = Math.random() < .5 ? 1 : -1; return { play: seq([a, a + s * k], .8), opts: ['Same note', 'A step', 'A leap'], a: ['same', 'step', 'leap'].indexOf(t), why: t === 'same' ? 'The note was repeated.' : t === 'step' ? 'A step: to the next note (one or two semitones).' : `A leap: it jumped ${k} semitones.` }; }
  if (kind === 'phrase') { const root = R(60, 67); const t = mtPick(['up', 'down', 'same']); const st = [0, 2, 4, 5, 7]; const ns = t === 'up' ? st.map(x => root + x) : t === 'down' ? st.slice().reverse().map(x => root + x) : st.map(() => root + 4); return { play: seq(ns, .45), opts: ['It goes up', 'It goes down', 'It stays the same'], a: ['up', 'down', 'same'].indexOf(t), why: t === 'same' ? 'All the notes were the same.' : `The tune went ${t}.` }; }
  if (kind === 'same') { const root = R(60, 65); const deg = Array.from({ length: 5 }, () => mtPick([0, 2, 4, 5, 7, 9])); const b = deg.slice(); const diff = Math.random() < .5; if (diff) { const i = R(1, 4); b[i] = b[i] + (b[i] >= 7 ? -2 : 2); } return { play: [...seq(deg.map(x => root + x), .45), ...seq(b.map(x => root + x), .45, 5 * .45 + .9)], opts: ['The same', 'Different'], a: diff ? 1 : 0, why: diff ? 'One note was changed in the second tune.' : 'Both tunes were exactly the same.' }; }
  if (kind === 'meter') { const set = o.set || [2, 3, 4]; const n = mtPick(set); const comp = n === 6; const beats = comp ? 2 : n; const notes = []; let t = 0; const bd = comp ? .3 : .55; for (let bar = 0; bar < 4; bar++) for (let b = 0; b < (comp ? 6 : n); b++) { const strong = b === 0, mid = comp && b === 3; notes.push(nt(strong ? 48 : 55, t, bd * .9, strong ? 1 : mid ? .55 : .25)); if (strong || mid) notes.push(...block([60, 64, 67], t, bd * .9).map(x => ({ ...x, v: strong ? .6 : .35 }))); t += bd; } const names = { 2: '2 beats in a bar (2/4)', 3: '3 beats in a bar (3/4)', 4: '4 beats in a bar (4/4)', 6: '2 beats, each in 3 (6/8)' }; return { play: notes, opts: set.map(x => names[x]), a: set.indexOf(n), why: `It was ${names[n]}: listen for the strong first beat${comp ? ' and the lilt of three small notes in each beat' : ''}.` }; }
  if (kind === 'int') { const set = o.set || ['M2', 'M3', 'P5', 'P8']; const k = mtPick(set); const semi = MT_INT[k][0]; const mode = o.mode === 'mix' ? mtPick(['asc', 'desc', 'harm']) : (o.mode || 'asc'); const a = R(55, 69); const play = mode === 'harm' ? block([a, a + semi], 0, 1.4) : mode === 'desc' ? seq([a + semi, a], .8) : seq([a, a + semi], .8); return { play, opts: set.map(x => MT_INT[x][1]), a: set.indexOf(k), why: `${MT_INT[k][1]}: ${semi} semitone${semi > 1 ? 's' : ''}${mode === 'asc' ? ` – like ${MT_INT[k][2]}` : mode === 'desc' ? ' (going down)' : ' (both notes together)'}.` }; }
  if (kind === 'chord' || kind === 'chord7') { const set = o.set || (kind === 'chord' ? ['maj', 'min'] : ['dom7', 'maj7', 'min7']); const k = mtPick(set); const r = R(52, 62); const ns = MT_CH[k][0].map(x => r + x); const play = o.arp ? [...seq(ns, .4), ...block(ns, ns.length * .4 + .2, 1.4)] : block(ns, 0, 1.6); return { play, opts: set.map(x => MT_CH[x][1]), a: set.indexOf(k), why: `A ${MT_CH[k][1]} chord – ${MT_CH[k][2]}.` }; }
  if (kind === 'inv') { const set = ['root', '1st', '2nd']; const k = R(0, 2); const r = R(48, 55); const shape = [[0, 4, 7, 12], [4, 7, 12, 16], [7, 12, 16, 19]][k].map(x => r + x); return { play: [...block(shape, 0, 1.4), ...seq(shape, .35, 1.6)], opts: ['Root position', 'First inversion', 'Second inversion'], a: k, why: ['The root (do) is in the bass.', 'The 3rd (mi) is in the bass.', 'The 5th (so) is in the bass.'][k] }; }
  if (kind === 'count') { const n = R(1, o.max || 4); const r = R(50, 58); const pool = mtShuffle([0, 4, 7, 12, 16, 19]).slice(0, n).sort((x, y) => x - y); return { play: block(pool.map(x => r + x), 0, 1.6), opts: Array.from({ length: o.max || 4 }, (_, i) => String(i + 1)), a: n - 1, why: `There ${n === 1 ? 'was 1 note' : `were ${n} notes`} sounding together.` }; }
  if (kind === 'mm') { const maj = Math.random() < .5; const r = R(57, 65); const third = maj ? 4 : 3, sixth = maj ? 9 : 8; const ns = o.arp ? [0, third, 7, 12, 7, third, 0] : [0, 2, third, 5, 7, 5, third, 2, 0]; return { play: [...seq(ns.map(x => r + x), .38), ...block([r, r + third, r + 7], ns.length * .38 + .2, 1.2)], opts: ['Major', 'Minor'], a: maj ? 0 : 1, why: maj ? 'Major: the 3rd is 4 semitones above do (bright).' : 'Minor: the 3rd is only 3 semitones above la/do (darker).' }; }
  if (kind === 'scale') { const set = o.set || ['major', 'nmin', 'hmin']; const k = mtPick(set); const r = R(55, 62); let x = r; const ns = [r]; MT_SC[k][0].forEach(st => { x += st; ns.push(x); }); return { play: seq(ns, .3), opts: set.map(s => MT_SC[s][1]), a: set.indexOf(k), why: `The ${MT_SC[k][1]} scale (steps: ${MT_SC[k][0].map(s => s === 1 ? 'S' : s === 2 ? 'T' : s === 3 ? 'T+S' : s).join(' ')}).` }; }
  if (kind === 'cad') { const set = o.set || ['perfect', 'plagal', 'imperfect', 'interrupted']; const k = mtPick(set); const tr = R(-4, 4); const play = []; MT_CAD[k][0].forEach((c, i) => play.push(...block(MT_SATB[c].map(n => n + tr), i * 1, .95))); return { play, opts: set.map(s => MT_CAD[s][1]), a: set.indexOf(k), why: `A ${MT_CAD[k][1]} cadence – ${MT_CAD[k][2]}.` }; }
  if (kind === 'deg') { const set = o.set || ['d', 'm', 's']; const k = mtPick(set); const tr = R(-3, 4); const play = []; ['I', 'IV', 'V7', 'I'].forEach((c, i) => play.push(...block(MT_SATB[c].map(n => n + tr), i * .7, .65))); play.push(nt(60 + tr + MT_SOLFA[k][0], 3.3, 1.1, .9)); return { play, opts: set.map(s => MT_SOLFA[s][1]), a: set.indexOf(k), why: `It was ${MT_SOLFA[k][1]} in the key you heard.` }; }
  if (kind === 'rhythm' || kind === 'melody') {
    const bank = o.bank || []; const i = R(0, bank.length - 1); const others = mtShuffle(bank.map((_, j) => j).filter(j => j !== i)).slice(0, Math.min(2, bank.length - 1)); const choice = mtShuffle([i, ...others]);
    const meter = o.m || '4/4'; const bpm = o.bpm || 80; const M = mtMeter(meter); const q = 60 / bpm / M.beat; const play = [];
    for (let b = 0; b < M.bar / M.beat; b++) play.push({ click: true, s: b * M.beat * q, strong: b === 0 });
    const off = M.bar * q;
    if (kind === 'rhythm') mtRhythm(bank[i], meter).on.forEach(t => play.push(nt(72, off + t * q, .12, .8)));
    else { const r = R(-2, 4); mtMelody(bank[i], { m: meter }).notes.forEach(x => play.push(nt(60 + r + x.semi, off + x.s * q, x.d * q * .95, .85))); }
    return { play, opts: choice.map((j, k) => `Choice ${k + 1}`), svg: choice, a: choice.indexOf(i), why: kind === 'rhythm' ? 'Follow the notes with your eyes while it plays again.' : 'Follow the shape of the tune: where it goes up, down and repeats.' };
  }
  throw new Error('ear: ' + kind);
}

/* ---------- drawing the music in the tools ---------- */
async function mtDraw(box, abc, pre) {
  if (pre) { box.innerHTML = pre; return; }
  if (typeof schRender !== 'function') { box.innerHTML = ''; return; }
  box.innerHTML = '<span class="muted small">Drawing the music…</span>';
  try { const r = await schRender(abc, { scale: 38 }); box.innerHTML = r.svg; const sv = box.querySelector('svg'); if (sv) { sv.style.maxWidth = '100%'; sv.style.height = 'auto'; } } catch (e) { box.innerHTML = ''; }
}
const mtKeyName = n => ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][((n % 12) + 12) % 12];

/* ---------- the rhythm tapper ---------- */
function mtMountRtap(el) {
  if (el.dataset.w) return; el.dataset.w = 1;
  const id = el.dataset.id, meter = el.dataset.m || '4/4'; let bpm = +el.dataset.bpm || 72; const R = mtRhythm(el.dataset.pat, meter); const pre = el.querySelector('svg') ? el.innerHTML : '';
  const best = MTA.best(id);
  el.innerHTML = `<div class="mt-head"><b>${esc(el.dataset.title || 'Rhythm')}</b><span class="mt-best">${best != null ? 'Best ' + best + '%' : ''}</span></div><div class="mt-mus"></div>
    <div class="mt-bar"><button type="button" class="btn small" data-a="hear">▶ Listen</button><button type="button" class="btn small primary" data-a="tap">👏 Tap it</button><label class="mt-tempo">♩= <input type="range" min="40" max="140" value="${bpm}"> <b>${bpm}</b></label></div>
    <button type="button" class="mt-pad" hidden>TAP</button><div class="mt-res small"></div>`;
  mtDraw(el.querySelector('.mt-mus'), R.abc, pre);
  const st = { ctx: null, taps: [], run: 0, t0: 0, end: 0, timer: 0 };
  const rng = el.querySelector('input[type=range]'); rng.oninput = () => { bpm = +rng.value; rng.nextElementSibling.textContent = bpm; };
  const pad = el.querySelector('.mt-pad'), res = el.querySelector('.mt-res');
  const stop = () => { st.run++; clearTimeout(st.timer); if (st.ctx) MTA.stop(st.ctx); st.ctx = null; pad.hidden = true; el.querySelector('[data-a=tap]').textContent = '👏 Tap it'; el.querySelector('[data-a=hear]').textContent = '▶ Listen'; document.removeEventListener('keydown', key, true); };
  const tap = e => { if (e) e.preventDefault(); if (!st.ctx) return; st.taps.push(st.ctx.currentTime); pad.classList.add('hit'); setTimeout(() => pad.classList.remove('hit'), 90); };
  const key = e => { if (e.code === 'Space' || e.key === ' ') { tap(e); } };
  pad.addEventListener('pointerdown', tap);
  const go = async mode => {
    const was = st.ctx; stop(); if (was && st.mode === mode) return; st.mode = mode; const run = st.run; await MTA.ready(); if (run !== st.run) return;
    const ctx = MTA.ctx(); st.ctx = ctx; const out = MTA.out(ctx); const q = 60 / bpm / R.M.beat; const t0 = ctx.currentTime + .2; const bars = R.M.bar / R.M.beat;
    for (let b = 0; b < bars; b++) MTA.click(ctx, out, t0 + b * R.M.beat * q, b === 0);
    const start = t0 + R.M.bar * q; st.t0 = start; st.q = q; st.taps = [];
    for (let b = 0; b < R.len / R.M.beat; b++) MTA.click(ctx, out, start + b * R.M.beat * q, b % bars === 0, .35);
    if (mode === 'hear') { MTA.play(ctx, out, R.on.map(t => ({ n: 72, s: t * q, e: t * q + Math.min(.25, q * .5), v: .9 })), start); el.querySelector('[data-a=hear]').textContent = '■ Stop'; res.textContent = 'Listen and follow the notes. Then press 👏 Tap it.'; }
    else { pad.hidden = false; el.querySelector('[data-a=tap]').textContent = '■ Stop'; res.textContent = 'Count in for one bar, then tap the rhythm on the big button (or the space bar).'; document.addEventListener('keydown', key, true); }
    st.timer = setTimeout(() => { if (run !== st.run) return; const taps = st.taps.slice(); stop(); if (mode === 'tap') score(taps); }, ((start - ctx.currentTime) + R.len * q + Math.max(.6, q)) * 1000);
  };
  const score = taps => {
    const exp = R.on.map(t => st.t0 + t * st.q); const gaps = exp.slice(1).map((t, i) => t - exp[i]); const minGap = gaps.length ? Math.min(...gaps) : 1;
    const match = (off, tol) => { const used = new Set(); let ok = 0; const dev = []; exp.forEach(t => { let bi = -1, bd = 1e9; taps.forEach((x, j) => { if (used.has(j)) return; const d = Math.abs(x - off - t); if (d < bd) { bd = d; bi = j; } }); if (bi >= 0 && bd <= tol) { used.add(bi); ok++; dev.push(taps[bi] - t); } }); return { ok, extra: taps.length - used.size, dev }; };
    const wide = match(0, Math.min(.3, Math.max(.12, minGap * .6))); const med = wide.dev.length ? wide.dev.slice().sort((a, b) => a - b)[Math.floor(wide.dev.length / 2)] : 0;
    const fin = match(Math.max(-.05, Math.min(.18, med)), Math.min(.2, Math.max(.09, minGap * .42)));
    const sc = Math.max(0, Math.round((fin.ok - fin.extra * .5) * 100 / exp.length));
    res.innerHTML = `<b>${sc}%</b> – ${fin.ok} of ${exp.length} notes on time${fin.extra > 0 ? `, ${fin.extra} extra tap${fin.extra > 1 ? 's' : ''}` : ''}. ${sc >= 90 ? '🎉 Excellent!' : sc >= 70 ? 'Good – try once more.' : 'Listen again, count the beats aloud, then tap slowly.'}`;
    const b = MTA.best(id); if (b == null || sc > b) { MTA.save(id, sc); el.querySelector('.mt-best').textContent = 'Best ' + sc + '%'; }
  };
  el.querySelector('[data-a=hear]').onclick = () => go('hear'); el.querySelector('[data-a=tap]').onclick = () => go('tap'); el._stop = stop;
}

/* ---------- warm-ups with piano ---------- */
function mtMountWup(el) {
  if (el.dataset.w) return; el.dataset.w = 1;
  const o = JSON.parse(el.dataset.o || '{}'); const M = mtMelody(el.dataset.pat, {}); const pre = el.querySelector('svg') ? el.innerHTML : ''; let bpm = o.bpm || 88;
  const vs = Object.entries(MT_RANGE).filter(([k]) => o.v === 'K' ? k === 'K' : true);
  el.innerHTML = `<div class="mt-head"><b>🎹 ${esc(el.dataset.title || 'Warm-up')}</b></div>${o.how ? `<div class="small mt-how">${o.how}</div>` : ''}<div class="mt-mus"></div>
    <div class="mt-bar"><select class="mt-v" aria-label="Voice">${vs.map(([k, v]) => `<option value="${k}" ${k === (o.v || 'M') ? 'selected' : ''}>${v[2]}</option>`).join('')}</select><select class="mt-dir" aria-label="Direction"><option value="up" ${o.dir === 'up' ? 'selected' : ''}>Going up</option><option value="updown" ${o.dir !== 'up' && o.dir !== 'down' ? 'selected' : ''}>Up, then down</option><option value="down" ${o.dir === 'down' ? 'selected' : ''}>Going down</option></select>
    <label class="mt-tempo">♩= <input type="range" min="50" max="160" value="${bpm}"> <b>${bpm}</b></label><label class="check small"><input type="checkbox" class="mt-guide" checked> Piano plays the tune</label></div>
    <div class="mt-bar"><button type="button" class="btn small primary" data-a="go">▶ Start</button><span class="mt-key small muted"></span></div>`;
  mtDraw(el.querySelector('.mt-mus'), el.dataset.abc, pre);
  const rng = el.querySelector('input[type=range]'); rng.oninput = () => { bpm = +rng.value; rng.nextElementSibling.textContent = bpm; };
  const st = { ctx: null, run: 0, timers: [] }; const btn = el.querySelector('[data-a=go]'), lab = el.querySelector('.mt-key');
  const stop = () => { st.run++; st.timers.forEach(clearTimeout); st.timers = []; if (st.ctx) MTA.stop(st.ctx); st.ctx = null; btn.textContent = '▶ Start'; lab.textContent = ''; };
  btn.onclick = async () => {
    if (st.ctx) return stop(); const run = ++st.run; await MTA.ready(); if (run !== st.run) return;
    const v = MT_RANGE[el.querySelector('.mt-v').value]; const dir = el.querySelector('.mt-dir').value; const guide = el.querySelector('.mt-guide').checked;
    const loRoot = v[0] - M.lo, hiRoot = v[1] - M.hi; if (hiRoot < loRoot) { toast('This exercise is too wide for that voice – choose another.'); return; }
    let a = loRoot, b = Math.min(hiRoot, loRoot + (o.steps || 6)); if (dir === 'down') { a = Math.min(hiRoot, loRoot + (o.steps || 6)); b = loRoot; }
    let roots = []; if (dir === 'down') for (let r = a; r >= b; r--) roots.push(r); else { for (let r = a; r <= b; r++) roots.push(r); if (dir === 'updown') for (let r = b - 1; r >= a; r--) roots.push(r); }
    const ctx = MTA.ctx(); st.ctx = ctx; const out = MTA.out(ctx); const beat = 60 / bpm; let t = ctx.currentTime + .25; const notes = []; const t00 = t;
    roots.forEach((r, i) => {
      const third = o.minor ? 3 : 4; const c = r < 52 ? r + 12 : r; const chord = [c - 12, c, c + third, c + 7];
      chord.forEach(n => notes.push({ n, s: t - t00, e: t - t00 + beat * (i === 0 ? 1.9 : .95), v: .55 }));
      const start = t + beat * (i === 0 ? 2 : 1);
      if (guide) M.notes.forEach(x => notes.push({ n: r + x.semi, s: start - t00 + x.s * beat, e: start - t00 + (x.s + x.d) * beat * .97, v: .5 }));
      if (o.hold) chord.slice(1).forEach(n => notes.push({ n, s: start - t00, e: start - t00 + M.len * beat, v: .18 }));
      const at = (t - ctx.currentTime) * 1000; st.timers.push(setTimeout(() => { if (run === st.run) lab.textContent = `${mtKeyName(r)} ${o.minor ? 'minor' : 'major'} · ${i + 1} of ${roots.length}`; }, Math.max(0, at)));
      t = start + (M.len + 1) * beat;
    });
    MTA.play(ctx, out, notes, t00); btn.textContent = '■ Stop';
    st.timers.push(setTimeout(() => { if (run === st.run) { stop(); lab.textContent = 'Well done! 👏'; } }, (t - ctx.currentTime + .3) * 1000));
  };
  el._stop = stop;
}

/* ---------- ear training ---------- */
function mtMountEar(el) {
  if (el.dataset.w) return; el.dataset.w = 1;
  const id = el.dataset.id, kind = el.dataset.kind, o = JSON.parse(el.dataset.o || '{}'); const N = o.n || 10; const bank = el.dataset.bank ? JSON.parse(el.dataset.bank) : null; const svgs = el.dataset.svgs ? JSON.parse(el.dataset.svgs) : null;
  const best = MTA.best(id);
  el.innerHTML = `<div class="mt-head"><b>👂 ${esc(el.dataset.title || 'Ear training')}</b><span class="mt-best">${best != null ? 'Best ' + best + '%' : ''}</span></div><div class="mt-body"><p class="small muted">${N} questions. Listen, then choose what you heard. You can play each question again.</p><button type="button" class="btn small primary" data-a="start">▶ Start</button></div>`;
  const st = { i: 0, ok: 0, q: null, ctx: null };
  const body = el.querySelector('.mt-body');
  const play = async () => {
    await MTA.ready(); if (st.ctx) MTA.stop(st.ctx); const ctx = MTA.ctx(); st.ctx = ctx; const out = MTA.out(ctx); const t0 = ctx.currentTime + .15;
    st.q.play.forEach(x => x.click ? MTA.click(ctx, out, t0 + x.s, x.strong) : null); MTA.play(ctx, out, st.q.play.filter(x => !x.click), t0);
  };
  const next = () => {
    if (st.i >= N) { const sc = Math.round(st.ok * 100 / N); body.innerHTML = `<p><b>${sc}%</b> – ${st.ok} of ${N} right. ${sc >= 90 ? '🎉 Excellent ear!' : sc >= 70 ? 'Good! Try again to beat it.' : 'Keep practising – do it again tomorrow.'}</p><button type="button" class="btn small primary" data-a="again">↻ Again</button>`; body.querySelector('[data-a=again]').onclick = () => { st.i = 0; st.ok = 0; next(); }; const b = MTA.best(id); if (b == null || sc > b) { MTA.save(id, sc); el.querySelector('.mt-best').textContent = 'Best ' + sc + '%'; } return; }
    st.q = mtQuestion(kind, o, el); st.i++;
    body.innerHTML = `<div class="mt-bar"><span class="small"><b>Question ${st.i} of ${N}</b> · ${st.ok} right</span><button type="button" class="btn small" data-a="replay">🔁 Play again</button></div>
      <div class="mt-opts ${st.q.svg ? 'mus' : ''}">${st.q.opts.map((x, k) => `<button type="button" class="btn mt-o" data-k="${k}">${st.q.svg ? `<span class="mt-ch">${esc(x)}</span><span class="mt-sv" data-j="${st.q.svg[k]}"></span>` : esc(x)}</button>`).join('')}</div><div class="mt-why small"></div>`;
    if (st.q.svg) body.querySelectorAll('.mt-sv').forEach(sp => { const j = +sp.dataset.j; if (svgs) sp.innerHTML = svgs[j]; else if (bank) mtDraw(sp, bank[j]); });
    body.querySelector('[data-a=replay]').onclick = play;
    body.querySelectorAll('.mt-o').forEach(b => b.onclick = () => {
      if (body.dataset.ans) return; body.dataset.ans = 1; const k = +b.dataset.k; const right = k === st.q.a; if (right) st.ok++;
      body.querySelectorAll('.mt-o').forEach(x => { x.disabled = true; if (+x.dataset.k === st.q.a) x.classList.add('ok'); }); if (!right) b.classList.add('no');
      const w = body.querySelector('.mt-why'); w.innerHTML = (right ? '✅ <b>Right.</b> ' : '❌ <b>Not quite.</b> ') + st.q.why + ` <button type="button" class="btn small primary" data-a="next">${st.i >= N ? 'See my score' : 'Next →'}</button>`;
      w.querySelector('[data-a=next]').onclick = () => { delete body.dataset.ans; next(); };
    });
    play();
  };
  body.querySelector('[data-a=start]').onclick = () => next();
  el._stop = () => { if (st.ctx) MTA.stop(st.ctx); st.ctx = null; };
}
/* a lesson with its tips page: LT(id, title, slides, quiz, tips) */
const LT = (id, title, slides, quiz, tips) => { const l = L(id, title, slides, quiz); if (tips && tips.length) l.slides.push({ t: 'Tips and common mistakes', b: `<ul class="sch-tips">${tips.map(t => `<li>${t}</li>`).join('')}</ul>` }); return l; };
const steps = (...a) => `<ol>${a.map(x => `<li>${x}</li>`).join('')}</ol>`;
const bul = (...a) => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
const act = (title, how) => `<div class="sch-tip">🎲 <b>${title}</b> – ${how}</div>`;
function mtMount(root) { (root || document).querySelectorAll('.sch-rtap').forEach(mtMountRtap); (root || document).querySelectorAll('.sch-wup').forEach(mtMountWup); (root || document).querySelectorAll('.sch-ear').forEach(mtMountEar); }
function mtStop(root) { (root || document).querySelectorAll('.sch-rtap,.sch-wup,.sch-ear').forEach(el => el._stop && el._stop()); }
const MT_CSS = `.sch-rtap,.sch-wup,.sch-ear{border:1px solid var(--line,#dde3ee);border-radius:14px;padding:10px 12px;margin:10px 0;background:var(--card,#fff)}
.mt-head{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.mt-best{font-size:13px;color:#1d7a46;font-weight:700}.mt-how{margin:4px 0;opacity:.85}
.mt-mus{margin:6px 0;overflow-x:auto}.mt-mus svg{max-width:100%;height:auto}.mt-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}.mt-bar select{width:auto;min-width:0}
.mt-tempo{display:flex;align-items:center;gap:6px;font-size:13px}.mt-tempo input{width:110px}
.mt-pad{display:block;width:100%;height:110px;border-radius:16px;border:2px solid var(--acc,#1f4e9c);background:color-mix(in srgb,var(--acc,#1f4e9c) 12%,transparent);font-size:26px;font-weight:800;color:var(--acc,#1f4e9c);margin:8px 0;touch-action:manipulation;user-select:none}
.mt-pad[hidden]{display:none}.mt-pad.hit{background:var(--acc,#1f4e9c);color:#fff}.mt-res{min-height:1.2em}
.mt-opts{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.mt-opts.mus{flex-direction:column}.mt-o{text-align:left}.mt-o.ok{background:#1d7a46!important;color:#fff!important;border-color:#1d7a46!important}.mt-o.no{background:#c0392b!important;color:#fff!important;border-color:#c0392b!important}
.mt-opts.mus .mt-o{display:flex;align-items:center;gap:10px;background:#fff;color:#111}.mt-sv svg{max-width:100%;height:auto;max-height:90px}.mt-ch{font-weight:700;white-space:nowrap}.mt-why{min-height:1.2em}`;
if (typeof document !== 'undefined' && document.head && document.createElement) { try { const s = document.createElement('style'); s.textContent = MT_CSS; document.head.appendChild(s); } catch (e) { } }
if (typeof schMount === 'function') { schMount = (o => function (root) { o.apply(this, arguments); try { mtMount(root); } catch (e) { console.warn(e); } })(schMount); schStop = (o => function (root) { o.apply(this, arguments); try { mtStop(root); } catch (e) { } })(schStop); }

window.mtMount = mtMount; window.mtStop = mtStop;
})();

/* ===================== 1.8.0 Drills, written tasks and level tests in Music Literacy =====================
   The tools come from the NAC Music Hub (src/53a, copied at build time). Here: where scores are kept, the pass mark,
   the drawings shared inside each course file, and moving members up a level when they pass a test. */
const GWA = {
  get(k) { const v = (myProg().gw || {})[k]; return v == null ? null : v; },
  set(k, v) { saveProg({ gw: { [k]: v } }); },
  pass() { return levelPass(); },
  prac(kind, id) { const P = myProg(); const v = kind === 'rex' ? (P.rexid || {})[id] : kind === 'mt' ? (P.mt || {})[id] : kind === 'dr' ? (P.gw || {})['dr-' + id] : null; return v == null ? null : +v; },
  svg(k) { const c = LIT.courses[route().args[0]]; return c && c.svgs ? c.svgs[k] : ''; },
  ask(msg) { return ask(msg, 'Mark it'); },
  done() { setTimeout(() => { try { levelsCheck(); } catch (e) { } }, 600); },
};
const levelPass = () => { const v = +(SET().levelPass); return v > 0 && v <= 100 ? v : 70; };

/* copied from the NAC Music Hub (src/44z1-grade-work.js) by build.py – do not edit here */
(() => {
const schMount = undefined;
/* ===================== 3.13.0 Music School: drills, written tasks, level tests and stages =====================
   Shared by the NAC Music Hub and the Music Management App (copied there at build time). The app-specific parts – where
   scores are kept, the pass mark – come from GWA (src/44z0-gw-hub.js here; src/53-gw-mma.js in the MMA).
   drill(id, title, bank)        – marked exercises: 10 questions a round from a bank, best score kept
   task(id, title, html, answer) – a written or practical task with a model answer to compare, then mark yourself
   ltest(id, title, qs, o)       – an exam-style level test with a pass mark; o.practical adds playing/tapping/listening items
   schExpand(lessonId, slides, quiz), schInsertLesson(courseId, afterId, lesson), schStages(courseId, stages)
   GEN.*                         – makes banks of questions (note names, keys, intervals, triads …) the same every time */

// ---------- making banks of questions ----------
const gwRand = seed => { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const gwSeed = str => [...String(str)].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
const gwShuf = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// a question with its right answer and wrong answers: the options are shuffled the same way every time
const gwQ = (q, m, right, wrong, why, r) => { const o = gwShuf([right, ...wrong.filter((w, i, A) => w !== right && A.indexOf(w) === i)].slice(0, 4), r || gwRand(gwSeed(q + right))); return [q, m || '', o, o.indexOf(right), why || '']; };
// notes: letter, accidental (-2..2), octave (4 = the octave from middle C)
const GW_L = 'CDEFGAB', GW_PC = [0, 2, 4, 5, 7, 9, 11];
const gwN = (l, a, o) => ({ l, a: a || 0, o });
const gwMidi = n => 12 * (n.o + 1) + GW_PC[GW_L.indexOf(n.l)] + n.a;
const gwAcc = a => ({ '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' })[a];
const gwName = n => n.l + gwAcc(n.a);
const gwAbc = (n, d) => ({ '-2': '__', '-1': '_', 0: '', 1: '^', 2: '^^' })[n.a] + (n.o >= 5 ? n.l.toLowerCase() + "'".repeat(n.o - 5) : n.l + ','.repeat(Math.max(0, 4 - n.o))) + (d || '');
const gwStep = (n, k) => { const i = GW_L.indexOf(n.l) + k; return gwN(GW_L[((i % 7) + 7) % 7], 0, n.o + Math.floor(i / 7)); };
// keys: number of sharps (+) or flats (-) → major and minor names
const GW_KEYS = { 0: ['C', 'A'], 1: ['G', 'E'], 2: ['D', 'B'], 3: ['A', 'F♯'], 4: ['E', 'C♯'], 5: ['B', 'G♯'], 6: ['F♯', 'D♯'], 7: ['C♯', 'A♯'], '-1': ['F', 'D'], '-2': ['B♭', 'G'], '-3': ['E♭', 'C'], '-4': ['A♭', 'F'], '-5': ['D♭', 'B♭'], '-6': ['G♭', 'E♭'], '-7': ['C♭', 'A♭'] };
const GW_KABC = { 0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F#', 7: 'C#', '-1': 'F', '-2': 'Bb', '-3': 'Eb', '-4': 'Ab', '-5': 'Db', '-6': 'Gb', '-7': 'Cb' };
const gwKeyAcc = k => { const S = 'FCGDAEB', F = 'BEADGCF'; const m = {}; if (k > 0) S.slice(0, k).split('').forEach(l => m[l] = 1); if (k < 0) F.slice(0, -k).split('').forEach(l => m[l] = -1); return m; };
// the notes of a major scale from a tonic note
const gwScale = (t, minor) => { const steps = minor === 'h' ? [2, 1, 2, 2, 1, 3, 1] : minor === 'n' || minor === 'm' ? [2, 1, 2, 2, 1, 2, 2] : [2, 2, 1, 2, 2, 2, 1]; const out = [t]; let cur = t; for (let i = 0; i < 7; i++) { const nx = gwStep(cur, 1); nx.a = gwMidi(cur) + steps[i] - gwMidi(gwN(nx.l, 0, nx.o)); out.push(nx); cur = nx; } if (minor === 'm') { /* melodic rising */ out[5] = gwN(out[5].l, out[5].a + 1, out[5].o); out[6] = gwN(out[6].l, out[6].a + 1, out[6].o); } return out; };
const GW_TON = { 0: gwN('C', 0, 4), 1: gwN('G', 0, 4), 2: gwN('D', 0, 4), 3: gwN('A', 0, 4), 4: gwN('E', 0, 4), 5: gwN('B', 0, 3), 6: gwN('F', 1, 4), 7: gwN('C', 1, 4), '-1': gwN('F', 0, 4), '-2': gwN('B', -1, 3), '-3': gwN('E', -1, 4), '-4': gwN('A', -1, 3), '-5': gwN('D', -1, 4), '-6': gwN('G', -1, 3), '-7': gwN('C', -1, 4) };
// the tonic of the relative minor, the scale over two octaves, and a note written inside a key signature
const gwMinT = k => { const t = gwScale(GW_TON[k])[5]; return gwMidi(t) > 69 ? gwN(t.l, t.a, t.o - 1) : t; };
const gwScale2 = (t, minor) => { const a = gwScale(t, minor); return a.concat(a.slice(1).map(x => gwN(x.l, x.a, x.o + 1))); };
const gwAbcK = (n, ka, d) => { const k = ka[n.l] || 0; const pre = n.a === k ? '' : ({ '-2': '__', '-1': '_', 0: '=', 1: '^', 2: '^^' })[n.a]; return pre + gwAbc(gwN(n.l, 0, n.o)) + (d || ''); };
// interval name between two spelled notes (lower first)
const GW_NUM = ['unison', '2nd', '3rd', '4th', '5th', '6th', '7th', 'octave'];
const gwIntv = (a, b) => {
  const num = (GW_L.indexOf(b.l) + 7 * b.o) - (GW_L.indexOf(a.l) + 7 * a.o); const semi = gwMidi(b) - gwMidi(a); const simple = num % 7; const base = [0, 2, 4, 5, 7, 9, 11][simple] + 12 * Math.floor(num / 7); const d = semi - base;
  const perfect = [0, 3, 4].includes(simple); const q = perfect ? { '-2': 'doubly diminished', '-1': 'diminished', 0: 'perfect', 1: 'augmented', 2: 'doubly augmented' }[d] : { '-3': 'doubly diminished', '-2': 'diminished', '-1': 'minor', 0: 'major', 1: 'augmented', 2: 'doubly augmented' }[d];
  const nm = num === 7 ? 'octave' : num > 7 ? (num + 1) + 'th' : GW_NUM[simple];
  return { num: num + 1, q: q || '?', name: (q === 'perfect' && (num === 0 || num === 7)) ? (num ? 'perfect octave' : 'perfect unison') : (q + ' ' + nm), semi };
};
const gwA = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const gwSemi = n => n + (n === 1 ? ' semitone' : ' semitones');
const gwOrd = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

// the note a given interval above another: gwUp(note, 6, 'minor') – quality: perfect, major, minor, augmented, diminished
const gwUp = (lo, num, q) => { const hi = gwStep(lo, num - 1); const simple = (num - 1) % 7; const perfect = [0, 3, 4].includes(simple); const base = [0, 2, 4, 5, 7, 9, 11][simple] + 12 * Math.floor((num - 1) / 7); const d = q === 'diminished' ? (perfect ? -1 : -2) : ({ perfect: 0, major: 0, minor: -1, augmented: 1 })[q]; hi.a = gwMidi(lo) + base + d - gwMidi(gwN(hi.l, 0, hi.o)); return hi; };
const gwDown = (hi, num, q) => { const lo = gwStep(hi, -(num - 1)); const up = gwUp(gwN(lo.l, 0, lo.o), num, q); lo.a = hi.a - up.a; return lo; };
const GEN = {
  // name the note: clef 'treble'|'bass'|'alto', from–to as [letter, octave], with accidentals allowed?
  noteNames(clef, lo, hi, n, acc) {
    const r = gwRand(gwSeed('nn' + clef + lo + hi + acc)); const all = []; let x = gwN(lo[0], 0, lo[1]); while (gwMidi(x) <= gwMidi(gwN(hi[0], 0, hi[1]))) { all.push(x); x = gwStep(x, 1); }
    return gwShuf(all, r).slice(0, n).map(t => { const a = acc ? [-1, 0, 1][Math.floor(r() * 3)] : 0; const nt = gwN(t.l, a, t.o); return gwQ('Name this note.', `L:1/1\nK:C clef=${clef}\n${gwAbc(nt)}|]`, gwName(nt), gwShuf(GW_L.split('').map(l => l + gwAcc(a)), r).concat(['C', 'E', 'G']).filter(w => w !== gwName(nt)).slice(0, 3), `It is ${gwName(nt)}${acc && a ? ' – ' + (a > 0 ? 'the sharp raises' : 'the flat lowers') + ' ' + nt.l + ' by a semitone' : ''}.`, r); });
  },
  // which is the middle C / where is the note: questions about note values
  values(n) {
    const V = [['semibreve', 4], ['minim', 2], ['crotchet', 1], ['quaver', .5], ['semiquaver', .25], ['dotted minim', 3], ['dotted crotchet', 1.5], ['dotted quaver', .75]];
    const r = gwRand(1234); const out = [];
    for (let i = 0; i < n; i++) {
      const [a, va] = V[Math.floor(r() * V.length)]; const [b, vb] = V[Math.floor(r() * 5)];
      if (va === vb) continue; const ratio = va / vb;
      if (ratio >= 1 && Number.isInteger(ratio)) out.push(gwQ(`How many ${b}s last as long as one ${a}?`, '', String(ratio), [String(ratio * 2), String(Math.max(1, ratio / 2)), String(ratio + 1), String(ratio + 2)].filter(x => x !== String(ratio)), `A ${a} lasts ${va} crotchet beat${va === 1 ? '' : 's'}, a ${b} ${vb}; ${va} ÷ ${vb} = ${ratio}.`, r));
    }
    return out;
  },
  // time signatures: which time signature fits this bar?
  timeSigs(list, n, unit) {
    const r = gwRand(gwSeed('ts' + list.join())); const P = { '2/4': ['C2 D2', 'C D E F', 'G4', 'E2 D C'], '3/4': ['C2 D2 E2', 'G4 G2', 'E6', 'C D E F G2'], '4/4': ['C2 D2 E2 F2', 'G8', 'C4 E2 G2', 'E2 D2 C4'], '2/2': ['C4 D4', 'G8', 'E2 F2 G4'], '3/2': ['C4 D4 E4', 'G8 G4', 'C12'], '4/2': ['C8 D8', 'C4 D4 E4 F4'], '3/8': ['C D E', 'G3', 'G2 E'], '6/8': ['C D E F G A', 'G3 E3', 'C2 D E2 F'], '9/8': ['C3 D3 E3', 'G6 G3', 'C D E F G A G F E'], '12/8': ['C3 D3 E3 F3', 'G6 E6'], '5/4': ['C2 D2 E2 F2 G2', 'G6 E4'], '7/8': ['C2 D2 E F G', 'C D E F G A B'] };
    const out = []; const len = t => { const [x, y] = t.split('/').map(Number); return x * 8 / y; };
    for (let i = 0; i < n; i++) { const t = list[i % list.length]; const bars = P[t]; const b = bars[Math.floor(r() * bars.length)]; out.push(gwQ('Which time signature fits these bars?', `M:none\nL:1/8\nK:C\n${b}|${b}|]`, t, gwShuf(list.concat(['2/4', '3/4', '4/4', '3/8', '3/2']).filter(x => x !== t && len(x) !== len(t)), r), `Add up the note values in one bar: they make ${t}.`, r)); }
    return out;
  },
  // key signatures: name the major (or minor) key
  keySigs(maxAcc, n, minor, clef) {
    const r = gwRand(gwSeed('ks' + maxAcc + minor + clef)); const ks = []; for (let k = -maxAcc; k <= maxAcc; k++) ks.push(k);
    return gwShuf(ks.concat(ks), r).slice(0, n).map(k => { const nm = GW_KEYS[k][minor ? 1 : 0] + (minor ? ' minor' : ' major'); const wrong = ks.filter(x => x !== k).map(x => GW_KEYS[x][minor ? 1 : 0] + (minor ? ' minor' : ' major')); return gwQ(`Which ${minor ? 'minor' : 'major'} key has this key signature?`, `L:1/4\nK:${GW_KABC[k]} clef=${clef || (r() < .5 ? 'treble' : 'bass')}\nx4|]`, nm, gwShuf(wrong, r), k === 0 ? 'No sharps or flats.' : `${Math.abs(k)} ${k > 0 ? 'sharp' : 'flat'}${Math.abs(k) > 1 ? 's' : ''}: ${nm}.`, r); });
  },
  // count the interval number (Grade 1–2) or name the full interval (Grade 3+)
  intervals(keys, n, full, clef) {
    const r = gwRand(gwSeed('iv' + keys.join() + full)); const out = [];
    for (let i = 0; i < n; i++) {
      const key = keys[Math.floor(r() * keys.length)]; const minor = String(key)[0] === 'm'; const k = minor ? +String(key).slice(1) : key; const sc = minor ? gwScale(gwMinT(k), 'h') : gwScale(GW_TON[k]); const deg = 1 + Math.floor(r() * 7); const lo = sc[0]; const hi = sc[deg]; const ka = gwKeyAcc(k);
      const iv = gwIntv(lo, hi); const right = full ? iv.name : (iv.num === 8 ? 'octave (8th)' : gwOrd(iv.num));
      const wrongs = full ? ['major 2nd', 'minor 3rd', 'major 3rd', 'perfect 4th', 'perfect 5th', 'major 6th', 'minor 7th', 'major 7th', 'perfect octave', 'minor 6th', 'augmented 4th'] : ['2nd', '3rd', '4th', '5th', '6th', '7th', 'octave (8th)'];
      out.push(gwQ(full ? 'Name this interval (number and quality).' : 'What is the number of this interval?', `L:1/2\nK:${GW_KABC[k]} clef=${clef || 'treble'}\n${gwAbcK(lo, ka, '2')} ${gwAbcK(hi, ka, '2')}|]`, right, gwShuf(wrongs, r), full ? `${gwName(lo)} up to ${gwName(hi)}: ${gwSemi(iv.semi)}, ${gwA(iv.name)}.` : `Count the letter names from ${gwName(lo)} to ${gwName(hi)}, including both: ${right}.`, r));
    }
    return out;
  },
  // scale degrees: which degree of the scale is this note?
  degrees(keys, n, tech) {
    const r = gwRand(gwSeed('dg' + keys.join() + tech)); const T = ['tonic', 'supertonic', 'mediant', 'subdominant', 'dominant', 'submediant', 'leading note']; const out = [];
    for (let i = 0; i < n; i++) { const k = keys[Math.floor(r() * keys.length)]; const sc = gwScale(GW_TON[k]); const d = Math.floor(r() * 7); const right = tech ? T[d] : gwOrd(d + 1) + ' degree'; out.push(gwQ(`In ${GW_KEYS[k][0]} major, which degree is ${gwName(sc[d])}?`, '', right, gwShuf(tech ? T : ['1st degree', '2nd degree', '3rd degree', '4th degree', '5th degree', '6th degree', '7th degree'], r), `${GW_KEYS[k][0]} major: ${sc.slice(0, 7).map(gwName).join(' ')} – ${gwName(sc[d])} is the ${gwOrd(d + 1)} note${tech ? ' (' + T[d] + ')' : ''}.`, r)); }
    return out;
  },
  // tonic triads, or triads I, IV and V: name the chord. keys: numbers for major, 'm'+number for minor (e.g. 'm0' = A minor)
  triads(keys, n, which) {
    const r = gwRand(gwSeed('tr' + keys.join() + which)); const out = []; const kname = key => { const mi = String(key)[0] === 'm'; const k = mi ? +String(key).slice(1) : key; return mi ? GW_KEYS[k][1] + ' minor' : GW_KEYS[k][0] + ' major'; };
    for (let i = 0; i < n; i++) {
      const key = keys[Math.floor(r() * keys.length)]; const minor = String(key)[0] === 'm'; const k = minor ? +String(key).slice(1) : key;
      const sc = gwScale2(minor ? gwMinT(k) : GW_TON[k], minor ? 'h' : ''); const deg = which === 'tonic' ? 0 : [0, 3, 4][Math.floor(r() * 3)]; const ch = [sc[deg], sc[deg + 2], sc[deg + 4]]; const ka = gwKeyAcc(k);
      const kn = kname(key); const RN = minor ? ['i', '', '', 'iv', 'V'] : ['I', '', '', 'IV', 'V'];
      const right = which === 'tonic' ? `tonic triad of ${kn}` : RN[deg]; const wrong = which === 'tonic' ? keys.filter(x => x !== key).map(x => 'tonic triad of ' + kname(x)) : (minor ? ['i', 'iv', 'V', 'III', 'VI'] : ['I', 'IV', 'V', 'ii', 'vi']);
      out.push(gwQ(which === 'tonic' ? 'Which tonic triad is this?' : `In ${kn}, which chord is this?`, `L:1/1\nK:${GW_KABC[k]}\n[${ch.map(x => gwAbcK(x, ka)).join('')}]|]`, right, gwShuf(wrong, r), `${ch.map(gwName).join('–')}${which === 'tonic' ? '' : ': the triad on the ' + ['tonic', '', '', 'subdominant', 'dominant'][deg]}.`, r));
    }
    return out;
  },
  // the notes of scales: which note is missing, which accidental is needed
  scaleNotes(keys, n, minor) {
    const r = gwRand(gwSeed('sn' + keys.join() + minor)); const out = [];
    for (let i = 0; i < n; i++) {
      const k = keys[Math.floor(r() * keys.length)]; const sc = gwScale(minor ? gwMinT(k) : GW_TON[k], minor);
      const d = 1 + Math.floor(r() * 6); const nm = (minor ? GW_KEYS[k][1] + (minor === 'h' ? ' harmonic' : ' melodic') + ' minor' : GW_KEYS[k][0] + ' major');
      const right = gwName(sc[d]); const wr = [gwName(gwN(sc[d].l, sc[d].a + 1, 0)), gwName(gwN(sc[d].l, sc[d].a - 1, 0)), gwName(gwStep(sc[d], 1)), gwName(gwStep(sc[d], -1))];
      out.push(gwQ(`In the scale of ${nm}${minor === 'm' ? ' (going up)' : ''}, what is the ${gwOrd(d + 1)} note?`, '', right, gwShuf(wr, r), `${nm}${minor === 'm' ? ' going up' : ''}: ${sc.map(gwName).join(' ')}.`, r));
    }
    return out;
  },
  // enharmonic equivalents
  enharm(n) {
    const P = [['C♯', 'D♭'], ['D♯', 'E♭'], ['F♯', 'G♭'], ['G♯', 'A♭'], ['A♯', 'B♭'], ['E♯', 'F'], ['B♯', 'C'], ['C♭', 'B'], ['F♭', 'E'], ['F𝄪', 'G'], ['C𝄪', 'D'], ['B𝄫', 'A'], ['E𝄫', 'D'], ['G𝄪', 'A'], ['D𝄫', 'C']];
    const r = gwRand(77); return gwShuf(P.concat(P.map(p => [p[1], p[0]])), r).slice(0, n).map(([a, b]) => gwQ(`Which note sounds the same as ${a} (its enharmonic equivalent)?`, '', b, gwShuf(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C♯', 'E♭', 'G♭', 'A♯', 'B♭'].filter(x => x !== b), r), `${a} and ${b} are the same key on the piano.`, r));
  },
};

// ---------- the elements written into lessons ----------
const gwJ = o => esc(JSON.stringify(o));
const GW_BANKS = {};
const gwBanks = pre => Object.keys(GW_BANKS).filter(k => k.startsWith(pre)).flatMap(k => GW_BANKS[k]);
const drill = (id, title, bank, o = {}) => (GW_BANKS[id] = bank) && `<div class="sch-drill" data-id="${esc(id)}" data-title="${esc(title)}" data-n="${o.n || 10}" data-bank="${gwJ(bank)}"></div>`;
const task = (id, title, html, answer, o = {}) => `<div class="sch-task" data-id="${esc(id)}"><div class="gw-h">✍️ <b>Task: ${title}</b>${o.marks ? ` <span class="gw-mk">(${o.marks} marks)</span>` : ''}</div><div class="gw-body">${html}</div><button type="button" class="btn small" data-a="show">Show the model answer</button><div class="gw-ans" hidden><div class="gw-ah">Model answer</div>${answer}<div class="gw-self">How did you do? <button type="button" class="btn small" data-m="100">✅ Right</button><button type="button" class="btn small" data-m="50">🟡 Nearly</button><button type="button" class="btn small" data-m="0">🔁 Not yet</button></div></div></div>`;
const ltest = (id, title, qs, o = {}) => `<div class="sch-test" data-id="${esc(id)}" data-title="${esc(title)}" data-take="${o.take || Math.min(30, qs.length)}" data-qs="${gwJ(qs)}" data-prac="${gwJ(o.practical || [])}"></div>`;
// a lesson's quiz questions as test questions
const gwFromQuiz = lessons => lessons.flatMap(l => (l.quiz || []).map(q => [q.q, '', q.o, q.a, q.e || '']));
// add slides and quiz questions to a lesson that already exists
const schExpand = (lid, slides, quiz) => { const l = schLesson(lid); if (!l) return; (slides || []).forEach(s => l.slides.push({ t: s[0], b: s[1] })); (quiz || []).forEach(q => l.quiz.push({ q: q[0], o: q[1], a: q[2], e: q[3] || '' })); };
// put a new lesson (e.g. a test) into a course after a given lesson (or at the end)
const schInsertLesson = (cid, afterId, lesson) => { const c = schCourse(cid); if (!c || c.lessons.some(x => x.id === lesson.id)) return; lesson.topic = 'sch-' + cid; lesson.course = cid; const i = afterId ? c.lessons.findIndex(x => x.id === afterId) : -1; if (i >= 0) c.lessons.splice(i + 1, 0, lesson); else { const xi = c.lessons.findIndex(x => /-x10$/.test(x.id)); if (xi >= 0) c.lessons.splice(xi, 0, lesson); else c.lessons.push(lesson); } if (typeof LESSONS !== 'undefined') LESSONS.push(lesson); };
// the end-of-grade (or end-of-stage) test: every quiz question and every drill question of the lessons given
const gwLevelTest = (cid, id, title, lessons, o = {}) => {
  const c = schCourse(cid); if (!c) return; const L0 = lessons || c.lessons; const ids = new Set(L0.map(l => l.id));
  const qs = gwFromQuiz(L0).concat(Object.keys(GW_BANKS).filter(k => ids.has(k.replace(/-d\d*$/, ''))).flatMap(k => GW_BANKS[k])).concat(o.extra || []);
  const take = Math.min(o.take || 40, qs.length);
  schInsertLesson(cid, o.after || null, L(id, title, [
    ['About the test', `<p>This test covers ${o.covers || 'the whole course'}. It has <b>${take} questions</b> chosen at random from ${qs.length}, so each attempt is different${o.practical && o.practical.length ? `, and a <b>practical part</b> (${o.practical.map(p => p.t).join('; ')}) that you do in the lessons` : ''}. Answer every question, then press <b>Mark my test</b>. You need the pass mark (normally <b>70%</b>) to pass and move up to the next level.</p>${bul('Have a pencil and paper ready to work things out.', 'Count beats, letter names and semitones – do not guess.', 'You can take the test as often as you like; your best score counts.')}`],
    ['The test', ltest(id, title, qs, { take, practical: o.practical })],
  ], []));
};
// the practice items of some lessons (microphone exercises, tapping, listening) – the last n of them – for a test's practical part
const gwPracFrom = (cid, lids, kind, n) => {
  const c = schCourse(cid); if (!c) return []; const out = [];
  c.lessons.filter(l => lids.includes(l.id)).forEach(l => l.slides.forEach(s => {
    const re = kind === 'rex' ? /class="sch-rex" data-id="([^"]*)"[^>]*data-title="([^"]*)"/g : kind === 'rtap' ? /class="sch-rtap" data-id="([^"]*)"[^>]*data-title="([^"]*)"/g : /class="sch-ear" data-id="([^"]*)" data-kind="[^"]*" data-title="([^"]*)"/g;
    let m; while ((m = re.exec(s.b))) out.push({ k: kind === 'rex' ? 'rex' : 'mt', id: m[1], t: (m[2] || 'Exercise').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'"), l: l.title });
  }));
  return out.slice(-n);
};
// the stages (levels) of a course: [{ name, last: last lesson id, test: test id }]
const schStages = (cid, stages) => { const c = schCourse(cid); if (c) c.stages = stages; };

// ---------- running them ----------
const GW_CSS = `.sch-drill,.sch-task,.sch-test{border:1px solid var(--line,#ccd);border-radius:12px;padding:.7rem .8rem;margin:.7rem 0;background:var(--card,rgba(127,127,127,.06))}
.gw-h{margin-bottom:.35rem}.gw-mk{opacity:.7;font-size:.85em}.gw-ans{margin-top:.5rem;padding:.6rem;border-radius:10px;background:rgba(46,160,90,.09)}.gw-ah{font-weight:700;margin-bottom:.3rem}.gw-ans[hidden],.gw-q[hidden],.gw-pane[hidden]{display:none}
.gw-self{margin-top:.5rem;display:flex;flex-wrap:wrap;gap:.35rem;align-items:center}.gw-o{display:flex;flex-direction:column;gap:.35rem;margin:.45rem 0}.gw-o .btn{text-align:left;justify-content:flex-start;white-space:normal}
:is(#view-school,#app,body) .gw-o .btn.gw-ok{background:#2e9e5b!important;color:#fff!important;opacity:1!important}:is(#view-school,#app,body) .gw-o .btn.gw-no{background:#c0392b!important;color:#fff!important;opacity:1!important}.gw-o .btn:disabled{opacity:.8}.gw-sel{outline:3px solid var(--acc,#3b6fd6)}.gw-why{font-size:.9em;margin:.3rem 0}.gw-m svg{max-width:100%;height:auto}
.gw-tq{border-top:1px solid var(--line,#ccd);padding:.55rem 0}.gw-res{font-weight:700;margin:.4rem 0}.gw-pass{color:#2e9e5b}.gw-fail{color:#c0392b}.gw-bar{display:flex;gap:.4rem;flex-wrap:wrap;align-items:center;margin:.3rem 0}.gw-small{font-size:.85em;opacity:.8}`;
const gwDraw = async (box, q) => {
  if (q.s) { box.innerHTML = q.s[0] === '#' ? ((typeof GWA.svg === 'function' && GWA.svg(q.s.slice(1))) || '') : q.s; return; } if (!q.m) { box.innerHTML = ''; return; }
  if (typeof schRender !== 'function') { box.innerHTML = ''; return; }
  try { const r = await schRender(q.m, { scale: 40 }); box.innerHTML = r.svg; } catch (e) { box.innerHTML = ''; }
};
const gwItem = a => Array.isArray(a) ? { q: a[0], m: a[1], o: a[2], a: a[3], w: a[4] } : a;
function gwMountDrill(el) {
  const bank = JSON.parse(el.dataset.bank || '[]').map(gwItem); const n = Math.min(+el.dataset.n || 10, bank.length); const id = el.dataset.id;
  const head = () => { const b = GWA.get('dr-' + id); return `<div class="gw-h">🎯 <b>${esc(el.dataset.title)}</b> <span class="gw-small">· ${n} questions a round, from ${bank.length}${b != null ? ` · your best: ${b}%` : ''}</span></div>`; };
  const intro = () => { el.innerHTML = head() + `<button type="button" class="btn small primary" data-a="go">▶ Start</button>`; el.querySelector('[data-a=go]').onclick = run; };
  const run = () => {
    const qs = gwShuf(bank, Math.random).slice(0, n); let i = 0, got = 0;
    const show = () => {
      const q = qs[i];
      el.innerHTML = head() + `<div class="gw-small">Question ${i + 1} of ${n} · ${got} right so far</div><div class="gw-q"><b>${q.q}</b></div><div class="gw-m"></div><div class="gw-o">${q.o.map((o, k) => `<button type="button" class="btn small" data-k="${k}">${o}</button>`).join('')}</div><div class="gw-why"></div>`;
      gwDraw(el.querySelector('.gw-m'), q);
      el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
        const k = +b.dataset.k; const ok = k === q.a; if (ok) got++;
        el.querySelectorAll('[data-k]').forEach(x => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('gw-ok'); }); if (!ok) b.classList.add('gw-no');
        el.querySelector('.gw-why').innerHTML = (ok ? '✅ <b>Right.</b> ' : '❌ <b>Not quite.</b> ') + (q.w || '') + `<div class="gw-bar"><button type="button" class="btn small primary" data-a="next">${i + 1 < n ? 'Next ›' : 'See my score'}</button></div>`;
        el.querySelector('[data-a=next]').onclick = () => { i++; if (i < n) show(); else end(); };
      });
    };
    const end = () => { const sc = Math.round(got * 100 / n); const b = GWA.get('dr-' + id); if (b == null || sc > b) GWA.set('dr-' + id, sc); el.innerHTML = head() + `<div class="gw-res ${sc >= GWA.pass() ? 'gw-pass' : 'gw-fail'}">${sc}% – ${got} of ${n} right</div><div class="gw-small">${sc === 100 ? 'Excellent!' : sc >= GWA.pass() ? 'Good work. Try again to get them all.' : 'Read the notes again, then try another round.'}</div><div class="gw-bar"><button type="button" class="btn small primary" data-a="go">↻ Another round</button></div>`; el.querySelector('[data-a=go]').onclick = run; };
    show();
  };
  intro();
}
function gwMountTask(el) {
  const id = el.dataset.id; const ans = el.querySelector('.gw-ans'); const sb = el.querySelector('[data-a=show]');
  const mark = () => { const v = GWA.get('tk-' + id); el.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('gw-sel', v != null && +b.dataset.m === v)); };
  sb.onclick = () => { ans.hidden = !ans.hidden; sb.textContent = ans.hidden ? 'Show the model answer' : 'Hide the model answer'; };
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { GWA.set('tk-' + id, +b.dataset.m); mark(); });
  mark();
}
// the score of the practical items of a test (recorder playing, tapping, listening, drills)
const gwPrac = p => { const v = GWA.prac(p.k, p.id); return v == null ? null : v; };
const gwTestScore = (id, prac) => { const mc = GWA.get('ts-' + id); if (mc == null) return null; const ps = (prac || []).map(p => gwPrac(p) || 0); return Math.round((mc + ps.reduce((a, b) => a + b, 0)) / (1 + ps.length)); };
function gwMountTest(el) {
  const id = el.dataset.id; const qs = JSON.parse(el.dataset.qs || '[]').map(gwItem); const take = Math.min(+el.dataset.take || 30, qs.length); const prac = JSON.parse(el.dataset.prac || '[]');
  const pracHtml = () => prac.length ? `<div class="gw-h" style="margin-top:.6rem"><b>Practical part</b> <span class="gw-small">– do these in the lessons; your best score counts</span></div>${prac.map(p => { const v = gwPrac(p); return `<div class="gw-bar">${v == null ? '⬜' : v >= GWA.pass() ? '✅' : '🟡'} ${esc(p.t)} <span class="gw-small">${v == null ? 'not done yet' : v + '%'}${p.l ? ' · in lesson “' + esc(p.l) + '”' : ''}</span></div>`; }).join('')}` : '';
  const intro = () => {
    const mc = GWA.get('ts-' + id); const tot = gwTestScore(id, prac); const pass = GWA.pass();
    el.innerHTML = `<div class="gw-h">📝 <b>${esc(el.dataset.title)}</b></div><div class="gw-small">${take} questions${prac.length ? ' + ' + prac.length + ' practical item' + (prac.length > 1 ? 's' : '') : ''} · pass mark ${pass}% · answer all the questions, then press “Mark my test”.</div>${mc != null ? `<div class="gw-res ${tot >= pass ? 'gw-pass' : 'gw-fail'}">Written part: best ${mc}%${prac.length ? ` · whole test: ${tot}%` : ''} – ${tot >= pass ? 'PASSED' : 'not passed yet'}</div>` : ''}${pracHtml()}<div class="gw-bar"><button type="button" class="btn small primary" data-a="go">${mc == null ? '▶ Start the test' : '↻ Take the test again'}</button></div>`;
    el.querySelector('[data-a=go]').onclick = run;
  };
  const run = () => {
    const pick = gwShuf(qs, Math.random).slice(0, take); const ans = {};
    el.innerHTML = `<div class="gw-h">📝 <b>${esc(el.dataset.title)}</b> <span class="gw-small">· ${take} questions</span></div>` + pick.map((q, i) => `<div class="gw-tq" data-i="${i}"><b>${i + 1}. ${q.q}</b><div class="gw-m"></div><div class="gw-o">${q.o.map((o, k) => `<button type="button" class="btn small" data-k="${k}">${o}</button>`).join('')}</div><div class="gw-why"></div></div>`).join('') + `<div class="gw-bar"><button type="button" class="btn small primary" data-a="mark">✔ Mark my test</button><span class="gw-small gw-left">${take} left to answer</span></div>`;
    el.querySelectorAll('.gw-tq').forEach(box => { const i = +box.dataset.i; gwDraw(box.querySelector('.gw-m'), pick[i]); box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (el.dataset.marked) return; ans[i] = +b.dataset.k; box.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('gw-sel', x === b)); el.querySelector('.gw-left').textContent = (take - Object.keys(ans).length) + ' left to answer'; }); });
    el.querySelector('[data-a=mark]').onclick = async () => {
      const left = take - Object.keys(ans).length; if (left) { const msg = left + ' question' + (left > 1 ? 's are' : ' is') + ' not answered. Mark the test anyway?'; const ok = typeof GWA.ask === 'function' ? await GWA.ask(msg) : confirm(msg); if (!ok) return; }
      el.dataset.marked = 1; let got = 0;
      el.querySelectorAll('.gw-tq').forEach(box => { const i = +box.dataset.i; const q = pick[i]; const ok = ans[i] === q.a; if (ok) got++; box.querySelectorAll('[data-k]').forEach(x => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('gw-ok'); else if (+x.dataset.k === ans[i]) x.classList.add('gw-no'); }); box.querySelector('.gw-why').innerHTML = (ok ? '✅ ' : '❌ ') + (q.w || ''); });
      const sc = Math.round(got * 100 / take); const b = GWA.get('ts-' + id); if (b == null || sc > b) GWA.set('ts-' + id, sc); const tot = gwTestScore(id, prac); const pass = GWA.pass();
      const res = document.createElement('div'); res.innerHTML = `<div class="gw-res ${sc >= pass ? 'gw-pass' : 'gw-fail'}">This time: ${sc}% (${got} of ${take})</div>${prac.length ? `<div class="gw-small">Whole test with the practical part: ${tot}%</div>` : ''}<div>${tot >= pass ? '🎉 <b>Passed!</b> Well done.' : 'Not passed yet – look at the answers above, revise the lessons and try again.'}</div><div class="gw-bar"><button type="button" class="btn small" data-a="back">Back to the test page</button></div>`;
      el.querySelector('.gw-bar:last-child').replaceWith(res); res.querySelector('[data-a=back]').onclick = () => { delete el.dataset.marked; intro(); };
      res.scrollIntoView({ block: 'center' }); if (typeof GWA.done === 'function') GWA.done(id, tot);
    };
  };
  intro();
}
function gwMount(root) {
  if (!document.getElementById('gw-css')) { const s = document.createElement('style'); s.id = 'gw-css'; s.textContent = GW_CSS; document.head.appendChild(s); }
  root.querySelectorAll('.sch-drill').forEach(el => { if (el.dataset.w) return; el.dataset.w = 1; gwMountDrill(el); });
  root.querySelectorAll('.sch-task').forEach(el => { if (el.dataset.w) return; el.dataset.w = 1; gwMountTask(el); });
  root.querySelectorAll('.sch-test').forEach(el => { if (el.dataset.w) return; el.dataset.w = 1; gwMountTest(el); });
}
if (typeof schMount === 'function') schMount = (o => function (root) { o.apply(this, arguments); try { gwMount(root || document); } catch (e) { console.warn(e); } })(schMount);

window.gwMount = gwMount; window.gwTestScore = gwTestScore;
})();

/* ===================== 1.8.0 Levels: the progression counter =====================
   Separate ladders – Music theory (Grades 1–12), Descant recorder, Treble recorder, Rhythm, Ear training and Sol-fa
   (four stages each). A member moves up automatically when they have done every lesson of a level and passed its test
   (written part + practical part) at the pass mark (Settings › General, normally 70%). Each move up is recorded with
   its date and gives a printable certificate. Leaders see everyone's levels, a report per Apostle Area, and exports. */
const LADDERS = [
  { id: 'theory', name: 'Music theory', short: 'Theory', icon: 'book', courses: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12'] },
  { id: 'rd', name: 'Descant recorder', short: 'Descant', icon: 'music', courses: ['rd'] },
  { id: 'rt', name: 'Treble recorder', short: 'Treble', icon: 'music', courses: ['rt'] },
  { id: 'rhythm', name: 'Rhythm', short: 'Rhythm', icon: 'clock', courses: ['rhythm'] },
  { id: 'ear', name: 'Ear training', short: 'Ear', icon: 'ear', courses: ['ear'] },
  { id: 'sol', name: 'Sol-fa', short: 'Sol-fa', icon: 'mic', courses: ['sol'] },
];
// the levels of a ladder: [{ n, key, name, course, test, lessons, prac }]
function ladderLevels(L) {
  const ix = LIT.index; if (!ix) return [];
  return L.courses.flatMap(cid => { const c = ix.courses.find(x => x.id === cid); return c ? (c.stages || []).map(st => ({ ...st, course: cid })) : []; }).map((st, i) => ({ ...st, n: i + 1, key: L.id + '-' + (i + 1), label: L.id === 'theory' ? 'Grade ' + (i + 1) : 'Stage ' + (i + 1) + ': ' + ['Beginner', 'Elementary', 'Intermediate', 'Advanced'][i] }));
}
function levelStatus(P, lv) {
  const done = lv.lessons.filter(id => (P.done || {})[id]).length; const mc = (P.gw || {})['ts-' + lv.test];
  const ps = (lv.prac || []).map(p => { const v = p.k === 'rex' ? (P.rexid || {})[p.id] : (P.mt || {})[p.id]; return v == null ? null : +v; });
  const score = mc == null ? null : Math.round((mc + ps.reduce((a, b) => a + (b || 0), 0)) / (1 + ps.length));
  const rec = (P.lv || {})[lv.key];
  return { done, total: lv.lessons.length, mc, ps, score, passed: !!rec || (done === lv.lessons.length && score != null && score >= levelPass()), rec };
}
function ladderState(P, L) {
  const lvs = ladderLevels(L); const st = lvs.map(lv => levelStatus(P || {}, lv)); let reached = 0;
  for (const s of st) { if (s.passed) reached++; else break; }
  return { lvs, st, reached, next: lvs[reached] || null, nextSt: st[reached] || null };
}
const levelName = (L, n) => n ? (L.id === 'theory' ? 'Grade ' + n : 'Stage ' + n + ' – ' + ['Beginner', 'Elementary', 'Intermediate', 'Advanced'][n - 1]) : 'not started';
// record new passes for the person signed in (fully automatic) and tell them
function levelsCheck() {
  if (!LIT.index || !ME() || !ME().id) return; const P = myProg(); const patch = {}; const moved = [];
  LADDERS.forEach(L => { const s = ladderState(P, L); for (let i = 0; i < s.reached; i++) { const lv = s.lvs[i]; if (!(P.lv || {})[lv.key]) { patch[lv.key] = { at: today(), score: s.st[i].score, cert: certNo(ME(), lv.key) }; moved.push(L.name + ': ' + lv.label); } } });
  if (moved.length) { saveProg({ lv: patch }); toast('🎉 Well done! You passed ' + moved.join(', ') + '. Your certificate is ready under Music Literacy › Levels.', 6000); }
}
const certNo = (a, key) => (key.replace(/[^a-z0-9]/gi, '').toUpperCase() + '-' + String(a.id || '').slice(-4).toUpperCase() + '-' + today().replace(/-/g, '').slice(2));
AFTER.push(r => { if (r.page === 'literacy' || r.page === 'lesson' || r.page === 'course') { if (LIT.index) levelsCheck(); else litIndex(); } });

/* ---------- the Levels page ---------- */
function levelsView() {
  const ix = LIT.index || (litIndex(), null); if (!ix) return `<div class="card">${emptyBox('', 'Loading…')}</div>`;
  let h = `<div class="card"><p class="small mut" style="margin:0">Each course is a ladder. Do every lesson of a level, then pass its test (pass mark <b>${levelPass()}%</b>) – you move up to the next level by yourself, and get a certificate.</p></div>`;
  h += myLevelsCards(myProg(), ME());
  if (can.literacy()) h += levelsReport();
  return h;
}
function myLevelsCards(P, who, readOnly) {
  return LADDERS.map(L => {
    const s = ladderState(P, L); if (!s.lvs.length) return '';
    const nx = s.next, ns = s.nextSt;
    const certs = s.lvs.slice(0, s.reached).map((lv, i) => `<button class="chip" style="cursor:pointer" onclick="printLevelCert('${P.id || who.id}','${lv.key}')">${ic('award', 14)} ${esc(lv.label.replace(/:.*/, ''))}</button>`).join(' ');
    return `<div class="card"><div class="row" style="padding:0"><div>${ic(L.icon, 26)}</div><div class="grow"><b>${esc(L.name)}</b><div class="small">${s.reached ? `Passed: <b>${esc(levelName(L, s.reached))}</b>` : 'Not started yet'} · ${s.reached}/${s.lvs.length}</div></div></div>
    <div style="margin:.4rem 0">${progBar(pct(s.reached, s.lvs.length))}</div>
    ${nx ? `<div class="small"><b>Next: ${esc(nx.label)}</b> – lessons ${ns.done}/${ns.total}${ns.score != null ? ` · test ${ns.score}%` : ' · test not taken'}${(nx.prac || []).length ? ` · practical ${ns.ps.filter(v => v != null && v >= levelPass()).length}/${nx.prac.length}` : ''}</div>${readOnly ? '' : `<div class="bar" style="margin-top:.4rem"><a class="btn sm o" href="${link('course', nx.course)}">Lessons</a><a class="btn sm" href="${link('lesson', nx.course, nx.test)}">${ns.done < ns.total ? 'See the test' : 'Take the test'}</a></div>`}` : `<div class="small"><b>All levels passed – excellent!</b></div>`}
    ${certs ? `<div class="bar" style="margin-top:.4rem;flex-wrap:wrap">${certs}</div>` : ''}</div>`;
  }).join('');
}
function levelsPeople() {
  const fa = VS.lva == null ? (isArea() ? myArea() : '') : VS.lva;
  return { fa, L: all('progress').filter(p => !fa || p.areaId === fa).sort(by('name')) };
}
function levelsReport() {
  const { fa, L } = levelsPeople();
  const table = LADDERS.map(Ld => { const lv = ladderLevels(Ld); if (!lv.length) return ''; const counts = Array(lv.length + 1).fill(0); L.forEach(p => counts[ladderState(p, Ld).reached]++); return `<tr><td><b>${esc(Ld.short)}</b></td>${counts.map((n, i) => `<td class="c">${n || '<span class="mut">·</span>'}</td>`).join('')}${Array(13 - counts.length).fill('<td></td>').join('')}</tr>`; }).join('');
  return `<h2 style="margin:1.2rem 0 .5rem">Levels of the singers</h2><div class="card"><div class="bar"><select onchange="VS.lva=this.value;render()" style="width:auto">${areaOpts('All areas').map(([v, t]) => `<option value="${v}"${v === fa ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><span class="sp small mut">${L.length} people have started lessons</span><button class="btn g sm" onclick="exportLevels('xlsx')">${ic('download', 18)}Excel</button><button class="btn g sm" onclick="exportLevels('pdf')">${ic('print', 18)}PDF</button></div></div>
  <div class="card tw"><div class="small mut" style="margin-bottom:.3rem">How many people have passed each level (0 = not passed the first level yet)</div><table class="t"><tr><th></th>${Array.from({ length: 13 }, (x, i) => `<th class="c">${i}</th>`).join('')}</tr>${table}</table></div>
  <div class="card tw"><table class="t"><tr><th>Name</th>${LADDERS.map(Ld => `<th class="c" title="${esc(Ld.name)}">${esc(Ld.short)}</th>`).join('')}</tr>${L.map(p => `<tr><td><a href="javascript:void 0" onclick="levelsOf('${p.id}')">${esc(p.name)}</a><div class="tiny mut">${esc(areaName(p.areaId))}</div></td>${LADDERS.map(Ld => { const s = ladderState(p, Ld); return `<td class="c">${s.reached ? `<b>${s.reached}</b>` : '<span class="mut">0</span>'}<span class="tiny mut">/${s.lvs.length}</span></td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="7">${emptyBox('', 'Nobody has started the lessons yet.')}</td></tr>`}</table></div>`;
}
function levelsOf(pid) { const p = getDoc('progress', pid); if (!p) return; sheet(p.name, `<div class="small mut" style="margin-bottom:.4rem">${esc(areaName(p.areaId))}</div>${myLevelsCards(p, { id: pid }, true)}`); }
function levelRows() {
  const { L } = levelsPeople(); const rows = [['Name', 'Apostle Area', ...LADDERS.map(Ld => Ld.name), 'Last move up']];
  L.forEach(p => { const last = Object.values(p.lv || {}).map(x => x.at).sort().pop() || ''; rows.push([p.name, areaName(p.areaId), ...LADDERS.map(Ld => { const s = ladderState(p, Ld); return s.reached ? levelName(Ld, s.reached) : '–'; }), last ? fmtDay(last) : '']); });
  return rows;
}
function exportLevels(kind) {
  const rows = levelRows(); const { fa } = levelsPeople(); const title = 'Music levels – ' + (fa ? areaName(fa) : SET().regionName + ' region');
  if (kind === 'xlsx') { saveXlsx(title, [{ name: 'Levels', title, sub: SET().choirName + ' · ' + fmtDay(today(), 1) + ' · pass mark ' + levelPass() + '%', head: rows[0], rows: rows.slice(1) }]); return; }
  printDoc(title, `@page{size:A4 landscape;margin:12mm}body{font-family:Arial,sans-serif;font-size:10pt}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:3px 5px;text-align:left}th{background:#e8eef8}h1{font-size:15pt;margin:0 0 6px}`, `<h1>${esc(title)}</h1><div style="margin-bottom:6px">${esc(SET().choirName)} · ${fmtDay(today(), 1)} · pass mark ${levelPass()}%</div><table>${rows.map((r, i) => `<tr>${r.map(c => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table>`);
}
function printLevelCert(pid, key) {
  const p = getDoc('progress', pid) || (pid === ME().id ? myProg() : null); if (!p) return; const rec = (p.lv || {})[key] || {}; const Ld = LADDERS.find(x => key.startsWith(x.id + '-')); const n = +key.split('-').pop(); const st = SET();
  const lv = ladderLevels(Ld)[n - 1] || {}; const s = getDoc('singers', p.singerId) || {}; const name = s.name || p.name || '';
  printDoc('Certificate – ' + name, `@page{size:A4 landscape;margin:0}body{margin:0;font-family:Georgia,serif}.c{width:297mm;height:210mm;box-sizing:border-box;padding:18mm;background:#f5f7fb}.b{border:6px double #1f4e9c;height:100%;box-sizing:border-box;padding:14mm;text-align:center;position:relative}h1{font-size:44pt;color:#1f4e9c;margin:6mm 0 2mm;letter-spacing:2px}.n{font-size:34pt;color:#1f4e9c;margin:8mm 0;font-style:italic}.s{font-size:15pt;color:#333}.f{position:absolute;bottom:14mm;left:14mm;right:14mm;display:flex;justify-content:space-between;font-size:11pt}.f div{border-top:1px solid #555;padding-top:2mm;min-width:60mm}img{height:22mm}`, `<div class="c"><div class="b"><img src="${new URL('icons/mma_192.png', location.href).href}" alt=""><div class="s">${esc(st.choirName)} · ${esc(st.regionName)} region · New Apostolic Church</div><h1>CERTIFICATE</h1><div class="s">This is to certify that</div><div class="n">${esc(name)}</div><div class="s">has completed and passed<br><b style="font-size:20pt">${esc(Ld.name)} – ${esc(lv.label || levelName(Ld, n))}</b><br>in the Music Literacy programme${rec.score != null ? ` with a test score of ${rec.score}%` : ''}</div><div class="f"><div>${rec.at ? fmtDay(rec.at, 1) : ''}<br>Date</div><div><br>Music leader</div><div>No. ${esc(rec.cert || '')}</div></div></div></div>`);
}

/* ===================== Resource Mobilization: contributions, fundraising projects, budget & expenses, assets, sponsors ===================== */
const RTABS = [{ id: 'overview', name: 'Overview', ico: '', show: () => can.seeMoney() }, { id: 'contributions', name: 'Contributions', ico: '', show: () => can.seeMoney() }, { id: 'projects', name: 'Fundraising', ico: '' }, { id: 'budget', name: 'Budget & expenses', ico: '', show: () => isRegional() || isTreasurer() }, { id: 'assets', name: 'Assets', ico: '', show: () => isRegional() || isTreasurer() }, { id: 'sponsors', name: 'Sponsors', ico: '', show: () => isRegional() || isTreasurer() }, { id: 'tickets', name: 'Tickets', ico: '', show: () => isLeader() }];
PAGES.resources = ([tab]) => {
  if (!tab) {
    const y = today().slice(0, 4); const m = today().slice(0, 7);
    const C = all('contributions'); const E = all('expenses').filter(e => yearOf(e.date) === y);
    const P = all('projects').filter(p => p.status !== 'closed'); const T = all('tickets').filter(t => t.status === 'sold' || t.status === 'used');
    return pageHead('Resource Mobilization', can.seeMoney() ? 'Money in, money out, what the choir owns and who helps' : 'Our fundraising projects') + menuRows([
      { href: '#/resources/overview', icon: 'chart', color: 'blue', title: 'Overview', sub: `Money in and out for ${y}`, show: () => can.seeMoney() },
      { href: '#/resources/contributions', icon: 'coins', color: 'teal', title: 'Contributions', sub: `${money(sum(C.filter(c => (c.date || '').startsWith(m)), 'amount'))} this month`, show: () => can.seeMoney() },
      { href: '#/resources/projects', icon: 'target', color: 'pink', title: 'Fundraising projects', sub: plural(P.length, 'open project') },
      { href: '#/resources/budget', icon: 'receipt', color: 'purple', title: 'Budget & expenses', sub: `${money(sum(E, 'amount'))} spent in ${y}`, show: () => isRegional() || isTreasurer() },
      { href: '#/resources/assets', icon: 'box', color: 'slate', title: 'Assets', sub: plural(all('assets').length, 'item'), show: () => isRegional() || isTreasurer() },
      { href: '#/resources/sponsors', icon: 'handshake', color: 'green', title: 'Sponsors', sub: plural(all('sponsors').length, 'sponsor'), show: () => isRegional() || isTreasurer() },
      { href: '#/resources/tickets', icon: 'ticket', color: 'orange', title: 'Tickets', sub: `${T.length} sold · ${money(sum(T, 'price'))}`, show: () => isLeader() },
    ]);
  }
  const t = RTABS.find(x => x.id === tab); if (!t || (t.show && !t.show())) tab = 'projects';
  const tt = RTABS.find(x => x.id === tab);
  return backLink('#/resources', 'Resource Mobilization') + `<h1 style="margin:.2rem 0 .8rem">${tt.name === 'Fundraising' ? 'Fundraising projects' : tt.name}</h1>` + ({ overview: resOverview, contributions: contribView, projects: projectsView, budget: budgetView, assets: assetsView, sponsors: sponsorsView, tickets: ticketsHome }[tab] || projectsView)();
};
const yearOf = d => (d || '').slice(0, 4);
function resOverview() {
  const y = VS.ry || today().slice(0, 4);
  const C = all('contributions').filter(c => yearOf(c.date) === y), E = all('expenses').filter(e => yearOf(e.date) === y);
  const T = all('tickets').filter(t => (t.status === 'sold' || t.status === 'used') && yearOf(t.soldAt) === y);
  const inC = sum(C, 'amount'), inT = sum(T, 'price'), out = sum(E, 'amount');
  const months = Array.from({ length: 12 }, (_, i) => `${y}-${pad2(i + 1)}`);
  const mIn = months.map(m => sum(C.filter(c => c.date.startsWith(m)), 'amount') + sum(T.filter(t => (t.soldAt || '').startsWith(m)), 'price'));
  const mOut = months.map(m => sum(E.filter(e => e.date.startsWith(m)), 'amount'));
  const mx = Math.max(1, ...mIn, ...mOut);
  const byArea = SET().areas.map(a => [a.name, sum(C.filter(c => c.areaId === a.id), 'amount')]);
  const byType = {}; C.forEach(c => byType[c.type || 'Other'] = (byType[c.type || 'Other'] || 0) + (+c.amount || 0));
  const years = uniq([today().slice(0, 4), ...all('contributions').map(c => yearOf(c.date)), ...all('expenses').map(e => yearOf(e.date))]).filter(Boolean).sort().reverse();
  return `<div class="bar" style="margin-bottom:.6rem"><select onchange="VS.ry=this.value;render()" style="width:auto">${years.map(x => `<option${x === y ? ' selected' : ''}>${x}</option>`).join('')}</select><span class="sp"></span>${can.money() ? '<button class="btn g sm" onclick="exportMoney()">' + ic('download', 16) + 'Export the year</button>' : ''}</div>
  <div class="grid k" style="margin-bottom:1rem"><div class="kpi c3"><b>${money(inC)}</b><span>Contributions</span></div><div class="kpi c1"><b>${money(inT)}</b><span>Ticket sales</span></div><div class="kpi" ><b style="color:var(--bad)">${money(out)}</b><span>Expenses</span></div><div class="kpi c4"><b>${money(inC + inT - out)}</b><span>Balance for ${y}</span></div></div>
  <div class="card"><h3>Money in and out per month</h3><div style="display:flex;align-items:flex-end;gap:.3rem;height:10rem;padding-top:.5rem">${months.map((m, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;height:100%;justify-content:flex-end" title="${MON[i]}: in ${money(mIn[i])}, out ${money(mOut[i])}"><div style="display:flex;gap:2px;align-items:flex-end;height:100%;width:100%;justify-content:center"><div style="width:40%;height:${mIn[i] / mx * 100}%;background:var(--teal);border-radius:4px 4px 0 0;min-height:${mIn[i] ? 2 : 0}px"></div><div style="width:40%;height:${mOut[i] / mx * 100}%;background:var(--acc);border-radius:4px 4px 0 0;min-height:${mOut[i] ? 2 : 0}px"></div></div><span class="tiny mut">${MON[i][0]}</span></div>`).join('')}</div><div class="tiny mut" style="margin-top:.4rem"><span style="color:var(--teal)">${ic('stop', 18)}</span> in · <span style="color:var(--acc)">${ic('stop', 18)}</span> out</div></div>
  <div class="grid"><div class="card"><h3>Contributions by Apostle Area</h3>${byArea.map(([n, v]) => `<div class="row"><div class="grow">${esc(n)}<div style="margin-top:.3rem">${progBar(pct(v, Math.max(1, ...byArea.map(x => x[1]))))}</div></div><b>${money(v)}</b></div>`).join('')}</div>
  <div class="card"><h3>Contributions by kind</h3>${Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="row"><div class="grow">${esc(k)}</div><b>${money(v)}</b></div>`).join('') || '<p class="small mut">None yet.</p>'}</div>
  <div class="card"><h3>Fundraising</h3>${all('projects').filter(p => p.status !== 'closed').map(projRow).join('') || '<p class="small mut">No open projects.</p>'}</div></div>`;
}
function exportMoney() {
  const y = VS.ry || today().slice(0, 4);
  const rows = [['Date', 'In / out', 'Kind / category', 'From / paid to', 'Apostle Area', 'Amount', 'Method', 'Reference', 'Receipt no.', 'Project / concert', 'Notes']];
  all('contributions').filter(c => yearOf(c.date) === y).forEach(c => rows.push([c.date, 'In', c.type, c.name || singerName(c.singerId), areaName(c.areaId), c.amount, c.method, c.ref, c.receiptNo, (getDoc('projects', c.projectId) || {}).name || '', c.notes]));
  all('tickets').filter(t => (t.status === 'sold' || t.status === 'used') && yearOf(t.soldAt) === y).forEach(t => rows.push([(t.soldAt || '').slice(0, 10), 'In', 'Ticket ' + (ticketType(t) || {}).name, t.buyer, areaName(t.areaId), t.price, t.method, t.code, '', (getDoc('concerts', t.concertId) || {}).name || '', '']));
  all('expenses').filter(e => yearOf(e.date) === y).forEach(e => rows.push([e.date, 'Out', e.category, e.payee, '', -e.amount, e.method, e.ref, '', (getDoc('concerts', e.concertId) || {}).name || '', e.description]));
  rows.splice(1, 0, ...rows.splice(1).sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
  download(`Money ${y}.csv`, csv(rows), 'text/csv');
}

/* ---------- contributions ---------- */
function contribView() {
  const m = VS.cm || today().slice(0, 7); const fa = VS.cfa == null ? (isArea() ? myArea() : '') : VS.cfa; const ft = VS.cft || ''; const q = VS.cq || '';
  const L = all('contributions').filter(c => (m === 'all' || (m.length === 4 ? yearOf(c.date) === m : (c.date || '').startsWith(m))) && (!fa || c.areaId === fa) && (!ft || c.type === ft) && match(q, c.name, singerName(c.singerId), c.ref, c.receiptNo)).sort(by(c => c.date + c.createdAt, -1));
  const months = uniq([today().slice(0, 7), ...all('contributions').map(c => (c.date || '').slice(0, 7))]).filter(Boolean).sort().reverse();
  const years = uniq(months.map(x => x.slice(0, 4)));
  return `<div class="card"><div class="bar">${searchBox('cq', 'Name, reference, receipt…')}<select onchange="VS.cm=this.value;render()" style="width:auto"><option value="all"${m === 'all' ? ' selected' : ''}>All time</option>${years.map(y => `<option value="${y}"${m === y ? ' selected' : ''}>${y}</option>`).join('')}${months.map(x => `<option value="${x}"${m === x ? ' selected' : ''}>${MON[+x.slice(5) - 1]} ${x.slice(0, 4)}</option>`).join('')}</select>
  <select onchange="VS.cfa=this.value;render()" style="width:auto">${(isArea() && !isRegional() && !isTreasurer() ? areaOpts() : areaOpts('All areas')).map(([v, t]) => `<option value="${v}"${v === fa ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><select onchange="VS.cft=this.value;render()" style="width:auto"><option value="">All kinds</option>${SET().contribTypes.map(t => `<option${t === ft ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
  <div class="bar" style="margin-top:.6rem"><b class="sp">${L.length} records · ${money(sum(L, 'amount'))}</b>${can.areaMoney() ? '<button class="btn sm" onclick="editContrib()">' + ic('plus', 16) + 'Record</button>' : ''}<button class="btn g sm" onclick="exportContrib()">${ic('download', 18)}</button></div></div>
  <div class="card">${L.map(c => `<div class="row tap" onclick="viewContrib('${c.id}')"><div class="av avi">${ic('coins', 20)}</div><div class="grow"><b>${esc(c.name || singerName(c.singerId) || '—')}</b><div class="small mut">${fmtDay(c.date)} · ${esc(c.type || '')} · ${esc(c.method || '')}${c.areaId ? ' · ' + esc(areaName(c.areaId)) : ''}</div>${c.projectId ? `<div class="tiny">${esc((getDoc('projects', c.projectId) || {}).name || '')}</div>` : ''}</div><b class="nowrap">${money(c.amount)}</b></div>`).join('') || emptyBox('', 'No contributions for this choice.')}</div>` + (can.areaMoney() ? fab('editContrib()', 'Record a contribution') : '');
}
function editContrib(id, preset) {
  const c = id ? getDoc('contributions', id) : { date: today(), type: SET().contribTypes[0], method: 'Cash', fromKind: 'singer', areaId: isArea() && !isTreasurer() && !isAdmin() ? myArea() : '', ...(preset || {}) };
  const sing = activeSingers().filter(s => can.areaMoney({ areaId: s.areaId })).sort(by('name'));
  const bd = sheet(id ? 'Edit contribution' : 'Record a contribution', `<form id="ctf"><div class="f2">${fld('From', sel('fromKind', [['singer', 'A singer'], ['congregation', 'A congregation'], ['area', 'An Apostle Area'], ['sponsor', 'A sponsor'], ['other', 'Someone else']], c.fromKind, 'id="ctk"'))}
  <div id="ctsw">${fld('Singer', `<input list="dl-sg" id="ctsg" value="${esc(c.singerId ? singerName(c.singerId) : '')}" placeholder="Type a name…"><datalist id="dl-sg">${sing.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist>`)}</div>
  <div id="ctspw">${fld('Sponsor', sel('sponsorId', [['', 'Choose…'], ...all('sponsors').sort(by('name')).map(s => [s.id, s.name])], c.sponsorId))}</div>
  <div id="ctnw">${fld('Name', inp('name', c.name))}</div>${fld('Apostle Area', sel('areaId', (isAdmin() || isTreasurer()) ? areaOpts('—') : areaOpts(), c.areaId))}
  ${fld('Amount', inp('amount', c.amount, 'type="number" data-num min="0" step="0.01" required inputmode="decimal"'))}${fld('Date', inp('date', c.date, 'type="date"'))}${fld('Kind', sel('type', SET().contribTypes, c.type))}${fld('Paid by', sel('method', SET().payMethods, c.method))}
  ${fld('Reference (mobile money / bank)', inp('ref', c.ref))}${fld('Fundraising project', sel('projectId', [['', '—'], ...all('projects').filter(p => p.status !== 'closed' || p.id === c.projectId).map(p => [p.id, p.name])], c.projectId))}</div>
  ${fld('Notes', inp('notes', c.notes))}<div class="bar end">${id ? '<button type="button" class="btn o" id="ctdel" style="margin-right:auto">Delete</button>' : ''}<button class="btn">Save</button></div></form>`);
  const f = $('#ctf', bd); const k = $('#ctk', f);
  const sw = () => { const v = k.value; $('#ctsw', f).style.display = v === 'singer' ? '' : 'none'; $('#ctspw', f).style.display = v === 'sponsor' ? '' : 'none'; $('#ctnw', f).style.display = v === 'singer' || v === 'sponsor' ? 'none' : ''; }; k.onchange = sw; sw();
  $('#ctsg', f).onchange = () => { const s = sing.find(x => x.name === $('#ctsg', f).value); if (s) f.querySelector('[name=areaId]').value = s.areaId || ''; };
  const del = $('#ctdel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this contribution?', 'Delete', 1)) { if (c.projectId) DB.update('projects', c.projectId, { raised: INC(-(+c.amount || 0)) }); DB.remove('contributions', id); } };
  f.onsubmit = e => {
    e.preventDefault(); const d = formData(f); if (!(d.amount > 0)) return toast('Type the amount.');
    if (d.fromKind === 'singer') { const s = sing.find(x => x.name === $('#ctsg', f).value); if (!s) return toast('Choose a singer from the list (or pick “Someone else”).'); d.singerId = s.id; d.name = s.name; d.areaId = d.areaId || s.areaId; } else d.singerId = '';
    if (d.fromKind === 'sponsor') { const sp = getDoc('sponsors', d.sponsorId); if (!sp) return toast('Choose the sponsor.'); d.name = sp.name; } else d.sponsorId = '';
    if (!d.name) return toast('Type who gave it.');
    if (isArea() && !isAdmin() && !isTreasurer()) d.areaId = myArea();
    // keep the project totals right
    if (id) { if (c.projectId) DB.update('projects', c.projectId, { raised: INC(-(+c.amount || 0)) }); if (d.projectId) DB.update('projects', d.projectId, { raised: INC(+d.amount) }); DB.update('contributions', id, d); closeSheet(); toast('Saved'); return; }
    d.receiptNo = 'R' + today().replace(/-/g, '').slice(2) + '-' + uid(4).toUpperCase();
    const nid = DB.add('contributions', d); if (d.projectId) DB.update('projects', d.projectId, { raised: INC(+d.amount) });
    closeSheet(); toast('Saved'); viewContrib(nid);
  };
}
function viewContrib(id) {
  const c = getDoc('contributions', id); if (!c) return; const st = SET();
  const txt = `🧾 *Receipt ${c.receiptNo || ''}*\n${st.choirName} – ${st.regionName} region\n\nReceived from: ${c.name}\nAmount: ${money(c.amount)}\nFor: ${c.type}${c.projectId ? ' – ' + ((getDoc('projects', c.projectId) || {}).name || '') : ''}\nDate: ${fmtDay(c.date, 1)}\nPaid by: ${c.method}${c.ref ? ' (ref ' + c.ref + ')' : ''}\n\nThank you! 🙏`;
  const bd = sheet('Receipt', `<div class="ticket" style="flex-direction:column;align-items:stretch"><div class="c"><b>${esc(st.choirName)}</b><div class="small mut">${esc(st.regionName)} region · Receipt ${esc(c.receiptNo || '')}</div></div><table class="t">${[['Received from', c.name], ['Amount', money(c.amount)], ['For', c.type + (c.projectId ? ' – ' + ((getDoc('projects', c.projectId) || {}).name || '') : '')], ['Date', fmtDay(c.date, 1)], ['Paid by', c.method + (c.ref ? ' · ref ' + c.ref : '')], ['Apostle Area', areaName(c.areaId)], ['Recorded by', (getDoc('accounts', c.createdBy) || {}).name || '']].map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</table>${c.notes ? `<p class="small">${esc(c.notes)}</p>` : ''}</div>
  <div class="bar" style="margin-top:.8rem"><button class="btn g" id="rcsh">${ic('share', 16)}Send receipt</button><button class="btn g" onclick="printPage()">${ic('print', 18)}</button>${can.areaMoney(c) ? `<button class="btn o" onclick="closeSheet();editContrib('${id}')">${ic('edit', 16)}Edit</button>` : ''}</div>`);
  $('#rcsh', bd).onclick = () => { const p = c.singerId ? (getDoc('singerPrivate', c.singerId) || {}).phone : c.sponsorId ? (getDoc('sponsors', c.sponsorId) || {}).phone : ''; if (p) openLink(waLink(p, txt)); else shareText('Receipt', txt); };
}
function exportContrib() { const rows = [['Date', 'Receipt', 'From', 'Kind', 'Amount', 'Paid by', 'Reference', 'Apostle Area', 'Project', 'Notes']]; all('contributions').sort(by('date')).forEach(c => rows.push([c.date, c.receiptNo, c.name, c.type, c.amount, c.method, c.ref, areaName(c.areaId), (getDoc('projects', c.projectId) || {}).name || '', c.notes])); download('Contributions.csv', csv(rows), 'text/csv'); }

/* ---------- fundraising projects ---------- */
const projRow = p => `<a class="row tap" href="${link('project', p.id)}" style="text-decoration:none;color:inherit;display:flex"><div class="av avi">${ic('target', 20)}</div><div class="grow"><b>${esc(p.name)}</b><div style="margin:.3rem 0">${progBar(pct(p.raised || 0, p.target || 1))}</div><div class="tiny mut">${money(p.raised || 0)} of ${money(p.target || 0)}${p.deadline ? ' · by ' + fmtDay(p.deadline) : ''}</div></div><b>${pct(p.raised || 0, p.target || 1)}%</b></a>`;
function projectsView() {
  const L = all('projects').sort(by(p => (p.status === 'closed' ? '1' : '0') + (p.deadline || '9')));
  return `<div class="card"><div class="bar"><span class="sp small mut">Goals the choir is raising money for – everyone can see how far we are.</span>${can.project() ? '<button class="btn sm" onclick="editProject()">' + ic('plus', 16) + 'Project</button>' : ''}</div></div><div class="card">${L.map(projRow).join('') || emptyBox('', 'No fundraising projects yet.')}</div>`;
}
function editProject(id) {
  const p = id ? getDoc('projects', id) : { status: 'open' };
  const bd = sheet(id ? 'Edit project' : 'New fundraising project', `<form id="pjf"><div class="f2">${fld('Name', inp('name', p.name, 'required placeholder="e.g. New choir uniforms"'))}${fld('Target amount', inp('target', p.target, 'type="number" data-num min="0" required'))}${fld('Deadline', inp('deadline', p.deadline, 'type="date"'))}${fld('Status', sel('status', [['open', 'Open'], ['closed', 'Closed']], p.status))}${fld('Concert (if for one)', sel('concertId', [['', '—'], ...all('concerts').map(c => [c.id, c.name])], p.concertId))}${fld('Raised before using the app', inp('raisedStart', p.raisedStart || 0, 'type="number" data-num min="0"'))}</div>${fld('What it is for', txa('description', p.description))}
  <div class="bar end">${id ? '<button type="button" class="btn o" id="pjdel" style="margin-right:auto">Delete</button>' : ''}<button class="btn">Save</button></div></form>`);
  const f = $('#pjf', bd); const del = $('#pjdel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this project? Contributions stay but lose the link.', 'Delete', 1)) { DB.remove('projects', id); go('resources', 'projects'); } };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); const diff = (d.raisedStart || 0) - (p.raisedStart || 0); if (id) DB.update('projects', id, { ...d, ...(diff ? { raised: INC(diff) } : {}) }); else DB.add('projects', { ...d, raised: d.raisedStart || 0 }); closeSheet(); };
}
PAGES.project = ([id]) => {
  const p = getDoc('projects', id); if (!p) return `<div class="card">${emptyBox('', 'Project not found.')}</div>`;
  const C = all('contributions').filter(c => c.projectId === id).sort(by('date', -1));
  const left = Math.max(0, (p.target || 0) - (p.raised || 0)); const days = p.deadline ? daysFrom(p.deadline) : null;
  return backLink('#/resources/projects', 'Fundraising') + `<div class="hero" style="margin-top:.4rem"><div class="bar"><div class="sp"><div class="kick">Fundraising project</div><h1 style="margin:.1rem 0">${esc(p.name)}</h1></div>${can.project() ? `<button class="btn sm" style="background:#fff3" onclick="editProject('${id}')">${ic('edit', 18)}</button>` : ''}</div><p class="small">${esc(p.description || '')}</p><div style="font-size:1.6rem;font-weight:800">${money(p.raised || 0)} <span class="small" style="font-weight:400">of ${money(p.target || 0)}</span></div><div style="margin:.6rem 0"><div class="prog" style="background:#ffffff40;height:.8rem"><i style="width:${Math.min(100, pct(p.raised || 0, p.target || 1))}%;background:#fff"></i></div></div><div class="small">${left ? money(left) + ' still needed' : 'Target reached!'}${days != null ? ` · ${days >= 0 ? days + ' days left' : 'deadline passed'}` : ''}</div></div>
  <div class="bar" style="margin-bottom:1rem"><button class="btn g sm" onclick="shareProject('${id}')">${ic('share', 16)}Share the appeal</button>${can.areaMoney() ? `<button class="btn sm" onclick="editContrib(null,{projectId:'${id}',type:'Donation'})">${ic('plus', 16)}Record a gift</button>` : ''}</div>
  ${can.seeMoney() ? `<div class="card"><h3>Gifts (${C.length})</h3>${C.map(c => `<div class="row tap" onclick="viewContrib('${c.id}')"><div class="grow"><b>${esc(c.name)}</b><div class="tiny mut">${fmtDay(c.date)} · ${esc(c.method || '')}</div></div><b>${money(c.amount)}</b></div>`).join('') || '<p class="small mut">No gifts recorded yet.</p>'}</div>` : ''}`;
};
function shareProject(id) { const p = getDoc('projects', id); shareText(p.name, `🎯 *${p.name}*\n${p.description || ''}\n\nRaised so far: ${money(p.raised || 0)} of ${money(p.target || 0)} (${pct(p.raised || 0, p.target || 1)}%)${p.deadline ? '\nDeadline: ' + fmtDay(p.deadline, 1) : ''}\n\nPlease support the ${SET().choirName}! 🙏`); }

/* ---------- budget & expenses ---------- */
function budgetView() {
  const key = VS.bk || (upcomingConcerts()[0] || {}).id || 'general-' + today().slice(0, 4);
  const opts = [...all('concerts').sort(by('date', -1)).map(c => [c.id, '' + c.name]), ...uniq([today().slice(0, 4), String(+today().slice(0, 4) + 1)]).map(y => ['general-' + y, 'General ' + y])];
  const fin = getDoc('finance', key) || {}; const bud = fin.budget || {};
  const isConcert = !key.startsWith('general-');
  const E = all('expenses').filter(e => isConcert ? e.concertId === key : !e.concertId && yearOf(e.date) === key.slice(8)).sort(by('date', -1));
  const cats = uniq([...SET().expenseCats, ...Object.keys(bud), ...E.map(e => e.category)]);
  const planned = sum(Object.values(bud)), spent = sum(E, 'amount');
  const income = isConcert ? sum(all('tickets').filter(t => t.concertId === key && (t.status === 'sold' || t.status === 'used')), 'price') + sum(all('contributions').filter(c => (getDoc('projects', c.projectId) || {}).concertId === key), 'amount') : 0;
  return `<div class="card"><div class="bar"><select onchange="VS.bk=this.value;render()" style="width:auto;max-width:100%">${opts.map(([v, t]) => `<option value="${v}"${v === key ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><span class="sp"></span>${can.money() ? `<button class="btn g sm" onclick="editBudget('${key}')">${ic('edit', 16)}Budget</button><button class="btn sm" onclick="editExpense(null,'${isConcert ? key : ''}')">${ic('plus', 16)}Expense</button>` : ''}</div></div>
  <div class="grid k" style="margin-bottom:1rem"><div class="kpi c1"><b>${money(planned)}</b><span>Budget</span></div><div class="kpi"><b style="color:var(--bad)">${money(spent)}</b><span>Spent</span></div><div class="kpi c3"><b>${money(planned - spent)}</b><span>Left in budget</span></div>${isConcert ? `<div class="kpi c4"><b>${money(income)}</b><span>Income (tickets + gifts)</span></div>` : ''}</div>
  <div class="card tw"><h3>Budget against spending</h3><table class="t"><tr><th>Category</th><th class="r">Budget</th><th class="r">Spent</th><th class="r">Left</th><th style="width:25%"></th></tr>${cats.map(c => { const b = +bud[c] || 0, s = sum(E.filter(e => e.category === c), 'amount'); if (!b && !s) return ''; return `<tr><td>${esc(c)}</td><td class="r nowrap">${money(b)}</td><td class="r nowrap">${money(s)}</td><td class="r nowrap" style="color:${b - s < 0 ? 'var(--bad)' : ''}">${money(b - s)}</td><td>${progBar(pct(s, b || s || 1))}</td></tr>`; }).join('') || '<tr><td colspan="5" class="mut">No budget or spending yet.</td></tr>'}</table></div>
  <div class="card"><div class="bar"><h3 class="sp">Expenses (${E.length})</h3><button class="btn g sm" onclick="exportExpenses('${key}')">${ic('download', 18)}</button></div>${E.map(e => `<div class="row tap" onclick="${can.money() ? `editExpense('${e.id}')` : ''}"><div class="av avi">${ic('receipt', 20)}</div><div class="grow"><b>${esc(e.payee || e.category)}</b><div class="small mut">${fmtDay(e.date)} · ${esc(e.category || '')} · ${esc(e.method || '')}${e.description ? ' · ' + esc(e.description) : ''}</div></div>${e.receipt ? `<button class="btn g sm" onclick="event.stopPropagation();openFile(getDoc('expenses','${e.id}').receipt)">${ic('clip', 18)}</button>` : ''}<b class="nowrap">${money(e.amount)}</b></div>`).join('') || '<p class="small mut">No expenses recorded.</p>'}</div>`;
}
function editBudget(key) {
  const fin = getDoc('finance', key) || {}; const bud = fin.budget || {};
  const bd = sheet('Budget', `<form id="bf">${uniq([...SET().expenseCats, ...Object.keys(bud)]).map(c => fld(esc(c), `<input type="number" data-num min="0" step="1" name="${esc(c)}" value="${bud[c] || ''}" inputmode="decimal">`)).join('')}<div class="bar end"><button class="btn">Save</button></div></form>`);
  $('#bf', bd).onsubmit = e => { e.preventDefault(); const d = formData($('#bf', bd)); Object.keys(d).forEach(k => { if (!d[k]) delete d[k]; }); if (getDoc('finance', key)) DB.update('finance', key, { budget: d }); else DB.set('finance', key, { budget: d }); closeSheet(); };
}
function editExpense(id, concertId) {
  const e = id ? getDoc('expenses', id) : { date: today(), method: 'Cash', concertId: concertId || '', category: SET().expenseCats[0] };
  const bd = sheet(id ? 'Edit expense' : 'Record an expense', `<form id="xf"><div class="f2">${fld('Paid to', inp('payee', e.payee, 'required'))}${fld('Amount', inp('amount', e.amount, 'type="number" data-num min="0" step="0.01" required inputmode="decimal"'))}${fld('Date', inp('date', e.date, 'type="date"'))}${fld('Category', sel('category', uniq([...SET().expenseCats, e.category].filter(Boolean)), e.category))}${fld('Paid by', sel('method', SET().payMethods, e.method))}${fld('Reference', inp('ref', e.ref))}${fld('For concert', sel('concertId', [['', 'General (no concert)'], ...all('concerts').map(c => [c.id, c.name])], e.concertId))}${fld('Approved by', inp('approvedBy', e.approvedBy))}</div>${fld('What for', inp('description', e.description))}
  ${fld('Receipt photo', `<div class="bar"><span id="xrc" class="small mut">${e.receipt ? '' + esc(e.receipt.name) : 'None'}</span><button type="button" class="btn g sm" id="xrcb">${ic('camera', 16)}Add receipt</button></div>`)}<div class="bar end">${id ? '<button type="button" class="btn o" id="xdel" style="margin-right:auto">Delete</button>' : ''}<button class="btn">Save</button></div></form>`);
  const f = $('#xf', bd); let file = null;
  $('#xrcb', f).onclick = async () => { const [x] = await pickFiles('image/*,.pdf'); if (!x) return; file = x; $('#xrc', f).textContent = '' + x.name; };
  const del = $('#xdel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this expense?', 'Delete', 1)) DB.remove('expenses', id); };
  f.onsubmit = async ev => { ev.preventDefault(); const d = formData(f); if (!(d.amount > 0)) return toast('Type the amount.');
    const eid = id || uid(20);
    if (file) { let up = file; if (/^image\//.test(file.type) && file.size > 400000) { try { const durl = await shrinkImage(file, 1600); up = await (await fetch(durl)).blob(); up.name = file.name.replace(/\.\w+$/, '') + '.jpg'; } catch (x) { } } const m = await UPQ.add(new File([up], up.name || file.name, { type: up.type || file.type }), 'receipts/' + eid, { col: 'expenses', id: eid, field: 'receipt' }); if (m) d.receipt = m; }
    if (id) DB.update('expenses', id, d); else DB.add('expenses', d, eid); closeSheet(); toast('Saved'); };
}
function exportExpenses(key) { const isC = !key.startsWith('general-'); const rows = [['Date', 'Paid to', 'Category', 'Amount', 'Paid by', 'Reference', 'What for', 'Approved by']]; all('expenses').filter(e => isC ? e.concertId === key : !e.concertId && yearOf(e.date) === key.slice(8)).sort(by('date')).forEach(e => rows.push([e.date, e.payee, e.category, e.amount, e.method, e.ref, e.description, e.approvedBy])); download('Expenses.csv', csv(rows), 'text/csv'); }

/* ---------- assets ---------- */
function assetsView() {
  const q = VS.aq || '', fc = VS.afc || '';
  const L = all('assets').filter(a => (!fc || a.category === fc) && match(q, a.name, a.location, a.custodian, a.serial)).sort(by(a => a.category + a.name));
  const val = sum(L, a => (+a.value || 0) * (+a.qty || 1));
  return `<div class="card"><div class="bar">${searchBox('aq', 'Search things…')}<select onchange="VS.afc=this.value;render()" style="width:auto"><option value="">All kinds</option>${SET().assetCats.map(c => `<option${c === fc ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>${can.money() ? '<button class="btn sm" onclick="editAsset()">' + ic('plus', 16) + 'Item</button>' : ''}<button class="btn g sm" onclick="exportAssets()">${ic('download', 18)}</button></div><div class="small mut" style="margin-top:.4rem">${L.length} items · ${sum(L, a => +a.qty || 1)} pieces · value about ${money(val)}</div></div>
  <div class="card">${L.map(a => `<div class="row tap" onclick="${can.money() ? `editAsset('${a.id}')` : ''}">${a.photo ? `<div class="av" style="border-radius:10px"><img src="${esc(a.photo)}"></div>` : `<div class="av avi">${ic('box', 20)}</div>`}<div class="grow"><b>${esc(a.name)}${(+a.qty || 1) > 1 ? ' × ' + a.qty : ''}</b><div class="small mut">${esc(a.category || '')}${a.location ? ' · ' + esc(a.location) : ''}${a.custodian ? ' · ' + esc(a.custodian) : ''}</div></div><span class="chip ${{ Good: 'ok', New: 'ok', Fair: 'warn', Poor: 'bad', Lost: 'bad' }[a.condition] || 'grey'}">${esc(a.condition || '—')}</span></div>`).join('') || emptyBox('', 'Nothing listed yet.')}</div>`;
}
function editAsset(id) {
  const a = id ? getDoc('assets', id) : { qty: 1, condition: 'Good', category: SET().assetCats[0] };
  const bd = sheet(id ? 'Edit item' : 'Add an item', `<form id="asf"><div class="f2">${fld('Name', inp('name', a.name, 'required'))}${fld('Kind', sel('category', SET().assetCats, a.category))}${fld('How many', inp('qty', a.qty, 'type="number" data-num min="0"'))}${fld('Condition', sel('condition', ['New', 'Good', 'Fair', 'Poor', 'Lost'], a.condition))}${fld('Where it is kept', inp('location', a.location))}${fld('Kept by', inp('custodian', a.custodian))}${fld('Value each', inp('value', a.value, 'type="number" data-num min="0"'))}${fld('Bought / received', inp('bought', a.bought, 'type="date"'))}${fld('Serial / mark', inp('serial', a.serial))}</div>${fld('Notes (lent out, repairs…)', txa('notes', a.notes))}
  ${fld('Photo', `<div class="bar"><span id="asph">${a.photo ? `<img src="${esc(a.photo)}" style="height:3rem;border-radius:8px">` : ''}</span><button type="button" class="btn g sm" id="asphb">Choose</button></div>`)}<div class="bar end">${id ? '<button type="button" class="btn o" id="asdel" style="margin-right:auto">Delete</button>' : ''}<button class="btn">Save</button></div></form>`);
  const f = $('#asf', bd); let photo = a.photo || '';
  $('#asphb', f).onclick = async () => { const [x] = await pickFiles('image/*'); if (!x) return; photo = await shrinkImage(x, 480); $('#asph', f).innerHTML = `<img src="${photo}" style="height:3rem;border-radius:8px">`; };
  const del = $('#asdel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this item?', 'Delete', 1)) DB.remove('assets', id); };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); d.photo = photo; if (id) DB.update('assets', id, d); else DB.add('assets', d); closeSheet(); };
}
function exportAssets() { const rows = [['Name', 'Kind', 'How many', 'Condition', 'Where', 'Kept by', 'Value each', 'Bought', 'Serial', 'Notes']]; all('assets').sort(by('name')).forEach(a => rows.push([a.name, a.category, a.qty, a.condition, a.location, a.custodian, a.value, a.bought, a.serial, a.notes])); download('Assets.csv', csv(rows), 'text/csv'); }

/* ---------- sponsors ---------- */
function sponsorsView() {
  const q = VS.spq || ''; const L = all('sponsors').filter(s => match(q, s.name, s.contact)).sort(by('name'));
  const given = id => sum(all('contributions').filter(c => c.sponsorId === id), 'amount');
  return `<div class="card"><div class="bar">${searchBox('spq', 'Search sponsors…')}${can.money() ? '<button class="btn sm" onclick="editSponsor()">' + ic('plus', 16) + 'Sponsor</button>' : ''}<button class="btn g sm" onclick="exportSponsors()">${ic('download', 18)}</button></div></div>
  <div class="card">${L.map(s => { const g = given(s.id); return `<div class="row tap" onclick="viewSponsor('${s.id}')"><div class="av avi">${ic('handshake', 20)}</div><div class="grow"><b>${esc(s.name)}</b><div class="small mut">${esc(s.kind || '')}${s.contact ? ' · ' + esc(s.contact) : ''}</div>${s.pledged ? `<div style="margin-top:.3rem;max-width:14rem">${progBar(pct(g, s.pledged))}</div>` : ''}</div><div class="r"><b>${money(g)}</b>${s.pledged ? `<div class="tiny mut">of ${money(s.pledged)} pledged</div>` : ''}</div></div>`; }).join('') || emptyBox('', 'No sponsors yet.')}</div>`;
}
function editSponsor(id) {
  const s = id ? getDoc('sponsors', id) : { kind: 'Individual' };
  const bd = sheet(id ? 'Edit sponsor' : 'Add a sponsor', `<form id="spf"><div class="f2">${fld('Name', inp('name', s.name, 'required'))}${fld('Kind', sel('kind', ['Individual', 'Company', 'Congregation', 'Organisation', 'Well-wisher'], s.kind))}${fld('Contact person', inp('contact', s.contact))}${fld('Phone', inp('phone', s.phone ? showPhone(s.phone) : '', 'type="tel"'))}${fld('Email', inp('email', s.email, 'type="email"'))}${fld('Amount pledged', inp('pledged', s.pledged, 'type="number" data-num min="0"'))}${fld('Gives', sel('freq', ['Once', 'Monthly', 'Yearly', 'For concerts'], s.freq))}${fld('Thank-you sent', inp('thanked', s.thanked, 'type="date"'))}</div>${fld('Address', inp('address', s.address))}${fld('Notes', txa('notes', s.notes))}
  <div class="bar end">${id ? '<button type="button" class="btn o" id="spdel" style="margin-right:auto">Delete</button>' : ''}<button class="btn">Save</button></div></form>`);
  const f = $('#spf', bd); const del = $('#spdel', f); if (del) del.onclick = async () => { closeSheet(); if (await ask('Delete this sponsor?', 'Delete', 1)) DB.remove('sponsors', id); };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); d.phone = normPhone(d.phone); if (id) DB.update('sponsors', id, d); else DB.add('sponsors', d); closeSheet(); };
}
function viewSponsor(id) {
  const s = getDoc('sponsors', id); const C = all('contributions').filter(c => c.sponsorId === id).sort(by('date', -1));
  const bd = sheet(s.name, `<div class="small mut">${esc(s.kind || '')}${s.contact ? ' · ' + esc(s.contact) : ''}${s.freq ? ' · gives ' + esc(s.freq.toLowerCase()) : ''}</div><div class="bar" style="margin:.6rem 0">${s.phone ? `<a class="btn g sm" href="${telLink(s.phone)}">${ic('phone', 16)}Call</a><a class="btn g sm" target="_blank" rel="noopener" href="${waLink(s.phone, `Dear ${s.contact || s.name}, thank you for supporting the ${SET().choirName}! `)}">${ic('chat', 16)}Thank on WhatsApp</a>` : ''}${s.email ? `<a class="btn g sm" href="mailto:${esc(s.email)}">${ic('mail', 18)}</a>` : ''}${can.money() ? `<button class="btn g sm" onclick="closeSheet();editSponsor('${id}')">${ic('edit', 16)}Edit</button><button class="btn sm" onclick="closeSheet();editContrib(null,{fromKind:'sponsor',sponsorId:'${id}',type:'Donation'})">${ic('plus', 16)}Gift</button>` : ''}</div>
  ${s.notes ? `<p class="small">${esc(s.notes)}</p>` : ''}<h3>Gifts: ${money(sum(C, 'amount'))}${s.pledged ? ' of ' + money(s.pledged) + ' pledged' : ''}</h3>${C.map(c => `<div class="row"><div class="grow">${fmtDay(c.date)} · ${esc(c.type)}</div><b>${money(c.amount)}</b></div>`).join('') || '<p class="small mut">No gifts recorded.</p>'}`);
}
function exportSponsors() { const rows = [['Name', 'Kind', 'Contact', 'Phone', 'Email', 'Pledged', 'Given', 'Gives', 'Notes']]; all('sponsors').sort(by('name')).forEach(s => rows.push([s.name, s.kind, s.contact, showPhone(s.phone), s.email, s.pledged, sum(all('contributions').filter(c => c.sponsorId === s.id), 'amount'), s.freq, s.notes])); download('Sponsors.csv', csv(rows), 'text/csv'); }

/* ===================== Tickets: types & prices, sales, QR tickets, door check, ticket books for sellers ===================== */
const ticketType = t => { const f = getDoc('finance', t.concertId) || {}; return (f.ticketTypes || []).find(x => x.id === t.typeId); };
const T_ST = { issued: ['In a book', 'warn'], sold: ['Sold', 'ok'], used: ['Used at the door', 'grey'], void: ['Cancelled', 'bad'] };
function ticketsHome() {
  const cs = all('concerts').filter(c => c.status !== 'cancelled').sort(by('date', -1));
  return `<div class="card"><div class="bar"><span class="sp small mut">Pick a concert to sell tickets, issue ticket books and check tickets at the door.</span><a class="btn pink sm" href="#/door">${ic('camera', 16)}Door check</a></div></div><div class="grid">${cs.map(c => { const T = all('tickets').filter(t => t.concertId === c.id); const sold = T.filter(t => t.status === 'sold' || t.status === 'used'); return `<a class="card" href="${link('concert', c.id, 'tickets')}" style="text-decoration:none;color:inherit;display:block"><b>${esc(c.name)}</b><div class="small mut">${fmtDay(c.date)}</div><div class="bar small" style="margin-top:.5rem"><span>${sold.length} sold</span><span>${money(sum(sold, 'price'))}</span><span>${T.filter(t => t.status === 'used').length} in</span></div></a>`; }).join('') || `<div class="card">${emptyBox('', 'Plan a concert first.')}</div>`}</div>`;
}
CONCERT_TAB.tickets = c => {
  if (!can.door()) return `<div class="card">${emptyBox('', 'Only leaders handle tickets.')}</div>`;
  const fin = getDoc('finance', c.id) || {}; const types = fin.ticketTypes || [];
  const T = all('tickets').filter(t => t.concertId === c.id); const sold = T.filter(t => t.status === 'sold' || t.status === 'used');
  const view = VS.tview || 'sales';
  let h = `<div class="grid k" style="margin-bottom:1rem"><div class="kpi c1"><b>${sold.length}</b><span>Tickets sold</span></div><div class="kpi c3"><b>${money(sum(sold, 'price'))}</b><span>Money from tickets</span></div><div class="kpi c4"><b>${T.filter(t => t.status === 'issued').length}</b><span>In ticket books</span></div><div class="kpi c2"><b>${T.filter(t => t.status === 'used').length}</b><span>Came in at the door</span></div></div>`;
  h += `<div class="card"><div class="bar"><h3 class="sp" style="margin:0">Ticket types</h3>${can.tickets() ? `<button class="btn g sm" onclick="editTicketTypes('${c.id}')">${ic('edit', 16)}Types &amp; prices</button>` : ''}</div>${types.length ? types.map(tp => { const n = sold.filter(t => t.typeId === tp.id).length; return `<div class="row"><div class="av avi" style="background:${esc(tp.color || '#1f4e9c')};color:#fff">${ic('ticket', 20)}</div><div class="grow"><b>${esc(tp.name)}</b><div class="tiny mut">${money(tp.price)}${tp.qty ? ` · ${tp.qty} available` : ''}</div>${tp.qty ? `<div style="margin-top:.3rem;max-width:16rem">${progBar(pct(n, tp.qty))}</div>` : ''}</div><b>${n} sold</b></div>`; }).join('') : `<p class="small mut">No ticket types yet.${can.tickets() ? ' Add them first (e.g. Adult K50, Child K20, VIP K150).' : ' The treasurer adds them.'}</p>`}</div>`;
  if (!types.length) return h;
  h += `<div class="bar" style="margin-bottom:.8rem"><button class="btn pink" onclick="sellTickets('${c.id}')">${ic('coins', 16)}Sell tickets</button>${can.tickets() ? `<button class="btn g" onclick="issueBook('${c.id}')">${ic('book', 16)}Issue a ticket book</button>` : ''}<a class="btn g" href="${link('door', c.id)}">${ic('camera', 16)}Door check</a></div>
  <div class="seg"><button class="${view === 'sales' ? 'on' : ''}" onclick="VS.tview='sales';render()">Sales</button><button class="${view === 'books' ? 'on' : ''}" onclick="VS.tview='books';render()">Ticket books</button><button class="${view === 'sellers' ? 'on' : ''}" onclick="VS.tview='sellers';render()">By seller &amp; area</button></div>`;
  if (view === 'sales') { const q = VS.tq || ''; const L = T.filter(t => t.status !== 'issued' && match(q, t.buyer, t.code, t.phone, String(t.serial))).sort(by(t => t.soldAt || '', -1));
    h += `<div class="card"><div class="bar">${searchBox('tq', 'Buyer, phone, ticket no…')}<button class="btn g sm" onclick="exportTickets('${c.id}')">${ic('download', 18)}</button></div>${L.slice(0, 200).map(t => { const tp = ticketType(t) || {}; const st = T_ST[t.status]; return `<div class="row tap" onclick="showTicket('${t.id}')"><div class="av avi" style="background:${esc(tp.color || '#1f4e9c')};color:#fff">${t.serial || ''}</div><div class="grow"><b>${esc(t.buyer || 'Ticket')}</b><div class="tiny mut">${esc(tp.name || '')} · ${money(t.price)} · ${esc(t.method || '')} · ${fmtDay((t.soldAt || '').slice(0, 10))}${t.seller ? ' · sold by ' + esc(t.seller) : ''}</div></div><span class="chip ${st[1]}">${st[0]}</span></div>`; }).join('') || emptyBox('', 'No tickets sold yet.')}</div>`; }
  if (view === 'books') { const B = all('ticketBooks').filter(b => b.concertId === c.id).sort(by('from'));
    h += `<div class="card">${B.map(b => { const tk = T.filter(t => t.bookId === b.id); const s2 = tk.filter(t => t.status === 'sold' || t.status === 'used').length; const left = tk.filter(t => t.status === 'issued').length; const tp = (types.find(x => x.id === b.typeId) || {}); const due = s2 * (+tp.price || 0); return `<div class="row tap" onclick="bookPage('${b.id}')"><div class="av avi" style="background:${esc(tp.color || '#1f4e9c')};color:#fff">${ic('book', 20)}</div><div class="grow"><b>Nos. ${b.from}–${b.to} · ${esc(b.seller || '')}</b><div class="tiny mut">${esc(tp.name || '')} · ${esc(areaName(b.areaId))} · given ${fmtDay(b.issued)}</div></div><div class="r small">${s2} sold · ${left} left<br>${b.closed ? '<span class="chip ok">settled</span>' : `<b>${money((+b.cashIn || 0))}</b> of ${money(due)} in`}</div></div>`; }).join('') || emptyBox('', 'No ticket books given out yet.')}</div>`; }
  if (view === 'sellers') { const by2 = {}; sold.forEach(t => { const k = t.seller || '(not recorded)'; by2[k] = by2[k] || { n: 0, m: 0 }; by2[k].n++; by2[k].m += +t.price || 0; });
    const byA = SET().areas.map(a => [a.name, sold.filter(t => t.areaId === a.id)]);
    h += `<div class="grid"><div class="card"><h3>By seller</h3>${Object.entries(by2).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `<div class="row"><div class="grow">${esc(k)}</div><span>${v.n}</span><b style="min-width:6rem;text-align:right">${money(v.m)}</b></div>`).join('') || '<p class="small mut">No sales yet.</p>'}</div><div class="card"><h3>By Apostle Area</h3>${byA.map(([n, L]) => `<div class="row"><div class="grow">${esc(n)}</div><span>${L.length}</span><b style="min-width:6rem;text-align:right">${money(sum(L, 'price'))}</b></div>`).join('')}</div></div>`; }
  return h;
};
function editTicketTypes(cid) {
  const fin = getDoc('finance', cid) || {}; let types = JSON.parse(JSON.stringify(fin.ticketTypes || []));
  if (!types.length) types = [{ id: uid(6), name: 'Adult', price: 50, qty: '', color: '#1f4e9c' }, { id: uid(6), name: 'Child', price: 20, qty: '', color: '#0f7b6c' }];
  const bd = sheet('Ticket types & prices', `<div id="ttl"></div><button class="btn g sm" id="ttadd">${ic('plus', 16)}Another type</button>${fld('Text printed on tickets', `<input id="ttnote" value="${esc(fin.ticketNote || 'Admit one. Please keep this ticket until you leave.')}">`)}<div class="bar end"><button class="btn" id="ttsave">Save</button></div>`);
  const draw = () => { $('#ttl', bd).innerHTML = types.map((t, i) => `<div class="card" style="padding:.7rem"><div class="f2">${fld('Name', `<input data-i="${i}" data-k="name" value="${esc(t.name)}">`)}${fld('Price', `<input type="number" min="0" data-i="${i}" data-k="price" value="${t.price}">`)}${fld('How many (blank = no limit)', `<input type="number" min="0" data-i="${i}" data-k="qty" value="${t.qty || ''}">`)}${fld('Colour', `<input type="color" data-i="${i}" data-k="color" value="${t.color || '#1f4e9c'}" style="padding:.2rem">`)}</div>${all('tickets').some(x => x.typeId === t.id) ? '<span class="tiny mut">Tickets of this type exist – it cannot be removed.</span>' : `<button class="btn o sm" data-rm="${i}">Remove</button>`}</div>`).join('');
    $$('[data-k]', bd).forEach(x => x.oninput = () => { const t = types[+x.dataset.i]; t[x.dataset.k] = x.type === 'number' ? (x.value === '' ? '' : +x.value) : x.value; });
    $$('[data-rm]', bd).forEach(b => b.onclick = () => { types.splice(+b.dataset.rm, 1); draw(); }); };
  draw();
  $('#ttadd', bd).onclick = () => { types.push({ id: uid(6), name: '', price: 0, qty: '', color: '#1f4e9c' }); draw(); };
  $('#ttsave', bd).onclick = () => { if (types.some(t => !t.name)) return toast('Every type needs a name.'); const patch = { ticketTypes: types, ticketNote: $('#ttnote', bd).value }; if (getDoc('finance', cid)) DB.update('finance', cid, patch); else DB.set('finance', cid, patch); closeSheet(); };
}
const nextSerial = cid => Math.max(0, ...all('tickets').filter(t => t.concertId === cid).map(t => +t.serial || 0)) + 1;
const ticketCode = () => uid(10);
function sellTickets(cid) {
  const fin = getDoc('finance', cid) || {}; const types = fin.ticketTypes || [];
  const bd = sheet('Sell tickets', `<form id="stf"><div class="f2">${fld('Ticket type', sel('typeId', types.map(t => [t.id, `${t.name} – ${money(t.price)}`])))}${fld('How many', inp('qty', 1, 'type="number" data-num min="1" max="50"'))}${fld('Buyer name', inp('buyer', '', 'placeholder="Optional"'))}${fld('Buyer phone (to send the ticket)', inp('phone', '', 'type="tel" placeholder="Optional"'))}${fld('Paid by', sel('method', SET().payMethods, 'Cash'))}${fld('Reference', inp('ref', ''))}${fld('Sold by', inp('seller', ME().name))}${fld('Apostle Area', sel('areaId', areaOpts('—'), myArea()))}</div>
  <p class="small" id="sttot"></p><div class="bar end"><button class="btn pink">Sell </button></div></form>`);
  const f = $('#stf', bd); const tot = () => { const d = formData(f); const t = types.find(x => x.id === d.typeId) || {}; $('#sttot', f).innerHTML = `Total: <b>${money((+t.price || 0) * (d.qty || 1))}</b>`; }; f.oninput = tot; tot();
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); const tp = types.find(x => x.id === d.typeId); const n = Math.max(1, Math.min(50, d.qty || 1));
    if (tp.qty) { const s2 = all('tickets').filter(t => t.typeId === tp.id && t.status !== 'void').length; if (s2 + n > tp.qty && !confirm(`Only ${Math.max(0, tp.qty - s2)} ${tp.name} tickets are left. Sell anyway?`)) return; }
    let ser = nextSerial(cid); const ids = [];
    for (let i = 0; i < n; i++) ids.push(DB.add('tickets', { concertId: cid, typeId: tp.id, serial: ser++, code: ticketCode(), status: 'sold', buyer: d.buyer, phone: normPhone(d.phone), price: +tp.price || 0, method: d.method, ref: d.ref, seller: d.seller, areaId: d.areaId, soldAt: nowISO(), soldBy: ME().id }));
    closeSheet(); toast(plural(n, 'ticket') + ' sold'); showTickets(ids);
  };
}
function qrCanvas(text, px = 8) { const q = QRGEN(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); const c = document.createElement('canvas'); const m = 2; c.width = c.height = (n + m * 2) * px; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + m) * px, (r + m) * px, px, px); return c; }
const qrText = t => 'NACMMA:' + t.code;
function ticketImage(t) {
  const c = getDoc('concerts', t.concertId) || {}; const tp = ticketType(t) || {}; const fin = getDoc('finance', t.concertId) || {};
  const W = 1000, H = 440, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#0d1b33'); grd.addColorStop(.6, '#16305d'); grd.addColorStop(1, '#1f4e9c'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(640, 30, 330, 380, 24) : g.rect(640, 30, 330, 380); g.fill();
  g.drawImage(qrCanvas(qrText(t), 7), 660, 50, 290, 290);
  g.fillStyle = '#1d1530'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('No. ' + (t.serial || ''), 805, 372); g.font = '18px monospace'; g.fillText(t.code, 805, 398);
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '22px sans-serif'; g.fillText(SET().choirName + ' · ' + SET().regionName, 40, 64);
  g.font = 'bold 44px sans-serif'; wrapText(g, c.name || 'Concert', 40, 128, 570, 50);
  g.font = '26px sans-serif'; g.fillText('' + fmtDay(c.date, 1) + (c.time ? '  ' + fmtTime(c.time) : ''), 40, 262); g.fillText('' + (c.venue || ''), 40, 302);
  g.font = 'bold 34px sans-serif'; g.fillStyle = tp.color ? '#fff' : '#fff'; g.fillText(`${tp.name || 'Ticket'} · ${money(t.price)}`, 40, 360);
  g.font = '18px sans-serif'; g.globalAlpha = .85; g.fillText((fin.ticketNote || 'Admit one.') + (t.buyer ? '  ·  ' + t.buyer : ''), 40, 400); g.globalAlpha = 1;
  return cv;
}
function wrapText(g, text, x, y, maxW, lh) { const words = String(text).split(' '); let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); line = w; y += lh; } else line = t; } g.fillText(line, x, y); }
function showTicket(id) { showTickets([id]); }
function showTickets(ids) {
  const L = ids.map(id => getDoc('tickets', id)).filter(Boolean); if (!L.length) return;
  const bd = sheet(L.length > 1 ? plural(L.length, 'ticket') : 'Ticket no. ' + L[0].serial, `<div id="tkl" style="display:grid;gap:.8rem"></div><div class="bar" style="margin-top:.8rem"><button class="btn pink" id="tksh">${ic('share', 16)}Send ${L.length > 1 ? 'tickets' : 'ticket'}</button><button class="btn g" id="tkdl">${ic('download', 16)}Save picture${L.length > 1 ? 's' : ''}</button>${L.length === 1 && can.tickets() && L[0].status !== 'void' ? `<button class="btn o" id="tkvoid">Cancel ticket</button>` : ''}${L.length === 1 && L[0].status === 'used' && can.door() ? `<button class="btn o" id="tkun">Undo door check</button>` : ''}</div>`);
  const imgs = L.map(t => { const cv = ticketImage(t); const st = T_ST[t.status]; const d = document.createElement('div'); d.innerHTML = `<img src="${cv.toDataURL('image/png')}" style="width:100%;border-radius:14px"><div class="tiny mut c">${st[0]}${t.usedAt ? ' · ' + new Date(t.usedAt).toLocaleString() : ''}</div>`; $('#tkl', bd).appendChild(d); return cv; });
  const blobs = () => Promise.all(imgs.map(cv => new Promise(r => cv.toBlob(r, 'image/png'))));
  $('#tkdl', bd).onclick = async () => { const B = await blobs(); B.forEach((b, i) => download(`ticket-${L[i].serial}.png`, b, 'image/png')); };
  $('#tksh', bd).onclick = async () => { const B = await blobs(); const files = B.map((b, i) => new File([b], `ticket-${L[i].serial}.png`, { type: 'image/png' })); const c = getDoc('concerts', L[0].concertId) || {}; const text = `🎟️ Your ticket${L.length > 1 ? 's' : ''} for *${c.name}* – ${fmtDay(c.date, 1)}${c.time ? ' ' + fmtTime(c.time) : ''}, ${c.venue || ''}. Show the QR code at the door.`;
    if (await shareFiles(files, text)) return;
    B.forEach((b, i) => download(`ticket-${L[i].serial}.png`, b, 'image/png')); if (L[0].phone) openLink(waLink(L[0].phone, text + ' (picture saved – attach it)')); else toast('Pictures saved – attach them in WhatsApp'); };
  const v = $('#tkvoid', bd); if (v) v.onclick = async () => { closeSheet(); if (await ask('Cancel this ticket? It will not open the door any more.', 'Cancel ticket', 1)) DB.update('tickets', L[0].id, { status: 'void', voidAt: nowISO(), voidBy: ME().id }); };
  const u = $('#tkun', bd); if (u) u.onclick = () => { DB.update('tickets', L[0].id, { status: L[0].bookId && !L[0].soldAt ? 'issued' : 'sold', usedAt: DEL, usedBy: DEL }); closeSheet(); toast('Door check undone'); };
}
function exportTickets(cid) { const rows = [['No.', 'Code', 'Type', 'Price', 'Status', 'Buyer', 'Phone', 'Paid by', 'Reference', 'Sold by', 'Apostle Area', 'Sold at', 'Used at']]; all('tickets').filter(t => t.concertId === cid).sort(by('serial')).forEach(t => rows.push([t.serial, t.code, (ticketType(t) || {}).name, t.price, (T_ST[t.status] || [])[0], t.buyer, showPhone(t.phone), t.method, t.ref, t.seller, areaName(t.areaId), t.soldAt, t.usedAt])); download('Tickets.csv', csv(rows), 'text/csv'); }

/* ---------- ticket books (numbered paper tickets with QR codes for sellers) ---------- */
function issueBook(cid) {
  const fin = getDoc('finance', cid) || {}; const types = fin.ticketTypes || [];
  const bd = sheet('Issue a ticket book', `<form id="ibf"><div class="f2">${fld('Ticket type', sel('typeId', types.map(t => [t.id, `${t.name} – ${money(t.price)}`])))}${fld('Number of tickets', inp('count', 20, 'type="number" data-num min="1" max="200"'))}${fld('Seller name', inp('seller', '', 'required list="dl-sell"') + `<datalist id="dl-sell">${activeSingers().map(s => `<option value="${esc(s.name)}">`).join('')}${all('leaders').map(l => `<option value="${esc(l.name)}">`).join('')}</datalist>`)}${fld('Seller phone', inp('phone', '', 'type="tel"'))}${fld('Apostle Area', sel('areaId', areaOpts('—'), myArea()))}${fld('Date given', inp('issued', today(), 'type="date"'))}</div><p class="small mut">Numbers start at ${nextSerial(cid)}. You can print the tickets with QR codes straight away.</p><div class="bar end"><button class="btn">Issue</button></div></form>`);
  $('#ibf', bd).onsubmit = e => { e.preventDefault(); const d = formData($('#ibf', bd)); const tp = types.find(x => x.id === d.typeId); const from = nextSerial(cid); const to = from + d.count - 1;
    const bid = DB.add('ticketBooks', { concertId: cid, typeId: d.typeId, from, to, seller: d.seller, phone: normPhone(d.phone), areaId: d.areaId, issued: d.issued, cashIn: 0, closed: false });
    for (let s = from; s <= to; s++) DB.add('tickets', { concertId: cid, typeId: tp.id, serial: s, code: ticketCode(), status: 'issued', bookId: bid, price: +tp.price || 0, seller: d.seller, areaId: d.areaId });
    closeSheet(); toast(`Book ${from}–${to} issued`); bookPage(bid); };
}
function bookPage(bid) {
  const b = getDoc('ticketBooks', bid); const tk = all('tickets').filter(t => t.bookId === bid).sort(by('serial')); const fin = getDoc('finance', b.concertId) || {}; const tp = (fin.ticketTypes || []).find(x => x.id === b.typeId) || {};
  const s2 = tk.filter(t => t.status === 'sold' || t.status === 'used'); const due = sum(s2, 'price');
  const bd = sheet(`Ticket book ${b.from}–${b.to}`, `<div class="small mut">${esc(b.seller)}${b.phone ? ' · ' + esc(showPhone(b.phone)) : ''} · ${esc(areaName(b.areaId))} · ${esc(tp.name || '')} ${money(tp.price)}</div>
  <div class="grid k" style="margin:.7rem 0"><div class="kpi c3"><b>${s2.length}</b><span>Sold</span></div><div class="kpi c4"><b>${tk.filter(t => t.status === 'issued').length}</b><span>Not sold yet</span></div><div class="kpi c1"><b>${money(due)}</b><span>Money due</span></div><div class="kpi c2"><b>${money(b.cashIn || 0)}</b><span>Handed in</span></div></div>
  <div class="bar"><button class="btn g sm" onclick="printBook('${bid}')">${ic('print', 16)}Print the tickets</button>${can.areaMoney(b) ? `<button class="btn sm" onclick="settleBook('${bid}')">${ic('coins', 16)}Record sales &amp; money</button>` : ''}</div>
  <h3>Tickets</h3><div class="bar">${tk.map(t => `<span class="chip ${T_ST[t.status][1]}" title="${T_ST[t.status][0]}" style="cursor:pointer" onclick="showTicket('${t.id}')">${t.serial}</span>`).join('')}</div><p class="tiny mut">Orange = still with the seller · green = sold · grey = came in · red = cancelled</p>`);
}
function settleBook(bid) {
  const b = getDoc('ticketBooks', bid); const tk = all('tickets').filter(t => t.bookId === bid).sort(by('serial'));
  const bd = sheet('Record sales', `<form id="sbf"><p class="small">Untick the numbers that came back <b>unsold</b>. Ticked = sold.</p><div class="bar" style="margin-bottom:.8rem">${tk.map(t => `<label class="chip ${t.status === 'used' ? 'grey' : ''}" style="padding:.35rem .6rem"><input type="checkbox" data-t="${t.id}" ${t.status !== 'issued' ? 'checked' : ''} ${t.status === 'used' || t.status === 'void' ? 'disabled' : ''}> ${t.serial}</label>`).join('')}</div>
  <div class="f2">${fld('Money handed in (total so far)', inp('cashIn', b.cashIn || '', 'type="number" data-num min="0"'))}${fld('Paid by', sel('method', SET().payMethods, b.method || 'Cash'))}</div><label class="bar small" style="margin-bottom:.8rem"><input type="checkbox" name="closed" ${b.closed ? 'checked' : ''}> Book settled (all money in, unsold tickets returned)</label><div class="bar end"><button class="btn">Save</button></div></form>`);
  $('#sbf', bd).onsubmit = e => { e.preventDefault(); const d = formData($('#sbf', bd)); $$('[data-t]', bd).forEach(i => { if (i.disabled) return; const t = getDoc('tickets', i.dataset.t); if (i.checked && t.status === 'issued') DB.update('tickets', t.id, { status: 'sold', soldAt: nowISO(), soldBy: ME().id, method: d.method }); if (!i.checked && t.status === 'sold') DB.update('tickets', t.id, { status: 'issued', soldAt: DEL }); });
    DB.update('ticketBooks', bid, { cashIn: d.cashIn || 0, method: d.method, closed: !!d.closed }); closeSheet(); toast('Saved'); };
}
function printBook(bid) {
  const b = getDoc('ticketBooks', bid); const tk = all('tickets').filter(t => t.bookId === bid).sort(by('serial')); const c = getDoc('concerts', b.concertId) || {}; const fin = getDoc('finance', b.concertId) || {}; const tp = (fin.ticketTypes || []).find(x => x.id === b.typeId) || {};
  const cells = tk.map(t => `<div class="t"><div class="stub"><b>No. ${t.serial}</b><br>${esc(tp.name || '')}<br>${money(t.price)}<br><br>Name: ________<br><br>Phone: ________</div><div class="main"><div class="h">${esc(SET().choirName)}</div><div class="n">${esc(c.name || '')}</div><div class="d">${fmtDay(c.date, 1)}${c.time ? ' · ' + fmtTime(c.time) : ''}<br>${esc(c.venue || '')}</div><div class="p">${esc(tp.name || '')} · ${money(t.price)}</div><div class="s">No. ${t.serial} · ${t.code}</div></div><img src="${qrCanvas(qrText(t), 5).toDataURL()}"></div>`).join('');
  printDoc(`Tickets ${b.from}-${b.to}`, `@page{size:A4;margin:8mm}body{margin:0;font-family:sans-serif}.g{display:grid;grid-template-columns:1fr;gap:3mm}.t{display:flex;border:1px dashed #888;height:52mm;break-inside:avoid;border-radius:3mm;overflow:hidden}.stub{width:38mm;border-right:2px dashed #888;padding:3mm;font-size:9pt}.main{flex:1;padding:3mm 4mm;background:linear-gradient(120deg,${esc(tp.color || '#1f4e9c')}22,#fff)}.h{font-size:9pt;color:#555}.n{font-size:15pt;font-weight:bold;margin:1mm 0}.d{font-size:10pt}.p{font-size:13pt;font-weight:bold;margin-top:2mm}.s{font-size:8pt;color:#666;font-family:monospace;margin-top:1mm}img{height:44mm;margin:4mm}`, `<div class="g">${cells}</div>`);
}

/* ---------- door check: scan the QR codes (works offline once the tickets are on the phone) ---------- */
const DOOR = { stream: null, raf: 0, last: '', lastT: 0, det: null };
PAGES.door = ([cid]) => {
  if (!can.door()) return `<div class="card">${emptyBox('', 'Only leaders check tickets.')}</div>`;
  const cs = all('concerts').filter(c => c.status !== 'cancelled').sort(by(c => Math.abs(daysFrom(c.date) || 999)));
  cid = cid || VS.doorC || (cs[0] || {}).id; VS.doorC = cid; const c = getDoc('concerts', cid);
  const T = all('tickets').filter(t => t.concertId === cid); const inn = T.filter(t => t.status === 'used').length; const valid = T.filter(t => t.status !== 'void').length;
  return backLink('#/resources/tickets', 'Tickets') + `<div class="card" style="margin-top:.5rem"><div class="bar"><select onchange="go('door',this.value)" style="flex:1">${cs.map(x => `<option value="${x.id}"${x.id === cid ? ' selected' : ''}>${esc(x.name)} – ${fmtDay(x.date)}</option>`).join('')}</select><span class="chip ok" id="doorcnt" style="font-size:.9rem">${inn} / ${valid} in</span></div></div>
  ${c ? `<div class="card"><div id="doorres" style="min-height:5.5rem;border-radius:14px;display:flex;align-items:center;justify-content:center;text-align:center;padding:.7rem;background:var(--bg)"><span class="mut">Point the camera at a ticket QR code</span></div>
  <div style="position:relative;margin-top:.7rem;border-radius:14px;overflow:hidden;background:#000;aspect-ratio:4/3;max-height:60vh"><video id="doorv" playsinline muted style="width:100%;height:100%;object-fit:cover"></video><div style="position:absolute;inset:18%;border:3px solid #fff8;border-radius:16px"></div></div>
  <div class="bar" style="margin-top:.7rem"><button class="btn" id="doorcam" onclick="doorToggle()">${ic('camera', 16)}Start camera</button><div class="search"><input id="doorcode" placeholder="…or type the code or ticket no." onkeydown="if(event.key==='Enter')doorCheck(this.value)"></div><button class="btn g" onclick="doorCheck($('#doorcode').value)">Check</button></div>
  <p class="tiny mut">${navigator.onLine ? '' : 'Offline – checks are saved on this phone and sync later. '}Each ticket opens the door once.</p></div>` : ''}`;
};
AFTER.push(r => { if (r.page !== 'door') doorStop(); });
async function doorToggle() {
  if (DOOR.stream) { doorStop(); return; }
  try { DOOR.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); } catch (e) { toast('The camera is not allowed. Type the codes instead.'); return; }
  const v = $('#doorv'); v.srcObject = DOOR.stream; await v.play().catch(() => { }); $('#doorcam').textContent = 'Stop camera';
  if ('BarcodeDetector' in window) { try { DOOR.det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { DOOR.det = null; } }
  const cv = document.createElement('canvas'); const g = cv.getContext('2d', { willReadFrequently: true }); let lastScan = 0;
  const loop = async now => {
    if (!DOOR.stream || !$('#doorv')) return; DOOR.raf = requestAnimationFrame(loop);
    if (now - lastScan < 220 || v.readyState < 2) return; lastScan = now;
    let txt = null;
    try {
      if (DOOR.det) { const r = await DOOR.det.detect(v); if (r[0]) txt = r[0].rawValue; }
      else if (window.JSQR) { const w = 480, h = Math.round(w * v.videoHeight / v.videoWidth); cv.width = w; cv.height = h; g.drawImage(v, 0, 0, w, h); const im = g.getImageData(0, 0, w, h); const q = JSQR(im.data, w, h, { inversionAttempts: 'dontInvert' }); if (q) txt = q.data; }
    } catch (e) { }
    if (txt && !(txt === DOOR.last && now - DOOR.lastT < 3500)) { DOOR.last = txt; DOOR.lastT = now; doorCheck(txt); }
  };
  DOOR.raf = requestAnimationFrame(loop);
}
function doorStop() { cancelAnimationFrame(DOOR.raf); if (DOOR.stream) { DOOR.stream.getTracks().forEach(t => t.stop()); DOOR.stream = null; } const b = $('#doorcam'); if (b) b.textContent = 'Start camera'; }
function doorBeep(ok) { try { const c = audioCtx(); if (ok) { synthNote(c, 84, c.currentTime, .12, .3, 'sine'); synthNote(c, 88, c.currentTime + .13, .18, .3, 'sine'); } else { synthNote(c, 50, c.currentTime, .5, .35, 'square'); } if (navigator.vibrate) navigator.vibrate(ok ? 80 : [200, 80, 200]); } catch (e) { } }
function doorCheck(raw) {
  raw = String(raw || '').trim(); if (!raw) return; const cid = VS.doorC; const code = raw.replace(/^NACMMA:/, '');
  const t = all('tickets').find(x => x.code === code) || (/^\d+$/.test(code) ? all('tickets').find(x => x.concertId === cid && String(x.serial) === code) : null);
  const box = $('#doorres'); const show = (bg, html) => { if (box) { box.style.background = bg; box.style.color = '#fff'; box.innerHTML = html; } };
  if (!t) { doorBeep(false); show('var(--bad)', `<div><div>${ic('x', 36)}</div><b>Not a ticket of this app</b><div class="small">${esc(code.slice(0, 30))}</div></div>`); return; }
  const tp = ticketType(t) || {};
  if (t.concertId !== cid) { doorBeep(false); show('var(--bad)', `<div><div>${ic('x', 36)}</div><b>Ticket for another concert</b><div class="small">${esc((getDoc('concerts', t.concertId) || {}).name || '')}</div></div>`); return; }
  if (t.status === 'void') { doorBeep(false); show('var(--bad)', `<div><div>${ic('x', 36)}</div><b>This ticket was cancelled</b><div class="small">No. ${t.serial}</div></div>`); return; }
  if (t.status === 'used') { doorBeep(false); show('var(--warn)', `<div><div>${ic('alert', 36)}</div><b>Already used</b><div class="small">No. ${t.serial} · came in ${t.usedAt ? new Date(t.usedAt).toLocaleTimeString() : ''}</div></div>`); return; }
  const fromBook = t.status === 'issued';
  DB.update('tickets', t.id, { status: 'used', usedAt: nowISO(), usedBy: ME().id, ...(fromBook ? { soldAt: nowISO(), soldAtDoor: true } : {}) });
  doorBeep(true); show('var(--ok)', `<div><div>${ic('check', 40)}</div><b style="font-size:1.3rem">Welcome!</b><div>${esc(tp.name || '')} · No. ${t.serial}${t.buyer ? ' · ' + esc(t.buyer) : ''}</div>${fromBook ? `<div class="small">From ${esc(t.seller || 'a ticket book')}'s book – marked as sold</div>` : ''}</div>`);
  const ci = $('#doorcode'); if (ci) ci.value = '';
  setTimeout(() => { const T = all('tickets').filter(x => x.concertId === cid); const el = $('#doorcnt'); if (el) el.textContent = `${T.filter(x => x.status === 'used').length} / ${T.filter(x => x.status !== 'void').length} in`; }, 50);
}

/* ===================== Settings: general, Apostle Areas, people & roles, lists, data; and My profile ===================== */
const STABS = [{ id: 'general', name: 'General', ico: '', show: () => isAdmin() }, { id: 'areas', name: 'Apostle Areas', ico: '', show: () => isAdmin() }, { id: 'people', name: 'People & approvals', ico: '', show: () => isLeader() }, { id: 'access', name: 'Access controls', ico: '', show: () => isAdmin() }, { id: 'lists', name: 'Lists', ico: '', show: () => isAdmin() }, { id: 'data', name: 'Data & backup', ico: '', show: () => isAdmin() }, { id: 'about', name: 'About', ico: '' }];
PAGES.settings = ([tab]) => {
  const vis = STABS.filter(t => !t.show || t.show());
  if (!tab || !vis.find(t => t.id === tab)) {
    const pend = all('accounts').filter(x => x.status === 'pending' && can.approve(x)).length;
    const S2 = { general: ['settings', 'blue', 'Region, choir name, money sign, attendance level'], areas: ['map', 'purple', SET().areas.map(a => a.name).join(' · ')], people: ['choir', 'teal', pend ? pend + ' waiting for approval' : 'Accounts, roles, PIN resets'], access: ['shield', 'pink', 'Who may see and change each part of the app'], lists: ['list', 'slate', 'Kinds of contribution, expense categories, payment methods'], data: ['save', 'green', ST.mode === 'fire' ? 'Online database connected · backups' : 'Test mode · backups · sample data'], about: ['info', 'orange', 'Version ' + MMA_VERSION] };
    return pageHead('Settings', '') + menuRows(vis.map(t => ({ href: link('settings', t.id), icon: S2[t.id][0], color: S2[t.id][1], title: t.name, sub: S2[t.id][2] })));
  }
  const t = vis.find(x => x.id === tab);
  return backLink('#/settings', 'Settings') + `<h1 style="margin:.2rem 0 .8rem">${t.name}</h1>` + ({ general: setGeneral, areas: setAreas, people: setPeople, access: setAccess, lists: setLists, data: setData, about: setAbout }[tab])();
};
const saveSettings = patch => { if (getDoc('settings', 'app')) DB.update('settings', 'app', patch); else DB.set('settings', 'app', { ...SET_DEF, ...patch }); toast('Saved'); };
function setGeneral() {
  const s = SET();
  setTimeout(() => { const f = $('#sgf'); if (f) f.onsubmit = e => { e.preventDefault(); saveSettings(formData(f)); }; });
  return `<form id="sgf" class="card"><div class="f2">${fld('Region', inp('regionName', s.regionName))}${fld('Choir name', inp('choirName', s.choirName))}${fld('Money sign', inp('currency', s.currency, 'placeholder="K"'))}${fld('Pass mark for level tests (%)', inp('levelPass', s.levelPass || 70, 'type="number" min="30" max="100"'))}${fld('Good attendance from (%)', inp('minAttend', s.minAttend, 'type="number" data-num min="0" max="100"'))}${fld('Remind about rehearsals (days before)', inp('remindDays', s.remindDays, 'type="number" data-num min="0" max="7"'))}${fld('Biggest file kept in the app (MB) – bigger ones go in as links', inp('maxUploadMB', s.maxUploadMB, 'type="number" data-num min="1" max="10"'))}</div><h3>Checking in by phone</h3><div class="f2">${fld('Distance allowed from the venue (metres)', inp('checkinRadius', s.checkinRadius, 'type="number" data-num min="30" max="3000"'))}${fld('Opens (minutes before the start)', inp('checkinBefore', s.checkinBefore, 'type="number" data-num min="0" max="240"'))}${fld('Closes (minutes after the start)', inp('checkinAfter', s.checkinAfter, 'type="number" data-num min="5" max="480"'))}</div><p class="tiny mut">Singers who check in after the start are marked late. New times apply to rehearsals saved after the change.</p><div class="bar end"><button class="btn">Save</button></div></form>`;
}
function setLists() {
  const s = SET(); const L = [['contribTypes', 'Kinds of contribution'], ['expenseCats', 'Expense categories'], ['assetCats', 'Kinds of assets'], ['payMethods', 'Ways to pay'], ['songStatus', 'Song status steps']];
  setTimeout(() => { const f = $('#slf'); if (f) f.onsubmit = e => { e.preventDefault(); const p = {}; L.forEach(([k]) => p[k] = f.querySelector(`[name=${k}]`).value.split('\n').map(x => x.trim()).filter(Boolean)); saveSettings(p); }; });
  return `<form id="slf" class="card"><p class="small mut" style="margin-top:0">One item per line.</p><div class="f2">${L.map(([k, t]) => fld(t, txa(k, (s[k] || []).join('\n'), 'style="min-height:9rem"'))).join('')}</div><div class="bar end"><button class="btn">Save</button></div></form>`;
}

/* ---------- access controls: role × part of the app (admins only) ---------- */
function setAccess() {
  const RN = { regional: 'Regional leader', treasurer: 'Treasurer', area: 'Apostle Area leader', singer: 'Singer' };
  setTimeout(() => { const f = $('#accf'); if (!f) return;
    f.onsubmit = e => { e.preventDefault(); const o = {}; ACC_ROLES.forEach(r => { o[r] = {}; FEATS.forEach(([k]) => { o[r][k] = +f.querySelector(`[name="${r}.${k}"]`).value; }); }); if (getDoc('settings', 'access')) DB.set('settings', 'access', o, false); else DB.set('settings', 'access', o); toast('Access saved – it applies at once'); };
    $('#accdef').onclick = async () => { if (!await ask('Put every level back to the usual setting?', 'Reset')) return; const o = {}; ACC_ROLES.forEach((r, i) => { o[r] = {}; FEATS.forEach(([k]) => o[r][k] = ACC_DEF[k][i]); }); DB.set('settings', 'access', o, false); toast('Back to the usual levels'); render(); }; });
  const extras = all('accounts').filter(a => a.extra && Object.values(a.extra).some(v => +v > 0));
  const show = VS.accRole || (innerWidth < 700 ? 'regional' : 'all'); const hid = r => show !== 'all' && show !== r ? ' style="display:none"' : '';
  return `<div class="card small"><p style="margin-top:0">Choose what each role may do in each part of the app: <b>No access</b>, <b>View</b> or <b>Change</b>. Regional admins can always do everything. Apostle Area leaders only change things in their own area.</p><p class="mut" style="margin-bottom:0">To give one person more, open them in <a href="#/settings/people">People &amp; approvals</a> → Extra rights.</p></div>
  <div class="seg">${[['all', 'All roles'], ...ACC_ROLES.map(r => [r, RN[r]])].map(([k, t]) => `<button type="button" class="${show === k ? 'on' : ''}" data-ar="${k}" onclick="accShow('${k}')">${t}</button>`).join('')}</div><form id="accf"><div class="card" style="overflow-x:auto"><table class="t acc"><thead><tr><th>Part of the app</th>${ACC_ROLES.map(r => `<th${hid(r)}>${RN[r]}</th>`).join('')}</tr></thead><tbody>${FEATS.map(([k, nm]) => `<tr><td><b class="small">${esc(nm)}</b></td>${ACC_ROLES.map(r => `<td${hid(r)}>${sel(r + '.' + k, LVL.map((t, i) => [i, t]), roleLvl(r, k), 'style="min-width:7.5rem"')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="bar end"><button type="button" class="btn o" id="accdef">Usual levels</button><button class="btn">Save</button></div></form>
  ${extras.length ? `<div class="card"><h3>People with extra rights</h3>${extras.map(a => `<div class="row tap" onclick="personSheet('${a.id}')"><div class="grow"><b>${esc(a.name || a.id)}</b><div class="tiny mut">${ROLES[a.role] || a.role} · ${Object.entries(a.extra).filter(([, v]) => +v > 0).map(([k, v]) => esc((FEATS.find(x => x[0] === k) || [k, k])[1]) + ': ' + LVL[v]).join(' · ')}</div></div></div>`).join('')}</div>` : ''}
  <p class="tiny mut">The online database checks the same levels, so nobody can get round them.</p>`;
}
// show one role (phones) or all roles, without losing choices not saved yet
function accShow(k) { VS.accRole = k; $$('[data-ar]').forEach(b => b.classList.toggle('on', b.dataset.ar === k)); const cols = ['', ...ACC_ROLES]; $$('table.acc tr').forEach(tr => [...tr.children].forEach((c, i) => { if (i) c.style.display = k === 'all' || cols[i] === k ? '' : 'none'; })); }
function extraRights(id) {
  const a = getDoc('accounts', id); const ex = a.extra || {};
  const bd = sheet('Extra rights – ' + (a.name || a.id), `<p class="small" style="margin-top:0">On top of what a ${esc(ROLES[a.role] || a.role)} may do. “Same as the role” gives nothing extra.</p><form id="exf">${FEATS.map(([k, nm]) => fld(esc(nm) + ` <span class="tiny mut">(role: ${LVL[roleLvl(a.role, k)]})</span>`, sel(k, [[0, 'Same as the role'], [1, 'View'], [2, 'Change']], ex[k] || 0))).join('')}<div class="bar end"><button type="button" class="btn o" onclick="closeSheet()">Cancel</button><button class="btn">Save</button></div></form>`);
  $('#exf', bd).onsubmit = e => { e.preventDefault(); const d = formData($('#exf', bd)); const o = {}; Object.entries(d).forEach(([k, v]) => { if (+v > 0) o[k] = +v; }); DB.update('accounts', id, { extra: o }); closeSheet(); toast('Extra rights saved'); };
}

/* ---------- people & approvals ---------- */
function setPeople() {
  const q = VS.pq || ''; const fr = VS.pr || '';
  const A = all('accounts').filter(a => isRegional() || a.areaId === myArea() || a.id === ME().id);
  const pend = A.filter(a => a.status === 'pending'); const rest = A.filter(a => a.status !== 'pending' && match(q, a.name, a.phone) && (!fr || a.role === fr)).sort(by('name'));
  const row = a => `<div class="row"><div class="av avi">${ic({ admin: 'shield', regional: 'star', treasurer: 'wallet', area: 'map', singer: 'mic' }[a.role] || 'user', 20)}</div><div class="grow"><b>${esc(a.name || a.id)}</b><div class="small mut">${esc(showPhone(a.phone || a.id))} · ${esc(areaName(a.areaId))}${a.status === 'pending' && a.reqRole && a.reqRole !== 'singer' ? ' · asks to be ' + ROLES[a.reqRole] : ''}</div><div class="tiny">${a.status === 'approved' ? `<span class="chip">${ROLES[a.role] || a.role}</span>` : a.status === 'blocked' ? '<span class="chip bad">switched off</span>' : '<span class="chip warn">waiting</span>'} ${a.singerId ? `<a class="chip ok" href="${link('singer', a.singerId)}">singer profile</a>` : ''} ${a.resetOpen ? '<span class="chip warn">PIN reset allowed</span>' : ''}</div></div>${can.approve(a) || isAdmin() ? `<button class="btn ${a.status === 'pending' ? '' : 'g'} sm" onclick="personSheet('${a.id}')">${a.status === 'pending' ? 'Approve…' : ic('more', 18)}</button>` : ''}</div>`;
  return `${pend.length ? `<div class="card"><h3>Waiting for approval (${pend.length})</h3>${pend.map(row).join('')}</div>` : ''}
  <div class="card"><div class="bar">${searchBox('pq', 'Search people…')}<select onchange="VS.pr=this.value;render()" style="width:auto"><option value="">All roles</option>${Object.entries(ROLES).map(([k, v]) => `<option value="${k}"${k === fr ? ' selected' : ''}>${v}</option>`).join('')}</select></div><div class="small mut" style="margin-top:.4rem">${A.filter(a => a.status === 'approved').length} people use the app. The phone number and PIN are their sign-in.</div></div>
  <div class="card">${rest.map(row).join('') || emptyBox('', 'Nobody here yet. Share the app link so people can join.')}</div>
  <div class="card"><h3>📤 Invite people</h3><p class="small">Send this link. People tap <b>Join</b>, fill in their details and you approve them here.</p><div class="bar"><input readonly value="${esc(appLink())}" onclick="this.select()"><button class="btn g sm" onclick="shareText('Join the choir app', 'Join the ${esc(SET().choirName)} app 🎶\\n' + appLink() + '\\nTap Join, fill in your details and choose a 6-digit PIN.')">📤 Share</button></div></div>`;
}
// the address people open: the website (also when shared from the Android app, which runs from the phone's own copy)
const appLink = () => (location.protocol.startsWith('http') && !ANDROID ? location.href.replace(/#.*$/, '').replace(/index\.html$/, '') : SITE_URL + 'mma/');
function personSheet(id) {
  const a = getDoc('accounts', id); if (!a) return;
  const singers = activeSingers().filter(s => isRegional() || s.areaId === myArea()).sort(by('name'));
  const guess = singers.find(s => (getDoc('singerPrivate', s.id) || {}).phone === a.phone) || singers.find(s => s.name.toLowerCase() === (a.name || '').toLowerCase());
  const roleOpts = isAdmin() ? Object.entries(ROLES) : [['singer', 'Singer']];
  const bd = sheet(a.name || 'Person', `<div class="small mut">${esc(showPhone(a.phone || a.id))} · joined ${fmtDay((a.createdAt || '').slice(0, 10))}${a.reqRole ? ' · asked for: ' + ROLES[a.reqRole] : ''}</div>
  <form id="psf" style="margin-top:.7rem"><div class="f2">${fld('Name', inp('name', a.name))}${fld('Role', sel('role', roleOpts, a.status === 'pending' ? (isAdmin() ? a.reqRole || 'singer' : 'singer') : a.role, isAdmin() || a.status === 'pending' ? '' : 'disabled'))}${fld('Apostle Area', sel('areaId', isRegional() ? areaOpts('—') : areaOpts().filter(x => x[0] === myArea()), a.areaId))}
  ${fld('Singer profile', sel('singerId', [['', a.singerId ? '— remove link —' : 'Not a singer (leader only)'], ['new', 'Make a new singer profile'], ...singers.map(s => [s.id, s.name + ' · ' + areaName(s.areaId)])], a.singerId || (a.status === 'pending' && (a.reqRole || 'singer') === 'singer' ? (guess ? guess.id : 'new') : '')))}</div>
  <div class="bar end">${a.status === 'pending' ? '<button type="button" class="btn o" id="psno" style="margin-right:auto">Turn down</button><button class="btn ok">Approve</button>' : '<button class="btn">Save</button>'}</div></form>
  ${a.status !== 'pending' && a.id !== ME().id ? `<h3>More</h3><div class="bar">${isAdmin() && a.role !== 'admin' ? `<button class="btn g sm" onclick="extraRights('${a.id}')">${ic('shield', 16)}Extra rights${a.extra && Object.keys(a.extra).length ? ' (' + Object.keys(a.extra).length + ')' : ''}</button>` : ''}<button class="btn g sm" id="psreset">Allow PIN reset</button><button class="btn o sm" id="psblock">${a.status === 'blocked' ? 'Switch on again' : 'Switch off'}</button><a class="btn g sm" href="${waLink(a.phone || a.id)}" target="_blank" rel="noopener">${ic('chat', 16)}WhatsApp</a></div><p class="tiny mut">“Allow PIN reset” lets this person choose a new PIN on the sign-in page (Forgot PIN). Switched-off people cannot sign in to the data.</p>` : ''}`);
  const f = $('#psf', bd);
  const no = $('#psno', f); if (no) no.onclick = async () => { closeSheet(); if (await ask(`Turn down ${esc(a.name)}? They will see that their account is switched off.`, 'Turn down', 1)) DB.update('accounts', id, { status: 'blocked' }); };
  f.onsubmit = e => {
    e.preventDefault(); const d = formData(f); const patch = { name: d.name || a.name, areaId: d.areaId != null ? d.areaId : a.areaId };
    if (isAdmin() && d.role) patch.role = d.role; else if (a.status === 'pending') patch.role = 'singer';
    if (a.status === 'pending') { patch.status = 'approved'; patch.approvedBy = ME().id; patch.approvedAt = nowISO(); }
    let sid = d.singerId;
    if (sid === 'new') { sid = DB.add('singers', { name: patch.name, areaId: patch.areaId, status: 'active', joined: today() }); DB.set('singerPrivate', sid, { areaId: patch.areaId, phone: a.phone || a.id }); DB.set('reg', a.phone || a.id, { singerId: sid, areaId: patch.areaId }); }
    patch.singerId = sid || '';
    DB.update('accounts', id, patch); closeSheet(); toast(a.status === 'pending' ? 'Approved – the app opens for them now' : 'Saved');
  };
  const rs = $('#psreset', bd); if (rs) rs.onclick = async () => { try { await DB.updateNow('logins', a.phone || a.id, { v: INC(1), resetOpen: true }); DB.update('accounts', id, { resetOpen: true }); closeSheet(); toast('PIN reset allowed – tell them to use “Forgot PIN” on the sign-in page'); } catch (x) { toast('Could not allow the reset: ' + (x.code || x.message)); } };
  const bl = $('#psblock', bd); if (bl) bl.onclick = () => { DB.update('accounts', id, { status: a.status === 'blocked' ? 'approved' : 'blocked' }); closeSheet(); };
}

/* ---------- data & backup ---------- */
function setData() {
  const cfg = window.MMA_CONFIG && MMA_CONFIG.firebase;
  return `<div class="card"><h3>Online database</h3>${ST.mode === 'fire' ? `<p>Connected to Firebase project <b>${esc(cfg.projectId)}</b>. Data syncs between phones and works offline.</p>` : `<p><b>Test mode</b> – no online database is connected, so data stays on this device only.</p><p class="small mut">When the Firebase project is ready, its settings go into <code>config.js</code> and the app is published again.</p>`}</div>
  ${ypcCard()}
  <div class="card"><h3>Backup</h3><p class="small">Save everything as one file (keep it safe – it holds private details).</p><div class="bar"><button class="btn g" onclick="backupAll()">${ic('download', 16)}Save a backup</button><button class="btn o" onclick="restoreAll()">${ic('upload', 16)}Restore from a backup</button></div></div>
  <div class="card"><h3>Excel lists</h3><div class="bar"><button class="btn g sm" onclick="exportSingers()">Singers</button><button class="btn g sm" onclick="exportLeaders()">Leaders</button><button class="btn g sm" onclick="exportContrib()">Contributions</button><button class="btn g sm" onclick="exportAssets()">Assets</button><button class="btn g sm" onclick="exportSponsors()">Sponsors</button></div></div>
  ${ST.mode === 'local' ? `<div class="card"><h3>Test data</h3><p class="small">Fill the app with made-up singers, a concert, rehearsals and money to try every page.</p><div class="bar"><button class="btn g" onclick="sampleData()">${ic('star', 16)}Add sample data</button><button class="btn o" onclick="clearTest()">${ic('trash', 16)}Clear all test data</button></div></div>` : ''}`;
}
function backupAll() { const out = { app: 'NAC MMA', version: MMA_VERSION, at: nowISO(), data: {} }; COLS.filter(c => !['pins', 'logins'].includes(c)).forEach(c => out.data[c] = Object.fromEntries(ST.data[c])); download(`MMA backup ${today()}.json`, JSON.stringify(out), 'application/json'); }
async function restoreAll() {
  const [f] = await pickFiles('.json,application/json'); if (!f) return; let j; try { j = JSON.parse(await f.text()); } catch (e) { return toast('That is not a backup file.'); }
  if (!j || j.app !== 'NAC MMA') return toast('That is not an MMA backup.');
  const n = sum(Object.values(j.data || {}), o => Object.keys(o).length);
  if (!await ask(`Restore ${n} records from ${fmtDay((j.at || '').slice(0, 10))}? Records with the same name are replaced; nothing is deleted.`, 'Restore')) return;
  for (const [c, recs] of Object.entries(j.data || {})) { if (!COLS.includes(c) || c === 'accounts') continue; for (const [id, r] of Object.entries(recs)) { const { id: _x, ...rest } = r; DB.set(c, id, rest, false); } }
  toast('Restored');
}
async function clearTest() { if (!await ask('Delete ALL test data on this device (people, singers, concerts, money)?', 'Delete everything', 1)) return; COLS.forEach(c => { localStorage.removeItem(LOCAL.key(c)); ST.data[c].clear(); }); localStorage.removeItem('mma.t.session'); location.reload(); }
function sampleData() {
  const first = ['Chanda', 'Mwila', 'Bwalya', 'Mutale', 'Natasha', 'Thandiwe', 'Kondwani', 'Chipo', 'Musonda', 'Lubasi', 'Mapalo', 'Temwani', 'Kabwe', 'Nkandu', 'Zandile', 'Mulenga', 'Chileshe', 'Inonge', 'Sipho', 'Luyando', 'Taonga', 'Mwape', 'Kasonde', 'Precious'];
  const last = ['Banda', 'Phiri', 'Mwale', 'Zulu', 'Tembo', 'Lungu', 'Mbewe', 'Daka', 'Sakala', 'Chirwa', 'Ngoma', 'Mulenga'];
  const congs = ['Kabwata', 'Matero', 'Chelstone', 'Kalingalinga', 'Chilenje', 'Mtendere', 'Libala', 'Kanyama'];
  const areas = SET().areas.map(a => a.id); const sids = [];
  for (let i = 0; i < 40; i++) { const g = i % 2 ? 'M' : 'F'; const part = g === 'F' ? (i % 4 === 0 ? 'S' : 'A') : (i % 4 === 1 ? 'T' : 'B'); const low = { S: 60, A: 55, T: 48, B: 41 }[part] + (i % 3) - 1; const high = low + 17 + (i % 5);
    const id = DB.add('singers', { name: first[i % first.length] + ' ' + last[(i * 7) % last.length], gender: g, areaId: areas[i % areas.length], congregation: congs[i % congs.length], status: 'active', part: i % 5 ? part : '', voice: i % 3 ? { low, high, suggest: part, at: nowISO() } : null, joined: '2025-0' + (1 + i % 9) + '-15' });
    DB.set('singerPrivate', id, { areaId: areas[i % areas.length], phone: '26097' + String(1000000 + i * 137).slice(0, 7), dob: `${2002 + i % 8}-0${1 + i % 9}-1${i % 9}`, school: i % 2 ? 'University of Zambia' : 'Kabulonga Secondary', gName: 'Parent of ' + first[i % first.length], gPhone: '26096' + String(2000000 + i * 91).slice(0, 7) }); sids.push(id); }
  const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return isoDay(x); };
  const cid = DB.add('concerts', { name: 'Youth Easter Concert', date: d(45), time: '14:00', venue: 'NAC Kabwata', theme: 'He is risen', status: 'confirmed', conductors: 'Br. Mwila Banda', members: Object.fromEntries(sids.slice(0, 32).map(s => [s, { part: getDoc('singers', s).part || '', status: 'confirmed' }])) });
  DB.add('concerts', { name: 'Christmas Carols', date: d(-60), venue: 'NAC Chelstone', status: 'done', members: {} });
  ['Lord, help me always to retain', 'Blessed assurance', 'Twalisenu Yesu', 'Hallelujah chorus'].forEach((t, i) => DB.add('songs', { concertId: cid, title: t, order: i + 1, status: ['Ready', 'Polishing', 'Learning', 'New'][i], voicing: 'SATB', duration: ['3:10', '2:45', '4:00', '3:30'][i], files: [], links: [], words: i === 0 ? '1. Lord, help me always to retain…' : '' }));
  for (let w = -3; w <= 4; w++) { const att = {}; if (w < 0) sids.slice(0, 32).forEach((s, i) => att[s] = ['P', 'P', 'P', 'L', 'A', 'P', 'E'][(i + w + 7) % 7]); DB.add('rehearsals', { concertId: cid, date: d(w * 7 + 2), start: '14:00', end: '16:30', venue: 'NAC Kabwata', type: 'full', attendance: att }); }
  DB.add('rehearsals', { concertId: cid, date: d(5), start: '10:00', end: '12:00', venue: 'NAC Matero', type: 'sectional', parts: ['T', 'B'], areaId: areas[0], attendance: {} });
  DB.add('notices', { title: 'Welcome to the new choir app!', body: 'Please do the voice test on the Home page and check the rehearsal schedule.', date: today(), pinned: true });
  DB.add('leaders', { name: 'Br. Mwila Banda', position: 'Regional choir conductor', areaId: '', phone: '260971111111' });
  areas.forEach((a, i) => DB.add('leaders', { name: ['Sis. Chipo Phiri', 'Br. Kabwe Zulu', 'Sis. Inonge Lungu', 'Br. Sipho Tembo'][i] || 'Leader', position: 'Area choir conductor', areaId: a, phone: '26097222220' + i }));
  const pj = DB.add('projects', { name: 'New choir uniforms', target: 15000, raised: 0, deadline: d(90), status: 'open', description: 'Purple robes for 60 singers.' });
  for (let i = 0; i < 18; i++) { const s = getDoc('singers', sids[i]); const amt = [50, 100, 20, 200, 75][i % 5]; DB.add('contributions', { date: d(-i * 3), fromKind: 'singer', singerId: s.id, name: s.name, areaId: s.areaId, type: i % 3 ? 'Monthly contribution' : 'Uniform', amount: amt, method: SET().payMethods[i % 3], projectId: i % 3 ? '' : pj, receiptNo: 'R' + uid(6) }); if (!(i % 3)) DB.update('projects', pj, { raised: INC(amt) }); }
  DB.add('expenses', { date: d(-10), concertId: cid, category: 'Printing', payee: 'Kwik Print', amount: 350, method: 'Cash' });
  DB.set('finance', cid, { budget: { Venue: 1500, Transport: 2000, Printing: 600, 'Food & refreshments': 2500 }, ticketTypes: [{ id: 'ad', name: 'Adult', price: 50, qty: 400, color: '#1f4e9c' }, { id: 'ch', name: 'Child', price: 20, qty: '', color: '#0f7b6c' }, { id: 'vip', name: 'VIP', price: 150, qty: 40, color: '#1f4e9c' }] });
  DB.add('assets', { name: 'Music stands', category: 'Music stands', qty: 12, condition: 'Good', location: 'NAC Kabwata store', value: 250 });
  DB.add('sponsors', { name: 'Zambezi Traders Ltd', kind: 'Company', contact: 'Mr. Daka', pledged: 5000 });
  const ex = DB.add('exams', { name: 'Theory Grade 1 – June', course: 'Theory Grade 1', date: d(-20), maxScore: 100, passMark: 50 });
  sids.slice(0, 8).forEach((s, i) => { const sc = 40 + i * 8; DB.set('examResults', ex + '_' + s, { examId: ex, singerId: s, areaId: getDoc('singers', s).areaId, score: sc, pass: sc >= 50, cert: sc >= 50 ? 'MMA-' + uid(5) : '' }); });
  DB.add('classes', { title: 'Sol-fa: do, mi, so', course: 'Sol-fa and Sight Singing', date: d(3), start: '15:00', venue: 'NAC Kabwata', teacher: 'Sis. Chipo Phiri', attendance: {} });
  toast('Sample data added'); go('home');
}
function setAbout() {
  return `<div class="card"><div class="bar"><img src="icons/mma_192.png" alt="" style="width:3.6rem;height:3.6rem;border-radius:.9rem"><div><h2 style="margin:0">NAC Music Management App</h2><div class="small mut">Version ${MMA_VERSION} · free for the ${esc(SET().choirName)}</div></div></div>
  <p class="small">Concerts (choir, rehearsal schedule, music repertoire, voice profiling and placements), leadership of the Apostle Areas, music literacy and resource mobilization – online, and it keeps working without internet.</p>
  <p class="small">Lessons come from the Music School of the <a href="${HUB_URL}" target="_blank" rel="noopener">NAC Music Hub</a>. Made by <b>Kay Media GraphiX</b> · WhatsApp <a href="https://wa.me/260765454713" target="_blank" rel="noopener">+260 765 454 713</a> · inquirykmg7@gmail.com</p>
  <div class="bar"><button class="btn g sm" onclick="checkUpdate()">${ic('refresh', 16)}Check for an update</button>${ANDROID || ON_HOME ? '' : IOS ? '<button class="btn sm" onclick="iphoneHowTo()">' + ic('plus', 16) + 'Add to iPhone home screen</button>' : '<button class="btn sm" onclick="getAndroidApp()">' + ic('download', 16) + 'Android app (.apk)</button>'}${INSTALL.ev ? '<button class="btn sm" onclick="installApp()">' + ic('phone', 16) + 'Install on this phone</button>' : ''}</div></div>`;
}
async function checkUpdate() { if (ANDROID) { UPD.asked = true; try { NACAndroid.updStart(); } catch (e) { toast('This phone app is too old to update itself – download the newest app.'); } return; } try { const r = await fetch('version.json?' + Date.now()); const j = await r.json(); if (j.version !== MMA_VERSION || (j.stamp && !document.querySelector(`script[src*="${j.stamp}"]`))) { toast('Updating…'); if (navigator.serviceWorker) { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } setTimeout(() => location.reload(), 800); } else toast('You have the newest version '); } catch (e) { toast('No internet – try later.'); } }
const INSTALL = { ev: null };
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL.ev = e; });
async function installApp() { if (!INSTALL.ev) return; INSTALL.ev.prompt(); await INSTALL.ev.userChoice; INSTALL.ev = null; render(); }

/* ---------- my profile ---------- */
PAGES.me = () => {
  const a = ME(); const s = mySinger();
  return pageHead('My profile', '') + `<div class="card"><div class="bar"><div class="av" style="width:3.4rem;height:3.4rem;font-size:1.1rem">${esc(initials(a.name))}</div><div class="sp"><h2 style="margin:0">${esc(a.name || '')}</h2><div class="small mut">${esc(showPhone(a.phone || a.id))} · ${ROLES[a.role] || ''} · ${esc(areaName(a.areaId))}</div></div><button class="btn g sm" onclick="editMyName()">${ic('edit', 18)}</button></div></div>
  ${s ? `<div class="card"><div class="bar"><div class="sp"><b>My singer profile</b><div class="small mut">${PARTS[partOf(s)] || 'Voice not tested yet'} · ${esc(s.congregation || '')}</div></div><a class="btn g sm" href="${link('singer', s.id)}">Open</a><a class="btn pink sm" href="#/voicetest">Voice test</a></div></div>` : `<div class="card small mut">You are not linked to a singer profile. ${isLeader() ? 'A regional leader can link you under Settings → People.' : 'Ask your Apostle Area leader.'}</div>`}
  <a class="card row tap" href="#/settings" style="color:inherit;text-decoration:none">${tileIc('settings', 'slate')}<div class="grow"><b>Settings</b><div class="small mut">${isAdmin() ? 'Choir, Apostle Areas, people, access controls, lists, backup' : isLeader() ? 'People & approvals, about the app' : 'About the app'}</div></div>${ic('chev', 18)}</a>
  <div class="card"><h3>Security</h3><div class="bar"><button class="btn g" onclick="changePinSheet()">Change my PIN</button></div></div>
  <div class="card"><h3>This device</h3><div class="bar"><button class="btn g sm" onclick="toggleDark()">${document.documentElement.classList.contains('dark') ? 'Light' : 'Dark'} look</button>${window.Notification ? `<button class="btn g sm" onclick="askNotify()">${ic('bell', 16)}Rehearsal reminders${Notification.permission === 'granted' ? ' (on)' : ''}</button>` : ''}${INSTALL.ev ? '<button class="btn g sm" onclick="installApp()">' + ic('phone', 16) + 'Install the app</button>' : ''}<a class="btn g sm" href="#/settings/about">About</a></div></div>
  <div class="bar"><button class="btn o" onclick="AUTH.signOut()">Sign out</button></div>`;
};
function editMyName() { const a = ME(); const bd = sheet('My name', `<form id="mnf">${fld('Full name', inp('name', a.name, 'required'))}<div class="bar end"><button class="btn">Save</button></div></form>`); $('#mnf', bd).onsubmit = e => { e.preventDefault(); DB.update('accounts', a.id, { name: formData($('#mnf', bd)).name }); closeSheet(); }; }
function changePinSheet() {
  const bd = sheet('Change my PIN', `<form id="cpf2">${fld('Old PIN', '<input name="o" class="pin" type="password" inputmode="numeric" maxlength="6" required>')}${fld('New PIN (6 digits)', '<input name="n" class="pin" type="password" inputmode="numeric" maxlength="6" required>')}${fld('New PIN again', '<input name="n2" class="pin" type="password" inputmode="numeric" maxlength="6" required>')}<p class="err small" style="color:var(--bad)"></p><div class="bar end"><button class="btn">Change</button></div></form>`);
  const f = $('#cpf2', bd); f.onsubmit = async e => { e.preventDefault(); const d = formData(f); const err = $('.err', f); if (!/^\d{6}$/.test(d.n)) { err.textContent = 'The new PIN must be 6 digits.'; return; } if (d.n !== d.n2) { err.textContent = 'The new PINs are not the same.'; return; } try { await AUTH.changePin(d.o, d.n); closeSheet(); toast('PIN changed'); } catch (x) { err.textContent = x.message; } };
}

/* Settings → Apostle Areas: names, apostles, Rector Districts and their congregations (used by every form and link) */
let SA_AREA = '';
const saveAreas = areas => saveSettings({ areas: areas.map(a => ({ id: a.id, name: a.name, apostle: a.apostle || '', districts: (a.districts || []).map(d => ({ name: d.name, congs: d.congs || [], ...(d.zone ? { zone: d.zone } : {}) })) })) });
const areasCopy = () => JSON.parse(JSON.stringify(SET().areas));
function setAreas() {
  const A = SET().areas; if (!A.some(a => a.id === SA_AREA)) SA_AREA = A[0].id;
  const a = A.find(x => x.id === SA_AREA); const D = (a.districts || []).slice().sort(by('name'));
  const nSing = all('singers'); const cnt = (k, v) => nSing.filter(s => s.areaId === a.id && s[k] === v).length;
  setTimeout(() => { const f = $('#saf'); if (f) f.onsubmit = e => { e.preventDefault(); const d = formData(f); const L = areasCopy(); const x = L.find(y => y.id === a.id); x.name = (d.name || '').trim() || x.name; x.apostle = (d.apostle || '').trim(); saveAreas(L); }; });
  return `<div class="card small mut">These lists fill the <b>Rector District</b> and <b>Congregation</b> choices in every form and public link. Tap a district to rename it or change its congregations.</div>
  <div class="bar" style="flex-wrap:wrap;gap:.4rem;margin:.5rem 0">${A.map(x => `<button class="btn ${x.id === a.id ? '' : 'o'} sm" onclick="SA_AREA='${x.id}';render()">${esc(x.name.replace(/^Lusaka /, ''))}</button>`).join('')}</div>
  <form id="saf" class="card"><div class="f2">${fld('Apostle Area name', inp('name', a.name, 'required'))}${fld('Apostle', inp('apostle', a.apostle))}</div><div class="bar end"><button class="btn sm">Save name</button></div></form>
  <div class="card"><div class="bar"><h3 class="sp">${plural(D.length, 'Rector District')} · ${plural(D.reduce((n, d) => n + (d.congs || []).length, 0), 'congregation')}</h3><button class="btn g sm" onclick="editDistrict('${a.id}')">${ic('plus', 16)}Add a district</button></div>
  ${D.map(d => `<div class="row tap" onclick="editDistrict('${a.id}',${esc(JSON.stringify(JSON.stringify(d.name)))})"><div class="grow"><b>${esc(d.name)}</b>${d.zone ? ` <span class="chip">${esc(d.zone)}</span>` : ''}<div class="tiny mut">${esc((d.congs || []).join(' · ') || 'No congregations yet')}</div></div><span class="chip">${cnt('district', d.name)}</span></div>`).join('') || emptyBox('map', 'No districts yet.')}
  <p class="tiny mut">The number on the right is how many singers are in that district.</p></div>`;
}
function editDistrict(aid, nameJ) {
  const old = nameJ ? JSON.parse(nameJ) : ''; const L = areasCopy(); const a = L.find(x => x.id === aid); const d = (a.districts || []).find(x => x.name === old) || { name: '', congs: [] };
  const zl = uniq((a.districts || []).map(x => x.zone).filter(Boolean)).sort();
  const bd = sheet(old ? 'District: ' + old : 'Add a district', `<form id="sdf">${fld('Rector District name', inp('name', d.name, 'required'))}${fld('Zone (optional)', `<input name="zone" list="zl" value="${esc(d.zone || '')}" placeholder="e.g. Zone 1"><datalist id="zl">${zl.map(z => `<option value="${esc(z)}">`).join('')}</datalist>`)}
  ${fld('Congregations – one per line', txa('congs', (d.congs || []).join('\n'), 'rows="9" placeholder="' + esc((d.name || 'District') + ' Main') + '"'))}
  ${old ? fld('Move this district to another Apostle Area', sel('area', L.map(x => [x.id, x.name]), aid)) : ''}
  <p class="tiny mut">Renaming a district or congregation also changes it on the singers who have it.</p>
  <div class="bar end">${old ? '<button type="button" class="btn o" id="sddel" style="margin-right:auto">Remove</button>' : ''}<button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#sdf', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  if (old) $('#sddel', f).onclick = async () => { const n = all('singers').filter(s => s.areaId === aid && s.district === old).length; if (!await ask(`Remove the district “${old}”?${n ? ` ${plural(n, 'singer')} still have it – their details stay as they are.` : ''}`, 'Remove', 1)) return; a.districts = a.districts.filter(x => x.name !== old); saveAreas(L); closeSheet(); render(); };
  f.onsubmit = e => {
    e.preventDefault(); const v = formData(f); const name = (v.name || '').trim(); const congs = uniq((v.congs || '').split('\n').map(x => x.trim()).filter(Boolean));
    if (!name) return; const to = v.area || aid;
    if (L.some(x => (x.districts || []).some(y => y.name.toLowerCase() === name.toLowerCase() && !(x.id === aid && y.name === old)))) return toast('There is already a district with that name.');
    // congregations renamed in place (same line number) carry over to singers
    const ren = {}; (d.congs || []).forEach((c, i) => { const lines = (v.congs || '').split('\n').map(x => x.trim()); if (lines[i] && lines[i] !== c && !(d.congs || []).includes(lines[i])) ren[c] = lines[i]; });
    a.districts = (a.districts || []).filter(x => x.name !== old); const t = L.find(x => x.id === to); t.districts = (t.districts || []).concat([{ name, congs, ...((v.zone || '').trim() ? { zone: v.zone.trim() } : {}) }]);
    saveAreas(L);
    if (old) all('singers').filter(s => s.areaId === aid && s.district === old).forEach(s => { const p = {}; if (name !== old) p.district = name; if (ren[s.congregation]) p.congregation = ren[s.congregation]; if (to !== aid) p.areaId = to; if (Object.keys(p).length && can.singer(s)) DB.update('singers', s.id, p); });
    closeSheet(); render();
  };
}

/* One-time loading of the YPC register (Dec 2026, 852 members) into the database.
   The list is built into this version only in locked form (ypc.enc) – it opens only with the password Kasonde has.
   After loading, the members are ordinary records: edit them in Singers. A later version removes ypc.enc. */
const YPC = { busy: false, done: 0, total: 0, info: null };
async function ypcInfo() { if (YPC.info !== null) return YPC.info; try { const r = await fetch('ypc.enc', { cache: 'no-store' }); YPC.info = r.ok ? await r.json() : false; } catch (e) { YPC.info = false; } return YPC.info; }
function ypcCard() {
  if (!isAdmin()) return '';
  const st = SET();
  if (st.ypcLoaded) return `<div class="card"><h3>YPC register</h3><p class="small">${ic('check', 16)} Loaded on ${fmtDay(st.ypcLoaded.at.slice(0, 10))}: <b>${plural(st.ypcLoaded.n, 'member')}</b> added${st.ypcLoaded.skipped ? `, ${st.ypcLoaded.skipped} were already in the app` : ''}. Change them in <a href="#/singers">Singers</a>.</p></div>`;
  setTimeout(async () => { const el = $('#ypcc'); if (!el) return; const I = await ypcInfo(); el.innerHTML = I ? `<p class="small">Add the <b>${plural(I.n, 'member')}</b> of the cleaned YPC registration forms (all four Apostle Areas) as singers, with their districts, congregations, voice parts and YPC positions. It is done once. You need the loading code.</p>${YPC.busy ? `<p><b>Loading… ${YPC.done} of ${YPC.total}</b> – keep this page open.</p>` : `<button class="btn" onclick="ypcStart()">${ic('upload', 16)}Load the YPC register</button>`}` : '<p class="small mut">The YPC register is not in this version of the app.</p>'; });
  return `<div class="card"><h3>YPC register</h3><div id="ypcc"><p class="small mut">Checking…</p></div></div>`;
}
async function ypcOpen(I, pw) {
  const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(I.salt), iterations: I.it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(I.iv) }, key, b(I.data));
  return JSON.parse(new TextDecoder().decode(out));
}
function ypcStart() {
  if (ST.mode === 'fire' && !navigator.onLine) return toast('Loading needs internet.');
  const bd = sheet('Load the YPC register', `<form id="ypf"><p class="small">Type the 16-letter loading code (dashes and small letters are fine).</p>${fld('Loading code', inp('pw', '', 'autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="XXXX-XXXX-XXXX-XXXX"'))}<p class="err small" style="color:var(--bad)"></p><div class="bar end"><button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Load</button></div></form>`);
  const f = $('#ypf', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  f.onsubmit = async e => {
    e.preventDefault(); const err = $('.err', f); err.textContent = '';
    let data; try { const raw = (formData(f).pw || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); data = await ypcOpen(await ypcInfo(), raw.replace(/(.{4})(?=.)/g, '$1-')); } catch (x) { err.textContent = 'That code is not right – check each letter.'; return; }
    closeSheet(); ypcLoad(data.members);
  };
}
async function ypcLoad(M) {
  if (YPC.busy) return; YPC.busy = true; YPC.done = 0; YPC.total = M.length; render();
  try {
    // 1. districts and congregations (only Areas that have none yet keep the register's list – nothing typed in Settings is lost)
    const areas = SET().areas.map(a => ({ id: a.id, name: a.name, apostle: a.apostle || '', districts: a.districts && a.districts.length ? a.districts : (PLACES[a.id] || []) }));
    await DB.updateNow('settings', 'app', { areas });
    // 2. who was already in the app before loading (same phone, or same name in the same congregation) – people in the register who share a phone are all added
    const havePhone = new Set(all('singerPrivate').map(p => p.phone).filter(Boolean));
    const haveName = new Set(all('singers').map(s => (s.name || '').toLowerCase() + '|' + (s.congregation || '').toLowerCase()));
    let ops = [], added = 0, skipped = 0; const regDone = new Set(all('reg').map(r => r.id));
    const flush = async () => { if (ops.length) { await DB.batchNow(ops); ops = []; } render(); };
    for (const m of M) {
      YPC.done++;
      if ((m.phone && havePhone.has(m.phone)) || haveName.has(m.name.toLowerCase() + '|' + (m.congregation || '').toLowerCase())) { skipped++; continue; }
      const id = uid(20);
      ops.push(['singers', id, stripUndef({ name: m.name, title: m.title, gender: m.gender, areaId: m.areaId, district: m.district, congregation: m.congregation, part: m.part, joined: m.joined, status: 'active', position: m.position, posArea: m.posArea, activities: m.activities, source: 'ypc' })]);
      ops.push(['singerPrivate', id, stripUndef({ phone: m.phone, otherPhone: m.phone2 ? String(m.phone2) : '', areaId: m.areaId, notes: m.check ? 'To check: ' + m.check : '' })]);
      if (m.phone && !regDone.has(m.phone)) { ops.push(['reg', m.phone, { singerId: id, areaId: m.areaId }]); regDone.add(m.phone); }   // a shared phone links to the first member with it
      added++;
      if (ops.length >= 390) await flush();
    }
    await flush();
    await DB.updateNow('settings', 'app', { ypcLoaded: { at: nowISO(), by: ME().id, n: added, skipped } });
    toast(`${plural(added, 'member')} added`);
  } catch (e) { console.warn(e); toast('Loading stopped: ' + (e.code === 'permission-denied' ? 'not allowed – check the database rules are the new ones.' : e.message || e.code) + ' Tap Load again to carry on.'); }
  YPC.busy = false; render();
}

/* ===================== Export: real Excel (.xlsx) and PDF files for lists, reports and plans ===================== */

/* ---- Excel: a small .xlsx writer (no outside library) ----
   sheets: [{ name, title, sub, head: [..], rows: [[..] | { group: 'text' } | { total: [..] }], widths: [..] }] */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files) {   // files: [[name, string]] – stored, not compressed (Excel opens it fine)
  const enc = new TextEncoder(); const parts = [], cen = []; let off = 0;
  const u16 = v => [v & 255, (v >> 8) & 255], u32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255];
  for (const [name, text] of files) {
    const nb = enc.encode(name), db = enc.encode(text), c = crc32(db);
    const lh = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(db.length), ...u32(db.length), ...u16(nb.length), ...u16(0)]);
    parts.push(lh, nb, db);
    cen.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(db.length), ...u32(db.length), ...u16(nb.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nb);
    off += lh.length + nb.length + db.length;
  }
  const cl = cen.reduce((n, x) => n + x.length, 0);
  const end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cl), ...u32(off), 0, 0]);
  return new Blob([...parts, ...cen, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const colL = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
function makeXlsx(sheets) {
  // styles: 0 normal · 1 header · 2 title · 3 group row · 4 total row · 5 subtitle · 6 wrapped text
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="15"/><color rgb="FF1F4E9C"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF5D6676"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F4E9C"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7EEFA"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF0F3"/></patternFill></fill></fills><borders count="2"><border/><border><bottom style="thin"><color rgb="FFE1E4E9"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf borderId="1" applyBorder="1"/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fontId="2" applyFont="1"/><xf fontId="3" fillId="3" applyFont="1" applyFill="1"/><xf fontId="3" fillId="4" applyFont="1" applyFill="1"/><xf fontId="4" applyFont="1"/><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const sheetXml = sh => {
    const rows = []; let r = 0; const ncol = Math.max(1, (sh.head || []).length);
    const cell = (c, v, s) => { const ref = colL(c) + (r + 1); if (v == null || v === '') return s ? `<c r="${ref}" s="${s}"/>` : ''; if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}" s="${s}"><v>${v}</v></c>`; return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`; };
    const line = (vals, s) => { rows.push(`<row r="${r + 1}">${vals.map((v, c) => cell(c, v, s)).join('')}</row>`); r++; };
    const merges = [];
    if (sh.title) { line([sh.title], 2); merges.push(`A${r}:${colL(ncol - 1)}${r}`); }
    if (sh.sub) { line([sh.sub], 5); merges.push(`A${r}:${colL(ncol - 1)}${r}`); }
    if (sh.title || sh.sub) r++;
    const headRow = r + 1;
    if (sh.head) line(sh.head, 1);
    for (const x of sh.rows || []) {
      if (x && x.group != null) { line([x.group, ...Array(ncol - 1).fill('')], 3); continue; }
      if (x && x.total) { line(x.total, 4); continue; }
      if (x && x.sub != null) { line([x.sub, ...Array(ncol - 1).fill('')], 4); continue; }
      line(x, sh.wrap ? 6 : 0);
    }
    const w = sh.widths || (sh.head || []).map((h, i) => Math.min(48, Math.max(6, String(h).length + 2, ...(sh.rows || []).filter(Array.isArray).slice(0, 400).map(x => String(x[i] == null ? '' : x[i]).length + 1))));
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${sh.head ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${headRow}" topLeftCell="A${headRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : ''}<cols>${w.map((x, i) => `<col min="${i + 1}" max="${i + 1}" width="${x}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData>${merges.length ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}<pageSetup orientation="${ncol > 7 ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  };
  const names = []; sheets.forEach((s, i) => { let n = String(s.name || 'Sheet' + (i + 1)).replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31); while (names.includes(n)) n = n.slice(0, 28) + ' ' + i; names.push(n); });
  return zipStore([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${xe(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', styles],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ]);
}
const fileSafe = s => String(s).replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
function saveXlsx(name, sheets) { download(fileSafe(name) + '.xlsx', makeXlsx(sheets)); toast('Saved ' + fileSafe(name) + '.xlsx'); }

/* ---- PDF (jsPDF, loaded the first time it is needed) ----
   blocks: { h: 'Heading' } · { h2 } · { p: 'text' } · { kv: [[label, value]] } · { table: { head, rows (array | {group}|{total}), widths } } · { space } · { pagebreak } */
let PDF_LOAD = null;
function needPDF() {
  if (window.JSPDF) return Promise.resolve();
  return PDF_LOAD || (PDF_LOAD = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'pdf.js?v=' + MMA_VERSION; s.onload = () => window.JSPDF ? res() : rej(new Error('PDF maker did not load')); s.onerror = () => { PDF_LOAD = null; rej(new Error('PDF maker could not load – open the app once with internet.')); }; document.head.appendChild(s); }));
}
let EMBLEM = null;
async function emblemData() { if (EMBLEM !== null) return EMBLEM; try { const b = await (await fetch('icons/emblem.png')).blob(); EMBLEM = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); } catch (e) { EMBLEM = ''; } return EMBLEM; }
const pdfTxt = s => String(s).replace(/→/g, '>').replace(/←/g, '<').replace(/[✓✔]/g, 'yes').replace(/[′]/g, "'").replace(/[″]/g, '"').replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu, '').replace(/\u202F/g, ' ');
async function savePDF(name, title, sub, blocks, opt = {}) {
  blocks = blocks.map(b => b.p != null ? { ...b, p: pdfTxt(b.p) } : b.kv ? { ...b, kv: b.kv.map(([k, v]) => [pdfTxt(k), pdfTxt(v == null ? '' : v)]) } : b.table ? { ...b, table: { ...b.table, rows: (b.table.rows || []).map(r => Array.isArray(r) ? r.map(v => v == null ? v : pdfTxt(v)) : r.group != null ? { group: pdfTxt(r.group) } : r.sub != null ? { sub: pdfTxt(r.sub) } : r.total ? { total: r.total.map(v => v == null ? v : pdfTxt(v)) } : r) } } : b.h ? { ...b, h: pdfTxt(b.h) } : b.h2 ? { ...b, h2: pdfTxt(b.h2) } : b); title = pdfTxt(title); sub = sub && pdfTxt(sub);
  try { await needPDF(); } catch (e) { return toast(e.message); }
  const doc = new JSPDF({ orientation: opt.landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 14; const st = SET();
  const em = await emblemData(); const BLUE = [31, 78, 156], MUT = [93, 102, 118], TX = [18, 23, 34];
  let y = M;
  if (em) { try { doc.addImage(em, 'PNG', M, y - 2, 13, 13); } catch (e) { } }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUT); doc.text(`New Apostolic Church Zambia · ${st.choirName} · ${st.regionName} region`, M + (em ? 16 : 0), y + 2);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(...BLUE); doc.text(doc.splitTextToSize(title, W - 2 * M - 16), M + (em ? 16 : 0), y + 9);
  y += 15; if (sub) { doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...MUT); const L = doc.splitTextToSize(sub, W - 2 * M); doc.text(L, M, y + 2); y += L.length * 4.5 + 1; }
  doc.setDrawColor(225, 228, 233); doc.line(M, y, W - M, y); y += 5;
  const room = h => { if (y + h > H - 16) { doc.addPage(); y = M + 4; } };
  for (const b of blocks) {
    if (b.pagebreak) { doc.addPage(); y = M + 4; continue; }
    if (b.space) { y += b.space; continue; }
    if (b.h || b.h2) { room(14); doc.setFont('helvetica', 'bold'); doc.setFontSize(b.h ? 12.5 : 11); doc.setTextColor(...(b.h ? BLUE : TX)); doc.text(doc.splitTextToSize(b.h || b.h2, W - 2 * M), M, y + 4); y += b.h ? 8 : 7; continue; }
    if (b.p != null) { doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...TX); const L = doc.splitTextToSize(String(b.p || '—'), W - 2 * M); for (const l of L) { room(5); const head = /^[^:]{2,48}:$/.test(l.trim()); doc.setFont('helvetica', head ? 'bold' : 'normal'); doc.text(l, M, y + 3.5); y += 4.6; } doc.setFont('helvetica', 'normal'); y += 2; continue; }
    if (b.kv) { doc.setFontSize(10); for (const [k, v] of b.kv) { const L = doc.splitTextToSize(String(v == null || v === '' ? '—' : v), W - 2 * M - 52); room(L.length * 4.6 + 1); doc.setFont('helvetica', 'bold'); doc.setTextColor(...MUT); doc.text(String(k), M, y + 3.5); doc.setFont('helvetica', 'normal'); doc.setTextColor(...TX); doc.text(L, M + 52, y + 3.5); y += L.length * 4.6 + 1.2; } y += 2; continue; }
    if (b.table) {
      const T = b.table; const body = []; const groupRows = new Set(), totalRows = new Set(), subRows = new Set();
      (T.rows || []).forEach(r => { if (r && r.group != null) { groupRows.add(body.length); body.push([{ content: r.group, colSpan: T.head.length }]); } else if (r && r.sub != null) { subRows.add(body.length); body.push([{ content: r.sub, colSpan: T.head.length }]); } else if (r && r.total) { totalRows.add(body.length); body.push(r.total.map(v => v == null ? '' : String(v))); } else body.push(r.map(v => v == null ? '' : String(v))); });
      room(18);
      autoTable(doc, { startY: y, head: [T.head], body, margin: { left: M, right: M, bottom: 16 }, theme: 'grid', styles: { font: 'helvetica', fontSize: T.small ? 8 : 9, cellPadding: 1.6, textColor: TX, lineColor: [225, 228, 233], lineWidth: 0.2, overflow: 'linebreak' },
        headStyles: { fillColor: BLUE, textColor: 255, fontStyle: 'bold' }, alternateRowStyles: { fillColor: [248, 249, 251] }, columnStyles: T.cols || {},
        didParseCell: d => { if (d.section !== 'body') return; if (groupRows.has(d.row.index)) { d.cell.styles.fillColor = [231, 238, 250]; d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = BLUE; d.cell.styles.halign = 'left'; } if (subRows.has(d.row.index)) { d.cell.styles.fillColor = [244, 245, 247]; d.cell.styles.fontStyle = 'bold'; d.cell.styles.halign = 'left'; } if (totalRows.has(d.row.index)) { d.cell.styles.fillColor = [238, 240, 243]; d.cell.styles.fontStyle = 'bold'; } } });
      y = doc.lastAutoTable.finalY + 6; continue;
    }
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...MUT); doc.text(`${title} · made ${fmtDay(today())} with the NAC Music Management App`, M, H - 8); doc.text(`Page ${i} of ${n}`, W - M, H - 8, { align: 'right' }); }
  download(fileSafe(name) + '.pdf', doc.output('blob')); toast('Saved ' + fileSafe(name) + '.pdf');
}
/* the two buttons used on every list, report and plan */
const exportBtns = (pdfCall, xlsCall) => `<button class="btn g sm" onclick="${esc(pdfCall)}">${ic('download', 16)}PDF</button><button class="btn g sm" onclick="${esc(xlsCall)}">${ic('download', 16)}Excel</button>`;

/* ---- small charts in plain HTML/SVG (dashboards) ---- */
const PART_COL = { S: 'var(--cS)', A: 'var(--cA)', T: 'var(--cT)', B: 'var(--cB)' };
/* horizontal bars: rows [{ label, value, sub, color, href }] – value labels in text colour, identity in the label */
function hbars(rows, opt = {}) {
  const max = Math.max(1, ...rows.map(r => r.value || 0)); const tot = opt.total || sum(rows, 'value');
  return `<div class="hb">${rows.map(r => { const pct = tot ? Math.round((r.value || 0) * 100 / tot) : 0; const inner = `<div class="hbl"><span>${esc(r.label)}</span>${r.sub ? `<small class="mut">${esc(r.sub)}</small>` : ''}</div><div class="hbt" title="${esc(r.label)}: ${r.value}${opt.pct !== false ? ' (' + pct + '%)' : ''}${opt.unit ? ' ' + opt.unit : ''}"><i style="width:${Math.max(r.value ? 2 : 0, (r.value || 0) * 100 / max)}%;background:${r.color || 'var(--acc)'}"></i></div><b class="hbv">${opt.fmt ? opt.fmt(r.value) : r.value}${opt.pct !== false && tot ? `<small class="mut"> ${pct}%</small>` : ''}</b>`; return r.href ? `<a class="hbr tap" href="${r.href}">${inner}</a>` : `<div class="hbr">${inner}</div>`; }).join('') || '<p class="small mut">Nothing to show yet.</p>'}</div>`;
}
/* columns over time: points [{ label, value, tip }] */
function vcols(points, opt = {}) {
  if (!points.length) return '<p class="small mut">Nothing to show yet.</p>';
  const max = Math.max(opt.max || 0, 1, ...points.map(p => p.value || 0)); const n = points.length; const W = 320, H = 120, gap = 3, bw = (W - gap * (n - 1)) / n;
  return `<svg class="vc" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="${esc(opt.label || 'chart')}"><line x1="0" y1="${H}" x2="${W}" y2="${H}" stroke="var(--line)"/>${points.map((p, i) => { const h = (p.value || 0) * (H - 14) / max; const x = i * (bw + gap); return `<g><title>${esc(p.tip || p.label + ': ' + p.value)}</title><rect x="${x}" y="0" width="${bw}" height="${H}" fill="transparent"/><path d="M${x},${H} v-${Math.max(0, h - 3)} q0,-3 3,-3 h${Math.max(0, bw - 6)} q3,0 3,3 v${Math.max(0, h - 3)} z" fill="${opt.color || 'var(--acc)'}"/>${(n <= 12 || i % Math.ceil(n / 12) === 0) ? `<text x="${x + bw / 2}" y="${H + 12}" text-anchor="middle" font-size="8.5" fill="var(--mut)">${esc(p.label)}</text>` : ''}${p.value && (n <= 12) ? `<text x="${x + bw / 2}" y="${H - h - 3}" text-anchor="middle" font-size="8.5" fill="var(--tx)">${opt.fmt ? opt.fmt(p.value) : p.value}</text>` : ''}</g>`; }).join('')}</svg>`;
}
/* voice-part balance: one segmented bar + legend with counts */
function partBar(counts) {
  const tot = sum(Object.values(counts)); if (!tot) return '<p class="small mut">No voice parts yet.</p>';
  return `<div class="pbar">${Object.keys(PARTS).map(p => counts[p] ? `<i title="${PARTS[p]}: ${counts[p]} (${Math.round(counts[p] * 100 / tot)}%)" style="flex:${counts[p]};background:${PART_COL[p]}"></i>` : '').join('')}</div><div class="plg">${Object.keys(PARTS).map(p => `<span><i style="background:${PART_COL[p]}"></i>${PARTS[p]} <b>${counts[p] || 0}</b> <small class="mut">${Math.round((counts[p] || 0) * 100 / tot)}%</small></span>`).join('')}${counts[''] ? `<span><i style="background:var(--sf3)"></i>Not set <b>${counts['']}</b></span>` : ''}</div>`;
}
(function chartCss() {
  const s = document.createElement('style');
  s.textContent = `:root{--cS:#c2416a;--cA:#c27a1e;--cT:#2f66c4;--cB:#3a8a47}html.dark{--cS:#e86a90;--cA:#c98f30;--cT:#6a94e8;--cB:#4aa65d}
.hb{display:flex;flex-direction:column;gap:.35rem}.hbr{display:grid;grid-template-columns:minmax(6rem,38%) 1fr auto;gap:.5rem;align-items:center;color:inherit;text-decoration:none;padding:.15rem 0}
.hbl{display:flex;flex-direction:column;min-width:0}.hbl span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.88rem}.hbl small{font-size:.72rem}
.hbt{height:10px;background:var(--sf2);border-radius:4px;overflow:hidden}.hbt i{display:block;height:100%;border-radius:0 4px 4px 0}.hbv{font-size:.85rem;white-space:nowrap;text-align:right;min-width:3.4rem}
.vc{width:100%;height:auto;display:block}.vc g:hover path{opacity:.8}
.pbar{display:flex;gap:2px;height:14px;border-radius:4px;overflow:hidden;margin:.3rem 0 .5rem}.pbar i{display:block;height:100%}
.plg{display:flex;flex-wrap:wrap;gap:.3rem .9rem;font-size:.85rem}.plg span{display:inline-flex;align-items:center;gap:.3rem}.plg i{width:10px;height:10px;border-radius:3px;display:inline-block}
.kgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.5rem,1fr));gap:.6rem;margin-bottom:1rem}.kgrid .kpi small{display:block;font-size:.72rem;color:var(--mut);margin-top:.15rem}
table.lt{width:100%;border-collapse:collapse;font-size:.84rem}table.lt th,table.lt td{padding:.35rem .4rem;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}table.lt th{color:var(--mut);font-weight:600;font-size:.76rem}table.lt tr.grp td{background:var(--accs);color:var(--acct);font-weight:700}table.lt tr.tot td{background:var(--sf2);font-weight:700}table.lt td.n,table.lt th.n{text-align:right}
.rtab{display:flex;gap:.4rem;flex-wrap:wrap;margin:.2rem 0 .8rem}
.f3{display:grid;grid-template-columns:repeat(auto-fill,minmax(7.2rem,1fr));gap:.2rem .6rem}.f3 .fld span{font-size:.76rem}
#repf table.lt input,#repf table.lt select{min-width:7.5rem;padding:.35rem .45rem}#repf table.lt input[data-rf=act],#repf table.lt input[data-rf=notes]{min-width:12rem}#repf table.lt input[data-rf=att]{min-width:4.5rem}#repf table.lt td:last-child{white-space:nowrap}`;
  document.head.appendChild(s);
})();

/* ===================== Lists: singers arranged by District, Congregation, voice part … with PDF and Excel export ===================== */
const LIST_BY = [['', 'A–Z (no groups)'], ['district', 'Rector District'], ['congregation', 'Congregation'], ['dc', 'District, then congregation'], ['part', 'Voice part'], ['dp', 'District, then voice part'], ['cp', 'Congregation, then voice part'], ['gender', 'Gender'], ['position', 'YPC position']];
const LIST_SORT = [['name', 'Name'], ['part', 'Voice part, then name'], ['congregation', 'Congregation, then name'], ['title', 'Title, then name']];
const PART_ORDER = { S: 1, A: 2, T: 3, B: 4, '': 5 };
function listState() {
  const L = VS.list || (VS.list = { area: isArea() && !isRegional() ? myArea() : '', by: 'dc', sort: 'name', part: '', status: 'active', pos: '', district: '', phone: false, cols: 'std' });
  if (isArea() && !isRegional()) L.area = myArea();
  return L;
}
function listData() {
  const L = listState();
  let S = all('singers').filter(s => (!L.area || s.areaId === L.area) && (!L.district || s.district === L.district) && (!L.part || (L.part === '-' ? !partOf(s) : partOf(s) === L.part))
    && (L.status === 'all' || (L.status === 'inactive' ? s.status === 'inactive' : s.status !== 'inactive')) && (!L.pos || (L.pos === 'any' ? !!s.position : s.position === L.pos)));
  const nm = s => (s.name || '').toLowerCase();
  const srt = { name: by(nm), part: by(s => PART_ORDER[partOf(s)] + nm(s)), congregation: by(s => (s.congregation || '~').toLowerCase() + '|' + nm(s)), title: by(s => (s.title || '~') + nm(s)) }[L.sort] || by(nm);
  S.sort(srt);
  const keyOf = { district: s => [s.district || '(no district)'], congregation: s => [s.congregation || '(no congregation)'], dc: s => [s.district || '(no district)', s.congregation || '(no congregation)'], part: s => [PARTS[partOf(s)] || 'Part not set'], dp: s => [s.district || '(no district)', PARTS[partOf(s)] || 'Part not set'], cp: s => [s.congregation || '(no congregation)', PARTS[partOf(s)] || 'Part not set'], gender: s => [{ F: 'Female', M: 'Male' }[s.gender] || 'Gender not set'], position: s => [s.position || 'No position'] }[L.by];
  const gOrder = k => { if (L.by === 'part' || (L.by !== 'dc' && /^(Soprano|Alto|Tenor|Bass|Part not set)$/.test(k))) return String(PART_ORDER[Object.keys(PARTS).find(p => PARTS[p] === k) || '']); if (L.by === 'position') return String(YPC_POS.indexOf(k) < 0 ? 99 : 10 + YPC_POS.indexOf(k)); return k.startsWith('(') ? '~' + k : k.toLowerCase(); };
  // groups: [{ key:[..], items }]
  let groups = [{ key: [], items: S }];
  if (keyOf) { const m = new Map(); for (const s of S) { const k = keyOf(s); const id = k.join('\u0001'); if (!m.has(id)) m.set(id, { key: k, items: [] }); m.get(id).items.push(s); } groups = [...m.values()].sort((a, b) => { for (let i = 0; i < a.key.length; i++) { const x = gOrder(a.key[i]), y = gOrder(b.key[i]); if (x !== y) return x < y ? -1 : 1; } return 0; }); }
  return { L, S, groups };
}
const showPh = () => listState().phone && lvl('contacts') >= 1;
function listCols() {
  const L = listState(); const c = [['No.', (s, i) => i + 1], ['Title', s => s.title || ''], ['Full name', s => s.name], ['Part', s => PARTS[partOf(s)] || '']];
  if (L.by !== 'congregation' && L.by !== 'dc' && L.by !== 'cp') c.push(['Congregation', s => s.congregation || '']);
  if (!['district', 'dc', 'dp', 'zd'].includes(L.by)) c.push(['District', s => s.district || '']);
  if (!L.area) c.push(['Apostle Area', s => areaName(s.areaId).replace(/^Lusaka /, '')]);
  if (L.cols === 'more') { c.push(['Member no.', s => s.memberNo || '']); c.push(['Gender', s => ({ F: 'F', M: 'M' })[s.gender] || '']); c.push(['YPC position', s => s.position || '']); c.push(['Other activities', s => s.activities || '']); }
  if (showPh()) c.push(['Phone', s => showPhone((getDoc('singerPrivate', s.id) || {}).phone || '')]);
  return c;
}
const partCounts = L => { const c = { S: 0, A: 0, T: 0, B: 0, '': 0 }; L.forEach(s => c[partOf(s)]++); return c; };
const partSummary = L => { const c = partCounts(L); return `S ${c.S} · A ${c.A} · T ${c.T} · B ${c.B}${c[''] ? ' · not set ' + c[''] : ''}`; };
function listTitle() {
  const L = listState(); const by = (LIST_BY.find(x => x[0] === L.by) || [])[1];
  return { title: `${L.area ? areaName(L.area) : SET().regionName + ' region'} – singers${L.district ? ' · ' + L.district + ' District' : ''}`, sub: [L.by ? 'Arranged by ' + by.toLowerCase() : 'A–Z', L.part ? (PARTS[L.part] || 'No part yet') + 's only' : '', L.pos ? (L.pos === 'any' ? 'YPC coordinators only' : L.pos + 's only') : '', L.status === 'all' ? 'active and inactive' : L.status === 'inactive' ? 'inactive only' : 'active members'].filter(Boolean).join(' · ') };
}
PAGES.lists = () => {
  if (!isLeader()) return `<div class="card">${emptyBox('', 'Only leaders can see the lists.')}</div>`;
  const { L, S, groups } = listData(); const cols = listCols(); const T = listTitle();
  const dists = L.area ? distsOf(L.area).map(d => d.name).sort() : uniq(SET().areas.flatMap(a => (a.districts || []).map(d => d.name))).sort();
  const opt = (k, opts, v, lockArea) => `<select ${lockArea ? 'disabled' : ''} onchange="listState()['${k}']=this.value${k === 'area' ? ";listState().district=''" : ''};render()">${opts.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  let body = ''; let n = 0;
  const sub2 = ['dc', 'dp', 'cp', 'zd'].includes(L.by);
  let lastTop = null;
  for (const g of groups) {
    if (g.key.length) {
      if (sub2 && g.key[0] !== lastTop) { const top = groups.filter(x => x.key[0] === g.key[0]).flatMap(x => x.items); body += `<tr class="grp"><td colspan="${cols.length}">${esc(g.key[0])} <span style="font-weight:400">· ${top.length} · ${partSummary(top)}</span></td></tr>`; lastTop = g.key[0]; }
      const label = sub2 ? g.key[1] : g.key[0];
      body += `<tr class="${sub2 ? 'tot' : 'grp'}"><td colspan="${cols.length}">${sub2 ? '&nbsp;&nbsp;' : ''}${esc(label)} <span style="font-weight:400">· ${g.items.length}${(L.by === 'part' || L.by === 'dp' || L.by === 'cp') ? '' : ' · ' + partSummary(g.items)}</span></td></tr>`;
    }
    g.items.forEach((s, i) => { n++; body += `<tr onclick="go('singer','${s.id}')" style="cursor:pointer">${cols.map(([h, f]) => `<td${h === 'No.' ? ' class="n mut"' : ''}>${h === 'Part' && partOf(s) ? partChip(partOf(s)) : esc(f(s, i))}</td>`).join('')}</tr>`; });
  }
  return backLink('#/singers', 'Singers') + pageHead('Lists', `${plural(S.length, 'singer')} · ${partSummary(S)}`, exportBtns('listPDF()', 'listXLS()') + `<button class="btn g sm" onclick="cardsSheet(listData().S.map(s=>s.id))">${ic('user', 16)}ID cards</button>`) +
    `<div class="card"><div class="f2">
      ${fld('Apostle Area', opt('area', areaOpts('Whole region'), L.area, isArea() && !isRegional()))}
      ${fld('Rector District', opt('district', [['', 'All districts']].concat(dists.map(d => [d, d])), L.district))}
      ${fld('Arrange by', opt('by', LIST_BY, L.by))}${fld('Order inside each group', opt('sort', LIST_SORT, L.sort))}
      ${fld('Voice part', opt('part', [['', 'All parts'], ...Object.entries(PARTS), ['-', 'No part yet']], L.part))}${fld('Members', opt('status', [['active', 'Active'], ['inactive', 'Inactive'], ['all', 'All']], L.status))}
      ${fld('YPC position', opt('pos', [['', 'Everyone'], ['any', 'Coordinators only'], ...YPC_POS.map(p => [p, p])], L.pos))}${fld('Columns', opt('cols', [['std', 'Standard'], ['more', 'More (gender, position, activities)']], L.cols))}
    </div>${lvl('contacts') >= 1 ? `<label class="small" style="display:flex;gap:.4rem;align-items:center;margin-top:.4rem"><input type="checkbox" ${L.phone ? 'checked' : ''} onchange="listState().phone=this.checked;render()" style="width:auto"> Include phone numbers (private – share with care)</label>` : ''}</div>
    <div class="card" style="overflow-x:auto"><h3 style="margin-top:0">${esc(T.title)}</h3><div class="small mut" style="margin-bottom:.5rem">${esc(T.sub)}</div>
    <table class="lt"><thead><tr>${cols.map(([h]) => `<th${h === 'No.' ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${body || `<tr><td colspan="${cols.length}">${emptyBox('', 'No singers match.')}</td></tr>`}</tbody></table></div>`;
};
function listRows(forPdf) {
  const { L, groups } = listData(); const cols = listCols(); const rows = []; const sub2 = ['dc', 'dp', 'cp', 'zd'].includes(L.by); let lastTop = null;
  for (const g of groups) {
    if (g.key.length) {
      if (sub2 && g.key[0] !== lastTop) { const top = groups.filter(x => x.key[0] === g.key[0]).flatMap(x => x.items); rows.push({ group: `${g.key[0]} – ${top.length} (${partSummary(top)})` }); lastTop = g.key[0]; }
      const label = sub2 ? g.key[1] : g.key[0];
      if (sub2) rows.push({ sub: `${label} – ${g.items.length}${L.by === 'dc' || L.by === 'zd' ? ' (' + partSummary(g.items) + ')' : ''}` }); else rows.push({ group: `${label} – ${g.items.length}${L.by === 'part' ? '' : ' (' + partSummary(g.items) + ')'}` });
    }
    g.items.forEach((s, i) => rows.push(cols.map(([, f]) => f(s, i))));
  }
  return { head: cols.map(c => c[0]), rows };
}
function listSummary() {
  const { L, S, groups } = listData(); const head = [L.by ? (LIST_BY.find(x => x[0] === L.by) || [])[1] : 'All', 'Soprano', 'Alto', 'Tenor', 'Bass', 'Not set', 'Total'];
  const rows = groups.map(g => { const c = partCounts(g.items); return [g.key.join(' – ') || 'All singers', c.S, c.A, c.T, c.B, c[''], g.items.length]; });
  const c = partCounts(S); rows.push({ total: ['Total', c.S, c.A, c.T, c.B, c[''], S.length] });
  return { head, rows };
}
function listPDF() {
  const T = listTitle(); const t = listRows(true); const s = listSummary();
  savePDF(T.title, T.title, T.sub + ` · ${plural(listData().S.length, 'singer')}`, [{ table: { ...t, small: t.head.length > 7, cols: { 0: { cellWidth: 9, halign: 'right' } } } }, { h: 'Summary by voice part' }, { table: { ...s, cols: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } } } }], { landscape: t.head.length > 7 });
}
function listXLS() { const T = listTitle(); const t = listRows(); const s = listSummary(); saveXlsx(T.title, [{ name: 'List', title: T.title, sub: T.sub, ...t }, { name: 'Summary', title: T.title + ' – summary', sub: T.sub, ...s }]); }

/* ===================== Dashboards: one per Apostle Area and one for the whole region ===================== */
const qOf = d => { const p = parseDay(d); return p ? { y: p.getFullYear(), q: Math.floor(p.getMonth() / 3) + 1 } : null; };
const qRange = (y, q) => [`${y}-${pad2((q - 1) * 3 + 1)}-01`, isoDay(new Date(y, q * 3, 0))];
const curQ = () => qOf(today());
const qName = (y, q) => `${['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'][q - 1]} ${y}`;
const qKey = (y, q) => `${y}Q${q}`;
const inRange = (d, [a, b]) => !!d && d >= a && d <= b;
const isNewIn = (s, r) => s.source !== 'ypc' && inRange(s.joined, r);   // the YPC register's form dates are not joining dates
const scopeSingers = aid => activeSingers().filter(s => !aid || s.areaId === aid);
/* attendance of a group of singers in rehearsals (optionally between two days) */
function groupAttendance(ids, range) {
  const set = new Set(ids); const per = [];
  for (const r of all('rehearsals')) {
    if (range && !inRange(r.date, range)) continue;
    let p = 0, t = 0; for (const [sid, v] of Object.entries(r.attendance || {})) { if (!set.has(sid) || v === 'E') continue; t++; if (v === 'P' || v === 'L') p++; }
    if (t) per.push({ r, p, t, pct: Math.round(p * 100 / t) });
  }
  per.sort(by(x => x.r.date)); const P = sum(per, 'p'), T = sum(per, 't');
  return { per, pct: T ? Math.round(P * 100 / T) : null, held: per.length };
}
function dashStats(aid) {
  const S = scopeSingers(aid); const ids = S.map(s => s.id); const Q = curQ(); const qr = qRange(Q.y, Q.q);
  const congsListed = aid ? distsOf(aid).flatMap(d => d.congs || []) : SET().areas.flatMap(a => (a.districts || []).flatMap(d => d.congs || []));
  const congsWith = new Set(S.map(s => s.congregation).filter(Boolean));
  const coordCongs = new Set(S.filter(s => /^Congregation YPC Coordinator$/.test(s.position || '')).map(s => s.congregation));
  const d90 = [isoDay(new Date(Date.now() - 90 * 864e5)), today()];
  return { S, ids, Q, qr, parts: partCounts(S), att90: groupAttendance(ids, d90), attAll: groupAttendance(ids), newQ: S.filter(s => isNewIn(s, qr)).length, tested: S.filter(s => s.voice).length,
    coords: S.filter(s => s.position).length, congsListed: congsListed.length, congsWith: congsWith.size, coordCongs: [...coordCongs].filter(c => congsListed.includes(c)).length,
    female: S.filter(s => s.gender === 'F').length, male: S.filter(s => s.gender === 'M').length, inactive: all('singers').filter(s => s.status === 'inactive' && (!aid || s.areaId === aid)).length };
}
const kpi = (v, label, sub, cls = '') => `<div class="kpi ${cls}"><b>${v}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
const pctOf = (a, b) => b ? Math.round(a * 100 / b) : 0;
PAGES.dash = ([scope]) => {
  if (!isLeader()) return `<div class="card">${emptyBox('', 'Dashboards are for leaders.')}</div>`;
  if (!scope) scope = isArea() && !isRegional() ? myArea() : 'region';
  if (isArea() && !isRegional() && scope !== myArea()) scope = myArea();
  const aid = scope === 'region' ? '' : scope; const st = dashStats(aid); const S = st.S;
  const tabsH = `<div class="rtab">${(isRegional() || !isArea() ? [['region', 'Whole region']] : []).concat(SET().areas.filter(a => isRegional() || !isArea() || a.id === myArea()).map(a => [a.id, a.name.replace(/^Lusaka /, '')])).map(([k, t]) => `<a class="btn ${k === scope ? '' : 'o'} sm" href="#/dash/${k}">${esc(t)}</a>`).join('')}</div>`;
  let h = backLink('#/leadership', 'Leadership') + pageHead(aid ? areaName(aid) : SET().regionName + ' region', `Dashboard · ${fmtDay(today(), 1)}`, `<button class="btn g sm" onclick="dashPDF('${scope}')">${ic('download', 16)}PDF</button><button class="btn g sm" onclick="dashXLS('${scope}')">${ic('download', 16)}Excel</button>`) + tabsH;
  h += `<div class="kgrid">${kpi(S.length, 'Active members', st.inactive ? st.inactive + ' inactive' : '', 'c1')}${kpi(st.newQ, 'New this quarter', qName(st.Q.y, st.Q.q))}${kpi(st.att90.pct == null ? '–' : st.att90.pct + '%', 'Attendance', st.att90.held ? `last 90 days · ${plural(st.att90.held, 'practice')}` : 'no registers yet', 'c3')}${kpi(pctOf(st.tested, S.length) + '%', 'Voice tested', `${st.tested} of ${S.length}`)}${kpi(st.coords, 'YPC coordinators', `${st.coordCongs} of ${st.congsListed} congregations have one`)}${kpi(st.congsWith + '/' + st.congsListed, 'Congregations with members', '')}</div>`;
  h += `<div class="grid"><div class="card"><h3>Voice parts</h3>${partBar(st.parts)}<p class="tiny mut">A balanced choir is roughly 30% Soprano, 25% Alto, 20% Tenor, 25% Bass.</p></div>
    <div class="card"><h3>Gender</h3>${hbars([{ label: 'Female', value: st.female }, { label: 'Male', value: st.male }, ...(S.length - st.female - st.male ? [{ label: 'Not set', value: S.length - st.female - st.male, color: 'var(--sf3)' }] : [])])}</div>`;
  if (!aid) {
    h += `<div class="card"><h3>Members by Apostle Area</h3>${hbars(SET().areas.map(a => { const L = S.filter(s => s.areaId === a.id); return { label: a.name.replace(/^Lusaka /, ''), sub: partSummary(L), value: L.length, href: '#/dash/' + a.id }; }))}</div>`;
    const D = {}; S.forEach(s => { const k = s.district || '(no district)'; D[k] = (D[k] || 0) + 1; });
    h += `<div class="card"><h3>Biggest districts</h3>${hbars(Object.entries(D).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => ({ label: k, value: v })), { total: S.length })}</div>`;
  } else {
    const D = distsOf(aid).map(d => { const L = S.filter(s => s.district === d.name); return { label: d.name, sub: `${(d.congs || []).length} congregations · ${partSummary(L)}`, value: L.length }; }); const none = S.filter(s => !distsOf(aid).some(d => d.name === s.district)).length;
    if (none) D.push({ label: 'Not in the list', value: none, color: 'var(--sf3)' });
    h += `<div class="card"><h3>Members by Rector District</h3>${hbars(D.sort((a, b) => b.value - a.value), { total: S.length })}</div>`;
    const C = {}; S.forEach(s => { const k = s.congregation || '(not set)'; C[k] = (C[k] || 0) + 1; });
    const CL = Object.entries(C).sort((a, b) => b[1] - a[1]);
    h += `<div class="card"><h3>Biggest congregations</h3>${hbars(CL.slice(0, 10).map(([k, v]) => ({ label: k, value: v })), { total: S.length })}${CL.length > 10 ? `<p class="tiny mut">${CL.length - 10} more congregations – see <a href="#/lists">Lists</a>.</p>` : ''}</div>`;
    const listed = distsOf(aid).flatMap(d => (d.congs || []).map(c => [c, d.name])); const empty = listed.filter(([c]) => !C[c]);
    h += `<div class="card"><h3>Congregations with no members yet <span class="chip">${empty.length}</span></h3>${empty.length ? `<div class="small">${empty.map(([c, d]) => `${esc(c)} <span class="mut">(${esc(d)})</span>`).join(' · ')}</div>` : '<p class="small mut">Every congregation in the list has members.</p>'}</div>`;
  }
  const att = st.attAll.per.slice(-12);
  h += `<div class="card"><h3>Attendance – last ${plural(att.length, 'practice')}</h3>${vcols(att.map(x => ({ label: fmtDay(x.r.date).replace(/ \d{4}$/, ''), value: x.pct, tip: `${fmtDay(x.r.date)} · ${x.r.venue || ''}: ${x.p} of ${x.t} present (${x.pct}%)` })), { max: 100, fmt: v => v + '%', label: 'attendance' })}</div>`;
  const months = []; for (let i = 11; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); months.push(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`); }
  h += `<div class="card"><h3>New members per month</h3><p class="tiny mut" style="margin-top:-.3rem">Members loaded from the YPC registration forms are not counted as new.</p>${vcols(months.map(m => ({ label: MON[+m.slice(5) - 1], value: S.filter(s => s.source !== 'ypc' && (s.joined || '').startsWith(m)).length, tip: `${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}: ${S.filter(s => s.source !== 'ypc' && (s.joined || '').startsWith(m)).length} joined` })), { label: 'new members' })}</div>`;
  const P = YPC_POS.map(p => ({ label: p.replace(' YPC Coordinator', '').replace('Assistant', 'Asst.'), value: S.filter(s => s.position === p).length })).filter(x => x.value);
  h += `<div class="card"><h3>YPC coordinators</h3>${hbars(P, { pct: false })}<a class="small" href="#/leadership/ypc">See all coordinators →</a></div>`;
  if (can.seeMoney()) { const y = String(st.Q.y); const C = all('contributions').filter(c => (c.date || '').startsWith(y) && (!aid || c.areaId === aid)); h += `<div class="card"><h3>Contributions ${y}</h3>${aid ? `<p style="font-size:1.6rem;margin:.2rem 0"><b>${money(sum(C, 'amount'))}</b></p>` : hbars(SET().areas.map(a => ({ label: a.name.replace(/^Lusaka /, ''), value: sum(C.filter(c => c.areaId === a.id), 'amount') })), { fmt: money, pct: false })}</div>`; }
  h += `</div>`;
  if (!aid) h += regionCompareCard(st.Q);
  return h;
};
function regionCompare(Q) {
  return SET().areas.map(a => { const st = dashStats(a.id); const r = getDoc('reports', `${a.id}_${qKey(Q.y, Q.q)}`); return { a, st, r }; });
}
function regionCompareCard(Q) {
  const R = regionCompare(Q);
  return `<div class="card" style="overflow-x:auto"><h3>Apostle Areas side by side</h3><table class="lt"><thead><tr><th>Area</th><th class="n">Members</th><th class="n">S</th><th class="n">A</th><th class="n">T</th><th class="n">B</th><th class="n">New (qtr)</th><th class="n">Attendance</th><th class="n">Voice tested</th><th>${qName(Q.y, Q.q)} report</th></tr></thead><tbody>${R.map(({ a, st, r }) => `<tr><td><a href="#/dash/${a.id}">${esc(a.name.replace(/^Lusaka /, ''))}</a></td><td class="n">${st.S.length}</td><td class="n">${st.parts.S}</td><td class="n">${st.parts.A}</td><td class="n">${st.parts.T}</td><td class="n">${st.parts.B}</td><td class="n">${st.newQ}</td><td class="n">${st.att90.pct == null ? '–' : st.att90.pct + '%'}</td><td class="n">${pctOf(st.tested, st.S.length)}%</td><td>${repChip(r)}</td></tr>`).join('')}</tbody></table></div>`;
}
function dashBlocks(scope) {
  const aid = scope === 'region' ? '' : scope; const st = dashStats(aid); const S = st.S; const B = [];
  B.push({ kv: [['Active members', S.length + (st.inactive ? ` (${st.inactive} inactive)` : '')], ['New this quarter', `${st.newQ} (${qName(st.Q.y, st.Q.q)})`], ['Attendance, last 90 days', st.att90.pct == null ? 'no registers yet' : `${st.att90.pct}% over ${plural(st.att90.held, 'practice')}`], ['Voice tested', `${st.tested} of ${S.length} (${pctOf(st.tested, S.length)}%)`], ['YPC coordinators', `${st.coords} · ${st.coordCongs} of ${st.congsListed} congregations have a Congregation YPC Coordinator`], ['Congregations with members', `${st.congsWith} of ${st.congsListed}`], ['Gender', `Female ${st.female} · Male ${st.male}`]] });
  B.push({ h: 'Voice parts' }, { table: { head: ['Soprano', 'Alto', 'Tenor', 'Bass', 'Not set', 'Total'], rows: [[st.parts.S, st.parts.A, st.parts.T, st.parts.B, st.parts[''], S.length]] } });
  if (!aid) { B.push({ h: 'Apostle Areas' }, { table: { head: ['Area', 'Members', 'S', 'A', 'T', 'B', 'New (qtr)', 'Attendance', 'Voice tested'], rows: regionCompare(st.Q).map(({ a, st: x }) => [a.name, x.S.length, x.parts.S, x.parts.A, x.parts.T, x.parts.B, x.newQ, x.att90.pct == null ? '–' : x.att90.pct + '%', pctOf(x.tested, x.S.length) + '%']) } }); }
  const dl = aid ? distsOf(aid).map(d => d.name) : SET().areas.flatMap(a => uniq(S.filter(s => s.areaId === a.id).map(s => s.district || '(no district)')).sort().map(d => d + '\u0001' + a.id));
  B.push({ h: 'Members by Rector District' }, { table: { head: [...(aid ? [] : ['Area']), 'District', 'S', 'A', 'T', 'B', 'Not set', 'Total'], rows: dl.map(k => { const [d, a] = k.split('\u0001'); const L = S.filter(s => (s.district || '(no district)') === d && (!a || s.areaId === a)); const c = partCounts(L); return [...(aid ? [] : [areaName(a).replace(/^Lusaka /, '')]), d, c.S, c.A, c.T, c.B, c[''], L.length]; }).filter(r => r[r.length - 1] || aid).concat([{ total: [...(aid ? [] : ['']), 'Total', st.parts.S, st.parts.A, st.parts.T, st.parts.B, st.parts[''], S.length] }]) } });
  return { title: `${aid ? areaName(aid) : SET().regionName + ' region'} – dashboard`, B, st };
}
function dashPDF(scope) { const { title, B } = dashBlocks(scope); savePDF(title, title, fmtDay(today(), 1), B); }
function dashXLS(scope) { const { title, B } = dashBlocks(scope); const sheets = [{ name: 'Summary', title, sub: fmtDay(today(), 1), head: ['Measure', 'Value'], rows: B[0].kv }]; B.filter(b => b.table).forEach((b, i) => sheets.push({ name: ['Voice parts', 'Areas', 'Districts'][scope === 'region' ? i : i === 0 ? 0 : 2], title, head: b.table.head, rows: b.table.rows })); saveXlsx(title, sheets); }

/* ===================== Quarterly reports: each Apostle Area sends one; the region accepts or returns it, then compiles one region report ===================== */
const REP_TEXT = [
  ['summary', 'General overview of the quarter'],
  ['achievements', 'Achievements and highlights'],
  ['literacy', 'Music literacy and training (classes, lessons, exams)'],
  ['visits', 'Visits, workshops and joint activities'],
  ['challenges', 'Challenges'],
  ['support', 'Recommendations and support needed from the region'],
  ['finance', 'Finance – notes'],
  ['next', 'Plans for the next quarter'],
];
const REG_TEXT = [['overview', 'Regional overview'], ...REP_TEXT.filter(x => x[0] !== 'summary'), ['regional', 'Region resolutions and way forward']];
const REP_ST = { draft: ['Draft', ''], sent: ['Sent – waiting', 'warn'], returned: ['Sent back', 'bad'], accepted: ['Accepted', 'ok'], final: ['Final', 'ok'] };
const repChip = r => { const [t, c] = r ? REP_ST[r.status] || REP_ST.draft : ['Not started', '']; return `<span class="chip ${c}">${t}</span>`; };
const repId = (aid, key) => `${aid}_${key}`;
const canRep = aid => lvl('reports') >= 2 && (aid === 'region' ? !isArea() || isRegional() : inA({ areaId: aid }));
const repRegional = () => lvl('reports') >= 2 && (isRegional() || isAdmin());
const keyYQ = key => { const m = /^(\d{4})Q(\d)$/.exec(key || ''); return m ? { y: +m[1], q: +m[2] } : null; };
const lastQ = () => { const c = curQ(); return c.q === 1 ? { y: c.y - 1, q: 4 } : { y: c.y, q: c.q - 1 }; };
const dueOf = key => (getDoc('reports', repId('region', key)) || {}).due || '';
const coordOf = (aid, pos) => all('singers').filter(s => s.position === pos && leadArea(s) === aid && s.status !== 'inactive').map(s => (s.title ? s.title + ' ' : '') + s.name);

/* numbers the app fills in by itself (the leader may correct them) */
function repNumbers(aid, y, q) {
  const qr = qRange(y, q); const S = scopeSingers(aid); const c = partCounts(S); const att = groupAttendance(S.map(s => s.id), qr);
  const C = all('contributions').filter(x => x.areaId === aid && inRange(x.date, qr));
  return {
    members: S.length, S: c.S, A: c.A, T: c.T, B: c.B, notSet: c[''], female: S.filter(s => s.gender === 'F').length, male: S.filter(s => s.gender === 'M').length,
    newMembers: S.filter(s => isNewIn(s, qr)).length, inactive: all('singers').filter(s => s.areaId === aid && s.status === 'inactive').length,
    practices: att.held, attendance: att.pct == null ? '' : att.pct, tested: S.filter(s => s.voice).length, coordinators: S.filter(s => s.position).length,
    contributions: sum(C, 'amount'), spent: sum(spendIn(aid, 0, qr), x => +x.amount || 0),
    districts: distsOf(aid).map(d => { const L = S.filter(s => s.district === d.name); const k = partCounts(L); return { d: d.name, congs: (d.congs || []).length, withM: uniq(L.map(s => s.congregation)).length, S: k.S, A: k.A, T: k.T, B: k.B, n: L.length, coord: L.filter(s => s.position === 'District YPC Coordinator').map(s => s.name).join(', ') }; }),
  };
}
function repActs(aid, y, q) {
  const qr = qRange(y, q); const ids = new Set(scopeSingers(aid).map(s => s.id)); const R = [];
  progItems(aid).filter(e => inRange(e.date, qr)).forEach(e => R.push({ date: e.date, act: e.title, venue: e.venue || '', att: '', notes: e.fromPlan ? 'From the action plan' : (e.notes || '') }));
  all('rehearsals').filter(r => inRange(r.date, qr)).forEach(r => { const n = Object.entries(r.attendance || {}).filter(([s, v]) => ids.has(s) && (v === 'P' || v === 'L')).length; if (n || r.areaId === aid) R.push({ date: r.date, act: (r.type === 'sectional' ? 'Sectional practice' : 'Practice') + (r.concertId ? ' – ' + ((getDoc('concerts', r.concertId) || {}).name || '') : ''), venue: r.venue || '', att: n, notes: '' }); });
  return R.sort(by('date'));
}
function repPlanRows(aid, y, q) {
  const qr = qRange(y, q);
  return all('aplan').filter(p => p.areaId === aid && +p.year === y && (!p.start || p.start <= qr[1]) && (!p.end || p.end >= qr[0]) && (p.start || p.end)).sort(by(p => p.start || p.end)).map(p => ({ id: p.id, act: p.activity, who: p.who || '', when: [p.start, p.end].filter(Boolean).map(d => fmtDay(d)).join(' – '), status: p.status || 'planned', notes: p.notes || '' }));
}
function newAreaReport(aid, y, q) {
  return { kind: 'area', areaId: aid, year: y, q, status: 'draft', nums: repNumbers(aid, y, q), acts: repActs(aid, y, q), plan: repPlanRows(aid, y, q), text: {}, reporter: coordOf(aid, 'Area YPC Coordinator')[0] || '', assistants: coordOf(aid, 'Assistant Area YPC Coordinator').join(', '), log: [] };
}

/* ---------- the reports page ---------- */
PAGES.reports = ([sub, a, b]) => {
  if (lvl('reports') < 1) return `<div class="card">${emptyBox('lock', 'You do not have access to reports. Ask an admin (Settings → Access controls).')}</div>`;
  if (sub === 'area') return areaReportPage(a, b);
  if (sub === 'region') return regionReportPage(a);
  const Q = keyYQ(VS.repq) || lastQ(); const key = qKey(Q.y, Q.q); const due = dueOf(key);
  const qs = []; for (let i = -1; i < 7; i++) { const d = new Date(); d.setMonth(d.getMonth() - i * 3); const x = qOf(isoDay(d)); qs.push([qKey(x.y, x.q), qName(x.y, x.q)]); }
  const areas = SET().areas.filter(x => !isArea() || isRegional() || x.id === myArea());
  const rr = getDoc('reports', repId('region', key));
  let h = backLink('#/leadership', 'Leadership') + pageHead('Quarterly reports', 'Each Apostle Area sends one report a quarter. The region accepts it or sends it back, then compiles the region report.', `<button class="btn g sm" onclick="blankReportPDF()">${ic('file', 16)}Blank form</button>`);
  h += `<div class="card"><div class="bar"><select onchange="VS.repq=this.value;render()" style="width:auto">${qs.map(([k, t]) => `<option value="${k}"${k === key ? ' selected' : ''}>${t}</option>`).join('')}</select><span class="sp small ${due && due < today() ? '' : 'mut'}">${due ? `Due <b>${fmtDay(due, 1)}</b>${due < today() ? ' – past' : ''}` : 'No due date set yet'}</span>${repRegional() ? `<button class="btn g sm" onclick="setRepDue('${key}')">${ic('calendar', 16)}${due ? 'Change' : 'Set'} due date</button>` : ''}</div></div>`;
  h += areas.map(ar => { const r = getDoc('reports', repId(ar.id, key)); const late = due && due < today() && (!r || ['draft', 'returned'].includes(r.status)); return `<a class="card row tap" href="#/reports/area/${ar.id}/${key}" style="text-decoration:none;color:inherit;display:flex">${tileIc('clipboard', 'blue')}<div class="grow"><b>${esc(ar.name)}</b><div class="small mut">${r && r.sentAt ? 'Sent ' + fmtDay(r.sentAt.slice(0, 10)) + ' · ' : ''}${esc(r ? r.reporter || '' : coordOf(ar.id, 'Area YPC Coordinator')[0] || '')}${late ? ' · <b style="color:var(--bad)">late</b>' : ''}</div></div>${repChip(r)}</a>`; }).join('');
  if (!isArea() || isRegional()) { const acc = SET().areas.filter(ar => (getDoc('reports', repId(ar.id, key)) || {}).status === 'accepted').length; h += `<a class="card row tap" href="#/reports/region/${key}" style="text-decoration:none;color:inherit;display:flex">${tileIc('chart', 'purple')}<div class="grow"><b>Region report – ${qName(Q.y, Q.q)}</b><div class="small mut">${acc} of ${SET().areas.length} Area reports accepted</div></div>${rr && rr.compiledAt ? repChip({ status: rr.status || 'draft' }) : '<span class="chip">Not compiled</span>'}</a>`; }
  return h;
};
function setRepDue(key) {
  const Q = keyYQ(key); const cur = dueOf(key) || isoDay(new Date(Q.y, Q.q * 3, 14));
  const bd = sheet('Due date – ' + qName(Q.y, Q.q), `<form id="rdf">${fld('Area reports are due on', inp('due', cur, 'type="date" required'))}<p class="small mut">Area leaders see this date on their report.</p><div class="bar end"><button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#rdf', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  f.onsubmit = e => { e.preventDefault(); const due = formData(f).due; const id = repId('region', key); if (getDoc('reports', id)) DB.update('reports', id, { due }); else DB.set('reports', id, { kind: 'region', areaId: 'region', year: Q.y, q: Q.q, status: 'draft', due, text: {} }); closeSheet(); toast('Due date saved'); };
}

/* ---------- an Area's report ---------- */
function areaReportPage(aid, key) {
  const ar = SET().areas.find(x => x.id === aid); const Q = keyYQ(key); if (!ar || !Q) return `<div class="card">${emptyBox('', 'Report not found.')}</div>`;
  if (isArea() && !isRegional() && aid !== myArea()) return `<div class="card">${emptyBox('lock', 'You can only open your own Area\'s report.')}</div>`;
  const id = repId(aid, key); const saved = getDoc('reports', id); const r = saved || newAreaReport(aid, Q.y, Q.q);
  const edit = canRep(aid) && (!saved || ['draft', 'returned'].includes(saved.status)); const due = dueOf(key); const N = r.nums || {};
  const ni = (k, label) => `<label class="fld"><span>${label}</span>${edit ? `<input name="n_${k}" value="${esc(N[k] == null ? '' : N[k])}" inputmode="numeric">` : `<b>${esc(N[k] == null || N[k] === '' ? '–' : N[k])}</b>`}</label>`;
  const ti = (k, label) => `<label class="fld"><span>${label}</span>${edit ? txa('t_' + k, (r.text || {})[k], 'rows="3"') : `<div style="white-space:pre-wrap">${esc((r.text || {})[k] || '–')}</div>`}</label>`;
  let h = backLink('#/reports', 'Quarterly reports') + pageHead(`${ar.name} – ${qName(Q.y, Q.q)}`, `Quarterly report ${repChip(saved)}${due ? ` · due ${fmtDay(due)}` : ''}`, saved ? exportBtns(`repPDF('${id}')`, `repXLS('${id}')`) : '');
  if (saved && saved.status === 'returned' && saved.returnNote) h += `<div class="note" style="border-color:var(--bad)">${ic('alert', 18)}<span><b>Sent back by the region:</b> ${esc(saved.returnNote)}</span></div>`;
  if (saved && saved.status === 'sent' && repRegional()) h += `<div class="card"><div class="bar"><span class="sp small">Sent ${fmtDay((saved.sentAt || '').slice(0, 10))} by ${esc(saved.sentByName || '')}. Check it, then:</span><button class="btn o sm" onclick="repReturn('${id}')">Send back</button><button class="btn ok sm" onclick="repAccept('${id}')">${ic('check', 16)}Accept</button></div></div>`;
  if (saved && saved.status === 'accepted' && repRegional()) h += `<div class="card small mut">Accepted ${fmtDay((saved.acceptedAt || '').slice(0, 10))}. <a href="javascript:repReturn('${id}')">Send back for changes</a></div>`;
  if (!edit && !saved) return h + `<div class="card">${emptyBox('clipboard', 'This Area has not started its report yet.')}</div>`;
  h += `<form id="repf"><div class="card"><h3 style="margin-top:0">A. Details</h3><div class="f2">${fld('Area YPC Coordinator (reporting)', edit ? inp('reporter', r.reporter) : `<b>${esc(r.reporter || '–')}</b>`)}${fld('Assistant coordinators', edit ? inp('assistants', r.assistants) : `<b>${esc(r.assistants || '–')}</b>`)}</div></div>
  <div class="card"><div class="bar"><h3 class="sp" style="margin:0">B. Membership</h3>${edit ? `<button type="button" class="btn g sm" onclick="repRefresh('${aid}','${key}')">${ic('refresh', 16)}Fill in again from the app</button>` : ''}</div><p class="tiny mut">Filled in by the app from the singers' records – correct anything that is wrong.</p>
    <div class="f3">${ni('members', 'Active members')}${ni('newMembers', 'New members this quarter')}${ni('S', 'Sopranos')}${ni('A', 'Altos')}${ni('T', 'Tenors')}${ni('B', 'Basses')}${ni('notSet', 'Voice part not set')}${ni('female', 'Female')}${ni('male', 'Male')}${ni('inactive', 'Inactive members')}${ni('tested', 'Voice tested')}${ni('coordinators', 'YPC coordinators')}</div>
    <div style="overflow-x:auto"><table class="lt" style="margin-top:.6rem"><thead><tr><th>District</th><th class="n">Congs</th><th class="n">With members</th><th class="n">S</th><th class="n">A</th><th class="n">T</th><th class="n">B</th><th class="n">Total</th><th>District YPC Coordinator</th></tr></thead><tbody>${(N.districts || []).map(d => `<tr><td>${esc(d.d)}</td><td class="n">${d.congs}</td><td class="n">${d.withM}</td><td class="n">${d.S}</td><td class="n">${d.A}</td><td class="n">${d.T}</td><td class="n">${d.B}</td><td class="n"><b>${d.n}</b></td><td>${esc(d.coord || '')}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h3 style="margin-top:0">C. Practices and attendance</h3><div class="f3">${ni('practices', 'Practices held')}${ni('attendance', 'Average attendance (%)')}</div></div>
  <div class="card"><div class="bar"><h3 class="sp" style="margin:0">D. Activities and events held</h3>${edit ? `<button type="button" class="btn g sm" onclick="repRowAdd('acts')">${ic('plus', 16)}Add</button>` : ''}</div>${repRowsTable('acts', r.acts || [], [['date', 'Date', 'date'], ['act', 'Activity'], ['venue', 'Venue'], ['att', 'Attended', 'num'], ['notes', 'Notes']], edit)}</div>
  <div class="card"><h3 style="margin-top:0">E. Action plan progress</h3>${repRowsTable('plan', r.plan || [], [['act', 'Activity'], ['who', 'Responsible'], ['when', 'When'], ['status', 'Status', 'status'], ['notes', 'Progress notes']], edit, true)}${!(r.plan || []).length ? `<p class="small mut">No action plan activities fall in this quarter. <a href="#/plans/${aid}/${Q.y}">Open the ${Q.y} action plan</a></p>` : ''}</div>
  <div class="card"><h3 style="margin-top:0">F. Finance</h3><div class="f3">${ni('contributions', `Contributions received (${SET().currency || 'K'})`)}${ni('spent', `Spent on plan activities (${SET().currency || 'K'})`)}</div></div>
  <div class="card"><h3 style="margin-top:0">G. Report</h3>${REP_TEXT.map(([k, l]) => ti(k, l)).join('')}</div>
  ${edit ? `<div class="bar end" style="margin-bottom:1rem"><button type="button" class="btn o" onclick="repSave('${aid}','${key}',false)">Save draft</button><button type="button" class="btn" onclick="repSave('${aid}','${key}',true)">${ic('upload', 16)}Send to the region</button></div>` : ''}</form>`;
  if (saved && (saved.log || []).length) h += `<div class="card"><h3>History</h3>${saved.log.slice().reverse().map(l => `<div class="small"><b>${fmtDay(l.at.slice(0, 10))}</b> · ${esc(l.what)}${l.note ? ' – ' + esc(l.note) : ''} <span class="mut">(${esc(l.by || '')})</span></div>`).join('')}</div>`;
  setTimeout(() => { REP_ROWS = { acts: JSON.parse(JSON.stringify(r.acts || [])), plan: JSON.parse(JSON.stringify(r.plan || [])) }; });
  return h;
}
let REP_ROWS = { acts: [], plan: [] };
const PLAN_ST = [['planned', 'Planned'], ['progress', 'In progress'], ['done', 'Done'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled']];
function repRowsTable(k, rows, cols, edit, fixed) {
  if (!rows.length && !edit) return '<p class="small mut">None.</p>';
  return `<div style="overflow-x:auto"><table class="lt" id="rt_${k}"><thead><tr>${cols.map(c => `<th${c[2] === 'num' ? ' class="n"' : ''}>${c[1]}</th>`).join('')}${edit && !fixed ? '<th></th>' : ''}</tr></thead><tbody>${rows.map((r, i) => `<tr>${cols.map(([f, , t]) => `<td>${edit && !(fixed && f !== 'status' && f !== 'notes') ? (t === 'status' ? `<select data-rk="${k}" data-ri="${i}" data-rf="${f}">${PLAN_ST.map(([v, x]) => `<option value="${v}"${v === r[f] ? ' selected' : ''}>${x}</option>`).join('')}</select>` : `<input data-rk="${k}" data-ri="${i}" data-rf="${f}" value="${esc(r[f] == null ? '' : r[f])}" ${t === 'date' ? 'type="date"' : t === 'num' ? 'inputmode="numeric" style="width:4.5rem"' : ''}>`) : t === 'status' ? esc((PLAN_ST.find(x => x[0] === r[f]) || [, r[f]])[1]) : t === 'date' ? esc(fmtDay(r[f])) : esc(r[f] == null ? '' : r[f])}</td>`).join('')}${edit && !fixed ? `<td><button type="button" class="btn o sm" onclick="repRowDel('${k}',${i})">${ic('x', 14)}</button></td>` : ''}</tr>`).join('')}</tbody></table></div>`;
}
function repKeep() { document.querySelectorAll('[data-rk]').forEach(el => { const R = REP_ROWS[el.dataset.rk]; if (R && R[+el.dataset.ri]) R[+el.dataset.ri][el.dataset.rf] = el.value; }); }
function repCollect(aid, key) {
  repKeep(); const f = $('#repf'); const d = formData(f); const saved = getDoc('reports', repId(aid, key)); const Q = keyYQ(key);
  const nums = { ...((saved || {}).nums || repNumbers(aid, Q.y, Q.q)) }; Object.keys(d).filter(k => k.startsWith('n_')).forEach(k => { const v = d[k].trim(); nums[k.slice(2)] = v === '' ? '' : isNaN(+v) ? v : +v; });
  const text = {}; REP_TEXT.forEach(([k]) => text[k] = (d['t_' + k] || '').trim());
  return { kind: 'area', areaId: aid, year: Q.y, q: Q.q, reporter: d.reporter || '', assistants: d.assistants || '', nums, text, acts: REP_ROWS.acts.filter(x => x.act || x.date), plan: REP_ROWS.plan };
}
function repRowAdd(k) { repKeep(); REP_ROWS[k].push({}); const R = REP_ROWS; const tb = $('#rt_' + k + ' tbody'); const cols = [['date', 'Date', 'date'], ['act', 'Activity'], ['venue', 'Venue'], ['att', 'Attended', 'num'], ['notes', 'Notes']]; const tmp = document.createElement('div'); tmp.innerHTML = repRowsTable(k, R[k], cols, true); tb.replaceWith(tmp.querySelector('tbody')); }
function repRowDel(k, i) { repKeep(); REP_ROWS[k].splice(i, 1); const cols = [['date', 'Date', 'date'], ['act', 'Activity'], ['venue', 'Venue'], ['att', 'Attended', 'num'], ['notes', 'Notes']]; const tmp = document.createElement('div'); tmp.innerHTML = repRowsTable(k, REP_ROWS[k], cols, true); $('#rt_' + k + ' tbody').replaceWith(tmp.querySelector('tbody')); }
const logLine = (what, note) => ({ at: nowISO(), by: (ME().name || ME().id), what, note: note || '' });
async function repSave(aid, key, send) {
  const o = repCollect(aid, key); const id = repId(aid, key); const saved = getDoc('reports', id);
  if (send) {
    const miss = ['summary', 'challenges', 'next'].filter(k => !o.text[k]); if (miss.length && !await ask(`Some parts are empty (${miss.map(k => REP_TEXT.find(x => x[0] === k)[1]).join(', ')}). Send anyway?`, 'Send')) return;
    if (!await ask(`Send the ${qName(o.year, o.q)} report of ${areaName(aid)} to the region? You can't change it after sending unless the region sends it back.`, 'Send')) return;
  }
  const status = send ? 'sent' : (saved && saved.status === 'returned' ? 'returned' : 'draft');
  const extra = send ? { sentAt: nowISO(), sentByName: ME().name || ME().id } : {};
  DB.set('reports', id, { ...(saved || {}), ...o, ...extra, status, log: [...((saved || {}).log || []), logLine(send ? 'Sent to the region' : 'Draft saved')].slice(-40) });
  toast(send ? 'Sent to the region' : 'Draft saved'); render();
}
function repRefresh(aid, key) {
  repKeep(); const Q = keyYQ(key); const n = repNumbers(aid, Q.y, Q.q);
  Object.entries(n).forEach(([k, v]) => { const el = document.querySelector(`[name=n_${k}]`); if (el) el.value = v; });
  const have = new Set(REP_ROWS.acts.map(a => a.date + '|' + a.act)); repActs(aid, Q.y, Q.q).forEach(a => { if (!have.has(a.date + '|' + a.act)) REP_ROWS.acts.push(a); }); REP_ROWS.acts.sort(by('date'));
  const old = Object.fromEntries(REP_ROWS.plan.map(p => [p.id, p])); REP_ROWS.plan = repPlanRows(aid, Q.y, Q.q).map(p => old[p.id] ? { ...p, status: old[p.id].status, notes: old[p.id].notes } : p);
  const o = repCollect(aid, key); o.nums.districts = n.districts; const id = repId(aid, key); const saved = getDoc('reports', id);
  DB.set('reports', id, { ...(saved || {}), ...o, status: saved ? saved.status : 'draft', log: [...((saved || {}).log || []), logLine('Numbers filled in from the app')].slice(-40) });
  toast('Filled in from the app'); render();
}
function repAccept(id) { const r = getDoc('reports', id); DB.update('reports', id, { status: 'accepted', acceptedAt: nowISO(), acceptedBy: ME().name || ME().id, log: [...(r.log || []), logLine('Accepted')].slice(-40) }); toast('Accepted'); }
function repReturn(id) {
  const bd = sheet('Send the report back', `<form id="rrf">${fld('What must be corrected?', txa('note', '', 'rows="4" required'))}<div class="bar end"><button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Send back</button></div></form>`);
  const f = $('#rrf', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  f.onsubmit = e => { e.preventDefault(); const note = formData(f).note.trim(); const r = getDoc('reports', id); DB.update('reports', id, { status: 'returned', returnNote: note, log: [...(r.log || []), logLine('Sent back', note)].slice(-40) }); closeSheet(); toast('Sent back to the Area'); };
}

/* ---------- the region report, compiled from the accepted Area reports ---------- */
const NUM_KEYS = [['members', 'Active members'], ['newMembers', 'New members'], ['S', 'Sopranos'], ['A', 'Altos'], ['T', 'Tenors'], ['B', 'Basses'], ['notSet', 'Part not set'], ['female', 'Female'], ['male', 'Male'], ['inactive', 'Inactive'], ['tested', 'Voice tested'], ['coordinators', 'YPC coordinators'], ['practices', 'Practices held'], ['attendance', 'Attendance %'], ['contributions', 'Contributions'], ['spent', 'Spent on plan activities']];
function regionReportPage(key) {
  if (isArea() && !isRegional()) return `<div class="card">${emptyBox('lock', 'The region report is made by the region.')}</div>`;
  const Q = keyYQ(key); const id = repId('region', key); const rr = getDoc('reports', id) || {}; const edit = repRegional() && rr.status !== 'final';
  const A = SET().areas.map(a => ({ a, r: getDoc('reports', repId(a.id, key)) }));
  let h = backLink('#/reports', 'Quarterly reports') + pageHead(`Region report – ${qName(Q.y, Q.q)}`, `${SET().regionName} region ${rr.compiledAt ? repChip({ status: rr.status || 'draft' }) : ''}`, rr.compiledAt ? exportBtns(`regPDF('${key}')`, `regXLS('${key}')`) : '');
  h += `<div class="card"><h3 style="margin-top:0">Area reports</h3>${A.map(({ a, r }) => `<a class="row tap" href="#/reports/area/${a.id}/${key}" style="text-decoration:none;color:inherit"><div class="grow">${esc(a.name)}</div>${repChip(r)}</a>`).join('')}
    ${edit ? `<div class="bar end" style="margin-top:.6rem"><button class="btn" onclick="regCompile('${key}')">${ic('refresh', 16)}${rr.compiledAt ? 'Compile again' : 'Compile the region report'}</button></div><p class="tiny mut">Compiling takes the numbers and the written parts of the <b>accepted</b> Area reports. Compiling again replaces the numbers; written parts you changed are kept unless you choose to replace them.</p>` : ''}</div>`;
  if (!rr.compiledAt) return h;
  const T = rr.totals || {};
  h += `<div class="card" style="overflow-x:auto"><h3 style="margin-top:0">Numbers by Area</h3><table class="lt"><thead><tr><th>Measure</th>${(rr.areas || []).map(x => `<th class="n">${esc(areaName(x).replace(/^Lusaka /, ''))}</th>`).join('')}<th class="n">Region</th></tr></thead><tbody>${NUM_KEYS.map(([k, l]) => `<tr><td>${l}</td>${(rr.areas || []).map(x => `<td class="n">${esc(((rr.byArea || {})[x] || {})[k] ?? '')}</td>`).join('')}<td class="n"><b>${esc(T[k] ?? '')}</b></td></tr>`).join('')}</tbody></table>${(rr.missing || []).length ? `<p class="small" style="color:var(--bad)">Not included (not accepted yet): ${rr.missing.map(x => esc(areaName(x))).join(', ')}</p>` : ''}</div>`;
  h += `<form id="regf"><div class="card"><h3 style="margin-top:0">Written report</h3>${REG_TEXT.map(([k, l]) => `<label class="fld"><span>${l}</span>${edit ? txa('t_' + k, (rr.text || {})[k], 'rows="5"') : `<div style="white-space:pre-wrap">${esc((rr.text || {})[k] || '–')}</div>`}</label>`).join('')}
    ${fld('Prepared by', edit ? inp('preparedBy', rr.preparedBy || ME().name || '') : `<b>${esc(rr.preparedBy || '')}</b>`)}</div>
    ${edit ? `<div class="bar end" style="margin-bottom:1rem"><button type="button" class="btn o" onclick="regSave('${key}',false)">Save</button><button type="button" class="btn ok" onclick="regSave('${key}',true)">${ic('check', 16)}Mark as final</button></div>` : repRegional() ? `<div class="bar end"><button class="btn o sm" onclick="DB.update('reports','${id}',{status:'draft'})">Open for changes</button></div>` : ''}</form>`;
  return h;
}
async function regCompile(key) {
  const Q = keyYQ(key); const id = repId('region', key); const rr = getDoc('reports', id);
  const acc = SET().areas.map(a => getDoc('reports', repId(a.id, key))).filter(r => r && r.status === 'accepted');
  if (!acc.length) return toast('No Area report has been accepted for this quarter yet.');
  let replace = true; if (rr && rr.compiledAt && Object.values(rr.text || {}).some(Boolean)) replace = await ask('Replace the written parts with a fresh copy from the Area reports? Tap Cancel to keep your changes and update only the numbers.', 'Replace');
  const byArea = {}; acc.forEach(r => { byArea[r.areaId] = Object.fromEntries(NUM_KEYS.map(([k]) => [k, (r.nums || {})[k] ?? ''])); });
  const totals = Object.fromEntries(NUM_KEYS.map(([k]) => [k, k === 'attendance' ? (acc.filter(r => (r.nums || {}).attendance !== '' && (r.nums || {}).attendance != null).length ? Math.round(sum(acc, r => +(r.nums || {}).attendance || 0) / acc.filter(r => (r.nums || {}).attendance !== '' && (r.nums || {}).attendance != null).length) : '') : sum(acc, r => +(r.nums || {})[k] || 0)]));
  const text = {}; REG_TEXT.forEach(([k]) => { const src = k === 'overview' ? 'summary' : k; text[k] = acc.map(r => (r.text || {})[src] ? `${areaName(r.areaId)}:\n${r.text[src]}` : '').filter(Boolean).join('\n\n'); });
  const o = { kind: 'region', areaId: 'region', year: Q.y, q: Q.q, areas: acc.map(r => r.areaId), byArea, totals, missing: SET().areas.map(a => a.id).filter(x => !byArea[x]), compiledAt: nowISO(), status: 'draft', text: replace ? text : { ...text, ...Object.fromEntries(Object.entries((rr || {}).text || {}).filter(([, v]) => v)) } };
  if (rr) DB.update('reports', id, o); else DB.set('reports', id, o); toast(`Compiled from ${plural(acc.length, 'accepted Area report')}`);
}
function regSave(key, fin) { const d = formData($('#regf')); const text = {}; REG_TEXT.forEach(([k]) => text[k] = (d['t_' + k] || '').trim()); DB.update('reports', repId('region', key), { text, preparedBy: d.preparedBy || '', status: fin ? 'final' : 'draft', ...(fin ? { finalAt: nowISO() } : {}) }); toast(fin ? 'Marked as final' : 'Saved'); }

/* ---------- exports ---------- */
function repBlocks(r, blank) {
  const N = r.nums || {}; const v = k => blank ? '' : (N[k] ?? ''); const B = [];
  B.push({ h: 'A. Details' }, { kv: [['Apostle Area', blank ? '' : areaName(r.areaId)], ['Quarter', blank ? '' : qName(r.year, r.q)], ['Area YPC Coordinator', blank ? '' : r.reporter], ['Assistants', blank ? '' : r.assistants], ['Date sent', blank ? '' : r.sentAt ? fmtDay(r.sentAt.slice(0, 10)) : 'not sent yet']] });
  B.push({ h: 'B. Membership' }, { table: { head: ['Active', 'New', 'Soprano', 'Alto', 'Tenor', 'Bass', 'Not set', 'Female', 'Male', 'Inactive', 'Voice tested', 'Coordinators'], rows: [['members', 'newMembers', 'S', 'A', 'T', 'B', 'notSet', 'female', 'male', 'inactive', 'tested', 'coordinators'].map(v)], small: true } });
  B.push({ h2: 'Members by Rector District' }, { table: { head: ['District', 'Congs', 'With members', 'S', 'A', 'T', 'B', 'Total', 'District YPC Coordinator'], rows: blank ? [['', '', '', '', '', '', '', '', ''], ['', '', '', '', '', '', '', '', ''], ['', '', '', '', '', '', '', '', '']] : (N.districts || []).map(d => [d.d, d.congs, d.withM, d.S, d.A, d.T, d.B, d.n, d.coord]), small: true } });
  B.push({ h: 'C. Practices and attendance' }, { kv: [['Practices held', v('practices')], ['Average attendance', blank ? '' : (N.attendance !== '' && N.attendance != null ? N.attendance + '%' : '')]] });
  B.push({ h: 'D. Activities and events held' }, { table: { head: ['Date', 'Activity', 'Venue', 'Attended', 'Notes'], rows: blank ? [['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', '']] : (r.acts || []).length ? r.acts.map(a => [fmtDay(a.date), a.act, a.venue, a.att, a.notes]) : [['', 'None', '', '', '']] } });
  B.push({ h: 'E. Action plan progress' }, { table: { head: ['Activity', 'Responsible', 'When', 'Status', 'Progress notes'], rows: blank ? [['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', '']] : (r.plan || []).length ? r.plan.map(p => [p.act, p.who, p.when, (PLAN_ST.find(x => x[0] === p.status) || [, p.status])[1], p.notes]) : [['None in this quarter', '', '', '', '']] } });
  B.push({ h: 'F. Finance' }, { kv: [[`Contributions received (${SET().currency || 'K'})`, blank ? '' : money(+N.contributions || 0)], [`Spent on plan activities (${SET().currency || 'K'})`, blank ? '' : money(+N.spent || 0)]] });
  B.push({ h: 'G. Report' }); REP_TEXT.forEach(([k, l]) => { B.push({ h2: l }, { p: blank ? '\n\n\n' : (r.text || {})[k] || '–' }); });
  B.push({ space: 8 }, { p: 'Signed: ________________________________   (Area YPC Coordinator)          Date: ________________' });
  return B;
}
function repPDF(id) { const r = getDoc('reports', id); const t = `${areaName(r.areaId)} – quarterly report ${qName(r.year, r.q)}`; savePDF(t, t, `Young People's Choir · status: ${(REP_ST[r.status] || REP_ST.draft)[0]}`, repBlocks(r)); }
function blankReportPDF() { savePDF('Quarterly report – blank form', 'Apostle Area quarterly report', 'Young People\'s Choir · blank form to fill in by hand', repBlocks({}, true)); }
function repXLS(id) {
  const r = getDoc('reports', id); const N = r.nums || {}; const t = `${areaName(r.areaId)} – quarterly report ${qName(r.year, r.q)}`;
  saveXlsx(t, [
    { name: 'Summary', title: t, sub: `Area YPC Coordinator: ${r.reporter || ''} · status: ${(REP_ST[r.status] || REP_ST.draft)[0]}`, head: ['Measure', 'Value'], rows: NUM_KEYS.map(([k, l]) => [l, N[k] ?? '']) },
    { name: 'Districts', title: t, head: ['District', 'Congregations', 'With members', 'S', 'A', 'T', 'B', 'Total', 'District YPC Coordinator'], rows: (N.districts || []).map(d => [d.d, d.congs, d.withM, d.S, d.A, d.T, d.B, d.n, d.coord]) },
    { name: 'Activities', title: t, head: ['Date', 'Activity', 'Venue', 'Attended', 'Notes'], rows: (r.acts || []).map(a => [a.date, a.act, a.venue, a.att === '' ? '' : +a.att || a.att, a.notes]) },
    { name: 'Action plan', title: t, head: ['Activity', 'Responsible', 'When', 'Status', 'Progress notes'], rows: (r.plan || []).map(p => [p.act, p.who, p.when, (PLAN_ST.find(x => x[0] === p.status) || [, p.status])[1], p.notes]) },
    { name: 'Report', title: t, head: ['Part', 'Text'], rows: REP_TEXT.map(([k, l]) => [l, (r.text || {})[k] || '']), widths: [34, 100], wrap: true },
  ]);
}
function regBlocks(key) {
  const rr = getDoc('reports', repId('region', key)); const T = rr.totals || {}; const B = [];
  B.push({ kv: [['Region', SET().regionName], ['Quarter', qName(rr.year, rr.q)], ['Area reports included', (rr.areas || []).map(x => areaName(x)).join(', ') || '–'], ['Not included', (rr.missing || []).map(x => areaName(x)).join(', ') || 'none'], ['Prepared by', rr.preparedBy || '']] });
  const fv = (k, v) => v === '' || v == null ? '' : (k === 'contributions' || k === 'spent') ? money(+v || 0) : k === 'attendance' ? v + '%' : v; const nA = (rr.areas || []).length;
  B.push({ h: 'Numbers by Apostle Area' }, { table: { head: ['Measure', ...(rr.areas || []).map(x => areaName(x).replace(/^Lusaka /, '')), 'Region'], rows: NUM_KEYS.map(([k, l]) => [l, ...(rr.areas || []).map(x => fv(k, ((rr.byArea || {})[x] || {})[k])), fv(k, T[k])]), cols: Object.fromEntries(Array.from({ length: nA + 1 }, (_, i) => [i + 1, { halign: 'right' }])) } });
  B[B.length - 1].table.cols[nA + 1] = { halign: 'right', fontStyle: 'bold' };
  REG_TEXT.forEach(([k, l]) => B.push({ h: l }, { p: (rr.text || {})[k] || '–' }));
  B.push({ space: 8 }, { p: 'Signed: ________________________________   (Regional YPC Coordinator)          Date: ________________' });
  return { rr, B };
}
function regPDF(key) { const { rr, B } = regBlocks(key); const t = `${SET().regionName} region – quarterly report ${qName(rr.year, rr.q)}`; savePDF(t, t, `Young People's Choir · compiled from the Apostle Area reports · ${rr.status === 'final' ? 'final' : 'draft'}`, B); }
function regXLS(key) { const rr = getDoc('reports', repId('region', key)); const T = rr.totals || {}; const t = `${SET().regionName} region – quarterly report ${qName(rr.year, rr.q)}`; saveXlsx(t, [{ name: 'Numbers', title: t, head: ['Measure', ...(rr.areas || []).map(x => areaName(x)), 'Region'], rows: NUM_KEYS.map(([k, l]) => [l, ...(rr.areas || []).map(x => ((rr.byArea || {})[x] || {})[k] ?? ''), T[k] ?? '']) }, { name: 'Report', title: t, head: ['Part', 'Text'], rows: REG_TEXT.map(([k, l]) => [l, (rr.text || {})[k] || '']), widths: [34, 110], wrap: true }]); }

/* ===================== Action plans (one a year for each Apostle Area and the region) and the programme of activities ===================== */
const scopeName = s => s === 'region' ? SET().regionName + ' region' : s === 'all' ? 'Region and all Areas' : areaName(s);
const scopeShort = s => s === 'region' ? 'Region' : areaName(s).replace(/^Lusaka /, '');
const canPlan = s => lvl('plans') >= 2 && (s === 'region' ? (isAdmin() || isRegional() || !isArea()) : inA({ areaId: s }));
const PST_CHIP = { planned: '', progress: 'warn', done: 'ok', postponed: 'bad', cancelled: 'bad' };
const pstChip = st => `<span class="chip ${PST_CHIP[st] || ''}">${(PLAN_ST.find(x => x[0] === st) || PLAN_ST[0])[1]}</span>`;
const whenTxt = (a, b) => a && b && a !== b ? `${fmtDay(a)} – ${fmtDay(b)}` : a ? fmtDay(a) : b ? 'by ' + fmtDay(b) : '';   // only an end date: a deadline
const scopeTabs = (base, cur, withAll, year) => `<div class="rtab">${(withAll ? [['all', 'All together']] : []).concat([['region', 'Region']], SET().areas.map(a => [a.id, a.name.replace(/^Lusaka /, '')])).map(([k, t]) => `<a class="btn ${k === cur ? '' : 'o'} sm" href="#/${base}/${k}/${year}">${esc(t)}</a>`).join('')}</div>`;
const yearSel = (base, scope, y) => `<select onchange="go('${base}','${scope}',this.value)" style="width:auto">${[-1, 0, 1, 2].map(i => curQ().y + i).map(x => `<option value="${x}"${x === y ? ' selected' : ''}>${x}</option>`).join('')}</select>`;
/* goals in the order of their first date; inside a goal, by date (activities without a date last) */
function planOrder(L) { const first = {}; L.forEach(p => { const g = p.goal || 'Other activities', d = p.start || p.end || '9999'; if (!first[g] || d < first[g]) first[g] = d; }); return L.sort(by(p => first[p.goal || 'Other activities'] + '|' + (p.goal || '~') + '|' + (p.start || p.end || '9999') + '|' + (p.activity || ''))); }
const defScope = () => isArea() && !isRegional() ? myArea() : 'region';

/* the programme for one scope: typed events + dated action-plan activities */
function progItems(scope, year) {
  const ok = x => (scope === 'all' || x.areaId === scope) && (!year || (x.date || '').startsWith(String(year)));
  const ev = all('programme').map(e => ({ ...e, kind: 'event' }));
  const pl = all('aplan').filter(p => p.start && p.status !== 'cancelled').map(p => ({ id: p.id, areaId: p.areaId, date: p.start, end: p.end, title: p.activity, venue: p.venue || '', who: p.who || '', notes: p.notes || '', status: p.status, fromPlan: true, kind: 'plan' }));
  return ev.concat(pl).filter(ok).sort(by(x => (x.date || '') + (x.time || '')));
}

/* ---------- action plans ---------- */
PAGES.plans = ([scope, year]) => {
  if (lvl('plans') < 1) return `<div class="card">${emptyBox('lock', 'You do not have access to action plans.')}</div>`;
  scope = scope || defScope(); const y = +year || curQ().y; const edit = canPlan(scope);
  const L = planOrder(all('aplan').filter(p => p.areaId === scope && +p.year === y));
  const goals = []; L.forEach(p => { const g = p.goal || 'Other activities'; if (!goals.includes(g)) goals.push(g); });
  const cnt = st => L.filter(p => (p.status || 'planned') === st).length;
  let h = backLink('#/leadership', 'Leadership') + pageHead(`Action plan ${y}`, scopeName(scope), `${yearSel('plans', scope, y)}${L.length ? exportBtns(`planPDF('${scope}',${y})`, `planXLS('${scope}',${y})`) : ''}${edit ? addBtn(`editPlan(null,'${scope}',${y})`, 'Add') : ''}`) + scopeTabs('plans', scope, false, y);
  if (L.length) h += `<div class="kgrid">${kpi(L.length, 'Activities', '')}${kpi(cnt('done'), 'Done', pctOf(cnt('done'), L.length) + '%', 'c1')}${kpi(cnt('progress'), 'In progress', '')}${kpi(cnt('planned'), 'Planned', '')}${kpi(cnt('postponed') + cnt('cancelled'), 'Postponed / cancelled', '')}${kpi(money(sum(L, p => +p.budget || 0)), 'Budget', `spent ${money(sum(L, p => spentOn(p.id)))}`)}</div>`;
  h += goals.map(g => `<div class="card"><h3 style="margin-top:0">${esc(g)}</h3>${L.filter(p => (p.goal || 'Other activities') === g).map(p => `<div class="row ${edit ? 'tap' : ''}" ${edit ? `onclick="editPlan('${p.id}')"` : ''}><div class="grow"><b>${esc(p.activity)}</b><div class="tiny mut">${[whenTxt(p.start, p.end), p.who, p.venue, p.budget ? 'budget ' + money(+p.budget) : ''].filter(Boolean).map(esc).join(' · ')}${spentOn(p.id) ? ` · <b style="${p.budget && spentOn(p.id) > +p.budget ? 'color:var(--bad)' : ''}">spent ${money(spentOn(p.id))}</b>` : ''}</div>${p.notes ? `<div class="tiny" style="margin-top:.15rem">${esc(p.notes)}</div>` : ''}</div>${pstChip(p.status || 'planned')}</div>`).join('')}</div>`).join('') || `<div class="card">${emptyBox('target', `No action plan for ${y} yet.`, edit ? `<button class="btn" onclick="editPlan(null,'${scope}',${y})">Add the first activity</button>` : '')}</div>`;
  h += `<p class="tiny mut">Activities with a start date also show in the <a href="#/programme/${scope}/${y}">programme of activities</a>. Record money spent on each activity in <a href="#/spending/${scope}/${y}">Budget &amp; spending</a>.</p>`;
  return h;
};
function editPlan(id, scope, year) {
  const p = id ? getDoc('aplan', id) : { areaId: scope, year, status: 'planned' }; if (!canPlan(p.areaId)) return;
  const goals = uniq(all('aplan').filter(x => x.areaId === p.areaId && +x.year === +p.year).map(x => x.goal).filter(Boolean));
  const bd = sheet(id ? 'Change activity' : `Add to the ${p.year} action plan`, `<form id="apf">${fld('Goal / objective', `<input name="goal" list="apg" value="${esc(p.goal || '')}" placeholder="e.g. Grow music literacy" required><datalist id="apg">${goals.map(g => `<option value="${esc(g)}">`).join('')}</datalist>`)}
    ${fld('Activity', inp('activity', p.activity, 'required'))}<div class="f2">${fld('Person responsible', inp('who', p.who))}${fld('Venue', inp('venue', p.venue))}${fld('Start date', inp('start', p.start, 'type="date"'))}${fld('End date', inp('end', p.end, 'type="date"'))}${fld(`Budget (${SET().currency || 'K'})`, inp('budget', p.budget, 'inputmode="decimal"'))}${fld('Status', sel('status', PLAN_ST, p.status || 'planned'))}</div>
    ${fld('Progress notes', txa('notes', p.notes, 'rows="3"'))}${id ? `<p class="small">Spent so far: <b>${money(spentOn(id))}</b> <a href="javascript:closeSheet();setTimeout(()=>editSpend(null,'${p.areaId}',${p.year},'${id}'),350)">Record spending</a></p>` : ''}<div class="bar end">${id ? '<button type="button" class="btn o" id="apdel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#apf', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  const del = $('#apdel', f); if (del) del.onclick = async () => { if (await ask('Delete this activity?', 'Delete', 1)) { DB.remove('aplan', id); closeSheet(); } };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); if (d.end && d.start && d.end < d.start) return toast('The end date is before the start date.'); const o = { areaId: p.areaId, year: +p.year, goal: d.goal.trim(), activity: d.activity.trim(), who: d.who || '', venue: d.venue || '', start: d.start || '', end: d.end || '', budget: d.budget === '' ? '' : +d.budget || 0, status: d.status, notes: d.notes || '' }; if (id) DB.set('aplan', id, o); else DB.add('aplan', o); closeSheet(); toast('Saved'); };
}
function planRows(scope, y) { return planOrder(all('aplan').filter(p => p.areaId === scope && +p.year === y)); }
function planPDF(scope, y) {
  const L = planRows(scope, y); const goals = uniq(L.map(p => p.goal || 'Other activities')); const t = `${scopeName(scope)} – action plan ${y}`;
  const rows = []; goals.forEach(g => { rows.push({ group: g }); L.filter(p => (p.goal || 'Other activities') === g).forEach((p, i) => rows.push([i + 1, p.activity, p.who, whenTxt(p.start, p.end), p.venue, p.budget ? money(+p.budget) : '', (PLAN_ST.find(x => x[0] === (p.status || 'planned')) || [])[1], p.notes])); });
  rows.push({ total: ['', 'Total budget', '', '', '', money(sum(L, p => +p.budget || 0)), '', ''] });
  savePDF(t, t, `Young People's Choir · ${plural(L.length, 'activity', 'activities')}`, [{ table: { head: ['No.', 'Activity', 'Responsible', 'When', 'Venue', 'Budget', 'Status', 'Progress notes'], rows, small: true, cols: { 0: { cellWidth: 9 } } } }], { landscape: true });
}
function planXLS(scope, y) { const L = planRows(scope, y); const t = `${scopeName(scope)} – action plan ${y}`; saveXlsx(t, [{ name: 'Action plan', title: t, head: ['Goal', 'Activity', 'Responsible', 'Start', 'End', 'Venue', 'Budget', 'Status', 'Progress notes'], rows: L.map(p => [p.goal, p.activity, p.who, p.start, p.end, p.venue, p.budget === '' ? '' : +p.budget, (PLAN_ST.find(x => x[0] === (p.status || 'planned')) || [])[1], p.notes]).concat([{ total: ['Total', '', '', '', '', '', sum(L, p => +p.budget || 0), '', ''] }]) }]); }

/* ---------- programme of activities ---------- */
PAGES.programme = ([scope, year]) => {
  if (lvl('plans') < 1) return `<div class="card">${emptyBox('lock', 'You do not have access to the programme.')}</div>`;
  scope = scope || 'all'; const y = +year || curQ().y; const edit = scope === 'all' ? lvl('plans') >= 2 : canPlan(scope);
  const L = progItems(scope, y); const up = L.filter(x => (x.end || x.date) >= today());
  let h = backLink('#/leadership', 'Leadership') + pageHead(`Programme of activities ${y}`, scopeName(scope), `${yearSel('programme', scope, y)}${L.length ? exportBtns(`progPDF('${scope}',${y})`, `progXLS('${scope}',${y})`) : ''}${edit ? addBtn(`editEvent(null,'${scope}')`, 'Add') : ''}`) + scopeTabs('programme', scope, true, y);
  if (up.length) h += `<div class="card"><div class="bar"><span class="sp"><b>Next:</b> ${esc(up[0].title)} · ${esc(whenTxt(up[0].date, up[0].end))}${scope === 'all' ? ' · ' + esc(scopeShort(up[0].areaId)) : ''}</span><span class="chip">${plural(up.length, 'coming')}</span></div></div>`;
  const months = uniq(L.map(x => (x.date || '').slice(0, 7))).sort();
  h += months.map(m => `<div class="card"><h3 style="margin-top:0">${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}</h3>${L.filter(x => (x.date || '').startsWith(m)).map(x => { const mine = x.kind === 'evt' || canPlan(x.areaId); return `<div class="row ${mine ? 'tap' : ''}" ${mine ? `onclick="${x.kind === 'evt' ? `go('event','${x.id}')` : x.kind === 'event' ? `editEvent('${x.id}')` : `editPlan('${x.id}')`}"` : ''}><div class="dt" style="min-width:3rem;text-align:center"><b style="font-size:1.15rem">${+x.date.slice(8)}</b><div class="tiny mut">${DOW[parseDay(x.date).getDay()]}</div></div><div class="grow"><b>${esc(x.title)}</b><div class="tiny mut">${[x.end && x.end !== x.date ? 'until ' + fmtDay(x.end) : '', x.time, x.venue, x.who].filter(Boolean).map(esc).join(' · ')}</div></div>${scope === 'all' ? `<span class="chip">${esc(scopeShort(x.areaId))}</span>` : ''}${x.fromPlan ? `<span class="chip" title="From the action plan">${ic('target', 12)}</span>` : ''}${(x.end || x.date) < today() ? '' : ''}</div>`; }).join('')}</div>`).join('') || `<div class="card">${emptyBox('calendar', `Nothing in the ${y} programme yet.`, edit ? `<button class="btn" onclick="editEvent(null,'${scope}')">Add an activity</button>` : '')}</div>`;
  h += `<p class="tiny mut">${ic('target', 12)} = comes from the <a href="#/plans/${scope === 'all' ? defScope() : scope}/${y}">action plan</a> (change it there).</p>`;
  return h;
};
function editEvent(id, scope) {
  const e = id ? getDoc('programme', id) : { areaId: scope === 'all' ? defScope() : scope }; if (id && !canPlan(e.areaId)) return;
  const scopes = [['region', 'Region']].concat(SET().areas.map(a => [a.id, a.name])).filter(([k]) => canPlan(k));
  if (!scopes.length) return toast('You cannot add to the programme.');
  const bd = sheet(id ? 'Change activity' : 'Add to the programme', `<form id="pef">${fld('Activity', inp('title', e.title, 'required placeholder="e.g. Area choir workshop"'))}<div class="f2">${fld('For', sel('areaId', scopes, e.areaId, id ? 'disabled' : ''))}${fld('Date', inp('date', e.date, 'type="date" required'))}${fld('Ends (if more than one day)', inp('end', e.end, 'type="date"'))}${fld('Time', inp('time', e.time, 'type="time"'))}${fld('Venue', inp('venue', e.venue))}${fld('Person responsible', inp('who', e.who))}</div>${fld('Notes', txa('notes', e.notes, 'rows="2"'))}
    <div class="bar end">${id ? '<button type="button" class="btn o" id="pedel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#pef', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  const del = $('#pedel', f); if (del) del.onclick = async () => { if (await ask('Delete this activity from the programme?', 'Delete', 1)) { DB.remove('programme', id); closeSheet(); } };
  f.onsubmit = ev => { ev.preventDefault(); const d = formData(f); const o = { areaId: id ? e.areaId : d.areaId, title: d.title.trim(), date: d.date, end: d.end && d.end > d.date ? d.end : '', time: d.time || '', venue: d.venue || '', who: d.who || '', notes: d.notes || '' }; if (id) DB.set('programme', id, o); else DB.add('programme', o); closeSheet(); toast('Saved'); };
}
function progTable(scope, y) {
  const L = progItems(scope, y); const rows = []; let lastM = '';
  L.forEach(x => { const m = (x.date || '').slice(0, 7); if (m !== lastM) { rows.push({ group: `${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}` }); lastM = m; } rows.push([whenTxt(x.date, x.end), x.time || '', x.title + (x.fromPlan ? ' *' : ''), ...(scope === 'all' ? [scopeShort(x.areaId)] : []), x.venue, x.who, x.notes]); });
  return { head: ['Date', 'Time', 'Activity', ...(scope === 'all' ? ['For'] : []), 'Venue', 'Responsible', 'Notes'], rows, L };
}
function progPDF(scope, y) { const T = progTable(scope, y); const t = `${scopeName(scope)} – programme of activities ${y}`; savePDF(t, t, `Young People's Choir · ${plural(T.L.length, 'activity', 'activities')} · * from the action plan`, [{ table: { head: T.head, rows: T.rows, small: true } }], { landscape: true }); }
function progXLS(scope, y) { const T = progTable(scope, y); const t = `${scopeName(scope)} – programme of activities ${y}`; saveXlsx(t, [{ name: 'Programme', title: t, sub: '* = from the action plan', head: T.head, rows: T.rows }]); }
/* one line under the Leadership menu items */
function repHomeSub() {
  const Q = lastQ(); const key = qKey(Q.y, Q.q); const due = dueOf(key);
  if (isArea() && !isRegional()) { const r = getDoc('reports', repId(myArea(), key)); return `${qName(Q.y, Q.q)}: ${(r ? (REP_ST[r.status] || REP_ST.draft)[0] : 'not started')}${due ? ' · due ' + fmtDay(due) : ''}`; }
  const n = SET().areas.filter(a => ['sent', 'accepted'].includes((getDoc('reports', repId(a.id, key)) || {}).status)).length; const w = SET().areas.filter(a => (getDoc('reports', repId(a.id, key)) || {}).status === 'sent').length;
  return `${qName(Q.y, Q.q)}: ${n} of ${SET().areas.length} received${w ? ` · ${w} to check` : ''}${due ? ' · due ' + fmtDay(due) : ''}`;
}
function progHomeSub() { const up = progItems('all').filter(x => (x.end || x.date) >= today()); return up.length ? `Next: ${up[0].title} · ${fmtDay(up[0].date)}` : 'Region and Area events in one programme'; }

/* ===================== Data clean-up: members whose details are missing or need checking + the "update my details" link ===================== */
const goodPhone = p => /^260[579]\d{8}$/.test(p || '');   // Zambian mobiles: 09x, 07x, 05x
function cleanLists(aid) {
  const S = all('singers').filter(s => s.status !== 'inactive' && (!aid || s.areaId === aid)); const P = id => getDoc('singerPrivate', id) || {};
  const seeP = lvl('contacts') >= 1; const byPhone = {};
  if (seeP) S.forEach(s => { const p = P(s.id).phone; if (p) (byPhone[p] = byPhone[p] || []).push(s); });
  const names = {}; S.forEach(s => { const k = (s.name || '').toLowerCase().replace(/\s+/g, ' ').trim(); (names[k] = names[k] || []).push(s); });
  const inList = s => distsOf(s.areaId).some(d => d.name === s.district && (d.congs || []).includes(s.congregation));
  return [
    ...(seeP ? [
      { id: 'nophone', name: 'No phone number', why: 'They cannot be reached or join the app.', L: S.filter(s => !P(s.id).phone) },
      { id: 'badphone', name: 'Phone number looks wrong', why: 'Zambian mobile numbers have 10 digits, e.g. 097 123 4567.', L: S.filter(s => P(s.id).phone && !goodPhone(P(s.id).phone)), show: s => P(s.id).phone },
      { id: 'shared', name: 'Phone shared by more than one member', why: 'Often brothers and sisters. Only the first can join the app with it.', L: Object.values(byPhone).filter(x => x.length > 1).flat(), show: s => showPhone(P(s.id).phone) },
      { id: 'check', name: 'Marked “to check”', why: 'Notes from cleaning the registration forms.', L: S.filter(s => /^To check:/.test(P(s.id).notes || '')), show: s => (P(s.id).notes || '').replace(/^To check:\s*/, ''), fix: 'cleanDone' },
    ] : []),
    { id: 'nopart', name: 'No voice part', why: 'Send them the profiling link or test them at a practice.', L: S.filter(s => !partOf(s)) },
    { id: 'place', name: 'District or congregation not in the list', why: 'Choose the right one from the drop-down lists.', L: S.filter(s => !inList(s)), show: s => [s.district, s.congregation].filter(Boolean).join(' · ') || 'not set' },
    { id: 'gender', name: 'Gender not set', why: '', L: S.filter(s => !s.gender) },
    { id: 'twins', name: 'Same name twice', why: 'May be the same person registered twice – or two people with one name.', L: Object.values(names).filter(x => x.length > 1).flat(), show: s => [s.congregation, areaName(s.areaId).replace(/^Lusaka /, '')].join(' · ') },
  ];
}
PAGES.cleanup = ([sel]) => {
  if (!isLeader()) return `<div class="card">${emptyBox('', 'For leaders only.')}</div>`;
  const aid = isArea() && !isRegional() ? myArea() : (VS.cla || ''); const C = cleanLists(aid); const cur = C.find(x => x.id === sel);
  let h = backLink(cur ? '#/cleanup' : '#/singers', cur ? 'Data clean-up' : 'Singers') + pageHead(cur ? cur.name : 'Data clean-up', cur ? `${plural(cur.L.length, 'member')}${cur.why ? ' · ' + cur.why : ''}` : 'Members whose details are missing or need checking. Tap a list, then a name to fix it.', isRegional() && !cur ? `<select onchange="VS.cla=this.value;render()" style="width:auto">${areaOpts('Whole region').map(([v, t]) => `<option value="${v}"${v === aid ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>` : '');
  if (!cur) return h + menuRows(C.map(x => ({ href: '#/cleanup/' + x.id, icon: x.L.length ? 'alert' : 'check', color: x.L.length ? 'orange' : 'green', title: x.name, sub: x.L.length ? plural(x.L.length, 'member') : 'All good', badge: x.L.length || '' }))) + `<div class="card small">${ic('link', 16)} Members can correct their own details with the <a href="#/inbox/links">Update my details</a> link – the changes come to the inbox for a leader to approve.</div>`;
  const L = cur.L.slice().sort(by(s => (cur.id === 'shared' ? (getDoc('singerPrivate', s.id) || {}).phone : cur.id === 'twins' ? s.name.toLowerCase() : '') + '|' + (s.district || '') + '|' + s.name));
  return h + `<div class="bar end" style="margin-bottom:.5rem">${exportBtns(`cleanPDF('${cur.id}')`, `cleanXLS('${cur.id}')`)}</div><div class="card">${L.map(s => `<div class="row"><div class="grow tap" onclick="editSinger('${s.id}')"><b>${esc(s.name)}</b><div class="tiny mut">${esc(cur.show ? cur.show(s) : [s.congregation, s.district].filter(Boolean).join(' · '))}</div></div>${partChip(partOf(s))}${cur.fix ? `<button class="btn g sm" onclick="${cur.fix}('${s.id}')">${ic('check', 14)}Checked</button>` : ''}</div>`).join('') || emptyBox('check', 'Nothing to fix here.')}</div>`;
};
function cleanDone(sid) { const p = getDoc('singerPrivate', sid) || {}; const s = getDoc('singers', sid); if (!can.contacts(s)) return toast('Not allowed.'); DB.update('singerPrivate', sid, { notes: (p.notes || '').replace(/^To check:[^\n]*\n?/, '').trim(), checkedNote: (p.notes || '').replace(/^To check:\s*/, '') }); toast('Marked as checked'); }
function cleanRows(id) { const aid = isArea() && !isRegional() ? myArea() : (VS.cla || ''); const cur = cleanLists(aid).find(x => x.id === id); const seeP = lvl('contacts') >= 1; return { cur, head: ['Name', 'Part', 'Congregation', 'District', 'Apostle Area', ...(seeP ? ['Phone'] : []), 'Note'], rows: cur.L.map(s => [s.name, PARTS[partOf(s)] || '', s.congregation || '', s.district || '', areaName(s.areaId), ...(seeP ? [showPhone((getDoc('singerPrivate', s.id) || {}).phone || '')] : []), cur.show ? cur.show(s) : '']) }; }
function cleanPDF(id) { const { cur, head, rows } = cleanRows(id); savePDF('To fix – ' + cur.name, 'To fix – ' + cur.name, `${plural(rows.length, 'member')} · ${cur.why}`, [{ table: { head, rows, small: true } }], { landscape: true }); }
function cleanXLS(id) { const { cur, head, rows } = cleanRows(id); saveXlsx('To fix – ' + cur.name, [{ name: 'To fix', title: 'To fix – ' + cur.name, sub: cur.why, head, rows }]); }

/* ---------- "Update my details" link (members who are not in the app) ---------- */
LINK_TYPES.update = { name: 'Update my details', ico: 'edit', color: 'pink', area: 0, desc: 'Members correct their phone number, congregation, voice part and other details. Nothing stored is shown; a leader approves each change.' };
const UPD_FIELDS = [['newPhone', 'New phone number'], ['title', 'Title'], ['gender', 'Gender'], ['dob', 'Date of birth'], ['areaId', 'Apostle Area'], ['district', 'Rector District'], ['congregation', 'Congregation'], ['part', 'Voice part'], ['email', 'Email'], ['activities', 'Other church activities']];
function pubUpdate() {
  const d = PUB.data;
  return `<form id="pubf" class="card"><p class="small" style="margin-top:0">Type your name and the phone number the choir has for you. Then fill in <b>only what has changed</b>. A leader checks it before it is saved.</p>
  <div class="f2">${fld('Full name', inp('name', d.name, 'required autocomplete="name"'))}${fld('Phone number the choir has for you', inp('phone', d.phone, 'type="tel" inputmode="tel" required placeholder="097 123 4567"'))}</div>
  <h3>What has changed</h3><div class="f2">${fld('New phone number', inp('newPhone', d.newPhone, 'type="tel" inputmode="tel"'))}${fld('Title', sel('title', optList(TITLES, d.title, 'No change'), d.title))}${fld('Gender', sel('gender', [['', 'No change'], ['F', 'Female'], ['M', 'Male']], d.gender))}${fld('Date of birth', inp('dob', d.dob, 'type="date"'))}
  ${fld('Your Apostle Area', sel('areaId', areaOpts('Choose…'), d.areaId, 'required'))}${placeFields(d.areaId || '', d, '', '')}${fld('Voice part', sel('part', [['', 'No change'], ...Object.entries(PARTS)], d.part))}${fld('Email', inp('email', d.email, 'type="email"'))}${fld('Other church activities', inp('activities', d.activities))}</div>
  ${fld('Anything else (optional)', txa('note', d.note, 'rows="2"'))}<div class="bar end"><button class="btn">Send</button></div><p class="err small" style="color:var(--bad)"></p></form>`;
}
function updViewBody(x) {
  const d = x.data || {}; const s = findSinger(d); const p = s ? getDoc('singerPrivate', s.id) || {} : {};
  const cur = { newPhone: showPhone(p.phone || ''), title: s && s.title, gender: s && { F: 'Female', M: 'Male' }[s.gender], dob: p.dob ? fmtDay(p.dob) : '', areaId: s && areaName(s.areaId), district: s && s.district, congregation: s && s.congregation, part: s && PARTS[partOf(s)], email: p.email, activities: s && s.activities };
  const nv = k => k === 'newPhone' ? showPhone(normPhone(d[k]) || d[k]) : k === 'gender' ? { F: 'Female', M: 'Male' }[d[k]] : k === 'areaId' ? areaName(d[k]) : k === 'part' ? PARTS[d[k]] : k === 'dob' ? fmtDay(d[k]) : d[k];
  const ch = UPD_FIELDS.filter(([k]) => d[k]);
  return `<div class="small" style="margin:.5rem 0">${s ? `Matches <a href="${link('singer', s.id)}"><b>${esc(s.name)}</b></a> (${esc(s.congregation || '')}, ${esc(areaName(s.areaId))})` : `<b style="color:var(--bad)">No member found</b> with the phone ${esc(showPhone(d.phone))} or the name “${esc(d.name)}”.`}</div>
  <table class="t"><tr><th></th><th>Now</th><th>Change to</th></tr>${ch.map(([k, l]) => `<tr><td><label style="display:flex;gap:.3rem;align-items:center"><input type="checkbox" data-uk="${k}" checked ${s ? '' : 'disabled'} style="width:auto">${l}</label></td><td class="mut">${esc(cur[k] || '–')}</td><td><b>${esc(nv(k) || '')}</b></td></tr>`).join('') || '<tr><td colspan="3" class="mut">No changes filled in.</td></tr>'}</table>${d.note ? `<p class="small"><b>Note:</b> ${esc(d.note)}</p>` : ''}`;
}
function acceptUpdate(id, bd) {
  const x = getDoc('submissions', id); const d = x.data || {}; const s = findSinger(d); if (!s) return toast('No member matches – fix it by hand in Singers.');
  if (!can.singer(s)) return toast('You may not change singers in this Apostle Area.');
  const pick = $$('[data-uk]', bd).filter(i => i.checked).map(i => i.dataset.uk); const pub = {}, priv = {};
  pick.forEach(k => { if (k === 'newPhone') priv.phone = normPhone(d.newPhone) || d.newPhone; else if (['dob', 'email'].includes(k)) priv[k] = d[k]; else pub[k] = d[k]; });
  if (pub.areaId && pub.areaId !== s.areaId) priv.areaId = pub.areaId;
  if (Object.keys(pub).length) DB.update('singers', s.id, pub);
  if (Object.keys(priv).length && can.contacts(s)) { const old = (getDoc('singerPrivate', s.id) || {}).phone; DB.set('singerPrivate', s.id, priv, true); if (priv.phone) { if (old && old !== priv.phone) DB.remove('reg', old); DB.set('reg', priv.phone, { singerId: s.id, areaId: pub.areaId || s.areaId }); } }
  DB.update('submissions', id, { status: 'accepted', singerIds: [s.id], handledBy: ME().name || ME().id, handledAt: nowISO() }); closeSheet(); toast(`${plural(pick.length, 'change')} saved to ${s.name}`);
}

/* ===================== Messages to groups (free: WhatsApp one by one, or one SMS from the leader's phone), birthdays, reminders, Home cards ===================== */
/* cards other parts add to Home (shown just above the shortcut tiles) */
const HOME_CARDS = [];
{ const homeOld = PAGES.home; PAGES.home = (...a) => { let h = homeOld(...a); let extra = ''; for (const f of HOME_CARDS) { try { extra += f() || ''; } catch (e) { console.warn(e); } } const i = h.indexOf('<div class="scs">'); return i < 0 ? h + extra : h.slice(0, i) + extra + h.slice(i); }; }
const homeCard = (icon, col, title, sub, btn) => `<div class="card"><div class="bar">${tileIc(icon, col)}<div class="sp"><b>${title}</b>${sub ? `<div class="small mut">${sub}</div>` : ''}</div>${btn || ''}</div></div>`;

/* ---------- messages ---------- */
const MSG_TPL = [
  ['Practice reminder', 'Hello {name}, this is a reminder of our YPC practice on [day] at [time] at [venue]. Please come on time. God bless.'],
  ['Event invitation', 'Hello {name}, you are invited to [event] on [date] at [venue]. Please confirm if you are coming. God bless.'],
  ['Report reminder (coordinators)', 'Dear {name}, kindly remember that the quarterly report is due on [date]. Thank you.'],
  ['Birthday greeting', 'Happy birthday {name}! 🎉 May the Lord bless you richly in your new year. From your YPC family.'],
];
function msgState() { const M = VS.msg || (VS.msg = { area: isArea() && !isRegional() ? myArea() : '', district: '', part: '', pos: '', group: '', text: '' }); if (isArea() && !isRegional()) M.area = myArea(); return M; }
function msgPeople() {
  const M = msgState(); let S = activeSingers();
  if (M.group.startsWith('c:')) { const c = getDoc('concerts', M.group.slice(2)); S = S.filter(s => c && c.members && c.members[s.id]); }
  if (M.group.startsWith('e:')) { const ids = new Set(all('signups').filter(x => x.eventId === M.group.slice(2) && x.singerId).map(x => x.singerId)); S = S.filter(s => ids.has(s.id)); }
  S = S.filter(s => (!M.area || s.areaId === M.area) && (!M.district || s.district === M.district) && (!M.part || partOf(s) === M.part) && (!M.pos || (M.pos === 'any' ? !!s.position : s.position === M.pos)));
  return S.map(s => ({ s, phone: (getDoc('singerPrivate', s.id) || {}).phone || '' })).sort(by(x => (x.s.district || '') + x.s.name));
}
const fillMsg = (t, s) => String(t || '').replace(/\{name\}/g, ((s.name || '').split(' ')[0]) || 'friend');
PAGES.messages = () => {
  if (lvl('contacts') < 1) return `<div class="card">${emptyBox('lock', 'Sending messages needs access to phone numbers (Settings → Access controls → contact details).')}</div>`;
  const M = msgState(); const P = msgPeople(); const withP = P.filter(x => goodPhone(x.phone)); const done = VS.msgDone || (VS.msgDone = new Set());
  const dists = M.area ? distsOf(M.area).map(d => d.name).sort() : [];
  const opt = (k, opts, v, dis) => `<select ${dis ? 'disabled' : ''} onchange="msgKeep();msgState()['${k}']=this.value${k === 'area' ? ";msgState().district=''" : ''};render()">${opts.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  const groups = [['', 'All active members'], ...upcomingConcerts().map(c => ['c:' + c.id, 'Concert choir – ' + c.name]), ...all('events').filter(e => (e.end || e.date) >= today()).map(e => ['e:' + e.id, 'Signed up for – ' + e.title])];
  let h = backLink('#/singers', 'Singers') + pageHead('Messages', 'Send a message to a group. Free: WhatsApp one by one, or one SMS from your phone (your own airtime).');
  h += `<div class="card"><h3 style="margin-top:0">1. Who</h3><div class="f2">${fld('Group', opt('group', groups, M.group))}${fld('Apostle Area', opt('area', areaOpts('Whole region'), M.area, isArea() && !isRegional()))}${fld('Rector District', opt('district', [['', M.area ? 'All districts' : 'Choose an Area first']].concat(dists.map(d => [d, d])), M.district, !M.area))}${fld('Voice part', opt('part', [['', 'All parts'], ...Object.entries(PARTS)], M.part))}${fld('YPC position', opt('pos', [['', 'Everyone'], ['any', 'All coordinators'], ...YPC_POS.map(p => [p, p + 's'])], M.pos))}</div>
    <p class="small"><b>${plural(withP.length, 'person', 'people')}</b> with a phone number${P.length - withP.length ? ` · ${P.length - withP.length} without a good number (<a href="#/cleanup/nophone">fix</a>)` : ''}</p></div>`;
  h += `<div class="card"><h3 style="margin-top:0">2. Message</h3><div class="bar" style="flex-wrap:wrap;gap:.3rem;margin-bottom:.4rem">${MSG_TPL.map(([n], i) => `<button class="btn o sm" onclick="msgTpl(${i})">${esc(n)}</button>`).join('')}</div><textarea id="msgt" rows="5" placeholder="Type the message. {name} becomes each person's first name." oninput="msgState().text=this.value">${esc(M.text)}</textarea><p class="tiny mut">Change the words in [brackets] before sending.</p></div>`;
  const sms = withP.map(x => '0' + x.phone.slice(3)); const chunks = []; for (let i = 0; i < sms.length; i += 40) chunks.push(sms.slice(i, i + 40));
  h += `<div class="card"><h3 style="margin-top:0">3. Send</h3><p class="small"><b>SMS to everyone</b> – opens your phone's SMS app with the numbers filled in (40 at a time). {name} becomes “friend” in a group SMS.</p><div class="bar" style="flex-wrap:wrap;gap:.4rem">${chunks.map((c, i) => `<button class="btn g sm" onclick="msgSMS(${i})">${ic('chat', 16)}SMS ${chunks.length > 1 ? `group ${i + 1} (${c.length})` : `to ${c.length}`}</button>`).join('') || '<span class="small mut">No numbers.</span>'}<button class="btn o sm" onclick="copyText('${sms.join(', ')}')">${ic('clip', 16)}Copy numbers</button></div>
    <p class="small" style="margin-top:.9rem"><b>WhatsApp one by one</b> – tap each name; WhatsApp opens with the message ready, you tap Send, then come back. ${done.size ? `<b>${[...done].filter(id => withP.some(x => x.s.id === id)).length} of ${withP.length} sent.</b> <a href="javascript:VS.msgDone=new Set();render()">Start again</a>` : ''}</p>
    ${withP.map(x => `<div class="row"><div class="grow"><b>${esc(x.s.name)}</b><div class="tiny mut">${esc(showPhone(x.phone))} · ${esc(x.s.congregation || '')}</div></div>${partChip(partOf(x.s))}<button class="btn ${done.has(x.s.id) ? 'o' : 'g'} sm" onclick="msgWA('${x.s.id}')">${ic(done.has(x.s.id) ? 'check' : 'chat', 16)}${done.has(x.s.id) ? 'Sent' : 'WhatsApp'}</button></div>`).join('')}</div>`;
  return h;
};
function msgKeep() { const t = $('#msgt'); if (t) msgState().text = t.value; }
function msgTpl(i) { msgKeep(); msgState().text = MSG_TPL[i][1]; render(); }
function msgWA(sid) { msgKeep(); const M = msgState(); if (!M.text.trim()) return toast('Type the message first.'); const s = getDoc('singers', sid); const p = (getDoc('singerPrivate', sid) || {}).phone; openLink(waLink(p, fillMsg(M.text, s))); VS.msgDone.add(sid); setTimeout(render, 600); }
function msgSMS(i) {
  msgKeep(); const M = msgState(); if (!M.text.trim()) return toast('Type the message first.');
  const nums = msgPeople().filter(x => goodPhone(x.phone)).map(x => '0' + x.phone.slice(3)).slice(i * 40, i * 40 + 40);
  const body = M.text.replace(/\{name\}/g, 'friend'); location.href = `sms:${nums.join(',')}?body=${encodeURIComponent(body)}`;
}

/* ---------- birthdays (from the private date of birth – leaders with contact access) ---------- */
function bdays(month, aid) {
  return activeSingers().filter(s => !aid || s.areaId === aid).map(s => ({ s, dob: (getDoc('singerPrivate', s.id) || {}).dob || '' })).filter(x => /^\d{4}-\d\d-\d\d/.test(x.dob) && +x.dob.slice(5, 7) === month).sort(by(x => x.dob.slice(8, 10) + x.s.name));
}
PAGES.birthdays = ([m]) => {
  if (lvl('contacts') < 1) return `<div class="card">${emptyBox('lock', 'Birthdays need access to private details.')}</div>`;
  const mon = +m || new Date().getMonth() + 1; const aid = isArea() && !isRegional() ? myArea() : (VS.bda || ''); const L = bdays(mon, aid); const td = today().slice(5);
  const known = activeSingers().filter(s => (!aid || s.areaId === aid) && (getDoc('singerPrivate', s.id) || {}).dob).length; const tot = activeSingers().filter(s => !aid || s.areaId === aid).length;
  const nav = d => ((mon - 1 + d + 12) % 12) + 1;
  let h = backLink('#/singers', 'Singers') + pageHead('Birthdays', `${known} of ${tot} members have a date of birth saved`, `${isRegional() ? `<select onchange="VS.bda=this.value;render()" style="width:auto">${areaOpts('Whole region').map(([v, t]) => `<option value="${v}"${v === aid ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}${L.length ? exportBtns(`bdPDF(${mon})`, `bdXLS(${mon})`) : ''}`);
  h += `<div class="card"><div class="bar"><a class="btn o sm" href="#/birthdays/${nav(-1)}">‹ ${MON[nav(-1) - 1]}</a><h2 class="sp" style="margin:0;text-align:center">${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mon - 1]}</h2><a class="btn o sm" href="#/birthdays/${nav(1)}">${MON[nav(1) - 1]} ›</a></div></div>`;
  h += `<div class="card">${L.map(x => { const ph = (getDoc('singerPrivate', x.s.id) || {}).phone; const today_ = x.dob.slice(5) === td; return `<div class="row"${today_ ? ' style="background:var(--accs);border-radius:10px"' : ''}><div style="min-width:2.6rem;text-align:center"><b style="font-size:1.2rem">${+x.dob.slice(8)}</b><div class="tiny mut">${MON[mon - 1]}</div></div><div class="grow tap" onclick="go('singer','${x.s.id}')"><b>${esc(x.s.name)}</b>${today_ ? ' 🎉' : ''}<div class="tiny mut">turns ${new Date().getFullYear() - +x.dob.slice(0, 4)} · ${esc(x.s.congregation || '')}${aid ? '' : ' · ' + esc(areaName(x.s.areaId).replace(/^Lusaka /, ''))}</div></div>${goodPhone(ph) ? `<button class="btn g sm" onclick="openLink(waLink('${ph}', fillMsg(MSG_TPL[3][1], getDoc('singers','${x.s.id}'))))">${ic('chat', 16)}Greet</button>` : ''}</div>`; }).join('') || emptyBox('star', 'No birthdays saved for this month.')}</div>`;
  if (known < tot) h += `<p class="small mut">Add dates of birth by editing singers, or send the <a href="#/inbox/links">Update my details</a> link.</p>`;
  return h;
};
function bdRows(mon) { const aid = isArea() && !isRegional() ? myArea() : (VS.bda || ''); return bdays(mon, aid).map(x => [+x.dob.slice(8), x.s.name, new Date().getFullYear() - +x.dob.slice(0, 4), PARTS[partOf(x.s)] || '', x.s.congregation || '', areaName(x.s.areaId)]); }
const bdTitle = mon => `Birthdays – ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mon - 1]}`;
function bdPDF(mon) { savePDF(bdTitle(mon), bdTitle(mon), SET().choirName, [{ table: { head: ['Day', 'Name', 'Turns', 'Part', 'Congregation', 'Apostle Area'], rows: bdRows(mon) } }]); }
function bdXLS(mon) { saveXlsx(bdTitle(mon), [{ name: 'Birthdays', title: bdTitle(mon), head: ['Day', 'Name', 'Turns', 'Part', 'Congregation', 'Apostle Area'], rows: bdRows(mon) }]); }
HOME_CARDS.push(() => {
  const me = mySinger(); let h = '';
  const myDob = me && (getDoc('singerPrivate', me.id) || {}).dob; if (myDob && myDob.slice(5) === today().slice(5)) h += homeCard('star', 'pink', `Happy birthday, ${esc((me.name || '').split(' ')[0])}! 🎉`, 'May the Lord bless you in your new year. From your YPC family.');
  if (isLeader() && lvl('contacts') >= 1) { const td = today().slice(5); const L = bdays(+td.slice(0, 2), isArea() && !isRegional() ? myArea() : '').filter(x => x.dob.slice(5) === td); if (L.length) h += homeCard('star', 'pink', `${plural(L.length, 'birthday')} today`, L.slice(0, 4).map(x => esc(x.s.name)).join(', ') + (L.length > 4 ? '…' : ''), `<a class="btn g sm" href="#/birthdays">Greet</a>`); }
  return h;
});

/* ---------- quarterly report reminders (on Home, and as a phone notice when the app is open) ---------- */
function repDueInfo() {
  const Q = lastQ(); const key = qKey(Q.y, Q.q); const due = dueOf(key); const out = [];
  if (lvl('reports') >= 2 && isArea() && !isRegional()) { const r = getDoc('reports', repId(myArea(), key)); if (due && (!r || ['draft', 'returned'].includes(r.status))) { const d = daysFrom(due); out.push({ k: key + ':' + (d < 0 ? 'late' : d <= 1 ? d : d <= 7 ? 7 : 'x'), d, msg: r && r.status === 'returned' ? `The ${qName(Q.y, Q.q)} report was sent back – please correct and send it again.` : `The ${qName(Q.y, Q.q)} report is ${d < 0 ? 'late (was due ' + fmtDay(due) + ')' : d === 0 ? 'due today' : d === 1 ? 'due tomorrow' : 'due on ' + fmtDay(due)}.`, href: `#/reports/area/${myArea()}/${key}`, show: d <= 14 || (r && r.status === 'returned') }); } }
  if (repRegional()) { const S = SET().areas.map(a => getDoc('reports', repId(a.id, key))).filter(r => r && r.status === 'sent'); if (S.length) out.push({ k: 'sent:' + S.map(r => r.id + (r.sentAt || '')).join(','), msg: `${plural(S.length, 'Area report')} waiting to be checked (${S.map(r => areaName(r.areaId).replace(/^Lusaka /, '')).join(', ')}).`, href: '#/reports', show: true }); }
  return out;
}
HOME_CARDS.push(() => repDueInfo().filter(x => x.show).map(x => homeCard('clipboard', x.d != null && x.d < 0 ? 'orange' : 'blue', 'Quarterly report', esc(x.msg), `<a class="btn sm" href="${x.href}">Open</a>`)).join(''));
{ const rtOld = remindersTick; remindersTick = function () { rtOld(); try { const seen = JSON.parse(localStorage.getItem('mma.repRem') || '{}'); for (const x of repDueInfo()) { if (!x.show || x.k.endsWith(':x') || seen[x.k]) continue; seen[x.k] = 1; if (window.Notification && Notification.permission === 'granted' && navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(reg => reg.showNotification('Quarterly report', { body: x.msg, icon: 'icons/mma_192.png' })).catch(() => toast(x.msg, 6000)); else toast(x.msg, 6000); } localStorage.setItem('mma.repRem', JSON.stringify(seen)); } catch (e) { console.warn(e); } }; }

/* ===================== Events: sign-up (in the app and by a public link), transport (pick-up points, vehicles, fares) and check-in by ID-card QR code ===================== */
const evScope = e => e.areaId || 'region';
const canEv = e => canPlan(evScope(e));
const evOpen = e => e && e.open && (!e.deadline || e.deadline >= today()) && (e.end || e.date || '9999') >= today();
const suOf = eid => all('signups').filter(x => x.eventId === eid && x.coming !== false);
const suSinger = x => x.singerId ? getDoc('singers', x.singerId) : null;
const suName = x => (suSinger(x) || {}).name || x.name || '(no name)';
const suPart = x => partOf(suSinger(x) || {}) || x.part || '';
const suArea = x => (suSinger(x) || {}).areaId || x.areaId || '';
const suDistrict = x => (suSinger(x) || {}).district || x.district || '';
const evLink = e => appLink() + '#/f/event/' + e.code + '/' + e.id;
const pickName = (e, id) => ((e.pickups || []).find(p => p.id === id) || {}).name || '';
const vehName = (e, id) => ((e.vehicles || []).find(v => v.id === id) || {}).name || '';

PAGES.events = () => {
  if (lvl('plans') < 1 && !mySinger()) return `<div class="card">${emptyBox('lock', 'No access.')}</div>`;
  const E = all('events').filter(e => isLeader() || evScope(e) === 'region' || evScope(e) === myArea()).sort(by(e => e.date || ''));
  const up = E.filter(e => (e.end || e.date || '') >= today()), past = E.filter(e => (e.end || e.date || '') < today()).reverse();
  const row = e => { const n = suOf(e.id).length; const mine = mySinger() && all('signups').find(x => x.eventId === e.id && x.singerId === mySinger().id && x.coming !== false); return `<a class="row tap" href="#/event/${e.id}" style="text-decoration:none;color:inherit"><div style="min-width:2.8rem;text-align:center"><b style="font-size:1.2rem">${e.date ? +e.date.slice(8) : '–'}</b><div class="tiny mut">${e.date ? MON[+e.date.slice(5, 7) - 1] : ''}</div></div><div class="grow"><b>${esc(e.title)}</b><div class="tiny mut">${esc([e.venue, scopeShort(evScope(e))].filter(Boolean).join(' · '))}</div></div>${isLeader() ? `<span class="chip">${n} coming</span>` : mine ? '<span class="chip ok">You are coming</span>' : evOpen(e) ? '<span class="chip warn">Sign up</span>' : ''}</a>`; };
  return backLink('#/leadership', 'Leadership') + pageHead('Events & sign-ups', 'Rallies, workshops, choir days – who is coming, transport and check-in', lvl('plans') >= 2 ? addBtn('editEv()', 'New event') : '') +
    `<div class="card"><h3 style="margin-top:0">Coming up</h3>${up.map(row).join('') || emptyBox('calendar', 'No events coming up.')}</div>${past.length ? `<div class="card"><h3 style="margin-top:0">Past</h3>${past.slice(0, 15).map(row).join('')}</div>` : ''}`;
};
function editEv(id) {
  const e = id ? getDoc('events', id) : { areaId: defScope(), open: true, askTransport: true, pickups: [], vehicles: [] };
  const scopes = [['region', 'Whole region']].concat(SET().areas.map(a => [a.id, a.name])).filter(([k]) => canPlan(k)); if (!scopes.length) return toast('Not allowed.');
  const bd = sheet(id ? 'Change event' : 'New event', `<form id="evf">${fld('Event', inp('title', e.title, 'required placeholder="e.g. Regional YPC rally"'))}<div class="f2">${fld('For', sel('areaId', scopes, evScope(e), id ? 'disabled' : ''))}${fld('Venue', inp('venue', e.venue))}${fld('Date', inp('date', e.date, 'type="date" required'))}${fld('Ends (if more than one day)', inp('end', e.end, 'type="date"'))}${fld('Time', inp('time', e.time, 'type="time"'))}${fld('Sign up by (optional)', inp('deadline', e.deadline, 'type="date"'))}</div>
   ${fld('Details for members', txa('desc', e.desc, 'rows="3" placeholder="What to bring, dress code…"'))}
   <label class="small" style="display:flex;gap:.4rem;align-items:center"><input type="checkbox" name="open" ${e.open ? 'checked' : ''} style="width:auto"> Sign-up is open</label>
   <label class="small" style="display:flex;gap:.4rem;align-items:center;margin-top:.3rem"><input type="checkbox" name="askTransport" ${e.askTransport ? 'checked' : ''} style="width:auto"> Ask who needs transport</label>
   <div class="f2" style="margin-top:.4rem">${fld(`Transport fare per person (${SET().currency || 'K'})`, inp('fare', e.fare, 'inputmode="decimal"'))}</div>
   ${fld('Pick-up points – one per line, e.g. “Chaisa Main – 06:30”', txa('pickups', (e.pickups || []).map(p => p.name + (p.time ? ' – ' + p.time : '')).join('\n'), 'rows="3"'))}
   <div class="bar end">${id ? '<button type="button" class="btn o" id="evdel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#evf', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  const del = $('#evdel', f); if (del) del.onclick = async () => { if (!await ask('Delete this event and its sign-up list?', 'Delete', 1)) return; suOf(id).forEach(x => DB.remove('signups', x.id)); DB.remove('events', id); closeSheet(); go('events'); };
  f.onsubmit = ev => {
    ev.preventDefault(); const d = formData(f); const old = Object.fromEntries((e.pickups || []).map(p => [p.name, p.id]));
    const pickups = (d.pickups || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = /^(.*?)\s*[–-]\s*(\d{1,2}[:.]\d{2})$/.exec(l); const name = m ? m[1] : l; return { id: old[name] || uid(8), name, time: m ? m[2].replace('.', ':') : '' }; });
    const o = { areaId: id ? evScope(e) : d.areaId, title: d.title.trim(), venue: d.venue || '', date: d.date, end: d.end && d.end > d.date ? d.end : '', time: d.time || '', deadline: d.deadline || '', desc: d.desc || '', open: !!d.open, askTransport: !!d.askTransport, fare: d.fare === '' ? '' : +d.fare || 0, pickups, vehicles: e.vehicles || [], code: e.code || uid(12) };
    if (id) DB.set('events', id, o); else { const nid = DB.add('events', o); closeSheet(); go('event', nid); return; } closeSheet(); toast('Saved');
  };
}
PAGES.event = ([id, tab]) => {
  const e = getDoc('events', id); if (!e) return backLink('#/events', 'Events') + `<div class="card">${emptyBox('info', 'Event not found.')}</div>`;
  const me = mySinger(); const mine = me && all('signups').find(x => x.eventId === id && x.singerId === me.id);
  let h = backLink('#/events', 'Events') + pageHead(esc(e.title), `${whenTxt(e.date, e.end)}${e.time ? ' · ' + fmtTime(e.time) : ''}${e.venue ? ' · ' + esc(e.venue) : ''} · ${esc(scopeName(evScope(e)))}`, canEv(e) ? `<button class="btn g sm" onclick="editEv('${id}')">${ic('edit', 16)}Change</button>` : '');
  if (e.desc) h += `<div class="card small" style="white-space:pre-wrap">${esc(e.desc)}</div>`;
  if (me) h += `<div class="card"><div class="bar">${tileIc(mine && mine.coming !== false ? 'check' : 'calendar', mine && mine.coming !== false ? 'green' : 'blue')}<div class="sp"><b>${mine && mine.coming !== false ? 'You are coming' : evOpen(e) ? 'Are you coming?' : 'Sign-up is closed'}</b>${mine && mine.transport ? `<div class="small mut">Transport from ${esc(pickName(e, mine.pickup) || 'a pick-up point')}${mine.vehicle ? ' · ' + esc(vehName(e, mine.vehicle)) : ''}${e.fare ? ` · fare ${money(+e.fare)} – ${mine.paid ? 'paid' : 'not paid yet'}` : ''}</div>` : ''}${e.deadline && evOpen(e) ? `<div class="tiny mut">Sign up by ${fmtDay(e.deadline)}</div>` : ''}</div>${evOpen(e) ? `<button class="btn sm" onclick="evSelf('${id}')">${mine && mine.coming !== false ? 'Change' : "I'm coming"}</button>` : ''}</div></div>`;
  if (!isLeader() || lvl('plans') < 1) return h;
  tab = tab || 'signups'; const L = suOf(id);
  h += `<div class="rtab">${[['signups', `Sign-ups (${L.length})`], ['transport', 'Transport'], ['checkin', `Check-in (${L.filter(x => x.checkedIn).length})`]].map(([k, t]) => `<a class="btn ${k === tab ? '' : 'o'} sm" href="#/event/${id}/${k}">${t}</a>`).join('')}</div>`;
  if (tab === 'signups') h += evSignups(e, L); if (tab === 'transport') h += evTransport(e, L); if (tab === 'checkin') h += evCheckin(e, L);
  return h;
};
function evSignups(e, L) {
  const byA = SET().areas.map(a => { const X = L.filter(x => suArea(x) === a.id); const c = { S: 0, A: 0, T: 0, B: 0, '': 0 }; X.forEach(x => c[suPart(x)]++); return { a, X, c }; });
  let h = `<div class="card"><div class="bar"><span class="sp small">${e.open ? `Sign-up open${e.deadline ? ' until ' + fmtDay(e.deadline) : ''}` : 'Sign-up closed'} · share the link on WhatsApp for members without the app.</span><button class="btn g sm" onclick="shareText('Sign up', ${esc(JSON.stringify(`${e.title} – ${whenTxt(e.date, e.end)}${e.venue ? ', ' + e.venue : ''}. Sign up here: `))} + evLink(getDoc('events','${e.id}')))">${ic('share', 16)}Share link</button><button class="btn g sm" onclick="qrLinkFor('${e.id}')">QR</button>${canEv(e) ? `<button class="btn sm" onclick="evAdd('${e.id}')">${ic('plus', 16)}Add names</button>` : ''}</div></div>`;
  h += `<div class="card" style="overflow-x:auto"><table class="lt"><thead><tr><th>Area</th><th class="n">S</th><th class="n">A</th><th class="n">T</th><th class="n">B</th><th class="n">?</th><th class="n">Total</th><th class="n">Transport</th></tr></thead><tbody>${byA.map(({ a, X, c }) => `<tr><td>${esc(a.name.replace(/^Lusaka /, ''))}</td><td class="n">${c.S}</td><td class="n">${c.A}</td><td class="n">${c.T}</td><td class="n">${c.B}</td><td class="n">${c['']}</td><td class="n"><b>${X.length}</b></td><td class="n">${X.filter(x => x.transport).length}</td></tr>`).join('')}<tr class="tot"><td>Total</td>${['S', 'A', 'T', 'B', ''].map(p => `<td class="n">${L.filter(x => suPart(x) === p).length}</td>`).join('')}<td class="n">${L.length}</td><td class="n">${L.filter(x => x.transport).length}</td></tr></tbody></table><div class="bar end" style="margin-top:.5rem">${exportBtns(`evPDF('${e.id}')`, `evXLS('${e.id}')`)}</div></div>`;
  h += `<div class="card">${L.sort(by(x => suArea(x) + suDistrict(x) + suName(x))).map(x => `<div class="row"><div class="grow"><b>${esc(suName(x))}</b>${x.singerId ? '' : ' <span class="chip">via link</span>'}<div class="tiny mut">${esc([scopeShort(suArea(x)), suDistrict(x), x.transport ? 'transport: ' + (pickName(e, x.pickup) || 'yes') : ''].filter(Boolean).join(' · '))}</div></div>${partChip(suPart(x))}${canEv(e) ? `<button class="btn o sm" onclick="evRemove('${x.id}')">${ic('x', 14)}</button>` : ''}</div>`).join('') || emptyBox('user', 'Nobody has signed up yet.')}</div>`;
  return h;
}
function qrLinkFor(eid) { const e = getDoc('events', eid); if (typeof qrLink === 'function') return qrLink(evLink(e), e.title); }
async function evRemove(sid) { if (await ask('Take this person off the list?', 'Remove', 1)) DB.remove('signups', sid); }
function evAdd(eid) {
  const e = getDoc('events', eid); const have = new Set(suOf(eid).map(x => x.singerId)); const C = activeSingers().filter(s => !have.has(s.id) && (isRegional() || s.areaId === myArea() || evScope(e) !== 'region')).sort(by('name'));
  const bd = sheet('Add names', `<input id="eaq" placeholder="Search name or congregation…" style="margin-bottom:.5rem"><div id="eal" style="max-height:55vh;overflow:auto"></div>${e.askTransport && (e.pickups || []).length ? fld('Transport for those ticked', sel('eapk', [['', 'No transport'], ...e.pickups.map(p => [p.id, p.name])], '')) : ''}<div class="bar end"><button class="btn" id="eago">Add ticked</button></div>`);
  const picked = new Set(); const draw = () => { const q = $('#eaq', bd).value; $('#eal', bd).innerHTML = C.filter(s => match(q, s.name, s.congregation)).slice(0, 150).map(s => `<label class="row" style="cursor:pointer"><input type="checkbox" value="${s.id}" ${picked.has(s.id) ? 'checked' : ''} style="width:auto"><div class="grow"><b>${esc(s.name)}</b><div class="tiny mut">${esc(s.congregation || '')} · ${esc(areaName(s.areaId).replace(/^Lusaka /, ''))}</div></div>${partChip(partOf(s))}</label>`).join(''); };
  $('#eaq', bd).oninput = draw; $('#eal', bd).onchange = ev => { if (ev.target.checked) picked.add(ev.target.value); else picked.delete(ev.target.value); }; draw();
  $('#eago', bd).onclick = () => { const pk = ($('[name=eapk]', bd) || {}).value || ''; picked.forEach(sid => DB.set('signups', eid + '_' + sid, { eventId: eid, singerId: sid, areaId: (getDoc('singers', sid) || {}).areaId || '', coming: true, transport: !!pk, pickup: pk, by: 'leader' })); closeSheet(); toast(plural(picked.size, 'name') + ' added'); };
}
/* a member signs up in the app */
function evSelf(eid) {
  const e = getDoc('events', eid); const me = mySinger(); if (!me) return; const id = eid + '_' + me.id; const cur = getDoc('signups', id) || {};
  const bd = sheet(e.title, `<form id="esf"><p class="small">${whenTxt(e.date, e.end)}${e.venue ? ' · ' + esc(e.venue) : ''}</p>${e.askTransport ? `${fld('Do you need transport?', sel('transport', [['', 'No, I will make my own way'], ['1', 'Yes']], cur.transport ? '1' : ''))}${(e.pickups || []).length ? fld('Pick-up point', sel('pickup', [['', 'Choose…'], ...e.pickups.map(p => [p.id, p.name + (p.time ? ' – ' + p.time : '')])], cur.pickup || '')) : ''}${e.fare ? `<p class="small mut">Transport fare: ${money(+e.fare)} per person.</p>` : ''}` : ''}
    <div class="bar end">${cur.eventId && cur.coming !== false ? '<button type="button" class="btn o" id="esno" style="margin-right:auto">I can no longer come</button>' : ''}<button class="btn">${cur.eventId && cur.coming !== false ? 'Save' : "I'm coming"}</button></div></form>`);
  const f = $('#esf', bd);
  const no = $('#esno', f); if (no) no.onclick = () => { DB.update('signups', id, { coming: false, transport: false }); closeSheet(); toast('Removed from the list'); };
  f.onsubmit = ev => { ev.preventDefault(); const d = formData(f); if (d.transport && (e.pickups || []).length && !d.pickup) return toast('Choose your pick-up point.'); const o = { coming: true, transport: !!d.transport, pickup: d.transport ? d.pickup || '' : '' }; if (cur.eventId) DB.update('signups', id, o); else DB.set('signups', id, { eventId: eid, singerId: me.id, areaId: me.areaId, by: 'self', ...o }); closeSheet(); toast("You're on the list"); };
}
HOME_CARDS.push(() => { const me = mySinger(); if (!me) return ''; return all('events').filter(e => evOpen(e) && (evScope(e) === 'region' || evScope(e) === me.areaId) && !all('signups').some(x => x.eventId === e.id && x.singerId === me.id)).slice(0, 2).map(e => homeCard('calendar', 'teal', esc(e.title), `${whenTxt(e.date, e.end)}${e.venue ? ' · ' + esc(e.venue) : ''}${e.deadline ? ' · sign up by ' + fmtDay(e.deadline) : ''}`, `<button class="btn sm" onclick="evSelf('${e.id}')">I'm coming</button>`)).join(''); });

/* ---------- public sign-up link (no account) ---------- */
function pubEvent(code, eid) {
  if (!PUB.ev || PUB.ev.id !== eid) { PUB.ev = { id: eid, loading: true }; DB.fetch('events', eid).then(e => { PUB.ev = e ? { ...e, id: eid } : { id: eid, missing: true }; render(); }).catch(() => { PUB.ev = { id: eid, missing: true }; render(); }); }
  const e = PUB.ev; if (e.loading) return `<div class="card"><p class="mut">Loading…</p></div>`;
  if (e.missing || e.code !== code) return `<div class="card">${emptyBox('alert', 'This sign-up link is not right or the event was removed. Ask the leader for the link.')}</div>`;
  if (!evOpen(e)) return `<div class="card">${emptyBox('lock', `Sign-up for <b>${esc(e.title)}</b> is closed.`)}</div>`;
  const d = PUB.data;
  return `<div class="card"><h2 style="margin:0">${esc(e.title)}</h2><div class="small mut">${whenTxt(e.date, e.end)}${e.time ? ' · ' + fmtTime(e.time) : ''}${e.venue ? ' · ' + esc(e.venue) : ''}</div>${e.desc ? `<p class="small" style="white-space:pre-wrap">${esc(e.desc)}</p>` : ''}</div>
  <form id="pubf" class="card"><div class="f2">${fld('Full name', inp('name', d.name, 'required autocomplete="name"'))}${fld('Phone number', inp('phone', d.phone, 'type="tel" inputmode="tel" required placeholder="097 123 4567"'))}${fld('Apostle Area', sel('areaId', areaOpts('Choose…'), d.areaId, 'required'))}${placeFields(d.areaId || '', d)}${fld('Voice part', sel('part', [['', 'Not sure'], ...Object.entries(PARTS)], d.part))}
  ${e.askTransport ? `${fld('Do you need transport?', sel('transport', [['', 'No'], ['1', 'Yes']], d.transport))}${(e.pickups || []).length ? fld('Pick-up point', sel('pickup', [['', 'Choose if you need transport'], ...e.pickups.map(p => [p.id, p.name + (p.time ? ' – ' + p.time : '')])], d.pickup)) : ''}` : ''}</div>${e.fare ? `<p class="small mut">Transport fare: ${money(+e.fare)} per person.</p>` : ''}<div class="bar end"><button class="btn">I'm coming</button></div><p class="err small" style="color:var(--bad)"></p></form>`;
}
async function pubEventSend(code, eid, f) {
  const d = formData(f); const err = $('.err', f); err.textContent = ''; const e = PUB.ev; Object.assign(PUB.data, d);
  const phone = normPhone(d.phone); if (!phone) { err.textContent = 'Please type a full phone number, e.g. 097 123 4567.'; return; }
  if (d.transport && (e.pickups || []).length && !d.pickup) { err.textContent = 'Choose your pick-up point.'; return; }
  const id = eid + '_p' + (await sha(phone + ':' + eid)).slice(0, 20);
  const doc = { eventId: eid, code, singerId: '', name: String(d.name).slice(0, 120), phone, areaId: d.areaId, district: d.district || '', congregation: d.congregation || '', part: d.part || '', coming: true, transport: !!d.transport, pickup: d.transport ? d.pickup || '' : '', by: 'link' };
  const btn = f.querySelector('button.btn'); btn.disabled = true; btn.textContent = 'Sending…';
  try { if (ST.mode === 'fire' && !navigator.onLine) throw { code: 'offline' }; await Promise.race([DB.setNow('signups', id, doc, false), sleep(25000).then(() => { throw { code: 'slow' }; })]); PUB.sent = true; render(); }
  catch (x) { btn.disabled = false; btn.textContent = 'Try again'; err.textContent = x.code === 'permission-denied' ? 'You are already on the list, or sign-up has closed.' : x.code === 'offline' ? 'There is no internet. Connect and try again.' : 'Could not send – try again.'; }
}

/* ---------- transport ---------- */
function evTransport(e, L) {
  const need = L.filter(x => x.transport); const V = e.vehicles || []; const fare = +e.fare || 0; const edit = canEv(e);
  const seats = sum(V, v => +v.seats || 0); const paid = need.filter(x => x.paid).length;
  let h = `<div class="kgrid">${kpi(need.length, 'Need transport', '')}${kpi(seats, 'Seats in vehicles', seats < need.length ? `<span style="color:var(--bad)">${need.length - seats} short</span>` : 'enough')}${fare ? kpi(`${paid}/${need.length}`, 'Paid', `${money(paid * fare)} of ${money(need.length * fare)}`) : ''}</div>`;
  h += `<div class="card"><div class="bar"><h3 class="sp" style="margin:0">Vehicles</h3>${edit ? `<button class="btn g sm" onclick="evVeh('${e.id}')">${ic('plus', 16)}Vehicle</button>${V.length ? `<button class="btn g sm" onclick="evFill('${e.id}')">${ic('refresh', 16)}Fill seats</button>` : ''}` : ''}</div>${V.map(v => { const n = need.filter(x => x.vehicle === v.id).length; return `<div class="row ${edit ? 'tap' : ''}" ${edit ? `onclick="evVeh('${e.id}','${v.id}')"` : ''}><div class="grow"><b>${esc(v.name)}</b><div class="tiny mut">${esc([v.driver, v.phone ? showPhone(v.phone) : ''].filter(Boolean).join(' · '))}</div></div><span class="chip ${n > (+v.seats || 0) ? 'bad' : n === +v.seats ? 'ok' : ''}">${n}/${v.seats || 0} seats</span></div>`; }).join('') || '<p class="small mut">No vehicles yet. Add buses or cars with their seats, then tap “Fill seats”.</p>'}</div>`;
  const P = [...(e.pickups || []), { id: '', name: 'Pick-up point not chosen' }];
  h += P.map(p => { const X = need.filter(x => (x.pickup || '') === p.id); if (!X.length && !p.id) return ''; return `<div class="card"><h3 style="margin-top:0">${esc(p.name)}${p.time ? ' · ' + p.time : ''} <span class="chip">${X.length}</span></h3>${X.sort(by(suName)).map(x => `<div class="row"><div class="grow"><b>${esc(suName(x))}</b><div class="tiny mut">${esc(suDistrict(x))}</div></div>${edit && V.length ? `<select style="width:auto" onchange="DB.update('signups','${x.id}',{vehicle:this.value})"><option value="">No vehicle</option>${V.map(v => `<option value="${v.id}"${v.id === x.vehicle ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select>` : `<span class="small">${esc(vehName(e, x.vehicle))}</span>`}${fare ? (edit ? `<button class="btn ${x.paid ? 'ok' : 'o'} sm" onclick="DB.update('signups','${x.id}',{paid:${x.paid ? 0 : fare},paidAt:${x.paid ? "''" : 'nowISO()'}})">${x.paid ? 'Paid' : 'Not paid'}</button>` : `<span class="chip ${x.paid ? 'ok' : ''}">${x.paid ? 'Paid' : 'Not paid'}</span>`) : ''}</div>`).join('') || '<p class="small mut">Nobody.</p>'}</div>`; }).join('');
  if (need.length) h += `<div class="bar end">${exportBtns(`trPDF('${e.id}')`, `trXLS('${e.id}')`)}</div>`;
  return h;
}
function evVeh(eid, vid) {
  const e = getDoc('events', eid); const V = (e.vehicles || []).slice(); const v = V.find(x => x.id === vid) || {};
  const bd = sheet(vid ? 'Change vehicle' : 'Add a vehicle', `<form id="vhf"><div class="f2">${fld('Vehicle', inp('name', v.name, 'required placeholder="e.g. Bus 1 (65 seater)"'))}${fld('Seats', inp('seats', v.seats, 'inputmode="numeric" required'))}${fld('Driver', inp('driver', v.driver))}${fld('Driver phone', inp('phone', v.phone ? showPhone(v.phone) : '', 'type="tel"'))}</div><div class="bar end">${vid ? '<button type="button" class="btn o" id="vhdel" style="margin-right:auto">Remove</button>' : ''}<button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#vhf', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  const del = $('#vhdel', f); if (del) del.onclick = () => { DB.update('events', eid, { vehicles: V.filter(x => x.id !== vid) }); suOf(eid).filter(x => x.vehicle === vid).forEach(x => DB.update('signups', x.id, { vehicle: '' })); closeSheet(); };
  f.onsubmit = ev => { ev.preventDefault(); const d = formData(f); const o = { id: vid || uid(8), name: d.name.trim(), seats: +d.seats || 0, driver: d.driver || '', phone: normPhone(d.phone) || d.phone || '' }; DB.update('events', eid, { vehicles: vid ? V.map(x => x.id === vid ? o : x) : V.concat([o]) }); closeSheet(); };
}
/* fills the seats pick-up point by pick-up point, keeping people from one pick-up point together */
function evFill(eid) {
  const e = getDoc('events', eid); const V = (e.vehicles || []).map(v => ({ ...v, left: +v.seats || 0 })); const need = suOf(eid).filter(x => x.transport);
  const order = [...(e.pickups || []).map(p => p.id), '']; let n = 0, none = 0;
  order.forEach(pid => need.filter(x => (x.pickup || '') === pid).sort(by(suName)).forEach(x => { const v = V.find(v => v.left > 0); if (!v) { none++; if (x.vehicle) DB.update('signups', x.id, { vehicle: '' }); return; } v.left--; n++; if (x.vehicle !== v.id) DB.update('signups', x.id, { vehicle: v.id }); }));
  toast(`${n} seated${none ? ` · ${none} without a seat – add a vehicle` : ''}`);
}

/* ---------- check-in (scan the member's ID card, or tap the name) ---------- */
const EVS = { stream: null, raf: 0, last: '', lastT: 0 };
function evCheckin(e, L) {
  const q = VS.ecq || ''; const done = L.filter(x => x.checkedIn).length;
  setTimeout(() => { const el = $('#ecq'); if (el) el.oninput = debounce(() => { VS.ecq = el.value; render(); setTimeout(() => { const x = $('#ecq'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }); }, 250); });
  return `<div class="card"><div class="bar"><div class="sp"><b>${done} of ${L.length}</b> signed-up members have arrived</div><button class="btn sm" id="eccam" onclick="evScan('${e.id}')">${EVS.stream ? 'Stop camera' : 'Scan ID cards'}</button></div><video id="ecv" playsinline muted style="width:100%;max-height:45vh;border-radius:12px;margin-top:.5rem;${EVS.stream ? '' : 'display:none'}"></video><div id="ecmsg" class="small" style="margin-top:.4rem">${EVS.msg || ''}</div></div>
  <div class="card"><input id="ecq" placeholder="Search a name…" value="${esc(q)}" style="margin-bottom:.4rem">${L.filter(x => match(q, suName(x), suDistrict(x))).sort(by(x => (x.checkedIn ? '1' : '0') + suName(x))).map(x => `<div class="row"><div class="grow"><b>${esc(suName(x))}</b><div class="tiny mut">${esc([scopeShort(suArea(x)), suDistrict(x)].filter(Boolean).join(' · '))}${x.checkedIn ? ' · arrived ' + esc(hm(x.checkedIn)) : ''}</div></div>${partChip(suPart(x))}<button class="btn ${x.checkedIn ? 'ok' : 'g'} sm" onclick="DB.update('signups','${x.id}',{checkedIn:${x.checkedIn ? "''" : 'nowISO()'}})">${x.checkedIn ? 'Arrived' : 'Check in'}</button></div>`).join('') || emptyBox('user', 'Nobody to show.')}</div>`;
}
AFTER.push(r => { if (r.page !== 'event') { evScanStop(); } });
async function evScan(eid) {
  if (EVS.stream) { evScanStop(); render(); return; }
  try { EVS.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); } catch (x) { return toast('The camera is not allowed. Search the names instead.'); }
  render(); await sleep(50); const v = $('#ecv'); if (!v) return evScanStop(); v.style.display = ''; v.srcObject = EVS.stream; await v.play().catch(() => { });
  let det = null; if ('BarcodeDetector' in window) { try { det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (x) { } }
  const cv = document.createElement('canvas'); const g = cv.getContext('2d', { willReadFrequently: true }); let lastScan = 0;
  const loop = async now => {
    const vv = $('#ecv'); if (!EVS.stream || !vv) return; EVS.raf = requestAnimationFrame(loop); if (now - lastScan < 250 || vv.readyState < 2) return; lastScan = now; let txt = null;
    try { if (det) { const r = await det.detect(vv); if (r[0]) txt = r[0].rawValue; } else if (window.JSQR) { const w = 480, h = Math.round(w * vv.videoHeight / vv.videoWidth); cv.width = w; cv.height = h; g.drawImage(vv, 0, 0, w, h); const q = JSQR(g.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); if (q) txt = q.data; } } catch (x) { }
    if (txt && !(txt === EVS.last && now - EVS.lastT < 4000)) { EVS.last = txt; EVS.lastT = now; evScanned(eid, txt); }
  };
  EVS.raf = requestAnimationFrame(loop);
}
function evScanStop() { EVS.msg = ''; cancelAnimationFrame(EVS.raf); if (EVS.stream) { EVS.stream.getTracks().forEach(t => t.stop()); EVS.stream = null; } }
function evScanned(eid, raw) {
  const no = String(raw).trim().replace(/^NACYPC:/, ''); const s = all('singers').find(x => x.memberNo === no); const m = $('#ecmsg');
  let ok = false, msg;
  if (!s) msg = `<b style="color:var(--bad)">Card ${esc(no)} not found.</b>`;
  else { const id = eid + '_' + s.id; const su = getDoc('signups', id); if (su && su.checkedIn) msg = `${esc(s.name)} – already checked in at ${esc(hm(su.checkedIn))}.`; else { if (su) DB.update('signups', id, { checkedIn: nowISO(), coming: true }); else DB.set('signups', id, { eventId: eid, singerId: s.id, areaId: s.areaId, coming: true, transport: false, by: 'door', checkedIn: nowISO() }); ok = true; msg = `<b style="color:var(--ok)">✓ ${esc(s.name)}</b> (${esc(PARTS[partOf(s)] || '')}, ${esc(s.congregation || '')})${su ? '' : ' – was not signed up, added now'}`; } }
  EVS.msg = msg; if (m) m.innerHTML = msg; try { doorBeep(ok); } catch (x) { }
}

/* ---------- exports ---------- */
function evRows(eid) { const e = getDoc('events', eid); return suOf(eid).sort(by(x => suArea(x) + suDistrict(x) + suName(x))).map((x, i) => [i + 1, suName(x), PARTS[suPart(x)] || '', areaName(suArea(x)).replace(/^Lusaka /, ''), suDistrict(x), x.transport ? pickName(e, x.pickup) || 'yes' : '', x.checkedIn ? 'yes' : '']); }
function evPDF(eid) { const e = getDoc('events', eid); const t = `${e.title} – sign-ups`; const L = suOf(eid); savePDF(t, t, `${whenTxt(e.date, e.end)}${e.venue ? ' · ' + e.venue : ''} · ${plural(L.length, 'person', 'people')} · ${partSummary(L.map(x => suSinger(x) || { part: x.part }))}`, [{ table: { head: ['No.', 'Name', 'Part', 'Area', 'District', 'Transport from', 'Arrived'], rows: evRows(eid), small: true } }]); }
function evXLS(eid) { const e = getDoc('events', eid); const t = `${e.title} – sign-ups`; saveXlsx(t, [{ name: 'Sign-ups', title: t, sub: whenTxt(e.date, e.end), head: ['No.', 'Name', 'Part', 'Area', 'District', 'Transport from', 'Arrived'], rows: evRows(eid) }]); }
function trBlocks(eid) {
  const e = getDoc('events', eid); const need = suOf(eid).filter(x => x.transport); const fare = +e.fare || 0; const B = [];
  B.push({ kv: [['Need transport', need.length], ['Seats', sum(e.vehicles || [], v => +v.seats || 0)], ...(fare ? [['Fare', money(fare) + ' per person'], ['Paid', `${need.filter(x => x.paid).length} people · ${money(sum(need, x => +x.paid || 0))} of ${money(need.length * fare)}`]] : [])] });
  [...(e.vehicles || []), { id: '', name: 'No vehicle yet' }].forEach(v => { const X = need.filter(x => (x.vehicle || '') === v.id); if (!X.length) return; B.push({ h: `${v.name}${v.seats ? ` – ${X.length}/${v.seats} seats` : ''}${v.driver ? ' · driver ' + v.driver : ''}${v.phone ? ' ' + showPhone(v.phone) : ''}` }, { table: { head: ['No.', 'Name', 'Pick-up point', 'Phone', ...(fare ? ['Paid'] : [])], rows: X.sort(by(x => pickName(e, x.pickup) + suName(x))).map((x, i) => [i + 1, suName(x), pickName(e, x.pickup), showPhone(x.phone || (getDoc('singerPrivate', x.singerId) || {}).phone || ''), ...(fare ? [x.paid ? money(+x.paid) : '—'] : [])]) } }); });
  return { e, B };
}
function trPDF(eid) { const { e, B } = trBlocks(eid); const t = `${e.title} – transport`; savePDF(t, t, whenTxt(e.date, e.end), B); }
function trXLS(eid) { const e = getDoc('events', eid); const need = suOf(eid).filter(x => x.transport); const t = `${e.title} – transport`; saveXlsx(t, [{ name: 'Transport', title: t, head: ['Vehicle', 'Name', 'Pick-up point', 'Phone', 'Paid'], rows: need.sort(by(x => vehName(e, x.vehicle) + pickName(e, x.pickup) + suName(x))).map(x => [vehName(e, x.vehicle) || 'No vehicle', suName(x), pickName(e, x.pickup), showPhone(x.phone || (getDoc('singerPrivate', x.singerId) || {}).phone || ''), +x.paid || 0]) }]); }

/* events also show in the programme of activities */
{ const piOld = progItems; progItems = function (scope, year) { const ev = all('events').filter(e => (scope === 'all' || evScope(e) === scope) && (!year || (e.date || '').startsWith(String(year)))).map(e => ({ id: e.id, areaId: evScope(e), date: e.date, end: e.end, time: e.time, title: e.title, venue: e.venue, who: '', notes: 'Event – sign-up in the app', kind: 'evt' })); return piOld(scope, year).concat(ev).sort(by(x => (x.date || '') + (x.time || ''))); }; }

/* ===================== Member numbers (LE-0001 …) and ID cards with a QR code (the QR holds only the number) ===================== */
const areaPrefix = aid => { const a = SET().areas.find(x => x.id === aid); if (a && a.prefix) return a.prefix; const w = ((a && a.name) || '').split(/[\s–-]+/).filter(Boolean); return (w.slice(0, 2).map(x => x[0]).join('') || 'X').toUpperCase(); };
function giveNumbers(list) {
  if (!can.singer()) return 0; let n = 0;
  SET().areas.forEach(a => {
    const pre = areaPrefix(a.id); const re = new RegExp('^' + pre + '-(\\d+)$');
    let next = Math.max(0, ...all('singers').map(s => (re.exec(s.memberNo || '') || [])[1]).filter(Boolean).map(Number)) + 1;
    list.filter(s => s.areaId === a.id && !s.memberNo && can.singer(s)).sort(by(s => (s.district || '~') + '|' + (s.congregation || '~') + '|' + s.name.toLowerCase())).forEach(s => { DB.update('singers', s.id, { memberNo: `${pre}-${String(next++).padStart(4, '0')}` }); n++; });
  });
  return n;
}
function cardsSheet(ids) {
  const S = ids.map(id => getDoc('singers', id)).filter(Boolean); const no = S.filter(s => !s.memberNo);
  const bd = sheet('Member ID cards', `<p class="small">${plural(S.length, 'member')} in this list.${no.length ? ` <b>${no.length} have no member number yet.</b>` : ''}</p>
    ${no.length && can.singer() ? `<p class="small mut">Numbers are given per Apostle Area (East LE-0001, West LW-…, North LN-…, South LS-…), in order of district, congregation and name. A number never changes once given.</p><button class="btn g" id="cdnum">Give ${plural(no.length, 'member number')}</button>` : ''}
    <p class="small" style="margin-top:.8rem">Cards are bank-card size, 10 on an A4 page: name, voice part, member number, Apostle Area and congregation, and a QR code for checking in at events.</p>
    <div class="bar end"><button class="btn" id="cdgo">${ic('download', 16)}Make the cards (PDF)</button></div>`);
  const nb = $('#cdnum', bd); if (nb) nb.onclick = () => { const n = giveNumbers(S); toast(plural(n, 'number') + ' given'); closeSheet(); setTimeout(() => cardsSheet(ids), 400); };
  $('#cdgo', bd).onclick = () => { closeSheet(); cardsPDF(S.map(s => s.id)); };
}
function qrMatrix(text) { const q = QRGEN(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); return { n, dark: (r, c) => q.isDark(r, c) }; }
const PART_RGB = { S: [194, 65, 106], A: [194, 122, 30], T: [47, 102, 196], B: [58, 138, 71], '': [120, 128, 140] };
async function cardsPDF(ids) {
  const S = ids.map(id => getDoc('singers', id)).filter(Boolean).sort(by(s => s.memberNo || 'ZZ' + s.name)); if (!S.length) return toast('No members to print.');
  try { await needPDF(); } catch (e) { return toast(e.message); }
  const doc = new JSPDF({ unit: 'mm', format: 'a4' }); const em = await emblemData(); const st = SET();
  const CW = 85.6, CH = 54, gx = 8, gy = 4, mx = (210 - 2 * CW - gx) / 2, my = (297 - 5 * CH - 4 * gy) / 2;
  S.forEach((s, i) => {
    const k = i % 10; if (i && !k) doc.addPage(); const x = mx + (k % 2) * (CW + gx), y = my + Math.floor(k / 2) * (CH + gy); const p = partOf(s); const col = PART_RGB[p] || PART_RGB[''];
    doc.setDrawColor(200, 204, 212); doc.setLineWidth(0.2); doc.roundedRect(x, y, CW, CH, 3, 3);
    doc.setFillColor(31, 78, 156); doc.roundedRect(x, y, CW, 11, 3, 3, 'F'); doc.rect(x, y + 6, CW, 5, 'F');
    if (em) { try { doc.addImage(em, 'PNG', x + 2.5, y + 1.6, 7.8, 7.8); } catch (e) { } }
    doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.text('New Apostolic Church Zambia', x + 12, y + 4.6); doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.text(`${st.choirName} · ${st.regionName}`, x + 12, y + 8.4);
    let px = x + 4; if (s.photo) { try { doc.addImage(s.photo, 'JPEG', x + 4, y + 14, 17, 21); px = x + 24; } catch (e) { } }
    doc.setTextColor(18, 23, 34); doc.setFont('helvetica', 'bold'); const nm = doc.splitTextToSize(s.name || '', x + CW - 30 - px); doc.setFontSize(nm.length > 1 ? 10 : 11.5); doc.text(nm.slice(0, 2), px, y + 18.5);
    doc.setFillColor(...col); doc.roundedRect(px, y + (nm.length > 1 ? 25 : 22), 22, 6.2, 1.5, 1.5, 'F'); doc.setTextColor(255); doc.setFontSize(8.5); doc.text((PARTS[p] || 'Voice not set').toUpperCase(), px + 11, y + (nm.length > 1 ? 29.3 : 26.3), { align: 'center' });
    doc.setTextColor(93, 102, 118); doc.setFont('helvetica', 'normal'); doc.setFontSize(7); const lines = [areaName(s.areaId), [s.congregation, s.district ? s.district + ' District' : ''].filter(Boolean).join(' · ')]; doc.text(lines.map(l => doc.splitTextToSize(l, x + CW - 30 - px)[0]), px, y + 39);
    doc.setTextColor(31, 78, 156); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(s.memberNo || '—', x + 4, y + CH - 4.5);
    if (s.memberNo) { const Q = qrMatrix('NACYPC:' + s.memberNo); const qs = 23, cs = qs / Q.n, qx = x + CW - qs - 3.5, qy = y + CH - qs - 3.5; doc.setFillColor(255); doc.rect(qx - 1, qy - 1, qs + 2, qs + 2, 'F'); doc.setFillColor(0); for (let r = 0; r < Q.n; r++) for (let c = 0; c < Q.n; c++) if (Q.dark(r, c)) doc.rect(qx + c * cs, qy + r * cs, cs + 0.02, cs + 0.02, 'F'); }
  });
  download(fileSafe(`ID cards – ${S.length} members`) + '.pdf', doc.output('blob')); toast(`Saved ${S.length} ID cards`);
}

/* ===================== Concert seating chart: singers placed on the stage by voice part; tap two places to swap ===================== */
CTABS.push({ id: 'seating', name: 'Seating chart', ico: '', show: () => isLeader() }, { id: 'ready', name: 'Song readiness', ico: '' });
const SEAT_ORDERS = [['SATB', 'Soprano · Alto · Tenor · Bass (left to right)'], ['BTAS', 'Bass · Tenor · Alto · Soprano'], ['SA/TB', 'Ladies in front (S · A), men behind (T · B)'], ['STBA', 'Soprano · Tenor · Bass · Alto']];
function seatAuto(c, rows, order) {
  const ids = Object.entries(c.members || {}).filter(([, m]) => m.status !== 'out').map(([sid, m]) => ({ sid, p: (m.part || partOf(getDoc('singers', sid) || {}) || 'X') }));
  const byP = p => ids.filter(x => x.p === p).map(x => x.sid).sort(by(sid => ((getDoc('singers', sid) || {}).name || '')));
  const fillBlock = (list, R) => { const cols = Math.ceil(list.length / R) || 0; const g = Array.from({ length: R }, () => []); list.forEach((sid, i) => { const col = Math.floor(i / R), r = i % R; g[R - 1 - r][col] = sid; }); return { g, cols }; };   // column by column, back row first
  const join = (blocks, R) => Array.from({ length: R }, (_, r) => blocks.flatMap(b => { const row = b.g[r] || []; return Array.from({ length: b.cols }, (_, i) => row[i] || ''); }));
  rows = Math.max(1, Math.min(10, rows));
  if (order === 'SA/TB') { const back = Math.max(1, Math.floor(rows / 2)), front = Math.max(1, rows - back); const B = join([fillBlock(byP('T'), back), fillBlock(byP('B'), back)], back), F = join([fillBlock(byP('S'), front), fillBlock(byP('A'), front)], front); const X = byP('X'); return { rows: B.concat(F).map((r, i, a) => i === a.length - 1 && X.length ? r.concat(X) : r) }; }
  const parts = order.split(''); const blocks = parts.map(p => fillBlock(byP(p), rows)); const g = join(blocks, rows); const X = byP('X'); if (X.length) g[rows - 1] = g[rows - 1].concat(X);
  return { rows: g };
}
CONCERT_TAB.seating = c => {
  if (!isLeader()) return `<div class="card">${emptyBox('lock', 'For leaders.')}</div>`;
  const S = c.seating; const edit = can.concert(); const n = Object.keys(c.members || {}).length;
  let h = `<div class="card"><div class="bar"><span class="sp small">${plural(n, 'singer')} in the concert choir. The chart is drawn from the back row (top) to the front row (bottom).</span>${edit ? `<button class="btn g sm" onclick="seatSetup('${c.id}')">${ic('refresh', 16)}${S ? 'Arrange again' : 'Make the chart'}</button>` : ''}${S ? exportBtns(`seatPDF('${c.id}')`, `seatXLS('${c.id}')`) : ''}</div></div>`;
  if (!S || !(S.rows || []).length) return h + `<div class="card">${emptyBox('grid', n ? 'No seating chart yet.' : 'Put singers in the concert choir first.')}</div>`;
  const sel = VS.seatSel; const placed = new Set(S.rows.flat().filter(Boolean)); const missing = Object.keys(c.members || {}).filter(sid => !placed.has(sid));
  h += `<div class="card" style="overflow-x:auto"><div style="display:inline-block;min-width:100%">${S.rows.map((r, ri) => `<div style="display:flex;gap:3px;margin-bottom:3px;justify-content:center"><span class="tiny mut" style="width:2.6rem;align-self:center">Row ${S.rows.length - ri}</span>${r.map((sid, ci) => { const s = sid ? getDoc('singers', sid) || {} : null; const p = sid ? ((c.members[sid] || {}).part || partOf(s)) : ''; const on = sel && sel[0] === ri && sel[1] === ci; return `<button class="seat" ${edit ? `onclick="seatTap(${ri},${ci},'${c.id}')"` : ''} title="${esc(s ? s.name : 'empty')}" style="border-color:${on ? 'var(--tx)' : p ? PART_COL[p] : 'var(--line)'};background:${p ? `color-mix(in srgb, ${PART_COL[p]} 18%, var(--card))` : 'var(--sf2)'}${on ? ';outline:2px solid var(--tx)' : ''}">${s ? esc((s.name || '').split(' ')[0]) + `<small>${esc((s.name || '').split(' ').slice(-1)[0].slice(0, 8))}</small>` : '&nbsp;'}</button>`; }).join('')}</div>`).join('')}<div class="c tiny mut" style="margin-top:.4rem;border-top:2px solid var(--line);padding-top:.3rem">AUDIENCE · conductor here</div></div></div>`;
  h += `<div class="card plg" style="display:flex">${Object.keys(PARTS).map(p => `<span><i style="background:${PART_COL[p]}"></i>${PARTS[p]} ${S.rows.flat().filter(sid => sid && ((c.members[sid] || {}).part || partOf(getDoc('singers', sid) || {})) === p).length}</span>`).join('')}</div>`;
  if (edit) h += `<p class="small mut">Tap one place, then another, to swap them (an empty place moves the singer).</p>`;
  if (missing.length) h += `<div class="card small"><b>${plural(missing.length, 'singer')} not on the chart</b> (added to the choir after it was made): ${missing.map(sid => esc((getDoc('singers', sid) || {}).name || '')).join(', ')} – tap “Arrange again”.</div>`;
  return h;
};
(function seatCss() { const s = document.createElement('style'); s.textContent = `.seat{width:4.4rem;min-width:4.4rem;height:2.6rem;border:2px solid;border-radius:8px;font-size:.72rem;line-height:1.05;padding:.1rem;color:var(--tx);display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden}.seat small{font-size:.6rem;color:var(--mut)}`; document.head.appendChild(s); })();
function seatSetup(cid) {
  const c = getDoc('concerts', cid); const S = c.seating || {}; const n = Object.keys(c.members || {}).length;
  const bd = sheet('Arrange the choir', `<form id="stf">${fld('Number of rows', sel('rows', [2, 3, 4, 5, 6, 7, 8].map(x => [x, `${x} rows (about ${Math.ceil(n / x)} per row)`]), S.rowsN || (n > 90 ? 5 : n > 50 ? 4 : 3)))}${fld('Order of the voice parts', sel('order', SEAT_ORDERS, S.order || 'SATB'))}<p class="small mut">Each voice part sits together. Names are in A–Z order inside each part – swap places afterwards as you like.</p><div class="bar end"><button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Arrange</button></div></form>`);
  const f = $('#stf', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  f.onsubmit = async e => { e.preventDefault(); const d = formData(f); if (S.rows && !await ask('Arrange again? Places you swapped by hand will be lost.', 'Arrange')) return; const r = seatAuto(c, +d.rows, d.order); DB.update('concerts', cid, { seating: { rowsN: +d.rows, order: d.order, rows: r.rows.map(x => x.join('|')), at: nowISO() } }); closeSheet(); };
}
/* rows are kept as "sid|sid|…" strings (the database cannot hold lists inside lists) */
{ const cOld = CONCERT_TAB.seating; CONCERT_TAB.seating = (c, rest) => cOld(c.seating ? { ...c, seating: { ...c.seating, rows: (c.seating.rows || []).map(r => typeof r === 'string' ? r.split('|') : r) } } : c, rest); }
function seatRows(c) { return ((c.seating || {}).rows || []).map(r => typeof r === 'string' ? r.split('|') : r); }
function seatTap(ri, ci, cid) {
  const sel = VS.seatSel; if (!sel) { VS.seatSel = [ri, ci]; render(); return; }
  VS.seatSel = null; if (sel[0] === ri && sel[1] === ci) { render(); return; }
  const c = getDoc('concerts', cid); const R = seatRows(c); const a = R[sel[0]][sel[1]] || '', b = R[ri][ci] || ''; R[sel[0]][sel[1]] = b; R[ri][ci] = a;
  DB.update('concerts', cid, { 'seating.rows': R.map(x => x.join('|')) });
}
function seatGrid(c) { const R = seatRows(c); const W = Math.max(...R.map(r => r.length)); return { R, W }; }
async function seatPDF(cid) {
  const c = getDoc('concerts', cid); const { R, W } = seatGrid(c); const nm = sid => { const s = getDoc('singers', sid) || {}; return s.name || ''; }; const pt = sid => (c.members[sid] || {}).part || partOf(getDoc('singers', sid) || {}) || '';
  try { await needPDF(); } catch (e) { return toast(e.message); }
  const doc = new JSPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }); const PW = 297, PH = 210, M = 10;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(31, 78, 156); doc.text(`${c.name} – seating chart`, M, 14); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 102, 118); doc.text(`${c.date ? fmtDay(c.date, 1) + ' · ' : ''}${c.venue || ''} · ${plural(R.flat().filter(Boolean).length, 'singer')} · back row at the top`, M, 19.5);
  const bw = Math.min(26, (PW - 2 * M - 14) / W), bh = Math.min(24, (PH - 48) / R.length); const x0 = (PW - W * bw) / 2 + 6;
  R.forEach((row, ri) => { const y = 26 + ri * bh; doc.setTextColor(93, 102, 118); doc.setFontSize(7); doc.text(`Row ${R.length - ri}`, x0 - 12, y + bh / 2 + 1); row.forEach((sid, ci) => { const x = x0 + ci * bw; if (!sid) { doc.setDrawColor(225, 228, 233); doc.rect(x + .4, y + .4, bw - .8, bh - .8); return; } const col = PART_RGB[pt(sid)] || PART_RGB['']; doc.setFillColor(...col.map(v => Math.round(v + (255 - v) * .78))); doc.setDrawColor(...col); doc.setLineWidth(.4); doc.roundedRect(x + .4, y + .4, bw - .8, bh - .8, 1.2, 1.2, 'FD'); doc.setTextColor(18, 23, 34); doc.setFontSize(bw < 18 ? 5.6 : 6.6); const n = nm(sid).split(' '); doc.text(doc.splitTextToSize(n[0], bw - 1.5)[0], x + bw / 2, y + bh / 2 - .3, { align: 'center' }); doc.setTextColor(93, 102, 118); doc.text(doc.splitTextToSize(n.slice(1).join(' '), bw - 1.5)[0] || '', x + bw / 2, y + bh / 2 + 2.6, { align: 'center' }); }); });
  const yA = 26 + R.length * bh + 4; doc.setDrawColor(180); doc.line(M + 20, yA, PW - M - 20, yA); doc.setFontSize(9); doc.setTextColor(93, 102, 118); doc.text('AUDIENCE  ·  conductor', PW / 2, yA + 5, { align: 'center' });
  let lx = M; Object.keys(PARTS).forEach(p => { doc.setFillColor(...PART_RGB[p]); doc.rect(lx, PH - 12, 4, 4, 'F'); doc.setTextColor(18, 23, 34); doc.text(`${PARTS[p]} ${R.flat().filter(sid => sid && pt(sid) === p).length}`, lx + 5.5, PH - 8.8); lx += 32; });
  download(fileSafe(`${c.name} – seating chart`) + '.pdf', doc.output('blob')); toast('Saved the seating chart');
}
function seatXLS(cid) { const c = getDoc('concerts', cid); const { R, W } = seatGrid(c); const t = `${c.name} – seating chart`; saveXlsx(t, [{ name: 'Seating', title: t, sub: 'Back row first · AUDIENCE below the last row', head: ['Row', ...Array.from({ length: W }, (_, i) => 'Place ' + (i + 1))], rows: R.map((r, i) => [`Row ${R.length - i}`, ...Array.from({ length: W }, (_, k) => r[k] ? `${(getDoc('singers', r[k]) || {}).name || ''} (${(c.members[r[k]] || {}).part || partOf(getDoc('singers', r[k]) || {}) || '?'})` : '')]).concat([{ total: ['AUDIENCE', ...Array(W).fill('')] }]) }]); }

/* ===================== Song readiness: the member says "I know it", a leader confirms ===================== */
const rdId = (cid, sid) => cid + '_' + sid;
const rdOf = (cid, sid) => getDoc('ready', rdId(cid, sid)) || {};
const rdSt = (cid, sid, song) => { const r = rdOf(cid, sid); return (r.ok || {})[song] ? 'ok' : (r.self || {})[song] ? 'self' : ''; };
const RD_CHIP = { ok: ['Confirmed', 'ok'], self: ['Says ready', 'warn'], '': ['Learning', ''] };
const canConfirm = s => lvl('rehearsals') >= 2 && inA(s);
CONCERT_TAB.ready = (c, [songId]) => {
  const songs = all('songs').filter(s => s.concertId === c.id).sort(by(s => (s.order || 999) + '|' + s.title)); const me = mySinger(); const inC = me && c.members && c.members[me.id];
  let h = '';
  if (inC) {
    h += `<div class="card"><h3 style="margin-top:0">My songs</h3><p class="small mut">Tick a song when you know your part well. A leader then confirms it at a practice.</p>${songs.map(s => { const st = rdSt(c.id, me.id, s.id); return `<div class="row"><div class="grow"><b>${esc(s.title)}</b><div class="tiny mut">${esc([s.composer, s.book].filter(Boolean).join(' · '))}</div></div><span class="chip ${RD_CHIP[st][1]}">${RD_CHIP[st][0]}</span>${st === 'ok' ? '' : `<button class="btn ${st ? 'o' : 'g'} sm" onclick="rdSelf('${c.id}','${s.id}',${!st})">${st ? 'Undo' : 'I know it'}</button>`}</div>`; }).join('') || emptyBox('music', 'No songs in this concert yet.')}</div>`;
  }
  if (!isLeader()) return h || `<div class="card">${emptyBox('music', 'You are not in this concert choir.')}</div>`;
  const mem = Object.keys(c.members || {}).map(sid => getDoc('singers', sid)).filter(Boolean).filter(s => isRegional() || !isArea() || s.areaId === myArea());
  const partOfM = s => (c.members[s.id] || {}).part || partOf(s) || '';
  if (songId) {
    const song = getDoc('songs', songId); if (!song) return h;
    const fp = VS.rdp || ''; const L = mem.filter(s => !fp || partOfM(s) === fp).sort(by(s => (rdSt(c.id, s.id, songId) === 'self' ? '0' : rdSt(c.id, s.id, songId) === '' ? '1' : '2') + s.name));
    return backLink(link('concert', c.id, 'ready'), 'Song readiness') + `<div class="card"><div class="bar"><h2 class="sp" style="margin:0">${esc(song.title)}</h2><select onchange="VS.rdp=this.value;render()" style="width:auto">${[['', 'All parts'], ...Object.entries(PARTS)].map(([v, t]) => `<option value="${v}"${v === fp ? ' selected' : ''}>${t}</option>`).join('')}</select></div></div>
      <div class="card">${L.map(s => { const st = rdSt(c.id, s.id, songId); return `<div class="row"><div class="grow"><b>${esc(s.name)}</b><div class="tiny mut">${esc(s.congregation || '')}</div></div>${partChip(partOfM(s))}<span class="chip ${RD_CHIP[st][1]}">${RD_CHIP[st][0]}</span>${canConfirm(s) ? `<button class="btn ${st === 'ok' ? 'o' : 'ok'} sm" onclick="rdConfirm('${c.id}','${s.id}','${songId}',${st !== 'ok'})">${st === 'ok' ? 'Undo' : 'Confirm'}</button>` : ''}</div>`; }).join('') || emptyBox('user', 'Nobody in this part.')}</div>`;
  }
  const cnt = (song, p, st) => mem.filter(s => (!p || partOfM(s) === p) && rdSt(c.id, s.id, song) === st).length;
  const tot = p => mem.filter(s => !p || partOfM(s) === p).length;
  h += `<div class="card" style="overflow-x:auto"><div class="bar"><h3 class="sp" style="margin:0">Who knows each song</h3>${songs.length ? exportBtns(`rdPDF('${c.id}')`, `rdXLS('${c.id}')`) : ''}</div><p class="tiny mut">Confirmed by a leader / said ready by the member, out of the singers in each part${isArea() && !isRegional() ? ' in your Apostle Area' : ''}. Tap a song to confirm members.</p>
    <table class="lt"><thead><tr><th>Song</th>${Object.keys(PARTS).map(p => `<th class="n">${PARTS[p]} (${tot(p)})</th>`).join('')}<th class="n">All</th></tr></thead><tbody>${songs.map(s => `<tr onclick="go('concert','${c.id}','ready','${s.id}')" style="cursor:pointer"><td><b>${esc(s.title)}</b></td>${Object.keys(PARTS).map(p => { const ok = cnt(s.id, p, 'ok'), se = cnt(s.id, p, 'self'), t = tot(p); return `<td class="n"><b>${ok}</b>${se ? `<span class="mut"> +${se}</span>` : ''}<div class="hbt" style="margin-top:3px"><i style="width:${t ? ok * 100 / t : 0}%;background:${PART_COL[p]}"></i></div></td>`; }).join('')}<td class="n">${tot('') ? Math.round(cnt(s.id, '', 'ok') * 100 / tot('')) : 0}%</td></tr>`).join('') || `<tr><td colspan="6">${emptyBox('music', 'Add songs in Music Repertoire first.')}</td></tr>`}</tbody></table></div>`;
  return h;
};
function rdSelf(cid, song, on) { const me = mySinger(); if (!me) return; const id = rdId(cid, me.id); if (getDoc('ready', id)) DB.update('ready', id, { ['self.' + song]: on ? true : DEL }); else DB.set('ready', id, { concertId: cid, singerId: me.id, areaId: me.areaId, self: { [song]: true } }); toast(on ? 'Marked – a leader will confirm it' : 'Undone'); }
function rdConfirm(cid, sid, song, on) { const s = getDoc('singers', sid); const id = rdId(cid, sid); if (getDoc('ready', id)) DB.update('ready', id, { ['ok.' + song]: on ? true : DEL }); else DB.set('ready', id, { concertId: cid, singerId: sid, areaId: s.areaId, ok: { [song]: true } }); }
function rdTable(cid) {
  const c = getDoc('concerts', cid); const songs = all('songs').filter(s => s.concertId === cid).sort(by(s => (s.order || 999) + '|' + s.title));
  const mem = Object.keys(c.members || {}).map(sid => getDoc('singers', sid)).filter(Boolean).filter(s => isRegional() || !isArea() || s.areaId === myArea()).sort(by(s => PART_ORDER[(c.members[s.id] || {}).part || partOf(s) || ''] + s.name));
  const head = ['Name', 'Part', 'Area', ...songs.map(s => s.title)];
  const rows = mem.map(s => [s.name, PARTS[(c.members[s.id] || {}).part || partOf(s)] || '', areaName(s.areaId).replace(/^Lusaka /, ''), ...songs.map(g => ({ ok: '✓', self: 'says ready', '': '' })[rdSt(cid, s.id, g.id)])]);
  const sumRow = { total: ['Confirmed', '', '', ...songs.map(g => mem.filter(s => rdSt(cid, s.id, g.id) === 'ok').length + ' of ' + mem.length)] };
  return { c, head, rows: rows.concat([sumRow]), songs };
}
function rdPDF(cid) { const { c, head, rows } = rdTable(cid); const t = `${c.name} – song readiness`; savePDF(t, t, '✓ = confirmed by a leader', [{ table: { head, rows: rows.map(r => Array.isArray(r) ? r.map(v => v === '✓' ? 'yes' : v) : { total: r.total }), small: true } }], { landscape: head.length > 6 }); }
function rdXLS(cid) { const { c, head, rows } = rdTable(cid); const t = `${c.name} – song readiness`; saveXlsx(t, [{ name: 'Readiness', title: t, sub: '✓ = confirmed by a leader', head, rows }]); }

/* ===================== Spending against the action plan budget (each Apostle Area records its own; the region its own) ===================== */
const spentOn = planId => sum(all('spend').filter(x => x.planId === planId), x => +x.amount || 0);
const spendIn = (scope, y, range) => all('spend').filter(x => x.areaId === scope && (!y || +x.year === +y) && (!range || inRange(x.date, range)));
function editSpend(id, scope, year, planId) {
  const x = id ? getDoc('spend', id) : { areaId: scope, year: +year || curQ().y, planId: planId || '', date: today() }; if (!canPlan(x.areaId)) return toast('Not allowed.');
  const acts = all('aplan').filter(p => p.areaId === x.areaId && +p.year === +x.year).sort(by(p => (p.goal || '') + p.activity));
  const bd = sheet(id ? 'Change spending' : 'Record spending', `<form id="spf"><div class="f2">${fld('Date', inp('date', x.date, 'type="date" required'))}${fld(`Amount (${SET().currency || 'K'})`, inp('amount', x.amount, 'inputmode="decimal" required'))}</div>
    ${fld('Action plan activity', sel('planId', [['', 'Not linked to an activity'], ...acts.map(p => [p.id, p.activity + (p.budget ? ` (budget ${money(+p.budget)})` : '')])], x.planId))}
    ${fld('What was it for?', inp('what', x.what, 'required placeholder="e.g. Bus hire, refreshments"'))}<div class="f2">${fld('Paid to', inp('paidTo', x.paidTo))}${fld('Receipt number', inp('ref', x.ref))}</div>
    <div class="bar end">${id ? '<button type="button" class="btn o" id="spdel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn o" data-cancel>Cancel</button><button class="btn">Save</button></div></form>`);
  const f = $('#spf', bd); $('[data-cancel]', f).onclick = () => closeSheet();
  const del = $('#spdel', f); if (del) del.onclick = async () => { if (await ask('Delete this spending record?', 'Delete', 1)) { DB.remove('spend', id); closeSheet(); } };
  f.onsubmit = e => { e.preventDefault(); const d = formData(f); const o = { areaId: x.areaId, year: +String(d.date).slice(0, 4), date: d.date, amount: +d.amount || 0, planId: d.planId || '', what: d.what.trim(), paidTo: d.paidTo || '', ref: d.ref || '', by: ME().name || ME().id }; if (id) DB.set('spend', id, o); else DB.add('spend', o); closeSheet(); toast('Saved'); };
}
PAGES.spending = ([scope, year]) => {
  if (lvl('plans') < 1 || !isLeader()) return `<div class="card">${emptyBox('lock', 'No access.')}</div>`;
  scope = scope || defScope(); const y = +year || curQ().y; const edit = canPlan(scope);
  const P = planOrder(all('aplan').filter(p => p.areaId === scope && +p.year === y)); const X = spendIn(scope, y).sort(by('date', -1));
  const bud = sum(P, p => +p.budget || 0), sp = sum(X, x => +x.amount || 0), linked = sum(X.filter(x => x.planId), x => +x.amount || 0);
  let h = backLink('#/plans/' + scope + '/' + y, 'Action plan') + pageHead(`Budget and spending ${y}`, scopeName(scope), `${yearSel('spending', scope, y)}${exportBtns(`spPDF('${scope}',${y})`, `spXLS('${scope}',${y})`)}${edit ? addBtn(`editSpend(null,'${scope}',${y})`, 'Spending') : ''}`) + scopeTabs('spending', scope, false, y);
  h += `<div class="kgrid">${kpi(money(bud), 'Budget', plural(P.length, 'activity', 'activities'))}${kpi(money(sp), 'Spent', bud ? pctOf(sp, bud) + '% of the budget' : '', sp > bud && bud ? '' : 'c1')}${kpi(money(bud - linked), 'Left', 'budget minus spending on activities')}${sp - linked ? kpi(money(sp - linked), 'Not linked', 'spending without an activity') : ''}</div>`;
  h += `<div class="card" style="overflow-x:auto"><h3 style="margin-top:0">By activity</h3><table class="lt"><thead><tr><th>Activity</th><th class="n">Budget</th><th class="n">Spent</th><th class="n">Left</th><th></th></tr></thead><tbody>${P.map(p => { const s = spentOn(p.id), b = +p.budget || 0; return `<tr><td>${esc(p.activity)}<div class="tiny mut">${esc(p.goal || '')}</div></td><td class="n">${b ? money(b) : '–'}</td><td class="n">${s ? money(s) : '–'}</td><td class="n" style="${b && s > b ? 'color:var(--bad);font-weight:700' : ''}">${b ? money(b - s) : ''}</td><td style="width:22%"><div class="hbt"><i style="width:${b ? Math.min(100, s * 100 / b) : 0}%;background:${b && s > b ? 'var(--bad)' : 'var(--acc)'}"></i></div></td></tr>`; }).join('') || `<tr><td colspan="5" class="mut">No activities in the ${y} action plan.</td></tr>`}<tr class="tot"><td>Total</td><td class="n">${money(bud)}</td><td class="n">${money(linked)}</td><td class="n">${money(bud - linked)}</td><td></td></tr></tbody></table></div>`;
  h += `<div class="card"><h3 style="margin-top:0">Spending records</h3>${X.map(x => `<div class="row ${edit ? 'tap' : ''}" ${edit ? `onclick="editSpend('${x.id}')"` : ''}><div class="grow"><b>${esc(x.what)}</b><div class="tiny mut">${fmtDay(x.date)}${x.planId ? ' · ' + esc((getDoc('aplan', x.planId) || {}).activity || '') : ''}${x.paidTo ? ' · ' + esc(x.paidTo) : ''}${x.ref ? ' · receipt ' + esc(x.ref) : ''}</div></div><b>${money(+x.amount || 0)}</b></div>`).join('') || emptyBox('coins', 'No spending recorded yet.')}</div>`;
  return h;
};
function spRows(scope, y) { const P = planOrder(all('aplan').filter(p => p.areaId === scope && +p.year === y)); return { P, act: P.map(p => [p.goal || '', p.activity, +p.budget || 0, spentOn(p.id), (+p.budget || 0) - spentOn(p.id)]), rec: spendIn(scope, y).sort(by('date')).map(x => [x.date, x.what, (getDoc('aplan', x.planId) || {}).activity || '', x.paidTo || '', x.ref || '', +x.amount || 0]) }; }
function spPDF(scope, y) { const { act, rec } = spRows(scope, y); const t = `${scopeName(scope)} – budget and spending ${y}`; savePDF(t, t, SET().choirName, [{ h: 'By activity' }, { table: { head: ['Goal', 'Activity', 'Budget', 'Spent', 'Left'], rows: act.map(r => [r[0], r[1], money(r[2]), money(r[3]), money(r[4])]).concat([{ total: ['', 'Total', money(sum(act, r => r[2])), money(sum(act, r => r[3])), money(sum(act, r => r[4]))] }]), cols: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } } } }, { h: 'Spending records' }, { table: { head: ['Date', 'What for', 'Activity', 'Paid to', 'Receipt', 'Amount'], rows: rec.map(r => [fmtDay(r[0]), r[1], r[2], r[3], r[4], money(r[5])]).concat([{ total: ['', 'Total', '', '', '', money(sum(rec, r => r[5]))] }]), small: true, cols: { 5: { halign: 'right' } } } }]); }
function spXLS(scope, y) { const { act, rec } = spRows(scope, y); const t = `${scopeName(scope)} – budget and spending ${y}`; saveXlsx(t, [{ name: 'By activity', title: t, head: ['Goal', 'Activity', 'Budget', 'Spent', 'Left'], rows: act.concat([{ total: ['', 'Total', sum(act, r => r[2]), sum(act, r => r[3]), sum(act, r => r[4])] }]) }, { name: 'Spending', title: t, head: ['Date', 'What for', 'Activity', 'Paid to', 'Receipt', 'Amount'], rows: rec.concat([{ total: ['', 'Total', '', '', '', sum(rec, r => r[5])] }]) }]); }

/* ===================== Zones: a level between the Apostle Area and the Rector District (admins set each district's zone in Settings → Apostle Areas) ===================== */
const zoneOf = s => ((distsOf(s.areaId).find(d => d.name === s.district) || {}).zone) || '';
const zonesOf = aid => uniq((aid ? distsOf(aid) : SET().areas.flatMap(a => a.districts || [])).map(d => d.zone).filter(Boolean)).sort();
const hasZones = () => zonesOf('').length > 0;
/* lists: arrange by zone */
LIST_BY.splice(1, 0, ['zone', 'Zone'], ['zd', 'Zone, then district']);
{ const ldOld = listData; listData = function () {
  const L = listState();
  if (L.by !== 'zone' && L.by !== 'zd') { const r = ldOld(); if (L.zone) { r.S = r.S.filter(s => zoneOf(s) === L.zone); r.groups = r.groups.map(g => ({ ...g, items: g.items.filter(s => zoneOf(s) === L.zone) })).filter(g => g.items.length); } return r; }
  const by0 = L.by; L.by = ''; const r = ldOld(); L.by = by0; let S = r.S; if (L.zone) S = S.filter(s => zoneOf(s) === L.zone);
  const key = s => by0 === 'zone' ? [zoneOf(s) || '(no zone)'] : [zoneOf(s) || '(no zone)', s.district || '(no district)'];
  const m = new Map(); S.forEach(s => { const k = key(s); const id = k.join('\u0001'); if (!m.has(id)) m.set(id, { key: k, items: [] }); m.get(id).items.push(s); });
  const ord = k => k.startsWith('(') ? '~' + k : k.toLowerCase();
  return { L, S, groups: [...m.values()].sort((a, b) => { for (let i = 0; i < a.key.length; i++) { const x = ord(a.key[i]), y = ord(b.key[i]); if (x !== y) return x < y ? -1 : 1; } return 0; }) };
}; }
/* the zone filter on the Lists page (only when zones are set) */
{ const lpOld = PAGES.lists; PAGES.lists = (...a) => { let h = lpOld(...a); const L = listState(); const Z = zonesOf(L.area); if (!Z.length) return h; const f = fld('Zone', `<select onchange="listState().zone=this.value;render()">${[['', 'All zones'], ...Z.map(z => [z, z])].map(([v, t]) => `<option value="${esc(v)}"${v === (L.zone || '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`); const j = h.indexOf('<span>Rector District</span>'); const i = j < 0 ? -1 : h.lastIndexOf('<label', j); return i < 0 ? h : h.slice(0, i) + f + h.slice(i); }; }
/* dashboards: members by zone */
{ const dOld = PAGES.dash; PAGES.dash = (args) => { let h = dOld(args); const scope = (args || [])[0] || (isArea() && !isRegional() ? myArea() : 'region'); const aid = scope === 'region' ? '' : scope; const Z = zonesOf(aid); if (!Z.length) return h; const S = scopeSingers(aid); const rows = Z.map(z => { const L = S.filter(s => zoneOf(s) === z); return { label: z, sub: partSummary(L), value: L.length }; }); const none = S.filter(s => !zoneOf(s)).length; if (none) rows.push({ label: 'No zone set', value: none, color: 'var(--sf3)' }); const card = `<div class="card"><h3>Members by zone</h3>${hbars(rows, { total: S.length })}</div>`; const i = h.indexOf('<div class="card"><h3>Members by'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); }; }

/* ===================== The region's 2027 action plan and programme (given by Kasonde, 29 Dec 2026) – added once with one tap =====================
   Every line becomes an ordinary action plan activity (change, move or delete it as you like). Lines with a start date
   also show in the programme of activities. The quarterly report due dates are set too (if not set already). */
const RP27 = (() => {
  const G1 = 'Divine services with the District Apostle', G2 = 'Visits and leadership', G3 = 'Voice profiling', G4 = 'Fundraising concert – 19 June 2027', G5 = 'Fellowship', G6 = 'Reports and meetings';
  const L = [
    [G1, 'DA Service – Libala', '2027-01-10', '', 'Libala', ''],
    [G1, 'DA Service – Kalingalinga', '2027-02-07', '', 'Kalingalinga', ''],
    [G1, 'DA Service – Ibex Hill', '2027-03-21', '', 'Ibex Hill', ''],
    [G2, 'Visiting leaders', '2027-01-16', '2027-01-17', '', ''],
    [G2, 'Visiting leaders', '2027-01-23', '2027-01-24', '', ''],
    [G2, 'District visitations', '2027-03-01', '2027-08-31', '', 'March to August. Add each district’s date to the programme when it is set.'],
    [G2, 'Countryside visits with a small urban team – Mumbwa / Luangwa', '2027-08-01', '2027-08-31', 'Mumbwa and Luangwa', 'August.'],
    [G3, 'Voice profiling', '2027-01-31', '2027-02-13', '', 'Sunday 31 January to Saturday 13 February. Use the “Profiling & voice placement” link of each Apostle Area (Inbox → Links).'],
    [G4, 'Fundraising concert launch', '2027-02-20', '', '', ''],
    [G4, 'Repertoire chosen and learnt', '', '2027-06-19', '', ''],
    [G4, '150 YPC voices selected', '', '2027-06-19', '', 'Concert → Auditions and Selection.'],
    [G4, 'Registration system', '', '', '', ''],
    [G4, 'Committees', '', '', '', ''],
    [G4, 'Tickets – K100 each', '', '2027-06-19', '', 'Target K100,000.'],
    [G4, 'Each member to sell at least one ticket', '', '2027-06-19', '', ''],
    [G4, 'Fundraising concert', '2027-06-19', '', 'Olympia Park Auditorium', 'Starts at 15:00. Target K100,000.'],
    [G5, 'YPC Fun day and fellowship', '2027-03-27', '', 'Northmead Grounds', ''],
    [G6, 'Quarterly reports due – Oct–Dec 2026', '2027-01-14', '', '', 'Area reports for October–December 2026.'],
    [G6, 'Quarterly reports due – Jan–Mar', '2027-04-14', '', '', ''],
    [G6, 'Quarterly reports due – Apr–Jun', '2027-07-14', '', '', ''],
    [G6, 'Quarterly reports due – Jul–Sep', '2027-10-14', '', '', ''],
    [G6, 'Quarterly reports due – Oct–Dec', '2028-01-14', '', '', 'Area reports for October–December 2027.'],
    ...['1st', '2nd', '3rd', '4th'].map((n, i) => [G6, `Regional YPC meeting – ${n} quarter`, '', ['2027-03-31', '2027-06-30', '2027-09-30', '2027-12-31'][i], '', 'Set the date (start date) when it is known – it then shows in the programme.']),
    ...['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => [G6, `Committee meeting – ${m}`, '', isoDay(new Date(2027, i + 1, 0)), '', 'Set the date (start date) when it is known – it then shows in the programme.']),
  ];
  return L.map(([goal, activity, start, end, venue, notes]) => ({ areaId: 'region', year: 2027, goal, activity, start, end, venue, notes, who: '', budget: '', status: 'planned', src: 'plan2027' }));
})();
const RP27_DUE = { '2026Q4': '2027-01-14', '2027Q1': '2027-04-14', '2027Q2': '2027-07-14', '2027Q3': '2027-10-14', '2027Q4': '2028-01-14' };
const rp27Done = () => all('aplan').some(p => p.src === 'plan2027');
function rp27Card(scope, y) {
  if (scope !== 'region' || ![2026, 2027].includes(+y) || !canPlan('region') || rp27Done()) return '';
  return `<div class="card" style="border:2px dashed var(--acc)"><div class="bar">${tileIc('target', 'blue')}<div class="sp"><b>Add the region’s 2027 plan</b><div class="small mut">${plural(RP27.length, 'activity', 'activities')}: DA services, visiting leaders, voice profiling, the fundraising concert (launch 20 February, concert 19 June at Olympia Park Auditorium), the fun day, district and countryside visits, report due dates and meetings. Everything can be changed afterwards.</div></div><button class="btn sm" onclick="rp27Add()">Add</button></div></div>`;
}
async function rp27Add() {
  if (rp27Done()) return toast('The 2027 plan is already added.');
  if (!await ask(`Add the region’s 2027 action plan (${RP27.length} activities) and set the quarterly report due dates?`, 'Add')) return;
  RP27.forEach(o => DB.add('aplan', o));
  Object.entries(RP27_DUE).forEach(([key, due]) => { const Q = keyYQ(key); const id = repId('region', key); const r = getDoc('reports', id); if (r && r.due) return; if (r) DB.update('reports', id, { due }); else DB.set('reports', id, { kind: 'region', areaId: 'region', year: Q.y, q: Q.q, status: 'draft', due, text: {} }); });
  toast(`${plural(RP27.length, 'activity', 'activities')} added`); go('plans', 'region', '2027');
}
{ const plOld = PAGES.plans; PAGES.plans = (args) => { const h = plOld(args); const [scope0, year] = args || []; const scope = scope0 || defScope(), y = +year || curQ().y; const card = rp27Card(scope, y); if (!card) return h; const i = h.indexOf('<div class="rtab">'); const j = i < 0 ? -1 : h.indexOf('</div>', i) + 6; return j > 5 ? h.slice(0, j) + card + h.slice(j) : card + h; }; }
{ const pgOld = PAGES.programme; PAGES.programme = (args) => { const h = pgOld(args); const [scope0, year] = args || []; const y = +year || curQ().y; if (![2026, 2027].includes(+y) || !canPlan('region') || rp27Done()) return h; const card = `<div class="card small">${ic('target', 16)} The region’s 2027 plan is ready to add – open the <a href="#/plans/region/2027">region action plan for 2027</a> and tap <b>Add</b>. Its dated activities then show here.</div>`; const i = h.indexOf('<div class="rtab">'); const j = i < 0 ? -1 : h.indexOf('</div>', i) + 6; return j > 5 ? h.slice(0, j) + card + h.slice(j) : card + h; }; }
