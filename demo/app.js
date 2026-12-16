// demo/app.js — the demo app's own code: config, made-up data, and one start() call per page.
// Everything visual comes from ../web/ui.css; everything shell-like from ../web/ui.js.
// Data lives in this browser tab only (sessionStorage). A real app would call its API instead.

const APP = { name: 'Glasshouse', version: ui.version };   // a real app puts its own version here
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
const $ = id => document.getElementById(id);
const { esc, fmt } = ui;
const wait = ms => new Promise(r => setTimeout(r, ms));
const param = k => new URLSearchParams(location.search).get(k);

const LINKS = [{ href: 'privacy.html', label: 'Privacy' }, { href: 'terms.html', label: 'Terms' }];
const PAGES = [
  { href: 'houses.html', label: 'Glasshouses', icon: 'house' },
  { href: 'plants.html', label: 'Plants', icon: 'leaf' },
  '-',
  { href: 'settings.html', label: 'Settings', icon: 'gear' },
  { href: 'rules.html', label: 'Every rule', icon: 'list' },
];
const ICONS = {
  house: '<path d="M2.5 7.5 8 3l5.5 4.5M4 6.5V13h8V6.5M8 3v10M4 9.5h8"/>',
  leaf: '<path d="M3 13c0-6 3.500-9.500 10-10 0 6.500-3.500 10-8.500 8.500M3 13l5.500-5.500"/>',
  gear: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6 5 5M11 11l1.4 1.4M3.6 12.4 5 11M11 5l1.4-1.4"/>',
  list: '<path d="M5.5 4H14M5.5 8H14M5.5 12H14M2.5 4h.01M2.5 8h.01M2.5 12h.01"/>',
};

// ── Store ────────────────────────────────────────────────────────────────────
function seed() {
  const now = Date.now();
  const S = (id, name, unit, value, min, max, days = 20) => ({ id, name, unit, value, min, max, state: 'ok', since: now - days * DAY });
  const H = (id, name, n, sensors) => ({
    id, name, code: 'GH-0' + n, phone: '020 7946 0' + (300 + n * 17), email: id + '@example.com', keeper: 'Alex Kim',
    door: 'Fern-' + (4000 + n * 731), inspect: new Date(now + n * 5 * DAY).toLocaleDateString('sv'), sensors, todos: [], timeline: [],
  });
  const houses = [
    H('palm', 'Palm House', 1, [S('t', 'Temperature', '°C', 24, 20, 28), S('h', 'Humidity', '%', 78, 70, 90), S('v', 'Roof vents', '%', 40, 0, 100)]),
    H('cactus', 'Cactus House', 2, [S('t', 'Temperature', '°C', 21, 12, 30), S('h', 'Humidity', '%', 31, 20, 45)]),
    H('orchid', 'Orchid House', 3, [S('t', 'Temperature', '°C', 22, 18, 26), S('h', 'Humidity', '%', 71, 60, 85), S('m', 'Misting', 'bar', 3, 2, 4)]),
    H('alpine', 'Alpine House', 4, [S('t', 'Temperature', '°C', 8, 2, 14), S('v', 'Roof vents', '%', 75, 0, 100)]),
    H('fern', 'Fern House', 5, [S('t', 'Temperature', '°C', 17, 14, 22), S('h', 'Humidity', '%', 88, 75, 95)]),
    H('citrus', 'Citrus House', 6, [S('t', 'Temperature', '°C', 13, 8, 24), S('h', 'Humidity', '%', 55, 40, 70)]),
  ];
  const [palm, , orchid] = houses;
  Object.assign(palm.sensors[0], { state: 'alert', word: 'Too cold', value: 16, since: now - 25 * MIN });
  Object.assign(orchid.sensors[2], { state: 'offline', word: 'Offline', value: null, since: now - 130 * MIN });
  palm.todos = [
    { id: 1, text: 'Order a spare pump for the north boiler', done: false },
    { id: 2, text: 'Label the vent motors', done: false },
    { id: 3, text: 'Replace the cracked pane by the door', done: true },
  ];
  palm.timeline = [
    { t: now - 25 * MIN, kind: 'alert', text: 'Temperature went below 20 °C.', by: 'Sensor' },
    { t: now - 6 * DAY, kind: 'note', text: 'The north boiler rattles when it starts. Bled the radiator and it stopped.', by: 'Borys' },
    { t: now - 7 * DAY, kind: 'todo', text: 'Done: Replace the cracked pane by the door', by: 'Alex Kim' },
    { t: now - 41 * DAY + 20 * MIN, kind: 'note', text: 'Boiler had tripped. Pressed the red reset button behind the panel and it came back.', by: 'Alex Kim' },
    { t: now - 41 * DAY, kind: 'resolved', text: 'Temperature was too cold for 50 min.', by: 'Sensor' },
    { t: now - 60 * DAY, kind: 'config', text: 'Changed: Phone', by: 'Alex Kim' },
    { t: now - 72 * DAY, kind: 'resolved', text: 'Humidity was too low for 2 h.', by: 'Sensor' },
    { t: now - 90 * DAY, kind: 'note', text: 'New shade cloth fitted on the south side.', by: 'Borys' },
  ];
  orchid.timeline = [{ t: now - 130 * MIN, kind: 'alert', text: 'Misting went offline.', by: 'Sensor' }];
  const genus = ['Acacia', 'Begonia', 'Calathea', 'Dracaena', 'Echeveria', 'Ficus', 'Gardenia', 'Hoya', 'Iris', 'Jasminum', 'Kalanchoe', 'Lithops', 'Monstera', 'Nepenthes', 'Oncidium', 'Passiflora', 'Rhipsalis', 'Saxifraga', 'Tillandsia', 'Vanda'];
  const kind = ['alba', 'aurea', 'elegans', 'grandis', 'montana', 'nana', 'pendula', 'rubra', 'variegata', 'vulgaris'];
  const plants = Array.from({ length: 412 }, (_, i) => ({
    id: i + 1, name: genus[i * 7 % 20] + ' ' + kind[Math.floor(i / 20) % 10] + (i >= 200 ? ' ' + (i >= 400 ? 'III' : 'II') : ''),
    house: houses[i * 5 % 6].id, added: now - (i * 37 % 2900) * DAY, poorly: i % 29 === 3,
  }));
  return { role: 'admin', read: now - 2 * MIN, user: { name: 'Borys', email: 'borys@example.com' }, houses, plants };
}
const KEY = 'glasshouse-demo-2';
let DB;
try { DB = JSON.parse(sessionStorage.getItem(KEY)); } catch {}
if (!DB?.houses) DB = seed();
function save() { try { sessionStorage.setItem(KEY, JSON.stringify(DB)); } catch {} }
function resetDemo() { try { sessionStorage.clear(); } catch {} }
// Say something on the next page, e.g. "Signed in as …"
function sayNext(text) { try { sessionStorage.setItem('say-next', text); } catch {} }

const house = id => DB.houses.find(h => h.id === id);
const admin = () => DB.role === 'admin';
function log(h, kind, text, by = DB.user.name) { h.timeline.unshift({ t: Date.now(), kind, text, by }); save(); }
const houseHref = id => 'house.html?id=' + encodeURIComponent(id);
const editHref = id => 'edit.html?id=' + encodeURIComponent(id);
const sensorHref = (id, s) => 'sensor.html?id=' + encodeURIComponent(id) + '&sensor=' + encodeURIComponent(s);

// ── Small pieces of HTML used on several pages ───────────────────────────────
const pill = (kind, word) => `<span class="pill ${kind}">${esc(word)}</span>`;           // [D2]
const sensorPill = s => s.state === 'ok' ? pill('ok', 'In range') : pill(s.state === 'offline' ? 'warn' : 'err', s.word);
const reading = s => s.value === null ? '—' : `${fmt.num(s.value)} ${s.unit}`;
const trouble = h => h.sensors.filter(s => s.state !== 'ok');
const duration = ms => { const m = Math.round(ms / MIN); return m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${Math.round(m / 1440)} days`; };
const readOnly = '<div class="notice"><b>Read-only.</b> Ask an admin if you need to change something. <a href="settings.html">Change your demo access</a></div>'; // [C8]

// ── Title-bar search [L8]. Door codes are left out on purpose [C7] ───────────
function find(q) {
  const words = q.toLowerCase().split(/\s+/), out = [];
  for (const h of DB.houses) for (const r of [
    { label: h.name, href: houseHref(h.id) },
    { label: h.name + ' phone', value: h.phone, copy: h.phone },
    { label: h.name + ' email', value: h.email, copy: h.email },
    { label: h.name + ' code', value: h.code, copy: h.code },
    ...h.sensors.map(s => ({ label: `${h.name} ${s.name.toLowerCase()}`, value: reading(s), href: sensorHref(h.id, s.id) })),
  ]) if (words.every(w => `${r.label} ${r.value || ''}`.toLowerCase().includes(w))) out.push(r);
  return out;
}

// ── One call per page ────────────────────────────────────────────────────────
const ACCOUNTS = [{ name: 'Borys', email: 'borys@example.com' }, { name: 'Alex Kim', email: 'alex@example.com' }];
function start(options = {}) {
  ui.init({
    pages: PAGES, icons: ICONS, links: LINKS, version: APP.version,
    account: {
      ...DB.user, settingsHref: 'settings.html', others: ACCOUNTS.filter(a => a.email !== DB.user.email),
      onSwitch(a) { DB.user = a; save(); sayNext('Switched to ' + a.email); location.reload(); },
      onSignOut() { location.href = 'index.html'; },
    },
    ...options,
  });
  ui.search(find, { placeholder: 'Search: e.g. palm phone' });
  try { const t = sessionStorage.getItem('say-next'); if (t) { ui.status(t); sessionStorage.removeItem('say-next'); } } catch {}
}
// Solo pages [L6] show the legal links under the card
function soloFoot() {
  document.querySelector('.card').insertAdjacentHTML('afterend',
    `<p class="foot">${LINKS.map(l => `<a href="${l.href}">${l.label}</a>`).join(' · ')} · v${APP.version}</p>`);
}
// Keep filter, sort and page in the URL, so going back to a list restores it [D3][D6][N2]
function setParams(obj) {
  const p = new URLSearchParams(location.search);
  for (const k in obj) if (obj[k]) p.set(k, obj[k]); else p.delete(k);
  history.replaceState(null, '', location.pathname + (p.size ? '?' + p : ''));
  ui.remember();
}
