const $ = (s) => document.querySelector(s),
  esc = (t) =>
    String(t ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;'),
  ic = (i) => `<i data-lucide="${i}"></i>`,
  html = (a, f) => a.map(f).join(''),
  id = () => crypto.randomUUID(),
  pad = (i) => String(i).padStart(2, '0'),
  key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()),
  today = () => key(new Date()),
  date = (s) => new Date(s + 'T12:00:00'),
  add = (s, n) => {
    let d = date(s);
    d.setDate(d.getDate() + n);
    return key(d);
  },
  days = (a, b) => Math.round((date(b) - date(a)) / 86400000),
  fmt = (s, options = { month: 'short', day: 'numeric' }) => date(s).toLocaleDateString('en-US', options),
  fields = (f) => Object.fromEntries(new FormData(f)),
  nowMins = () => new Date().toTimeString().slice(0, 5);
const storage = 'little-hours-v1';
let state = {
  name: 'Nikki',
  style: 'Long',
  coins: 0,
  owned: [],
  plans: [],
  log: [],
  trips: [],
  goals: [],
  wheel: {},
  targets: [3, 8, 30, 2],
  light: 'Auto',
  notes: {},
};
try {
  let v = JSON.parse(localStorage.getItem(storage));
  if (v) state = v;
} catch {
  $('#notice').hidden = false;
  $('#notice').textContent = 'Browser storage is unavailable.';
}
const initial = JSON.stringify(state);
let page = 0,
  focusDay = today(),
  month = false,
  selectedTrip = '',
  undoTimer,
  pendingUndo = null,
  pickedArea = 0,
  photoData = '',
  hero = $('#scene'),
  panel = $('#content'),
  dlg = $('#modal');
const views = ['Home', 'Planner', 'Trips', 'Dreams', 'Shop'],
  navIcons = ['house', 'calendar-days', 'plane', 'target', 'armchair'];
const kinds = ['Food', 'Water', 'Movement', 'People', 'Read', 'Focus', 'Rest', 'Journal'],
  symbols = [
    'utensils',
    'glass-water',
    'footprints',
    'users-round',
    'book-open',
    'briefcase',
    'bed-double',
    'notebook-pen',
  ],
  tones = ['#ca6a4c', '#457da9', '#60866c', '#a46c9a'];
const choices = [
  [
    ['Breakfast', 1],
    ['Lunch', 1],
    ['Dinner', 1],
    ['Snack', 1],
  ],
  [
    ['A glass', 1],
    ['A bottle', 2],
    ['Large bottle', 3],
  ],
  [
    ['10 min stretch', 10],
    ['20 min walk', 20],
    ['30 min workout', 30],
  ],
  [
    ['Text a friend', 1],
    ['Phone call', 1],
    ['Time together', 1],
  ],
  [
    ['10 pages', 10],
    ['20 pages', 20],
    ['Finish a book', 50],
  ],
  [
    ['15 min focus', 15],
    ['25 min focus', 25],
    ['60 min focus', 60],
  ],
  [
    ['Short break', 1],
    ['Nap', 1],
    ['Sleep', 1],
  ],
  [['Reflection', 1]],
];
const shop = [
  ['Rust rug', 10, 'palette'],
  ['Olive tree', 15, 'leaf'],
  ['Gallery wall', 20, 'house'],
  ['Fairy lights', 30, 'lamp'],
  ['Fish tank', 45, 'glass-water'],
  ['Puppy bed', 60, 'dog'],
];
function save() {
  checkpoint();
  try {
    localStorage.setItem(storage, JSON.stringify(state));

    $('#notice').hidden = true;
    return true;
  } catch {
    $('#notice').hidden = false;
    $('#notice').textContent =
      'Storage full. Export your data in Settings. Changes may not survive a reload.';
    return false;
  }
}
function notify(s, prev) {
  pendingUndo = prev;
  let t = $('#toast');
  t.innerHTML = esc(s) + (prev ? ' <button class="plain" onclick="undo()">Undo</button>' : '');
  t.hidden = false;
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => {
    t.hidden = true;
    pendingUndo = null;
  }, 5400);
}
function undo() {
  if (pendingUndo) {
    state = JSON.parse(pendingUndo);
    walk = null;
    pose = '';
    pendingUndo = null;
    save();
    buildRoom();
    render();
    notify('Undone');
  }
}
function commit(s, prev) {
  save();
  dlg.close();
  render();
  if (s) notify(s, prev);
}
function pop(title, body) {
  dlg.innerHTML = `<div class=between><h2>${esc(title)}</h2><button class="circle plain" aria-label="Close" onclick="dlg.close()">${ic('x')}</button></div>${body}`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  icons();
}
function route(n) {
  if (n !== 0 && hero.classList.contains('expanded')) expandRoom();
  if (n !== 0 && editing) arrange(false);
  page = n;
  dlg.close();
  window.scrollTo(0, 0);
  if (n === 2) selectedTrip = '';
  if (n === 1) focusDay = today();
  render();
}
function render() {
  const day = today(),
    n = state.plans.filter((x) => x.day === day && !x.done).length;
  let greeting =
    new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening';
  $('nav').innerHTML = html(
    views,
    (v, i) =>
      `<button class="${i === page ? 'active' : ''}" onclick="route(${i})">${ic(navIcons[i])}<span>${v}</span></button>`,
  );
  $('#heading').textContent = [
    'Good ' + greeting + ', ' + state.name,
    month ? 'Your month' : 'Your week',
    'Your trips',
    'Dreams for ' + day.slice(0, 4),
    'Room shop',
  ][page];
  $('#subtitle').textContent = [
    fmt(day, { weekday: 'long', month: 'long', day: 'numeric' }) +
      ' · ' +
      (n ? n + ' plan' + (n === 1 ? '' : 's') + ' left today' : 'Your day is open'),
    'Plans, appointments and little reminders',
    'Itineraries, packing and budgets',
    'Big ideas, small steps',
    'Earn coins by logging your day and finishing plans.',
  ][page];
  $('#actions').innerHTML =
    `<button class=coins aria-label="${state.coins} coins, open shop" onclick="route(4)"><span class=coin>✦</span>${state.coins}</button>` +
    (page < 4
      ? `<button class=primary aria-label="Add ${['plan', 'plan', 'trip', 'dream'][page]}" onclick="${['planEditor(today())', 'planEditor(focusDay)', 'tripEditor()', 'goalEditor()'][page]}">${ic('plus')}<span>${['Add plan', 'Add plan', 'New trip', 'Add dream'][page]}</span></button>`
      : '');
  hero.hidden = page !== 0;
  toolbar();
  labels();
  $('#spots').hidden = page !== 0;
  $('#lighting').innerHTML = ic(evening ? 'moon' : 'sun');
  $('#lighting').setAttribute('aria-label', 'Switch to ' + (evening ? 'day' : 'night'));
  hero.classList.toggle('night', evening);
  panel.innerHTML = [home, planner, trips, dreams, storefront][page]();
  modesBar();
  icons();
}
function toggleLight() {
  evening = !evening;
  state.light = evening ? 'Night' : 'Day';
  buildRoom();
  save();
  render();
}
function expandRoom() {
  let on = hero.classList.toggle('expanded');
  hero.querySelector('.roomButtons button:last-child').innerHTML = ic(on ? 'minimize-2' : 'maximize-2');
  icons();
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dlg.open && hero.classList.contains('expanded')) expandRoom();
});
function home() {
  let logs = state.log.filter((x) => x.day === today()),
    plans = plansFor(today());
  return `<div class="card meters">${html(kinds.slice(0, 4), (k, i) => {
    let total = logs.filter((x) => x.kind === k).reduce((a, x) => a + x.n, 0),
      goal = state.targets[i];
    return `<button class=meter style="--tone:${tones[i]}" onclick="activity('${k}')"><span class=between><span class=row><span class=symbol>${ic(symbols[i])}</span>${k}</span><small>${total}/${goal}${i === 2 ? ' min' : ''}</small></span><span class=track><b style="width:${Math.min(100, (total * 100) / goal)}%"></b></span></button>`;
  })}</div>
 <div class=columns><section class="card stack"><div class=between><h2>Today’s plans</h2><button class=plain onclick="route(1)">View week ${ic('arrow-right')}</button></div>
 ${html(plans, (p) => planLine(p)) || '<p>No plans yet. Add one to get started.</p>'}<button class="wide" onclick="planEditor(today())">${ic('plus')}Add a plan</button></section>
 <section class="card stack"><div class=between><h2>Little moments</h2><button class=plain onclick="historyView()">History ${ic('chevron-right')}</button></div><div class=quick>${html(kinds.slice(4), (k, i) => `<button onclick="activity('${k}')">${ic(symbols[i + 4])} ${k}</button>`)}</div></section></div>`;
}
function activity(k) {
  let i = kinds.indexOf(k);
  pop(
    k,
    `<div class=stack>${i === 7 ? `<form onsubmit="event.preventDefault();logIt(7,0,this.note.value)"><label>What’s on your mind?<textarea name=note required maxlength=3500></textarea></label><button class=primary>Save reflection · +5 coins</button></form>` : html(choices[i], ([label, n], j) => `<button class=between onclick="logIt(${i},${j})"><span class=row>${ic(symbols[i])}${label}</span><small>+${reward(i, j)} coins</small></button>`)}
 <button class=plain onclick="historyView()">View activity history</button></div>`,
  );
}
function reward(i, j) {
  return i === 4 && j === 2 ? 50 : i === 2 && j === 2 ? 20 : i === 7 ? 5 : 2;
}
function logIt(i, j, note = '') {
  if (i === 4 && j === 2) {
    let name = prompt('Book title');
    if (!name?.trim()) return;
    let a = (state.books ??= []);
    let b = a.find((x) => x.title === name.trim());
    if (!b) {
      b = { title: name.trim() };
      a.push(b);
    }
    return finishBook(a.indexOf(b));
  }

  let prev = JSON.stringify(state),
    kind = kinds[i],
    [label, n] = choices[i][j],
    coins = reward(i, j);
  state.log.unshift({ day: today(), time: nowMins(), kind, label, n, note, coins, id: id() });
  state.coins += coins;
  buildRoom();
  commit(label + ' · +' + coins + ' coins', prev);
  act(kind);
}
function historyView() {
  pop(
    'Activity history',
    `<div class=stack>${html(state.log, (x) => `<div class="record log"><div class=between><b>${esc(x.label)}</b><small>${fmt(x.day)} · ${x.time}</small></div><p>${esc(x.note)}</p><button class=plain onclick="removeLog('${x.id}')">Remove</button></div>`) || '<p>Activities and journal entries will appear here.</p>'}</div>`,
  );
}
function removeLog(i) {
  const x = state.log.find((l) => l.id === i);
  if (!confirm('Remove this entry and its reward?')) return;
  state.coins -= x.coins;
  state.log = state.log.filter((l) => l.id !== i);
  save();
  render();
  historyView();
}
function colors(k, options) {
  return `<div class="row swatches">${html(options, (v, i) => `<button title="${k} ${i + 1}" aria-label="${k} ${i + 1}" style="background:${v}" class="${(state[k] || options[0]) === v ? 'chosen' : ''}" onclick="styleMe('${k}','${v}')"></button>`)}</div>`;
}
function styleMe(k, v) {
  state[k] = v;
  buildRoom();
  save();
  customize();
}
function customize() {
  pop(
    'Make it yours',
    `<div><canvas id="portrait" width="260" height="270" style="display:block;height:111px;margin:0 auto;background:var(--paper);border-radius:50%"></canvas><button onclick="closet()">Wardrobe & accessories</button><label>Room layout</label><div class="wrap"><button class="${state.layout !== 'open' ? 'active' : ''}" onclick="styleMe('layout','divided')">Divided</button><button class="${state.layout === 'open' ? 'active' : ''}" onclick="styleMe('layout','open')">Open plan</button></div><br><label>Skin tone</label>${colors('skin', ['#bd8059', '#e8b385', '#f5cfa9', '#9f6144', '#6e3c2c'])}<label>Hair</label>${colors('hair', ['#3d2726', '#211b21', '#935237', '#dda85b', '#8b7876'])}<div class=wrap>${html(['Long', 'Bun', 'Bob', 'Curls', 'Pigtails', 'Braids'], (x) => `<button class="${state.style === x ? 'active' : ''}" onclick="styleMe('style','${x}')">${x}</button>`)}</div><br><label>Outfit</label>${colors('top', ['#bc4e46', '#455a8d', '#387f73', '#d78741', '#925a85'])}<label>Furniture</label>${colors('accent', ['#577aa6', '#587f6d', '#ab4e46', '#b17d97', '#a87e56'])}<label>Walls</label>${colors('wall', ['#fff0d7', '#dce7f0', '#e0eace', '#f3d4c9', '#e4dfee'])}<button class="wide primary" onclick="dlg.close()">Done</button></div>`,
  );
  portrait();
}
function storefront() {
  return `<div class=shelves>${html(shop, ([item, cost, icon], i) => {
    let owned = state.owned.includes(i);
    return `<div class="card stack"><div class=between><span class=symbol style="--tone:${tones[i % 4]}">${ic(icon)}</span><small>${owned ? 'In your room' : cost + ' coins'}</small></div><h3>${item}</h3><button ${owned || cost > state.coins ? 'disabled' : ''} onclick="buy(${i})">${owned ? 'Placed ✓' : cost > state.coins ? cost - state.coins + ' more coins' : 'Buy & place'}</button></div>`;
  })}</div><button onclick="route(0)">Back to my room</button>`;
}
function buy(i) {
  let [name, cost] = shop[i];
  if (state.coins < cost || state.owned.includes(i)) return;
  let prev = JSON.stringify(state);
  state.owned.push(i);
  state.coins -= cost;
  save();
  buildRoom();
  route(0);
  notify(name + ' added', prev);
}
function plansFor(s) {
  return state.plans
    .filter((p) => p.day === s)
    .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
}
function planLine(p) {
  return `<div class="row record"><input aria-label="Complete ${esc(p.title)}" type=checkbox ${p.done ? 'checked' : ''} onchange="complete('${p.id}')"><button class="plain grow ${p.done ? 'done' : ''}" style="justify-content:flex-start;text-align:left" onclick="planEditor('${p.day}','${p.id}')">${esc(p.title)}</button><small>${p.time || 'Anytime'}</small></div>`;
}
function complete(i) {
  let p = state.plans.find((x) => x.id === i),
    prev = JSON.stringify(state);
  p.done = !p.done;
  state.coins += p.done ? 5 : -5;
  commit(p.done ? 'Done · +5 coins' : 'Reopened · −5 coins', prev);
  if (p.done) act('Plan');
}
function planEditor(s, i = '', trip = '') {
  let p = state.plans.find((x) => x.id === i) || {};
  pop(
    i ? 'Edit plan' : 'Add a plan',
    `<form onsubmit="event.preventDefault();savePlan(this,'${i}','${trip || p.trip || ''}')"><label>Plan<input required maxlength=100 name=title placeholder="Lunch with a friend" value="${esc(p.title)}"></label><div class=row><label>Date<input type=date name=day required value="${s}"></label><label>Time<input type=time name=time value="${p.time || ''}"></label></div><label>Notes<textarea name=note>${esc(p.note)}</textarea></label>${i ? '' : '<label>Repeat<select name=repeat><option value="0">Once</option><option value="1">Daily for a week</option><option value="7">Weekly for four weeks</option></select></label>'}<button class=primary>Save plan</button></form>${i ? planLineControls(p) : ''}`,
  );
}
function planLineControls(p) {
  return `<div class="between record"><button onclick="complete('${p.id}')">${p.done ? 'Reopen' : 'Complete · +5'}</button><button class=danger onclick="removeItem('plans','${p.id}')">Delete</button></div>`;
}
function savePlan(f, i, trip) {
  let v = fields(f),
    prev = JSON.stringify(state),
    p = state.plans.find((x) => x.id === i);
  if (p) Object.assign(p, v);
  else
    for (let j = 0; j < (v.repeat === '7' ? 4 : v.repeat === '1' ? 7 : 1); j++)
      state.plans.push({ ...v, day: add(v.day, j * Number(v.repeat)), trip, id: id(), done: false });
  focusDay = v.day;
  commit('Plan saved', prev);
}
function removeItem(k, i) {
  if (!confirm('Delete this item?')) return;
  let prev = JSON.stringify(state);
  state[k] = state[k].filter((x) => x.id !== i);
  if (k === 'trips') {
    state.plans.forEach((p) => {
      if (p.trip === i) p.trip = '';
    });
    selectedTrip = '';
  }
  commit('Deleted', prev);
}
function navigate(n) {
  if (month) {
    let d = date(focusDay);
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    focusDay = key(d);
  } else focusDay = add(focusDay, n * 7);
  render();
}
function quickAdd(f) {
  let text = f.title.value.trim(),
    s = focusDay,
    t = '',
    match = text.match(
      /\b(today|tomorrow|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/i,
    );
  if (match) {
    let m = match[0].toLowerCase();
    s =
      m === 'today'
        ? today()
        : m === 'tomorrow'
          ? add(today(), 1)
          : add(
              today(),
              ('sunmontuewedthufrisat'.indexOf(m.slice(0, 3)) / 3 - date(today()).getDay() + 7) % 7,
            );
    text = text.replace(match[0], '');
  }
  let a =
    text.match(/\b(?:at\s+)?(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/i) ||
    text.match(/\bat\s+(\d{1,2})(?::([0-5]\d))?\b/i);
  if (a && +a[1] < 24) {
    t = pad(a[3] ? (+a[1] % 12) + (a[3].toLowerCase() === 'pm' ? 12 : 0) : +a[1]) + ':' + (a[2] || '00');
    text = text.replace(a[0], '');
  }
  if (!text.trim()) return notify('Enter a plan name');
  let prev = JSON.stringify(state);
  state.plans.push({ id: id(), day: s, time: t, title: text.trim(), done: false });
  focusDay = s;
  commit('Added · ' + fmt(s) + ' ' + t, prev);
}
function planner() {
  let first = month ? focusDay.slice(0, 8) + '01' : focusDay,
    from = add(first, -((date(first).getDay() + 6) % 7)),
    last = add(from, 6);
  return `<div class="between wrap"><h2>${month ? fmt(first, { month: 'long', year: 'numeric' }) : fmt(from) + ' – ' + fmt(last, { day: 'numeric', month: 'short', year: 'numeric' })}</h2><div class=tabs><button aria-label="Previous" onclick="navigate(-1)">‹</button><button onclick="focusDay=today();render()">Today</button><button aria-label="Next" onclick="navigate(1)">›</button><button onclick="month=!month;render()">${month ? 'Week' : 'Month'}</button></div></div>
 <form class=row onsubmit="event.preventDefault();quickAdd(this)"><input required name=title maxlength=120 placeholder="Dentist Tuesday at 4 pm"><button class=primary>Add</button></form>
 <div class="${month ? 'month' : 'week'}">${month ? html(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], (s) => '<small>' + s + '</small>') : ''}${html(
   Array.from({ length: month ? 42 : 7 }, (_, i) => add(from, i)),
   (s) => {
     let a = plansFor(s);
     if (month)
       return `<button class="${s === today() ? 'active' : s.slice(0, 7) !== first.slice(0, 7) ? 'muted' : ''}" onclick="focusDay='${s}';month=false;render()">${+s.slice(-2)} ${a.length ? '<br>• ' + a.length : ''}</button>`;
     return `<div class="daycol ${s === focusDay ? 'current' : ''}" ondragover="event.preventDefault()" ondrop="dropPlan(event,'${s}')"><button class=plain onclick="planEditor('${s}')">${fmt(s, { weekday: 'short', day: 'numeric' })} ＋</button>${html(a, (p) => `<button draggable=true ondragstart="event.dataTransfer.setData('text/plain','${p.id}')" class="event ${p.done ? 'done' : ''}" style="background:${p.done ? '#e1ebdd' : p.trip ? '#fce2d7' : '#e3ebf4'}" onclick="planEditor('${s}','${p.id}')"><small>${p.time || 'Anytime'}</small>${esc(p.title)}</button>`)}</div>`;
   },
 )}</div>`;
}
function dropPlan(e, s) {
  e.preventDefault();
  let p = state.plans.find((x) => x.id === e.dataTransfer.getData('text/plain'));
  if (!p) return;
  let prev = JSON.stringify(state);
  p.day = s;
  commit('Moved to ' + fmt(s), prev);
}

async function cover(file, button) {
  if (!file) return;
  button.disabled = true;
  try {
    let im = await createImageBitmap(file),
      cv = document.createElement('canvas'),
      k = Math.min(1, 1050 / im.width, 1050 / im.height);
    cv.width = im.width * k;
    cv.height = im.height * k;
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    im.close();
    photoData = cv.toDataURL('image/jpeg', 0.76);
  } catch {
    alert('Try a JPG or PNG photo.');
  } finally {
    button.disabled = false;
  }
}
function tripEditor(i = '') {
  let t = state.trips.find((x) => x.id === i) || {};
  photoData = t.photo || '';
  pop(
    i ? 'Edit trip' : 'New trip',
    `<form onsubmit="event.preventDefault();saveTrip(this,'${i}')"><label>Destination<input required name=name maxlength=80 placeholder="Where to?" value="${esc(t.name)}"></label><div class=row><label>Departure<input required type=date name=start value="${t.start || today()}"></label><label>Return<input required type=date name=end value="${t.end || add(today(), 3)}"></label></div><label>Cover photo<input type=file accept="image/*" onchange="cover(this.files[0],this.form.querySelector('button'))"></label><div class=row><label>Budget ($)<input type=number min=0 step=.01 name=budget value="${t.budget || ''}"></label><label>Spent ($)<input type=number min=0 step=.01 name=spent value="${t.spent || ''}"></label></div><label>Flights, hotel & notes<textarea name=note>${esc(t.note)}</textarea></label><button class=primary>Save trip</button></form>${i ? `<button class="danger plain" onclick="removeItem('trips','${i}')">Delete trip and keep plans</button>` : ''}`,
  );
}
function saveTrip(f, i) {
  let prev = JSON.stringify(state),
    v = fields(f),
    n = days(v.start, v.end);
  if (n < 0 || n > 365) return alert('Choose a return within 365 days after departure.');
  let t = state.trips.find((t) => t.id === i);
  if (!t) {
    t = { id: id(), pack: [] };
    state.trips.unshift(t);
  }
  Object.assign(t, v, { photo: photoData });
  selectedTrip = t.id;
  commit('Trip saved', prev);
  act('Pack');
}
function tripCard(t) {
  let left = days(today(), t.start);
  return `<section class="card trip" ${t.photo ? `style="background-image:url(${t.photo})"` : ''}><div class=grow><p>${fmt(t.start)} – ${fmt(t.end)} · ${days(t.start, t.end)} nights</p><h2>${esc(t.name)}</h2><p>${left > 0 ? left + ' days to go' : t.end >= today() ? 'On the trip' : 'Past trip'}</p></div><button onclick="${selectedTrip === t.id ? `tripEditor('${t.id}')` : `selectedTrip='${t.id}';render()`}">${selectedTrip === t.id ? 'Edit' : 'Open'}</button></section>`;
}
function trips() {
  let t = state.trips.find((x) => x.id === selectedTrip);
  if (!t)
    return (
      html(state.trips, tripCard) ||
      `<section class="card stack"><h2>Where to next?</h2><p>Add a destination and a cover photo. Your itinerary will also appear in your weekly planner.</p><button onclick="tripEditor()">${ic('plane')} Plan a trip</button></section>`
    );
  return `<div><button onclick="selectedTrip='';render()">‹ All trips</button></div>${tripCard(t)}<div class=columns><div class=stack><h2>Day by day</h2>${html(
    Array.from({ length: days(t.start, t.end) + 1 }, (_, i) => add(t.start, i)),
    (s, j) =>
      `<div class=card><div class=between><h3>Day ${j + 1} · ${fmt(s)}</h3><button class=circle onclick="planEditor('${s}','','${t.id}')">+</button></div>${html(
        plansFor(s).filter((p) => p.trip === t.id),
        planLine,
      )}</div>`,
  )}</div><div><div class="stack card"><h3>Trip details</h3><p style="white-space:pre-line">${esc(t.note)}</p><p>${t.budget ? '$' + (t.budget - t.spent).toFixed(2) + ' remaining of $' + t.budget : 'No budget set'}</p><h3>Packed · ${t.pack.filter((p) => p.done).length}/${t.pack.length}</h3>${html(t.pack, (p, i) => `<label class=row><input type=checkbox ${p.done ? 'checked' : ''} onchange="pack(${i})">${esc(p.title)}<button class=plain onclick="pack(${i},true)">×</button></label>`)}<form class=row onsubmit="event.preventDefault();pack(-1,false,this.item.value)"><input name=item placeholder="Packing item" required><button>Add</button></form></div></div></div>`;
}
function pack(i, remove, title) {
  let a = state.trips.find((x) => x.id === selectedTrip).pack;
  if (i < 0) a.push({ title, done: false });
  else if (remove) a.splice(i, 1);
  else a[i].done = !a[i].done;
  save();
  render();
  act('Pack');
}
const areas = ['Body', 'Mind', 'Love', 'Friends', 'Home', 'Work', 'Money', 'Joy'];
function wheel() {
  const point = (r, a) => [200 + r * Math.sin((a * Math.PI) / 4), 200 - r * Math.cos((a * Math.PI) / 4)];
  return `<svg class=wheel viewBox="0 0 400 400" aria-label="Life wheel">${html(areas, (n, i) => {
    let v = state.wheel[n] || 0;
    return `<g>${html(
      Array.from({ length: 10 }, (_, j) => j + 1),
      (j) => {
        let r = 15 + j * 12,
          l = i - 0.488,
          u = i + 0.488;
        return `<path onclick="rate(${i},${j})" d="M${point(r, l)} A${r} ${r} 0 0 1 ${point(r, u)} L${point(r - 11, u)} A${r - 11} ${r - 11} 0 0 0 ${point(r - 11, l)} Z" fill="${j <= v ? tones[i % 4] : i === pickedArea ? '#d4dfe9' : '#e9e9e5'}"/>`;
      },
    )}<text x="${point(163, i)[0]}" y="${point(163, i)[1] + 5}" font-size="15" text-anchor="middle" fill="#233e58">${n}</text></g>`;
  })}</svg>`;
}
function rate(i, j) {
  pickedArea = i;
  state.wheel[areas[i]] = j;
  save();
  render();
}
function dreams() {
  let a = areas[pickedArea];
  return `<div class=columns><section class="card stack"><h2>Life wheel</h2><p>Tap a ring to rate how fulfilled you feel in each area.</p>${wheel()}<div class=row><select class=grow aria-label="Life area" onchange="pickedArea=+value;render()">${html(areas, (v, i) => `<option value="${i}" ${i === pickedArea ? 'selected' : ''}>${v}</option>`)}</select><input class=grow aria-label="Score" type=range min=0 max=10 value="${state.wheel[a] || 0}" onchange="rate(pickedArea,+value)"><b>${state.wheel[a] || 0}/10</b></div></section><div><div class="card stack"><h2>My dreams</h2>${html(state.goals, (x) => `<div class="record stack"><div class=between><h3>${esc(x.name)}</h3><button class=plain aria-label="Edit dream" onclick="goalEditor('${x.id}')">${ic('pencil')}</button></div><small>${x.area} · ${x.steps.filter((s) => s.done).length}/${x.steps.length} steps</small>${html(x.steps, (s, i) => `<label class=row><input type=checkbox ${s.done ? 'checked' : ''} onchange="finishStep('${x.id}',${i})">${esc(s.title)}</label>`)}</div>`) || '<p>Add a dream, then break it down into little steps.</p>'}<button onclick="goalEditor()">+ Add dream</button></div></div></div>`;
}
function goalEditor(i = '') {
  let x = state.goals.find((g) => g.id === i);
  pop(
    i ? 'Edit dream' : 'New dream',
    `<form onsubmit="event.preventDefault();saveGoal(this,'${i}')"><label>Dream<input name=name required maxlength=90 value="${esc(x?.name)}"></label><label>Life area<select name=area>${html(areas, (a) => `<option ${a === (x?.area || areas[pickedArea]) ? 'selected' : ''}>${a}</option>`)}</select></label><label>One step per line<textarea name=steps required>${esc(x?.steps.map((s) => s.title).join('\n'))}</textarea></label><button class=primary>Save dream</button></form>${i ? `<button class="danger plain" onclick="removeItem('goals','${i}')">Delete dream</button>` : ''}`,
  );
}
function saveGoal(f, i) {
  let v = fields(f),
    x = state.goals.find((g) => g.id === i) || { id: id(), steps: [] };
  let steps = v.steps
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean);
  if (!steps.length) return;
  x.name = v.name;
  x.area = v.area;
  x.steps = steps.map((title) => x.steps.find((s) => s.title === title) || { title, done: false });
  if (!i) state.goals.push(x);
  commit('Dream saved');
}
function finishStep(i, j) {
  let prev = JSON.stringify(state),
    x = state.goals.find((g) => g.id === i),
    s = x.steps[j];
  s.done = !s.done;
  let win = x.steps.every((t) => t.done) && !x.won;
  if (win) {
    state.coins += 50;
    x.won = true;
  }
  commit(win ? 'Dream complete · +50 coins' : 'Progress saved', prev);
}
function settings() {
  pop(
    'Settings',
    `<form onsubmit="event.preventDefault();state.name=this.person.value.trim()||'Nikki';state.targets=kinds.slice(0,4).map((k,i)=>+this.elements['n'+i].value);commit('Settings saved')"><label>Your name<input name=person maxlength=22 value="${esc(state.name)}"></label><h3>Daily targets</h3><div class=quick>${html(['Meals', 'Glasses', 'Movement (min)', 'Connections'], (k, i) => `<label>${k}<input type=number min=1 max=999 required name=n${i} value="${state.targets[i]}"></label>`)}</div><button class=primary>Save</button></form><br><div class=stack><p>This copy saves to this browser or Windows Toolbox. Your private cloud edition has separate progress. To move a save, export it there and restore the file here.</p><a class=launch href="https://little-hours.nikkimasani.chatgpt.site/" target="_blank" rel="noopener noreferrer">Open my private cloud edition</a><p></p><button onclick="connectApps()">Connections</button><button onclick="desktop()">Windows companion</button><p></p><button onclick="backup()">Export my data</button><label>Restore from backup<input type=file accept=".json" onchange="restore(this.files[0])"></label></div>`,
  );
}
function backup(data = state) {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = 'Little-Hours-' + today() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function restore(f) {
  if (!f) return;
  try {
    let v = JSON.parse(await f.text());
    let ok = (b) => {
      if (!b) throw Error();
    };
    ok(
      typeof v.name === 'string' &&
        Number.isSafeInteger(v.coins) &&
        Array.isArray(v.targets) &&
        v.targets.length === 4 &&
        v.targets.every((n) => Number.isSafeInteger(n) && n > 0) &&
        Array.isArray(v.owned) &&
        v.owned.every(Number.isSafeInteger),
    );
    for (let k of ['skin', 'hair', 'top', 'accent', 'wall']) ok(v[k] == null || /^#[0-9a-f]{6}$/i.test(v[k]));
    for (let k of ['goals', 'trips', 'log', 'plans']) {
      ok(Array.isArray(v[k]));
      for (let x of v[k]) {
        ok(typeof x.id === 'string' && /^[a-z0-9-]+$/i.test(x.id));
        if (x.trip) ok(/^[a-z0-9-]+$/i.test(x.trip));
        if (k === 'plans' || k === 'log') {
          ok(
            typeof x.day === 'string' &&
              key(date(x.day)) === x.day &&
              (!x.time || /^\d\d:\d\d$/.test(x.time)),
          );
          if (k === 'log') ok(Number.isSafeInteger(x.n) && Number.isSafeInteger(x.coins));
        }
        if (k === 'trips')
          ok(
            key(date(x.start)) === x.start &&
              key(date(x.end)) === x.end &&
              days(x.start, x.end) >= 0 &&
              days(x.start, x.end) <= 365 &&
              Array.isArray(x.pack) &&
              (!x.photo || /^data:image\/jpeg;base64,[\w+/=]+$/.test(x.photo)) &&
              isFinite(+x.budget) &&
              isFinite(+x.spent),
          );
        if (k === 'goals')
          ok(
            areas.includes(x.area) &&
              Array.isArray(x.steps) &&
              x.steps.every((s) => typeof s.title === 'string'),
          );
      }
    }
    ok(Object.values(v.wheel).every((n) => Number.isInteger(n) && n >= 0 && n <= 10));
    if (!confirm('Replace Little Hours with this backup?')) return;
    let prev = JSON.stringify(state);
    checkpoint(true);
    state = v;
    evening = state.light === 'Night';
    buildRoom();
    route(0);
    commit('Backup restored', prev);
  } catch {
    alert('This backup could not be restored.');
  }
}
initLife();
startWorld();
let dayStamp = today();
setInterval(() => {
  if (dayStamp !== today() && !dlg.open) {
    dayStamp = today();
    if (page === 0) render();
  }
}, 30000);
