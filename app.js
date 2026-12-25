/* UniPocket — a digital wallet for student life.
   Vanilla JS, no build step. All data lives in localStorage on the user's device. */
(() => {
  'use strict';

  const KEY = 'unipocket.v1';
  const THEME_KEY = 'unipocket.theme';

  // ---------- tiny helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => 'c' + Math.random().toString(36).slice(2, 9);

  // ---------- dates ----------
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = () => startOfDay(new Date());
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parse = (s) => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (n) => { const d = today(); d.setDate(d.getDate() + n); return iso(d); };
  const daysUntil = (s) => { const d = parse(s); return d ? Math.round((d - today()) / 864e5) : null; };
  const fmt = (s, o = { day: 'numeric', month: 'short', year: 'numeric' }) => { const d = parse(s); return d ? d.toLocaleDateString('en-GB', o) : '—'; };
  const nextRent = (day) => {
    const t = today(); const dd = Math.min(28, Math.max(1, Number(day) || 1));
    let d = new Date(t.getFullYear(), t.getMonth(), dd);
    if (d < t) d = new Date(t.getFullYear(), t.getMonth() + 1, dd);
    return iso(d);
  };
  const statusOf = (days) => (days === null ? 'none' : days < 0 ? 'expired' : days <= 30 ? 'soon' : days <= 90 ? 'upcoming' : 'ok');
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const pillText = (days, date) => {
    if (days === null) return 'No expiry';
    if (days < 0) return `Expired ${-days}d ago`;
    if (days === 0) return 'Expires today';
    if (days <= 30) return `${plural(days, 'day')} left`;
    return `Valid · ${fmt(date, { month: 'short', year: 'numeric' })}`;
  };
  const longText = (days) => (days === null ? '' : days < 0 ? `${plural(-days, 'day')} ago` : days === 0 ? 'today' : `in ${plural(days, 'day')}`);

  // ---------- icons (inline SVG, stroke style) ----------
  const ICONS = {
    id: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.7-1.4 1.8-2 3-2s2.3.6 3 2"/><path d="M14 10h4M14 13.5h3"/>',
    home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
    book: '<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5c-.8 0-1.5-.7-1.5-1.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5-.7 1.5-1.5z"/>',
    train: '<rect x="5" y="3.5" width="14" height="13" rx="3"/><path d="M5 11h14"/><circle cx="9" cy="14" r=".7"/><circle cx="15" cy="14" r=".7"/><path d="M8 20.5l2-4M16 20.5l-2-4"/>',
    bus: '<rect x="4.5" y="4" width="15" height="13" rx="3"/><path d="M4.5 11h15"/><circle cx="8.5" cy="14.2" r=".7"/><circle cx="15.5" cy="14.2" r=".7"/><path d="M7 17v2.5M17 17v2.5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.5 2.4 3.7 5.2 3.7 8.5s-1.2 6.1-3.7 8.5c-2.5-2.4-3.7-5.2-3.7-8.5S9.5 5.9 12 3.5z"/>',
    shield: '<path d="M12 3.5l7 2.8v5.4c0 4.2-2.9 7.5-7 8.8-4.1-1.3-7-4.6-7-8.8V6.3z"/><path d="M12 9v5M9.5 11.5h5"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2C4.5 7.2 6.4 5.5 8.6 5.5c1.4 0 2.7.7 3.4 1.9.7-1.2 2-1.9 3.4-1.9 2.2 0 4.1 1.7 4.1 4.3C19.5 15.4 12 20 12 20z"/>',
    dumbbell: '<path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11"/>',
    card: '<rect x="3" y="6" width="18" height="12.5" rx="2.5"/><path d="M3 10h18"/><path d="M6.5 15h3"/>',
    bank: '<path d="M3.5 9.5 12 4l8.5 5.5"/><path d="M5.5 10.5v6.5M10 10.5v6.5M14 10.5v6.5M18.5 10.5v6.5"/><path d="M3.5 19.5h17"/>',
    wifi: '<path d="M3.5 9.5a12 12 0 0 1 17 0"/><path d="M6.5 12.8a8 8 0 0 1 11 0"/><path d="M9.5 16a4 4 0 0 1 5 0"/><circle cx="12" cy="19" r=".8"/>',
    star: '<path d="M12 3.8l2.5 5.1 5.6.8-4.1 4 1 5.6L12 16.6 7 19.3l1-5.6-4.1-4 5.6-.8z"/>',
    key: '<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H20M17 12v3M14.5 12v2"/>',
    phone: '<path d="M6.5 4h3l1.5 4-2 1.3a10 10 0 0 0 5.7 5.7l1.3-2 4 1.5v3c0 1-.8 1.8-1.8 1.8C10.6 19.3 4.7 13.4 4.7 5.8 4.7 4.8 5.5 4 6.5 4z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.7c.5-.1.9-.2 1.4-.2 6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.3M6.6 7.4C4 9.2 2.5 12 2.5 12S6 18.5 12 18.5c1.5 0 2.8-.4 4-1"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12h9.4l.8-12"/>',
  };
  const ICON_KEYS = ['id', 'home', 'book', 'train', 'bus', 'globe', 'shield', 'heart', 'dumbbell', 'card', 'bank', 'wifi', 'star', 'key'];
  const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.card}</svg>`;

  // ---------- design tokens for cards ----------
  const COLORS = {
    indigo: ['#5e5ce6', '#8b3cf0', 'Indigo'],
    ocean: ['#0ea5e9', '#2563eb', 'Ocean'],
    mint: ['#14b8a6', '#047857', 'Mint'],
    sunset: ['#f97316', '#e11d48', 'Sunset'],
    rose: ['#ec4899', '#be185d', 'Rose'],
    aurora: ['#8b5cf6', '#06b6d4', 'Aurora'],
    gold: ['#e0a21a', '#b45309', 'Gold'],
    graphite: ['#4b5563', '#111827', 'Graphite'],
  };
  const CATS = [
    { key: 'id', label: 'ID', icon: 'id' },
    { key: 'housing', label: 'Housing', icon: 'home' },
    { key: 'library', label: 'Library', icon: 'book' },
    { key: 'transport', label: 'Transport', icon: 'train' },
    { key: 'visa', label: 'Visa', icon: 'globe' },
    { key: 'health', label: 'Health', icon: 'shield' },
    { key: 'other', label: 'Other', icon: 'card' },
  ];
  const catOf = (k) => CATS.find((c) => c.key === k) || CATS[CATS.length - 1];

  // ---------- seed data (fictional) ----------
  const defaultHousingChecks = () => [
    { t: 'Take dated photos of the room at move-in', done: true },
    { t: 'Note the notice period and any break clause in your contract', done: false },
    { t: 'Know how to report repairs, and who to call out of hours', done: true },
    { t: 'Keep rent receipts and your deposit certificate together', done: false },
  ];
  function seed() {
    return {
      cards: [
        { id: uid(), category: 'id', title: 'University ID', issuer: 'Northbridge University', holder: 'Aarav Sharma', number: 'NB-26014527', expires: addDays(420), color: 'indigo', icon: 'id', notes: 'Tap in at library gates and labs. Replacement £10 at the Student Hub.' },
        { id: uid(), category: 'housing', title: 'Accommodation', issuer: 'Elm Court Halls', holder: 'Aarav Sharma', number: 'Room B-214', expires: addDays(196), color: 'sunset', icon: 'home', notes: 'Fire marshal: Block B. Bins go out on Thursdays.' },
        { id: uid(), category: 'library', title: 'Library Card', issuer: 'Northbridge Library', holder: 'Aarav Sharma', number: 'LB-4821-9930', expires: addDays(18), color: 'mint', icon: 'book', notes: 'Max 20 loans. 24/7 study space during exams.' },
        { id: uid(), category: 'transport', title: 'Student Travel Pass', issuer: 'Metro Rail', holder: 'Aarav Sharma', number: 'TP-77310482', expires: addDays(9), color: 'ocean', icon: 'train', notes: 'Off-peak discount. Renew online, 3 working days.' },
        { id: uid(), category: 'visa', title: 'eVisa Share Code', issuer: 'UKVI (reference only)', holder: 'Aarav Sharma', number: 'W4K 9PQ 7RT', expires: addDays(22), color: 'aurora', icon: 'globe', notes: 'Share codes expire after 90 days. Generate a fresh one when needed.' },
        { id: uid(), category: 'health', title: 'GP Registration', issuer: 'Campus Health Centre', holder: 'Aarav Sharma', number: 'GP-30412', expires: '', color: 'rose', icon: 'shield', notes: 'Walk-in clinic 9–11am. Pharmacy opposite the library.' },
        { id: uid(), category: 'other', title: 'Gym Membership', issuer: 'Northbridge Sport', holder: 'Aarav Sharma', number: 'GM-120938', expires: addDays(-4), color: 'graphite', icon: 'dumbbell', notes: 'Renew at the front desk or in the sports app.' },
      ],
      essentials: {
        visa: {
          docType: 'eVisa', ref: 'UKVI account: aarav@student.example', sponsor: 'Northbridge University · CAS 1A2B3C4D5E',
          visaExpiry: addDays(150), passportExpiry: addDays(980), workLimit: '20 hrs/week in term time',
          checklist: [
            { t: 'Check your eVisa details are correct in your online account', done: true },
            { t: 'Generate a fresh share code before any right-to-rent check', done: false },
            { t: 'Update your details if you get a new passport or change address', done: false },
            { t: 'Keep a photo of your passport and visa page somewhere safe', done: true },
          ],
        },
        housing: {
          landlord: 'Elm Court Halls (Northbridge Residences)', address: 'Elm Court, 12 College Lane, Northbridge NB1 4QR', room: 'B-214',
          rent: 545, rentDay: 1, start: addDays(-170), end: addDays(196),
          deposit: '£250 · Deposit Protection Service', depositRef: 'DPS-5521904', contact: '+44 1234 567100 (Residences desk)',
          checklist: defaultHousingChecks(),
        },
        contacts: [
          { id: uid(), name: 'Emergency services', role: 'Police · Fire · Ambulance', phone: '999', fixed: true },
          { id: uid(), name: 'NHS 111', role: 'Urgent, non-emergency help', phone: '111', fixed: true },
          { id: uid(), name: 'Campus Security', role: '24/7 on site', phone: '+44 1234 567000' },
          { id: uid(), name: 'International Student Advice', role: 'Visa and immigration help', phone: '+44 1234 567220' },
          { id: uid(), name: 'Mum', role: 'Home in India', phone: '+91 98765 43210' },
        ],
      },
    };
  }

  // ---------- state ----------
  let state = load();
  const ui = { filter: 'all', q: '', flipped: new Set(), revealed: new Set(), editingId: null, selected: null, iconTouched: false, timeline: [] };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const s = JSON.parse(raw); if (s && Array.isArray(s.cards) && s.essentials) { if (!s.essentials.housing.checklist) s.essentials.housing.checklist = defaultHousingChecks(); return s; } }
    } catch (e) { /* ignore corrupt data */ }
    return seed();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage may be blocked */ } }

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ---------- card rendering ----------
  const maskNum = (n) => { const digits = String(n || '').replace(/\D/g, ''); return digits.length >= 6 ? '•••• ' + digits.slice(-4) : String(n || ''); };

  // ---------- QR codes and barcodes ----------
  const codeKind = (c) => (c.code && c.code !== 'auto' ? c.code : ['library', 'transport', 'other'].includes(c.category) ? 'bar' : 'qr');
  function codeSVG(c) {
    const kind = codeKind(c); if (kind === 'none') return '';
    const val = String(c.number || c.title || 'UniPocket').slice(0, 60);
    try {
      if (kind === 'qr' && window.qrcode) { const q = window.qrcode(0, 'M'); q.addData('UNIPOCKET:' + val); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
      if (kind === 'bar' && window.JsBarcode) {
        const ns = 'http://www.w3.org/2000/svg'; const svg = document.createElementNS(ns, 'svg');
        window.JsBarcode(svg, val.replace(/[^\x20-\x7e]/g, '?'), { format: 'CODE128', displayValue: false, margin: 0, height: 60, width: 2 });
        svg.removeAttribute('width'); svg.removeAttribute('height'); svg.setAttribute('preserveAspectRatio', 'none'); return svg.outerHTML;
      }
    } catch (e) { /* fall through */ }
    return '';
  }

  function cardHTML(c, { preview = false } = {}) {
    const [c1, c2] = COLORS[c.color] || COLORS.indigo;
    const days = daysUntil(c.expires); const st = statusOf(days);
    const cat = catOf(c.category);
    const masked = maskNum(c.number); const canReveal = !!c.number && masked !== c.number;
    const revealed = ui.revealed.has(c.id);
    const flipped = ui.flipped.has(c.id);
    const shownNum = canReveal && !revealed ? masked : c.number;
    return `
    <div class="card-wrap${flipped ? ' flipped' : ''}" data-id="${esc(c.id)}" data-title="${esc(c.title)}" tabindex="0">
      <div class="tilt"><div class="inner">
        <div class="face front" style="--c1:${c1};--c2:${c2}">
          <div class="row">
            <div class="lead"><span class="badge">${icon(c.icon)}</span><span class="cat">${esc(cat.label)}</span></div>
            <span class="pill ${st}"><i></i>${esc(pillText(days, c.expires))}</span>
          </div>
          <div class="mid"><h3>${esc(c.title || 'Untitled')}</h3><p>${esc(c.issuer || ' ')}</p></div>
          <div class="row bottom">
            <div><small>HOLDER</small><b>${esc(c.holder || '—')}</b></div>
            <div class="num">${esc(canReveal ? masked : c.number)}</div>
          </div>
        </div>
        <div class="face back" style="--c1:${c1};--c2:${c2}">
          <div class="back-top"><b>${esc(c.title || 'Untitled')}</b><span>${esc(c.holder || '')}</span></div>
          ${(() => { const svg = codeSVG(c); return svg ? `<div class="code ${codeKind(c)}">${svg}</div>` : '<div class="code none">No code on this card</div>'; })()}
          <div class="numline"><span class="numval">${esc(shownNum || '—')}</span>${canReveal && !preview ? `<button type="button" data-act="reveal" aria-label="${revealed ? 'Hide' : 'Show'} number">${icon(revealed ? 'eyeoff' : 'eye')}</button>` : ''}</div>
          ${preview ? '<div class="actions"></div>' : `<div class="actions"><button type="button" data-act="edit">Edit</button><button type="button" class="danger" data-act="del">Delete</button></div>`}
        </div>
      </div></div>
    </div>`;
  }

  // ---------- wallet grid ----------
  function matches(c) {
    if (ui.filter !== 'all' && c.category !== ui.filter) return false;
    if (!ui.q) return true;
    const hay = [c.title, c.issuer, c.holder, c.notes, catOf(c.category).label].join(' ').toLowerCase();
    return hay.includes(ui.q.toLowerCase());
  }
  function renderChips() {
    const counts = {}; state.cards.forEach((c) => { counts[c.category] = (counts[c.category] || 0) + 1; });
    const items = [{ key: 'all', label: 'All', n: state.cards.length }, ...CATS.filter((c) => counts[c.key]).map((c) => ({ key: c.key, label: c.label, n: counts[c.key] }))];
    if (!items.some((i) => i.key === ui.filter)) ui.filter = 'all';
    $('#chips').innerHTML = items.map((i) => `<button class="chip" role="tab" type="button" data-filter="${i.key}" aria-selected="${ui.filter === i.key}">${esc(i.label)}<span class="c">${i.n}</span></button>`).join('');
  }
  const stack = $('#stack'); const detail = $('#detail');
  const visible = () => state.cards.filter(matches);
  function renderStack() {
    const list = visible();
    if (ui.selected && !list.some((c) => c.id === ui.selected)) ui.selected = null;
    stack.innerHTML = list.length
      ? list.map((c) => `<div class="slot" data-slot="${esc(c.id)}">${cardHTML(c)}</div>`).join('')
      : '<div class="empty">No cards match your search.</div>';
    layout(); renderDetail();
  }
  function layout() {
    const slots = $$('.slot', stack); const W = stack.clientWidth; if (!slots.length || !W) { stack.style.height = ''; return; }
    const H = W / 1.586; const PEEK = Math.max(58, Math.round(H * 0.27)); const n = slots.length;
    const si = slots.findIndex((s) => s.dataset.slot === ui.selected);
    stack.classList.toggle('has-sel', si >= 0);
    let j = 0;
    slots.forEach((s, i) => {
      const w = $('.card-wrap', s); let y, sc = 1, rx = 0, z = i + 1;
      if (si < 0) { y = i * PEEK; }
      else if (i === si) { y = 0; z = 100; }
      else { y = H + 24 + j * 18; sc = 0.95; rx = -4; z = 50 + j; j++; }
      s.style.setProperty('--y', y + 'px'); s.style.setProperty('--s', sc); s.style.setProperty('--rx2', rx + 'deg'); s.style.zIndex = z;
      s.classList.toggle('sel', i === si); w.tabIndex = 0;
      w.setAttribute('aria-selected', i === si); w.setAttribute('role', 'option');
      w.setAttribute('aria-label', `${w.dataset.title}. ${i === si ? 'Selected. Press Enter to flip.' : 'Press Enter to select.'}`);
      if (i !== si) { w.classList.remove('flipped'); ui.flipped.delete(s.dataset.slot); }
    });
    stack.style.height = (si < 0 ? H + (n - 1) * PEEK : H + 24 + Math.max(0, n - 2) * 18 + 34) + 'px';
    if (n === 1) stack.style.height = H + 'px';
  }
  function select(id) {
    if (ui.selected === id) return; ui.selected = id; layout(); renderDetail();
    const w = $(`.slot[data-slot="${CSS.escape(id)}"] .card-wrap`, stack);
    if (w) { w.classList.remove('swing'); void w.offsetWidth; w.classList.add('swing'); }
  }
  function deselect() { if (!ui.selected) return; ui.selected = null; layout(); renderDetail(); }
  function renderDetail() {
    const c = state.cards.find((x) => x.id === ui.selected);
    if (!c) {
      const att = buildTimeline().filter((i) => i.days <= 30).slice(0, 5);
      detail.innerHTML = `<div class="d-head"><h3>Your wallet</h3><p class="hint">${visible().length} card${visible().length === 1 ? '' : 's'} · select one to see its details</p></div>
        <p class="mini-title">Needs attention</p>
        ${att.length ? `<ul class="attn-list">${att.map((i) => `<li class="${statusOf(i.days)}"><span class="ai">${icon(i.icon)}</span><span class="at"><b>${esc(i.title)}</b><small>${esc(longText(i.days))}</small></span></li>`).join('')}</ul>` : '<p class="hint">All clear. Nothing expires in the next 30 days.</p>'}
        <p class="tip"><b>Tip:</b> use ↑ ↓ to move through the stack, Enter to flip, Esc to put the card back.</p>`;
      return;
    }
    const days = daysUntil(c.expires); const st = statusOf(days); const cat = catOf(c.category);
    const masked = maskNum(c.number); const canReveal = !!c.number && masked !== c.number; const rev = ui.revealed.has(c.id);
    detail.innerHTML = `
      <div class="d-head"><span class="panel-ico" style="background:linear-gradient(135deg,${(COLORS[c.color] || COLORS.indigo).slice(0,2).join(",")})">${icon(c.icon)}</span>
        <div><h3>${esc(c.title)}</h3><p class="hint">${esc(cat.label)}${c.issuer ? ' · ' + esc(c.issuer) : ''}</p></div></div>
      <span class="status ${st}">${esc(pillText(days, c.expires))}</span>
      <dl class="d-list">
        <div><dt>Holder</dt><dd>${esc(c.holder || '—')}</dd></div>
        <div><dt>Expires</dt><dd>${c.expires ? esc(fmt(c.expires)) : 'No expiry'}</dd></div>
        <div><dt>Number / reference</dt><dd class="numline"><span>${esc(canReveal && !rev ? masked : c.number || '—')}</span>${canReveal ? `<button type="button" class="mini" data-d="reveal">${rev ? 'Hide' : 'Show'}</button>` : ''}${c.number ? '<button type="button" class="mini" data-d="copy">Copy</button>' : ''}</dd></div>
        ${c.notes ? `<div><dt>Notes</dt><dd>${esc(c.notes)}</dd></div>` : ''}
      </dl>
      <div class="d-actions">
        <button type="button" class="btn" data-d="flip">Flip card</button>
        <button type="button" class="btn" data-d="edit">Edit</button>
        ${c.expires ? '<button type="button" class="btn" data-d="cal">+ Calendar</button>' : ''}
        <button type="button" class="btn danger" data-d="del">Delete</button>
        <button type="button" class="btn ghost" data-d="back">Show all cards</button>
      </div>`;
  }

  // ---------- timeline ----------
  function buildTimeline() {
    const e = state.essentials; const items = [];
    state.cards.forEach((c) => { if (c.expires) items.push({ title: `${c.title} expires`, sub: c.issuer || catOf(c.category).label, date: c.expires, icon: c.icon }); });
    if (e.visa.visaExpiry) items.push({ title: 'Student visa expires', sub: `${e.visa.docType} · ${e.visa.sponsor || 'sponsor details not set'}`, date: e.visa.visaExpiry, icon: 'globe' });
    if (e.visa.passportExpiry) items.push({ title: 'Passport expires', sub: 'Most countries need 6 months validity to travel', date: e.visa.passportExpiry, icon: 'key' });
    if (e.housing.end) items.push({ title: 'Tenancy ends', sub: e.housing.landlord, date: e.housing.end, icon: 'home' });
    if (e.housing.rentDay && e.housing.rent) items.push({ title: `Rent due · £${e.housing.rent}`, sub: `Monthly, day ${e.housing.rentDay}`, date: nextRent(e.housing.rentDay), icon: 'bank' });
    return items.map((i) => ({ ...i, days: daysUntil(i.date) })).filter((i) => i.days >= -30 && i.days <= 200).sort((a, b) => a.days - b.days);
  }
  function renderTimeline() {
    ui.timeline = buildTimeline();
    const box = $('#timeline');
    if (!ui.timeline.length) { box.innerHTML = '<div class="tl-empty">Nothing due in the next 200 days. Add expiry dates to your cards to see reminders here.</div>'; return; }
    box.innerHTML = ui.timeline.map((i, idx) => {
      const d = parse(i.date); const st = statusOf(i.days);
      return `<div class="tl-row">
        <div class="tl-date"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-GB', { month: 'short' })}</span></div>
        <div class="tl-main"><div class="tl-title">${icon(i.icon)}${esc(i.title)}</div><div class="tl-sub">${esc(i.sub)}</div></div>
        <span class="status ${st}">${i.days < 0 ? 'Expired ' : ''}${esc(longText(i.days)).replace(/^./, (m) => (i.days < 0 ? m : m.toUpperCase()))}</span>
        <button class="cal-btn" type="button" data-cal="${idx}" title="Download a calendar reminder (.ics)">+ Calendar</button>
      </div>`;
    }).join('');
  }

  // ---------- stats ----------
  function renderStats() {
    const tl = buildTimeline();
    const attention = tl.filter((i) => i.days <= 30);
    const upcoming = tl.find((i) => i.days >= 0);
    const end = state.essentials.housing.end; const endDays = daysUntil(end);
    const anyExpired = attention.some((i) => i.days < 0);
    $('#stats').innerHTML = `
      <div class="stat"><div class="k"><span class="dot" style="background:var(--accent)"></span>Cards in wallet</div><div class="v">${state.cards.length}</div><div class="n">${(() => { const n = new Set(state.cards.map((c) => c.category)).size; return n + (n === 1 ? ' category' : ' categories'); })()}</div></div>
      <div class="stat attn${anyExpired ? ' alert' : ''}"><div class="k"><span class="dot"></span>Need attention</div><div class="v">${attention.length}</div><div class="n">${attention.length ? 'expired or due within 30 days' : 'all clear'}</div></div>
      <div class="stat"><div class="k"><span class="dot" style="background:var(--s-upcoming)"></span>Next deadline</div><div class="v sm">${upcoming ? esc(upcoming.title) : 'Nothing soon'}</div><div class="n">${upcoming ? esc(fmt(upcoming.date)) + ' · ' + esc(longText(upcoming.days)) : '—'}</div></div>
      <div class="stat"><div class="k"><span class="dot" style="background:var(--s-ok)"></span>Tenancy</div><div class="v">${endDays === null ? '—' : endDays < 0 ? 'Ended' : plural(endDays, 'day')}</div><div class="n">${end ? 'until contract end · ' + esc(fmt(end)) : 'add your contract dates'}</div></div>`;
  }

  // ---------- essentials ----------
  const field = (label, path, value, type = 'text', extra = '', cls = '') =>
    `<label class="field ${cls}">${label}<input type="${type}" data-path="${path}" value="${esc(value ?? '')}" ${extra}></label>`;

  function checklistHTML(group, title, list) {
    const done = list.filter((x) => x.done).length;
    return `<p class="mini-title">${title} · ${done}/${list.length}</p>
      <div class="progress" aria-hidden="true"><i style="width:${Math.round((done / list.length) * 100)}%"></i></div>
      <ul class="checklist">${list.map((x, i) => `<li><label><input type="checkbox" data-check="${group}:${i}"${x.done ? ' checked' : ''}><span>${esc(x.t)}</span></label></li>`).join('')}</ul>`;
  }

  function renderEssentials() {
    const v = state.essentials.visa; const h = state.essentials.housing;
    $('#visaPanel').innerHTML = `
      <div class="panel-head"><span class="panel-ico" style="background:linear-gradient(135deg,#8b5cf6,#06b6d4)">${icon('globe')}</span><div><h3>Visa &amp; immigration</h3><p class="hint">BRP / eVisa reference reminders</p></div></div>
      <div class="form-grid">
        <label class="field">Document type<select data-path="visa.docType">${['eVisa', 'BRP card', 'Other'].map((o) => `<option${o === v.docType ? ' selected' : ''}>${o}</option>`).join('')}</select></label>
        ${field('Visa expires', 'visa.visaExpiry', v.visaExpiry, 'date')}
        ${field('Passport expires', 'visa.passportExpiry', v.passportExpiry, 'date')}
        ${field('Work limit', 'visa.workLimit', v.workLimit)}
        ${field('Account / reference', 'visa.ref', v.ref, 'text', '', 'wide')}
        ${field('Sponsor / CAS', 'visa.sponsor', v.sponsor, 'text', '', 'wide')}
      </div>
      <div class="callout"><span><b id="visaLeft"></b></span><span id="passLeft"></span></div>
      ${checklistHTML('visa', 'Reminders', v.checklist)}
      <p class="tip"><b>Tip:</b> store references here, not scans. Keep photos of your passport and visa in a secure password manager, and generate a new share code each time one is requested.</p>`;

    $('#housingPanel').innerHTML = `
      <div class="panel-head"><span class="panel-ico" style="background:linear-gradient(135deg,#f97316,#e11d48)">${icon('home')}</span><div><h3>Accommodation contract</h3><p class="hint">Your tenancy at a glance</p></div></div>
      <div class="form-grid">
        ${field('Landlord / provider', 'housing.landlord', h.landlord, 'text', '', 'wide')}
        ${field('Address', 'housing.address', h.address, 'text', '', 'wide')}
        ${field('Room', 'housing.room', h.room)}
        ${field('Monthly rent (£)', 'housing.rent', h.rent, 'number', 'min="0" step="1" inputmode="numeric"')}
        ${field('Rent due day (1–28)', 'housing.rentDay', h.rentDay, 'number', 'min="1" max="28" step="1" inputmode="numeric"')}
        ${field('Tenancy start', 'housing.start', h.start, 'date')}
        ${field('Tenancy end', 'housing.end', h.end, 'date', '', 'wide')}
        ${field('Deposit', 'housing.deposit', h.deposit, 'text', '', 'wide')}
        ${field('Deposit reference', 'housing.depositRef', h.depositRef)}
        ${field('Landlord contact', 'housing.contact', h.contact)}
      </div>
      <div class="callout"><span><b id="rentLeft"></b></span><span id="tenancyLeft"></span></div>
      ${checklistHTML('housing', 'Contract checks', h.checklist)}`;

    renderContacts();
    renderDerived();
  }
  function renderDerived() {
    const v = state.essentials.visa; const h = state.essentials.housing;
    const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
    const vd = daysUntil(v.visaExpiry); const pd = daysUntil(v.passportExpiry);
    set('#visaLeft', vd === null ? 'Add your visa expiry date' : vd < 0 ? `Visa expired ${longText(vd)}` : `Visa ends ${longText(vd)}`);
    set('#passLeft', pd === null ? '' : pd < 0 ? 'Passport expired' : `Passport: ${longText(pd)}`);
    const nr = nextRent(h.rentDay); const rd = daysUntil(nr);
    set('#rentLeft', `Next rent £${h.rent || 0} · ${fmt(nr, { day: 'numeric', month: 'short' })}`);
    const td = daysUntil(h.end);
    set('#tenancyLeft', td === null ? '' : td < 0 ? 'Tenancy ended' : `Contract ends ${longText(td)}`);
    void rd;
  }
  const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  const AV = ['#5e5ce6', '#0ea5e9', '#14b8a6', '#f97316', '#ec4899', '#8b5cf6'];
  function renderContacts() {
    const list = state.essentials.contacts;
    $('#contactsPanel').innerHTML = `
      <div class="panel-head"><span class="panel-ico" style="background:linear-gradient(135deg,#ff3b30,#ff6a88)">${icon('phone')}</span><div><h3>Emergency contacts</h3><p class="hint">One tap to call</p></div></div>
      <ul class="contacts">${list.map((c, i) => `
        <li class="contact">
          <span class="avatar" style="background:${c.fixed ? 'var(--s-expired)' : AV[i % AV.length]}">${c.fixed ? '!' : esc(initials(c.name))}</span>
          <div><div class="nm">${esc(c.name)}</div><div class="rl">${esc(c.role)}</div><div class="ph">${esc(c.phone)}</div></div>
          <a class="call${c.fixed ? ' sos' : ''}" href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}" aria-label="Call ${esc(c.name)}">${icon('phone')}Call</a>
          ${c.fixed ? '<span></span>' : `<button class="del" type="button" data-del-contact="${esc(c.id)}" aria-label="Remove ${esc(c.name)}">${icon('trash')}</button>`}
        </li>`).join('')}</ul>
      <form class="add-contact" id="contactForm" autocomplete="off">
        <input name="name" placeholder="Name" required maxlength="40" aria-label="Contact name">
        <input name="phone" placeholder="Phone" required maxlength="24" inputmode="tel" aria-label="Contact phone">
        <input name="role" placeholder="Relationship / role" maxlength="40" aria-label="Contact role">
        <button class="btn ghost sm" type="submit">Add contact</button>
      </form>`;
  }

  // ---------- dialog (add / edit) ----------
  const dlg = $('#dlg'); const form = $('#cardForm');
  function buildPickers() {
    $('#catSelect').innerHTML = CATS.map((c) => `<option value="${c.key}">${c.label}</option>`).join('');
    $('#swatches').innerHTML = Object.entries(COLORS).map(([k, [a, b, n]]) => `<label class="swatch" title="${n}" style="--c1:${a};--c2:${b}"><input type="radio" name="color" value="${k}" aria-label="${n}"><span></span></label>`).join('');
    $('#iconPick').innerHTML = ICON_KEYS.map((k) => `<label class="icon-opt" title="${k}"><input type="radio" name="icon" value="${k}" aria-label="${k} icon"><span>${icon(k)}</span></label>`).join('');
  }
  function readForm() {
    const f = new FormData(form);
    return {
      id: ui.editingId || 'preview', title: (f.get('title') || '').trim(), category: f.get('category'), issuer: (f.get('issuer') || '').trim(),
      holder: (f.get('holder') || '').trim(), number: (f.get('number') || '').trim(), expires: f.get('expires') || '', notes: (f.get('notes') || '').trim(),
      color: f.get('color') || 'indigo', icon: f.get('icon') || 'card', code: f.get('code') || 'auto',
    };
  }
  function renderPreview() {
    const c = readForm(); if (!c.title) c.title = 'Your card';
    ui.flipped.delete('preview');
    const wasFlipped = $('#preview .card-wrap')?.classList.contains('flipped');
    if (wasFlipped) ui.flipped.add('preview');
    $('#preview').innerHTML = cardHTML(c, { preview: true });
  }
  function openDialog(id) {
    ui.editingId = id || null; ui.iconTouched = !!id;
    const c = id ? state.cards.find((x) => x.id === id) : { title: '', category: 'other', issuer: '', holder: state.cards[0]?.holder || '', number: '', expires: '', notes: '', color: 'indigo', icon: 'card', code: 'auto' };
    $('#dlgTitle').textContent = id ? 'Edit card' : 'Add card';
    $('#saveBtn').textContent = id ? 'Save changes' : 'Add to wallet';
    form.reset();
    for (const k of ['title', 'issuer', 'holder', 'number', 'expires', 'notes']) form.elements[k].value = c[k] || '';
    form.elements.category.value = c.category; form.elements.code.value = c.code || 'auto';
    form.querySelector(`input[name=color][value="${c.color}"]`).checked = true;
    form.querySelector(`input[name=icon][value="${c.icon}"]`).checked = true;
    ui.flipped.delete('preview');
    renderPreview();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    setTimeout(() => form.elements.title.focus(), 50);
  }
  function closeDialog() { if (dlg.open) dlg.close(); }

  form.addEventListener('input', (e) => {
    if (e.target.name === 'icon') ui.iconTouched = true;
    if (e.target.name === 'category' && !ui.iconTouched) {
      const r = form.querySelector(`input[name=icon][value="${catOf(e.target.value).icon}"]`); if (r) r.checked = true;
    }
    renderPreview();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = readForm();
    if (!c.title) { form.elements.title.focus(); form.elements.title.reportValidity?.(); toast('Give your card a title'); return; }
    if (ui.editingId) {
      const i = state.cards.findIndex((x) => x.id === ui.editingId); state.cards[i] = { ...state.cards[i], ...c, id: ui.editingId };
      toast('Card updated');
    } else {
      c.id = uid(); state.cards.push(c); ui.flipped.delete(c.id); toast('Card added to your wallet'); ui.filter = 'all'; ui.q = ''; $('#q').value = ''; ui.selected = c.id;
    }
    save(); closeDialog(); refreshAll();
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) closeDialog(); });
  $('#preview').addEventListener('click', (e) => { const w = e.target.closest('.card-wrap'); if (w) { w.classList.toggle('flipped'); w.setAttribute('aria-pressed', w.classList.contains('flipped')); } });
  $('#preview').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('card-wrap')) { e.preventDefault(); e.target.click(); } });

  // ---------- stack interactions ----------
  function flipCard(id, force) {
    const w = $(`.slot[data-slot="${CSS.escape(id)}"] .card-wrap`, stack); if (!w) return;
    const on = force === undefined ? !w.classList.contains('flipped') : force;
    w.classList.toggle('flipped', on); if (on) ui.flipped.add(id); else ui.flipped.delete(id);
  }
  function toggleReveal(id) { if (ui.revealed.has(id)) ui.revealed.delete(id); else ui.revealed.add(id); const c = state.cards.find((x) => x.id === id); const w = $(`.slot[data-slot="${CSS.escape(id)}"] .numval`, stack); if (w) w.textContent = ui.revealed.has(id) ? c.number : maskNum(c.number); renderDetail(); }
  function armDelete(btn, id) {
    if (btn.dataset.armed) {
      const c = state.cards.find((x) => x.id === id);
      state.cards = state.cards.filter((x) => x.id !== id); ui.flipped.delete(id); ui.selected = null; save(); refreshAll(); toast(`Deleted “${c.title}”`);
    } else {
      btn.dataset.armed = '1'; btn.classList.add('armed'); btn.textContent = 'Tap again to delete';
      setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.classList.remove('armed'); btn.textContent = 'Delete'; } }, 3000);
    }
  }
  $('.add-row').addEventListener('click', () => openDialog());
  stack.addEventListener('click', (e) => {
    const wrap = e.target.closest('.card-wrap'); if (!wrap) return;
    const id = wrap.dataset.id; const btn = e.target.closest('[data-act]');
    if (btn) {
      const act = btn.dataset.act;
      if (act === 'edit') openDialog(id); else if (act === 'reveal') toggleReveal(id); else if (act === 'del') armDelete(btn, id);
      return;
    }
    if (ui.selected !== id) select(id); else flipCard(id);
  });
  stack.addEventListener('keydown', (e) => {
    const list = visible(); if (!list.length) return;
    const i = list.findIndex((c) => c.id === ui.selected);
    if (e.key === 'Escape') { deselect(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); const n = e.key === 'ArrowDown' ? (i + 1) % list.length : (i <= 0 ? list.length - 1 : i - 1);
      select(list[n].id); $(`.slot[data-slot="${CSS.escape(list[n].id)}"] .card-wrap`, stack)?.focus(); return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('card-wrap')) { e.preventDefault(); e.target.click(); }
  });
  detail.addEventListener('click', (e) => {
    const b = e.target.closest('[data-d]'); if (!b) return; const id = ui.selected; const c = state.cards.find((x) => x.id === id); if (!c) return;
    const act = b.dataset.d;
    if (act === 'flip') flipCard(id); else if (act === 'edit') openDialog(id); else if (act === 'back') deselect();
    else if (act === 'reveal') toggleReveal(id); else if (act === 'del') armDelete(b, id);
    else if (act === 'copy') { (navigator.clipboard?.writeText(c.number) || Promise.reject()).then(() => toast('Copied'), () => toast('Copy not available here')); }
    else if (act === 'cal') calendar({ title: `${c.title} expires`, date: c.expires });
  });
  // subtle 3D tilt + glossy highlight that follows the pointer (selected card only)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tiltReset(w) { const t = $('.tilt', w); if (t) { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); } }
  stack.addEventListener('pointermove', (e) => {
    if (reduce || e.pointerType === 'touch') return;
    const w = e.target.closest('.slot.sel .card-wrap'); if (!w) return;
    const r = w.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const y = (e.clientY - r.top) / r.height;
    const t = $('.tilt', w);
    t.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
    t.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
    $$('.face', w).forEach((f) => { f.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); f.style.setProperty('--my', (y * 100).toFixed(0) + '%'); });
  });
  stack.addEventListener('pointerout', (e) => { const w = e.target.closest('.card-wrap'); if (w && !w.contains(e.relatedTarget)) tiltReset(w); });
  if ('ResizeObserver' in window) new ResizeObserver(() => layout()).observe(stack); else addEventListener('resize', layout);

  // ---------- chips / search / timeline ----------
  $('#chips').addEventListener('click', (e) => { const b = e.target.closest('[data-filter]'); if (!b) return; ui.filter = b.dataset.filter; renderChips(); renderStack(); });
  $('#q').addEventListener('input', (e) => { ui.q = e.target.value.trim(); renderStack(); });
  function calendar(item) {
    const ymd = (s) => s.replace(/-/g, ''); const p = parse(item.date); const nxt = iso(new Date(p.getFullYear(), p.getMonth(), p.getDate() + 1));
    const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UniPocket//EN', 'BEGIN:VEVENT', `UID:${uid()}@unipocket`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(item.date)}`, `DTEND;VALUE=DATE:${ymd(nxt)}`, `SUMMARY:${item.title.replace(/[,;]/g, ' ')}`,
      'BEGIN:VALARM', 'TRIGGER:-P7D', 'ACTION:DISPLAY', 'DESCRIPTION:UniPocket reminder', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    download('unipocket-reminder.ics', text, 'text/calendar'); toast('Calendar reminder downloaded (alerts 7 days before)');
  }
  $('#timeline').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cal]'); if (!b) return; const item = ui.timeline[Number(b.dataset.cal)]; if (item) calendar(item);
  });

  // ---------- essentials interactions ----------
  const essentials = $('#essentials');
  function setPath(path, value) {
    const parts = path.split('.'); let o = state.essentials; while (parts.length > 1) o = o[parts.shift()]; o[parts[0]] = value;
  }
  essentials.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.path) {
      let val = el.value; if (el.type === 'number') val = val === '' ? '' : Number(val);
      setPath(el.dataset.path, val); save(); renderDerived(); renderTimeline(); renderStats();
    } else if (el.dataset.check !== undefined) {
      const [group, idx] = el.dataset.check.split(':'); const list = state.essentials[group].checklist;
      list[Number(idx)].done = el.checked; save();
      const panel = el.closest('.panel'); const done = list.filter((x) => x.done).length;
      $('.mini-title', panel).textContent = `${group === 'visa' ? 'Reminders' : 'Contract checks'} · ${done}/${list.length}`;
      $('.progress i', panel).style.width = Math.round((done / list.length) * 100) + '%';
    }
  });
  essentials.addEventListener('click', (e) => {
    const d = e.target.closest('[data-del-contact]');
    if (d) { state.essentials.contacts = state.essentials.contacts.filter((c) => c.id !== d.dataset.delContact); save(); renderContacts(); toast('Contact removed'); }
  });
  essentials.addEventListener('submit', (e) => {
    if (e.target.id !== 'contactForm') return; e.preventDefault();
    const f = new FormData(e.target); const name = (f.get('name') || '').trim(); const phone = (f.get('phone') || '').trim();
    if (!name || !phone) return;
    state.essentials.contacts.push({ id: uid(), name, phone, role: (f.get('role') || '').trim() || 'Contact' });
    save(); renderContacts(); toast(`${name} added`);
  });

  // ---------- footer actions ----------
  function download(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  $('#exportBtn').addEventListener('click', () => { download('unipocket-backup.json', JSON.stringify(state, null, 2), 'application/json'); toast('Backup downloaded'); });
  $('#importInput').addEventListener('change', (e) => {
    const file = e.target.files[0]; if (!file) return;
    file.text().then((t) => {
      const s = JSON.parse(t); if (!s || !Array.isArray(s.cards) || !s.essentials) throw new Error('bad');
      if (!s.essentials.housing.checklist) s.essentials.housing.checklist = defaultHousingChecks();
      state = s; ui.selected = null; ui.flipped.clear(); ui.revealed.clear(); save(); refreshAll(); renderEssentials(); toast('Backup imported');
    }).catch(() => toast('That file is not a UniPocket backup')).finally(() => { e.target.value = ''; });
  });
  $('#resetBtn').addEventListener('click', () => {
    state = seed(); ui.selected = null; ui.flipped.clear(); ui.revealed.clear(); ui.filter = 'all'; ui.q = ''; $('#q').value = ''; save(); refreshAll(); renderEssentials(); toast('Demo data restored');
  });
  $('#addBtn').addEventListener('click', () => openDialog());

  // ---------- theme ----------
  $('#themeBtn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next; try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = next === 'dark' ? '#08080c' : '#5e5ce6';
  });

  // ---------- boot ----------
  function refreshAll() { renderStats(); renderTimeline(); renderChips(); renderStack(); }
  { const hr = new Date().getHours(); const g = $('#greet'); if (g) g.textContent = (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + ', ' + ((state.cards[0]?.holder || '').split(' ')[0] || 'student'); }
  buildPickers();
  refreshAll();
  renderEssentials();
})();
