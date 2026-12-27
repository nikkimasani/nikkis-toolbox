const $ = (s) => document.querySelector(s),
  many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''),
  esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;'),
  key = (d) =>
    [d.getFullYear(), String(d.getMonth() + 1).padStart(2, 0), String(d.getDate()).padStart(2, 0)].join('-'),
  today = () => key(new Date()),
  date = (s) => new Date(s + 'T12:00:00'),
  add = (s, i) => {
    let d = date(s);
    d.setDate(d.getDate() + i);
    return key(d);
  },
  colors = ['#8ccffe', '#ffab87', '#c2acff', '#94dcb1', '#ffdc92', '#f8a6c5', '#88ddd7', '#e3b6ff'],
  icons = [
    'M12 2Q-3 21 12 22Q27 21 12 2Z',
    'M2 12H7L10 4L14 20L17 12H22',
    'M20 15A9 9 0 0 1 9 3A10 10 0 1 0 20 15Z',
    'M12 20Q1 20 2 9Q11 9 12 20Q23 20 22 9Q13 9 12 20M8 10L12 3L16 10',
    'M12 6Q6 3 2 5V19Q6 17 12 20Q18 17 22 19V5Q18 3 12 6V20',
    'M12 21L3 12C-2 4 8 1 12 7C16 1 26 4 21 12Z',
    'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M12 6V12L16 14',
    'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z',
  ];
function flower(c, r = 10) {
  return (
    many(
      8,
      (i) =>
        `<ellipse cy="-${r * 0.74}" rx="${r * 0.34}" ry="${r * 0.69}" transform="rotate(${45 * i})" fill="${c}"/>`,
    ) + `<circle r="${r * 0.45}" fill="#ffdf90"/>`
  );
}
$('#logo').innerHTML = flower('#c5adff', 13);
let db = {
    name: '',
    days: {},
    habits: [
      'Drink water',
      'Work out',
      'Sleep',
      'Meditate',
      'Read',
      'Call family',
      'Deep work',
      'Skincare',
    ].map((name, id) => ({ name, id })),
    goals: [],
    pics: [],
    target: 8,
  },
  day = today(),
  page = 0,
  d,
  timer,
  seconds = 0,
  year = Math.max(2027, new Date().getFullYear());
function go(s) {
  if (!validDate(s) || s > today()) return;
  day = s;
  journalMonth = '';
  render();
}
function shift(i) {
  go(add(day, i));
}
function tab(i) {
  if (i === 1 && page !== 1) journalView = 0;
  modal.close();
  page = i;
  render();
  scrollTo(0, 0);
}
function sync(id, on) {
  if (!db.habits.some((n) => n.id === id)) return;
  d.done = d.done.filter((x) => x !== id);
  if (on) d.done.push(id);
}
function mood() {
  return `<h2>How do you feel?</h2><div class=moods>${['Rough', 'Low', 'Okay', 'Good', 'Great'].map((s, i) => `<button class="${d.mood === i ? 'chosen' : ''}" onclick="d.mood=${i};update()">${['😣', '🙁', '😐', '🙂', '😊'][i]}<small>${s}</small></button>`).join('')}</div>`;
}
function historyCard() {
  return `<section><div class=between><h2>Consistency</h2><small>Last 38 weeks</small></div><div class=heat>${many(
    266,
    (i) => {
      let s = add(day, i - 265),
        n = db.days[s]?.done.length || 0;
      return `<button aria-label="${s}, ${n} habits" title="${s} · ${n} habits" style="background:${n ? 'hsl(246 68% ' + Math.min(83, 37 + n * 6) + '%)' : '#343444'}" onclick="day='${s}';tab(0)"></button>`;
    },
  )}</div><small>Select a day to revisit your garden.</small></section>`;
}
function pop(title, body) {
  let oldToast = $('#toast');
  if (oldToast) document.body.append(oldToast);
  modal.scrollTop = 0;
  modal.innerHTML =
    `<div class=between><h2>${title}</h2><button onclick="modal.close()">Close</button></div>` + body;
  if (!modal.open) modal.showModal();
}
function backup() {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }));
  a.download = 'Bloom-' + today() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
let promptEvent;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  promptEvent = e;
});
function installHelp() {
  if (
    navigator.userAgent.includes('Electron') ||
    window.navigator.standalone ||
    matchMedia('(display-mode: standalone)').matches
  )
    return '';
  if (self !== top)
    return '<p><a style="color:#dbceff" href="./" target="_blank" rel="noopener">Open Bloom separately to install ↗</a></p>';
  if (promptEvent)
    return '<p><button type=button class=primary onclick="promptEvent.prompt();promptEvent=null;modal.close()">Install Bloom</button></p>';
  return '<details><summary>Install Bloom</summary><p>On iPhone or iPad, open this page in Safari and choose Share → Add to Home Screen. On Android, use Install app or Add to Home screen in Chrome. On PC, choose Install in Edge or Chrome.</p></details><br>';
}
if ('serviceWorker' in navigator && !navigator.userAgent.includes('Electron'))
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
    $('#warning').textContent = 'Offline mode unavailable in this browser.';
  });
function render() {
  d = entry(day);
  picker.max = today();
  picker.value = day;
  dateText.textContent =
    day === today() ? 'Today' : date(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  $('#next').disabled = day === today();
  $('nav').innerHTML = ['Garden', 'Journal', 'Goals', 'Forest']
    .map((t, i) => `<button class="${i === page ? 'active' : ''}" onclick="tab(${i})">${t}</button>`)
    .join('');
  $('main').innerHTML = [home, journal, goals, progress][page]();
  let heat = $('.heat');
  if (heat) heat.scrollLeft = heat.scrollWidth;
  afterRender();
}
const uid = () => crypto.randomUUID(),
  validDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(date(s)) && key(date(s)) === s;
const num = (v, max = 1000000) => Math.max(0, Math.min(max, Number(v) || 0));
const list = (a, fn) => a.map(fn).join(''),
  option = (v, t, active) => `<option value="${esc(v)}" ${active == v ? 'selected' : ''}>${esc(t)}</option>`,
  options = (a, v) => list(a, (x) => option(x, x, v));
const meter = (n, t) => `<div class=meter><div style="width:${num((n * 100) / (t || 1), 100)}%"></div></div>`;
const row = (s, v) => `<div class=between><span>${s}</span><small>${v}</small></div>`;
const entry = (s) => (db.days[s] ??= { done: [], water: 0 }),
  dates = (n, end = day) => Array.from({ length: n }, (_, i) => add(end, -i));
const daysList = () => Object.keys(db.days).sort().reverse(),
  formData = (f) => Object.fromEntries(new FormData(f));
const widgets = [
  'Habits',
  'Water',
  'Mood',
  'Sleep',
  'Breathe',
  'Balance',
  'Consistency',
  'Wellness',
  'Goals',
  'Reading',
];
let toastTimer;
function toast(s) {
  let t = $('#toast');
  (modal.open ? modal : document.body).append(t);
  t.textContent = s;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3700);
}
// Bloom's own question box, in place of the browser's pop-ups. Resolves true or false,
// or the typed text when a field is asked for.
function ask(text, yes = 'Yes', { risky = false, field = '' } = {}) {
  return new Promise((done) => {
    let box = document.createElement('dialog');
    box.className = 'ask';
    box.innerHTML = `<form method=dialog><p>${esc(text)}</p>${field ? `<input name=answer maxlength=100 aria-label="${esc(field)}" placeholder="${esc(field)}">` : ''}<div class=row><button value=no>Cancel</button><button value=yes class="${risky ? 'risky' : 'primary'}">${esc(yes)}</button></div></form>`;
    document.body.append(box);
    let input = box.querySelector('input');
    box.onkeydown = (e) => {
      if (e.key === 'Enter' && e.target === input) {
        e.preventDefault();
        box.close('yes');
      }
    };
    box.onclose = () => {
      let ok = box.returnValue === 'yes';
      done(field ? (ok ? input.value.trim() : '') : ok);
      box.remove();
    };
    box.showModal();
    (input || box.querySelector('button')).focus();
  });
}
function normalize(x) {
  if (
    !x ||
    !Array.isArray(x.habits) ||
    !x.days ||
    typeof x.days !== 'object' ||
    Array.isArray(x.days) ||
    !Array.isArray(x.goals) ||
    !Array.isArray(x.pics)
  )
    throw Error('Invalid Bloom backup');
  for (let [s, v] of Object.entries(x.days)) {
    if (!validDate(s) || !Array.isArray(v.done) || !v.done.every(Number.isSafeInteger))
      throw Error('Invalid journal date');
    v.water = num(v.water);
    v.sessions = num(v.sessions);
    if (v.mood != null) v.mood = Math.round(num(v.mood, 4));
    if (v.photos && !Array.isArray(v.photos)) v.photos = [];
    if (v.sleep != null) v.sleep = num(v.sleep, 24);
    if (v.energy != null) v.energy = num(v.energy, 10);
  }
  x.target = num(x.target, 100) || 8;
  x.sleepGoal = num(x.sleepGoal, 16) || 8;
  x.layout = Array.isArray(x.layout)
    ? [...new Set(x.layout.filter((w) => widgets.includes(w)))]
    : widgets.slice(0, 7);
  x.layout = [...x.layout, ...widgets.filter((w) => !x.layout.includes(w))];
  x.hidden ??= ['Wellness', 'Goals', 'Reading'];
  x.large ??= ['Habits', 'Consistency'];
  x.items ??= [];
  x.letters ??= [];
  x.meds ??= [];
  x.books ??= [];
  x.links ??= {};
  x.undo ??= false;
  for (let k of ['hidden', 'large', 'items', 'letters', 'meds', 'books', 'stashed']) {
    if (!Array.isArray(x[k])) x[k] = [];
  }
  x.items = x.items.filter(Number.isSafeInteger);
  if (!x.links || typeof x.links !== 'object') x.links = {};
  x.habits.forEach((h) => {
    if (!Number.isSafeInteger(h.id)) throw Error('Invalid habit');
    h.target = num(h.target) || 1;
    h.area = ['Body', 'Mind', 'Life'].includes(h.area)
      ? h.area
      : [0, 1, 2, 7].includes(h.id)
        ? 'Body'
        : [3, 4, 6].includes(h.id)
          ? 'Mind'
          : 'Life';
    h.days = Array.isArray(h.days)
      ? h.days.filter((i) => Number.isInteger(i) && i >= 0 && i <= 6)
      : [0, 1, 2, 3, 4, 5, 6];
    h.week = num(h.week, 7);
    h.part = parts.includes(h.part) ? h.part : 'Anytime';
  });
  x.goals.forEach((g) => {
    g.total = num(g.total, 1e9) || 1;
    g.n = num(g.n, 1e9);
    g.steps = Array.isArray(g.steps) ? g.steps : [];
    g.link = String(g.link || '');
    g.year = num(g.year, 9999);
  });
  x.pics.forEach((p) => {
    if (p.src && !safePhoto(p.src)) throw Error('Invalid photo');
  });
  return x;
}
function safePhoto(s) {
  return typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(s);
}
function change() {
  modal.close();
  update();
}
function settings() {
  pop(
    'Settings',
    `${installHelp()}<form onsubmit="event.preventDefault();preferences(this)">
<label>Name<input name=person maxlength=24 value="${esc(db.name)}"></label><div class=row><label>Glasses per day<input name=glasses type=number min=1 max=100 required value="${db.target}"></label><label>Sleep goal (h)<input name=hours type=number step=.5 min=1 max=16 required value="${db.sleepGoal}"></label></div>
<div class=between><label><input type=checkbox name=compact ${db.compact ? 'checked' : ''}> Compact mode</label><button class=primary>Save</button></div></form>
<div class="stack menu"><button onclick="vaultMenu()">Sync, privacy & backups</button><button onclick="clearBloom()">Clear daily entries</button><button onclick="layout()">Dashboard layout</button><button onclick="gardenShop()">Garden & sounds</button><button onclick="reminders()">Reminders & quiet hours</button><button onclick="connectedApps()">Connected apps</button><button onclick="wellness()">Wellness check-in</button><button onclick="versions()">Undo & recovery</button></div><p><small>Bloom 2.3 · Alt + 1–4 to switch tabs · Alt + ← or → to change dates</small></p>`,
  );
}
function preferences(f) {
  let v = formData(f);
  db.name = v.person.trim();
  db.compact = !!v.compact;
  if (db.target != +v.glasses) {
    db.target = +v.glasses;
    sync(0, d.water >= db.target);
  }
  if (db.sleepGoal != +v.hours) {
    db.sleepGoal = +v.hours;
    sync(2, d.sleep >= db.sleepGoal);
  }
  change();
}
function afterRender() {
  document.body.classList.toggle('compact', !!db.compact);
  if (page === 0) {
    fixLandscape();
    wireMoon();
    paintTimer();
  }
  if (page === 2) wireBoard();
}
document.addEventListener('keydown', (e) => {
  if (e.altKey && !modal.open) {
    if (/^[1234]$/.test(e.key)) tab(+e.key - 1);
    else if (['ArrowRight', 'ArrowLeft'].includes(e.key)) shift(e.key === 'ArrowRight' ? 1 : -1);
    else return;
    e.preventDefault();
  }
});
let touch;
document.addEventListener(
  'touchstart',
  (e) =>
    (touch =
      !e.target.closest('input,textarea,button,dialog,.heat,canvas,.board,.moon,select') &&
      e.touches.length === 1
        ? e.touches[0]
        : null),
  { passive: true },
);
document.addEventListener(
  'touchend',
  (e) => {
    if (!touch || modal.open) return;
    let p = e.changedTouches[0],
      dx = p.clientX - touch.clientX;
    if (Math.abs(dx) > 95 && Math.abs(p.clientY - touch.clientY) < 38)
      tab(Math.max(0, Math.min(3, page + (dx < 0 ? 1 : -1))));
    touch = null;
  },
  { passive: true },
);
