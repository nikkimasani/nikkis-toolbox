let sky = null,
  voice,
  petMode = '',
  roomName = 'Home',
  camera = 'Wide',
  editing = false,
  drag = null;
function resolveSave() {
  settings();
}
function updateLight() {
  let h = new Date().getHours(),
    night = h < 7 || h >= 19;
  if (sky) {
    let time = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Chicago',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
    night = time < sky.rise || time >= sky.set;
  }
  evening = state.light === 'Auto' ? night : state.light === 'Night';
  hero.classList.toggle('dusk', state.light === 'Auto' && [6, 7, 17, 18, 19].includes(h));
}
async function forecast() {
  try {
    let r = await (
        await fetch(
          'https://api.open-meteo.com/v1/forecast?latitude=29.76&longitude=-95.37&current=temperature_2m,weather_code&temperature_unit=fahrenheit&daily=sunrise,sunset&timezone=America%2FChicago&forecast_days=1',
        )
      ).json(),
      n = r.current.weather_code;
    sky = {
      temp: Math.round(r.current.temperature_2m),
      rain: n >= 51 && !(n >= 71 && n <= 77),
      title:
        n >= 95
          ? 'Storm'
          : n >= 71 && n <= 77
            ? 'Snow'
            : n >= 51
              ? 'Rain'
              : n >= 45
                ? 'Fog'
                : n >= 2
                  ? 'Cloudy'
                  : 'Clear',
      rise: r.daily.sunrise[0].slice(11),
      set: r.daily.sunset[0].slice(11),
    };
  } catch {
    sky = null;
  }
  refreshLight();
}
function refreshLight() {
  let old = evening;
  updateLight();
  if (old !== evening) {
    buildRoom();
    render();
  }
  toolbar();
}
function sound(mode) {
  if (voice) voice.close();
  voice = null;
  if (!mode) return;
  const a = (voice = new AudioContext()),
    b = a.createBuffer(1, a.sampleRate * 6, a.sampleRate),
    v = b.getChannelData(0);
  let low = 0,
    pop = 0;
  for (let i = 0; i < v.length; i++) {
    let n = Math.random() * 2 - 1;
    low = 0.95 * low + 0.05 * n;
    pop = Math.random() < 0.00015 ? 1 : pop * 0.99;
    v[i] =
      mode === 1
        ? n * 0.045
        : mode === 2
          ? low * 0.28 + pop * n * 0.34
          : low * (0.4 + 0.12 * Math.sin((i * 6) / a.sampleRate)) +
            Math.sin((i * 1280) / a.sampleRate) * pop * 0.09;
  }
  let src = a.createBufferSource();
  src.buffer = b;
  src.loop = true;
  src.connect(a.destination);
  src.start();
}
const btn = (name, action, cls = '') => `<button class="${cls}" onclick="${action}">${name}</button>`;
const modes = ['Everyday', 'Spring', 'Summer', 'Autumn', 'Snowfall', 'Holiday', 'New Year'];
function atmosphere() {
  pop(
    'Outside & in',
    `<p>Houston · ${sky ? sky.temp + '°F · ' + sky.title + ' · Sunrise ' + sky.rise + ' · Sunset ' + sky.set : 'Weather unavailable'} · <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></p><label>Lighting</label><div class=wrap>${html(['Auto', 'Day', 'Night'], (v) => btn(v, `setScene('light','${v}')`, state.light === v ? 'active' : ''))}</div><label>Decor</label><div class=wrap>${html(modes, (v) => btn(v, `setScene('season','${v}')`, (state.season || modes[0]) === v ? 'active' : ''))}</div><label>Ambient sounds</label><div class=wrap>${html(['Quiet', 'Rain', 'Fireplace', 'Café'], (x, i) => btn(x, 'sound(' + i + ')'))}</div><label>Floor finish</label><div class=wrap>${html(['Honey', 'Walnut', 'Pale oak'], (x, i) => btn(x, `setScene('floor',${i})`, (state.floor || 0) === i ? 'active' : ''))}</div><label>Wallpaper</label><div class=wrap>${html(['Plain', 'Stripes', 'Dots'], (x, i) => btn(x, `setScene('paper',${i})`, (state.paper || 0) === i ? 'active' : ''))}</div>`,
  );
}
function setScene(k, v) {
  state[k] = v;
  updateLight();
  save();
  buildRoom();
  render();
  atmosphere();
}
function toolbar() {
  $('#tour').innerHTML =
    btn(roomName + ' ▾', 'tour()') +
    btn(sky ? sky.temp + '° · ' + sky.title : 'Ambience', 'ambience()') +
    btn(
      editing ? 'Done' : camera === 'Wide' ? 'View' : 'Reset',
      editing ? 'arrange(false)' : camera === 'Wide' ? 'viewMenu()' : "viewRoom('Wide')",
    ) +
    btn('✦ ' + level(), 'rewards()');
  $('#tour').hidden = page !== 0;
  hero.classList.toggle('inEdit', editing);
}
const level = () => 1 + Math.floor((state.log.length + state.plans.filter((p) => p.done).length) / 5);
function tour() {
  pop(
    'Explore',
    `<div class="quick">${html(['Home', 'Bath', 'Closet', 'Balcony', 'Library', 'Village', 'Studio', 'Beach'], (x, i) => btn(x + (i === 6 && level() < 2 ? ' · Level 2' : ''), `visit('${x}')`, roomName === x ? 'active' : ''))}${btn('Arrange furniture', 'arrange(true)')}</div><label>At home</label><div class=quick>${html(['Kitchen', 'Workspace', 'Wardrobe', 'Puppy', 'Habits', 'Vision board', 'Year in review', 'Connections', 'Television', 'Windows pet'], (v, i) => btn(v, ['kitchen()', 'focusClock()', 'closet()', 'pets()', 'habits()', 'board()', 'yearView()', 'connectApps()', 'tv()', 'desktop()'][i]))}</div>`,
  );
}
function visit(x) {
  if (x === 'Beach' && state.pass !== today()) return mailbox();
  if (!runningStep) itinerary = [];
  dogPath = [];
  dogNext = 0;
  resetView();
  if (x === 'Studio' && level() < 2) return rewards();
  roomName = x;
  selectedTool = null;
  lastSpace = x;
  nextStroll = performance.now() + 4000;
  editing = false;
  canvas.style.touchAction = 'manipulation';
  walk = null;
  pose = '';
  here = x === 'Home' ? [5.4, 4.86] : [5, 5];
  dlg.close();
  viewRoom('Wide');
  buildRoom();
  render();
}
function viewMenu() {
  pop(
    'Camera',
    `<div class=quick>${html(['Wide', 'Left', 'Center', 'Right', 'Overhead'], (x) => btn(x, `viewRoom('${x}')`))}</div>`,
  );
}
function viewRoom(x) {
  resetView();
  camera = x;
  buildRoom();
  dlg.close();
  canvas.style.transform = {
    Wide: 'translate(-50%,-50%)',
    Left: 'translate(-23%,-50%) scale(1.55)',
    Right: 'translate(-77%,-50%) scale(1.55)',
    Center: 'translate(-50%,-50%) scale(1.45)',
    Overhead: 'translate(-50%,-50%)',
  }[x];
  toolbar();
  labels();
}

const logs = () => state.log.filter((x) => x.day === today());
function record(kind, label, note = '', coins = 2, n = 1) {
  let prev = JSON.stringify(state);
  state.log.unshift({ day: today(), time: nowMins(), kind, label, note, coins, n, id: id() });
  state.coins += coins;
  buildRoom();
  commit(label + (coins ? ' · +' + coins + ' coins' : ''), prev);
}
function listBox(k, label, placeholder) {
  let a = state[k] || [];
  return `<h3>${label}</h3>${html(a, (x, i) => `<div class=between>${btn((x.done ? '✓ ' : '○ ') + esc(x.title), `listEdit('${k}',${i})`, 'plain')}${btn('×', `listEdit('${k}',${i},true)`, 'plain')}</div>`)}<form class=row onsubmit="event.preventDefault();listEdit('${k}',-1,false,this.item.value)"><input required name=item maxlength=130 placeholder="${placeholder}"><button>Add</button></form>`;
}
function listEdit(k, i, remove = false, value = '') {
  const a = (state[k] ??= []);
  if (i < 0) {
    if (value.trim()) a.push({ title: value.trim(), done: false });
  } else if (remove) a.splice(i, 1);
  else {
    a[i].done = !a[i].done;
    if (a[i].done && k === 'care') record('Routine', a[i].title, '', 0);
  }
  save();
  ({ care: mirror, foodList: kitchen, shopping: kitchen, vision: board })[k]();
}
function kitchen() {
  pop(
    'Kitchen',
    `<div class=stack>${btn('Cook & log a meal', "activity('Food')", 'primary')}${btn('Log water', "activity('Water')")}<form class=stack onsubmit="event.preventDefault();listEdit('foodList',-1,false,this.day.value+' · '+this.dish.value)"><label>Plan a meal<input name=day type=date required value="${today()}"></label><input name=dish required placeholder="Dinner idea" maxlength=90><button>Plan meal</button></form>${listBox('foodList', 'Menu', 'Quick meal')}${listBox('shopping', 'Groceries', 'Add an ingredient')}${btn('Restaurant visits', 'restaurant()')}</div>`,
  );
}
function restaurant() {
  pop(
    'Out to eat',
    `<form onsubmit="event.preventDefault();record('Taste',this.place.value)" class=stack><input required maxlength=85 name=place placeholder="Restaurant or dish"><button>Collect a food stamp</button></form>${appLink(4)}`,
  );
}
function mirror() {
  if (state.careDay !== today()) {
    state.careDay = today();
    state.care = (state.care || [{ title: 'Cleanse' }, { title: 'Moisturize' }]).map((v) => ({
      ...v,
      done: false,
    }));
    save();
  }
  pop(
    'Bathroom mirror',
    `${listBox('care', 'Daily skincare', 'Add a step')}<br>${btn('Check in with yourself', 'habits()')}`,
  );
}
function closet() {
  pop(
    'Walk-in closet',
    `<div class=stack>${btn('Change appearance', 'customize()', 'primary')}<label>Accessory</label><div class=wrap>${html(['Clip', 'Glasses', 'Bow', 'None'], (v) => btn(v, `wear('accessory','${v}')`, (state.accessory || 'Clip') === v ? 'active' : ''))}</div><label>Style</label><div class=wrap>${html(['Jeans', 'Skirt', 'Pajamas', ...(state.log.some((x) => x.kind === 'Movement') ? ['Activewear'] : [])], (v) => btn(v, `wear('outfit','${v}')`, (state.outfit || 'Jeans') === v ? 'active' : ''))}</div>${btn(state.noPJs ? 'Enable bedtime pajamas' : 'Bedtime pajamas on', "wear('noPJs',!state.noPJs)")}<form class=stack onsubmit="event.preventDefault();state.plans.push({day:this.day.value,title:'Outfit · '+this.look.value,id:id(),done:false,time:'07:00',note:''});commit('Outfit planned')"><label>Plan an outfit<input name=day type=date required value="${add(today(), 1)}"></label><input name=look required placeholder="Blue dress and flats" maxlength=100><button>Add to planner</button></form></div>`,
  );
}
function wear(k, v) {
  state[k] = v;
  save();
  closet();
}
function pets() {
  petBasics();
  dlg.insertAdjacentHTML('beforeend', petOptions());
}
function petBasics() {
  pop(
    'Your companion',
    `<div class=stack><label>Name<input value="${esc(state.pet || 'Mochi')}" maxlength=24 onchange="state.pet=this.value;save()"></label><div class=wrap>${html(['Chestnut', 'Black', 'Honey'], (v, i) => btn(v, `state.fur=${i};save();pets()`, state.fur === i ? 'active' : ''))}</div>${html(['Feed', 'Play', 'Walk', 'Cuddle'], (v, i) => btn(v + (logs().some((x) => x.kind === 'Pet' && x.label === v) ? ' ✓' : ''), `playPet(${i})`))}</div>`,
  );
}
function playPet(i) {
  petMode = ['Feed', 'Play', 'Walk', 'Cuddle'][i];
  petting = performance.now() + 6500;
  record(
    'Pet',
    petMode,
    state.pet || 'Mochi',
    logs().some((x) => x.kind === 'Pet' && x.label === petMode) ? 0 : 2,
  );
  act('Pet', [6.6, 7.24]);
}
function habits() {
  pop(
    'Daily check-in',
    `<label>Mood</label><div class=wrap>${html(['Happy', 'Calm', 'Tired', 'Sad', 'Stressed'], (v) => btn(v, `record('Mood','${v}','',0)`))}</div><label>Grow your garden</label><div class=stack>${html(state.habitNames || [], (v, i) => btn(esc(v) + (logs().some((l) => l.kind === 'Habit' && l.label === v) ? ' ✓' : ''), `habitDone(${i})`))}<form class=row onsubmit="event.preventDefault();(state.habitNames??=[]).push(this.h.value);save();habits()"><input required name=h maxlength=65 placeholder="New daily habit"><button>Add</button></form>${btn('Water plant' + (logs().some((x) => x.kind === 'Garden') ? ' ✓' : ''), "if(!logs().some(x=>x.kind==='Garden'))record('Garden','Watered plant')")}${btn('My year', 'yearView()')}</div>`,
  );
}
function habitDone(i) {
  let v = state.habitNames[i];
  if (!logs().some((x) => x.kind === 'Habit' && x.label === v)) record('Habit', v);
}
function board() {
  pop(
    'Vision board',
    `<div class=quick>${html(state.goals, (x) => `<div class=card><small>${esc(x.area)}</small><h3>${esc(x.name)}</h3></div>`)}</div>${listBox('vision', 'Ideas', 'Something to work toward')}<br>${btn('Life wheel & milestones', 'route(3)')}`,
  );
}
function yearView(y = +today().slice(0, 4)) {
  let a = state.log.filter((x) => x.day.startsWith(String(y))),
    counts = {};
  for (let x of a) counts[x.day] = (counts[x.day] || 0) + 1;
  let first = y + '-01-01';
  pop(
    'Your ' + y,
    `<div class=between>${btn('Previous', 'yearView(' + (y - 1) + ')')}${btn('Next', 'yearView(' + (y + 1) + ')')}</div><p>${Object.keys(counts).length} active days · ${a.length} moments · ${a.filter((x) => x.kind === 'Movement').reduce((n, x) => n + x.n, 0)} minutes moving</p><div class=year>${Array.from(
      { length: days(first, y + 1 + '-01-01') },
      (_, i) => {
        let d = add(first, i);
        return `<i title="${d} · ${counts[d] || 0}" style="background:rgba(41,111,91,${Math.min(1, 0.09 + (counts[d] || 0) * 0.21)})"></i>`;
      },
    ).join(
      '',
    )}</div><p>Darker days have more entries.</p>${html([...new Set(a.map((x) => x.kind))], (x) => `<p>${esc(x)} · ${a.filter((v) => v.kind === x).length}</p>`)}`,
  );
}
function sleep() {
  pop(
    'Bedside',
    `<div class=stack>${btn('Nap or rest', "activity('Rest')")}<form class=stack onsubmit="event.preventDefault();let minutes=Math.round((new Date(this.end.value)-new Date(this.start.value))/60000);if(minutes>0&&minutes<=1440){record('Sleep',Math.floor(minutes/60)+'h '+minutes%60+'m asleep','',2,minutes);act('Rest')}else alert('Check the sleep dates and times.')"><label>Fell asleep<input name=start required type=datetime-local value="${add(today(), -1)}T22:30"></label><label>Woke up<input name=end required type=datetime-local value="${today()}T07:00"></label><button>Log sleep</button></form>${html(state.log.filter((x) => x.kind === 'Sleep').slice(0, 7), (x) => `<p>${fmt(x.day)} · ${esc(x.label)}</p>`)}</div>`,
  );
}
function focusClock() {
  pop(
    'At the desk',
    `<div class=stack><h2 id=countdown></h2>${state.timer ? btn('Cancel timer', 'delete state.timer;save();focusClock()') : html([15, 25, 60], (n, i) => btn('Focus · ' + n + ' minutes', `state.timer={end:Date.now()+${n * 60000},i:${i}};save();focusClock()`))}${btn('Log focus time', "activity('Focus')")}${btn('Work tasks', 'route(1)')}${btn('Focus Nook', 'focusNook()')}</div>`,
  );
  tick();
}
function tick() {
  const timer = state.timer;
  if (!timer) return;
  let n = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
  if ($('#countdown')) $('#countdown').textContent = Math.floor(n / 60) + ':' + pad(n % 60);
  if (!n && !document.hidden && (!dlg.open || $('#countdown'))) {
    delete state.timer;
    logIt(5, timer.i);
  }
}
function tv() {
  pop(
    'Living room TV',
    `<div class=stack>${btn('Watch cartoons', "doStep('Watch')")}${btn('Fireplace', 'state.fire=!state.fire;save();dlg.close();sound(state.fire?2:0)')}${btn('Ambient sound & light', 'atmosphere()')}${btn('Year in review', 'yearView()')}${btn('Find an event', 'connectApps(5)')}</div>`,
  );
}
function focusNook() {
  sound(1);
  pop('Focus Nook', appLink(7) + btn('Start a timer', 'focusClock()'));
}
function rewards() {
  const monday = add(today(), -((date(today()).getDay() + 6) % 7)),
    active = new Set(state.log.filter((l) => l.day >= monday && l.day <= today()).map((l) => l.day)).size;
  let daily = new Set(logs().map((x) => x.kind)).size;
  const prizes = [
    ['Daily quest', daily, 3, today()],
    ['Weekly mystery box', active, 4, 'w' + monday],
    [
      'Savings milestone',
      state.goals.filter((x) => x.area === 'Money' && x.steps.length && x.steps.every((s) => s.done)).length,
      1,
      'saving',
    ],
  ];
  pop(
    'Level ' + level(),
    `<p>Five logged moments or completed plans per level. The studio opens at level 2.</p><div class=stack>${html(prizes, ([title, n, target, k], i) => `<div class=card><h3>${title}</h3><p>${n} / ${target} ${['different activities', 'active days this week', 'completed money goals'][i]}</p>${state.prizes?.[k] ? 'Collected' : n >= target ? btn('Claim', `claim('${k}',${i})`) : ''}</div>`)}${btn('Room shop', 'route(4)')}<h3>Collection</h3>${html([...new Set([...state.owned.map((i) => shop[i]?.[0]), ...state.trips.filter((t) => t.start <= today()).map((t) => 'Postcard · ' + t.name), ...state.log.filter((x) => ['Taste', 'Book', 'Reward'].includes(x.kind)).map((x) => x.label), ...(state.log.some((x) => x.kind === 'Movement') ? ['Activewear', 'Kettlebell'] : []), ...(level() >= 2 ? ['Studio key'] : [])])], (v) => `<div class=card>${esc(v)}</div>`) || '<p>Log a workout to unlock activewear and a kettlebell.</p>'}</div>`,
  );
}
function claim(k, i) {
  if (state.prizes?.[k]) return;
  (state.prizes ??= {})[k] = true;
  let n = [10, 20 + Math.floor(Math.random() * 5) * 5, 35][i];
  if (i === 2) state.owned = [...new Set([...state.owned, 1])];
  record('Reward', ['Daily star', 'Mystery box', 'Savings trophy'][i], '', n);
}

const furniture = {
  Desk: [2.85, 1.14, 97, 69, focusClock],
  Kitchen: [8.12, 0.93, 102, 68, kitchen],
  Bed: [2.25, 3.67, 91, 50, sleep],
  Sofa: [1.2, 7.76, 98, 63, tv],
  Table: [3.8, 7.53, 65, 33, library],
  Yoga: [8.24, 6.34, 82, 41, () => activity('Movement')],
  Rug: [4.45, 7, 120, 52, () => activity('Read')],
};
const pos = (k) => state.positions?.[k] || furniture[k];
function offset(k) {
  let a = pos(k),
    b = furniture[k],
    p = project(a[0], a[1]),
    q = project(b[0], b[1]);
  c.save();
  c.translate(p[0] - q[0], p[1] - q[1]);
}
function pointer(e) {
  let r = canvas.getBoundingClientRect();
  return [((e.clientX - r.left) * 900) / r.width, ((e.clientY - r.top) * 600) / r.height];
}
function locate(x, y) {
  return Object.keys(furniture).find((k) => {
    let [a, b, w, h] = furniture[k],
      [u, v] = project(...pos(k).slice(0, 2));
    return ((u - x) / w) ** 2 + ((v - y - (k === 'Rug' || k === 'Yoga' ? 0 : 32)) / h) ** 2 <= 1;
  });
}
function arrange(on) {
  if (on) visit('Home');
  editing = on;
  modesBar();
  canvas.style.touchAction = on ? 'none' : 'manipulation';
  toolbar();
  labels();
  labels();
  if (on) notify('Drag furniture or the rug, then tap Done');
}
canvas.addEventListener('pointerdown', (e) => {
  if (!editing) return;
  let [x, y] = pointer(e),
    k = locate(x, y);
  if (k) {
    canvas.setPointerCapture(e.pointerId);
    drag = { k, x, y, origin: pos(k) };
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || !editing) return;
  let [x, y] = pointer(e),
    { origin, k } = drag,
    dx = (x - drag.x) / 80,
    dy = (y - drag.y) / 36;
  const snap = (n) => Math.min(8.75, Math.max(1, Math.round(n * 4) / 4));
  (state.positions ??= {})[k] = [snap(origin[0] + dx + dy), snap(origin[1] - dx + dy)];
  buildRoom();
});
canvas.addEventListener('lostpointercapture', () => {
  if (drag) {
    drag = null;
    save();
  }
});
function decorated() {
  let shade =
    ['#fff4d8', '#f4b9cc', '#8fccad', '#df8651', '#e2efff', '#b93237', '#e4b452'][
      modes.indexOf(state.season)
    ] || cream;
  if (state.season && state.season !== 'Everyday') {
    for (let j = 0; j < 24; j++) {
      let p = project(0.14, j * 0.4, 3.87 - 0.26 * Math.abs(Math.sin(j * 0.42)));
      oval(...p, 5, 5, j % 2 ? shade : '#f9d778');
    }
    if (state.season === 'Holiday') {
      for (let i = 0; i < 3; i++) {
        let [x, y] = project(5.6, 9.52, 0.38 + i * 0.47);
        path(
          [
            [x - 40 + i * 7, y],
            [x, y - 52],
            [x + 40 - i * 7, y],
          ],
          i === 1 ? '#558763' : '#35634c',
        );
        oval(x - 5, y - 13, 5, 5, shade);
      }
    }
  }
  if (state.log.some((x) => x.kind === 'Movement')) {
    let [x, y] = project(9.3, 6.7);
    oval(x, y - 16, 8, 9, ink);
    oval(x, y - 16, 4, 5, oak);
    blob(x, y - 6, 12, 10, ink);
  }
}
function paper() {
  if (!state.paper) return;
  for (let i = 0; i < 33; i++) {
    let h = i * 0.3 + 0.1;
    if (state.paper === 1) {
      box(0.01, h, 0.2, 0.008, 0.073, 3.72, '#ffffff66', '#ffffff66', '#ffffff66');
      box(h, 0.01, 0.2, 0.073, 0.008, 3.72, '#ffffff66', '#ffffff66', '#ffffff66');
    } else
      for (let j = 0; j < 10; j++) {
        oval(...project(0.01, h, 0.44 + j * 0.34), 2, 2, '#ae6c553d');
        oval(...project(h, 0.01, 0.44 + j * 0.34), 2, 2, '#ae6c553d');
      }
  }
}
const spots = {
  Bath: [
    ['Mirror', mirror],
    ['Sleep', sleep],
    ['Skincare', mirror],
  ],
  Closet: [
    ['Wardrobe', closet],
    ['Mirror', () => customize()],
    ['Outfits', closet],
  ],
  Balcony: [
    ['Garden', habits],
    ['Journal', () => activity('Journal')],
    ['Weather', atmosphere],
  ],
  Library: [
    ['Books', library],
    ['Read', () => activity('Read')],
    ['Desk', focusClock],
  ],
  Village: [
    ['Café', restaurant],
    ['Gym', () => activity('Movement')],
    ['Park', pets],
    ['Shop', () => route(4)],
  ],
  Studio: [
    ['Vision board', board],
    ['Work', focusClock],
    ['Mood', habits],
  ],
};
function labels() {
  neighborhood();
  let p = spots[roomName] || [];
  $('#spots').innerHTML =
    html(p, ([s], i) => btn(s, `spots[roomName][${i}][1]()`)) +
    (editing ? btn('Reset positions', 'state.positions={};buildRoom();save()') : '');
}
function sideRoom(a, wall) {
  if (roomName === 'Beach') return coastline();
  const name = roomName,
    village = name === 'Village',
    garden = name === 'Balcony',
    bath = name === 'Bath';
  if (bath || village)
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 10; j++)
        flat(
          i,
          j,
          0.005,
          0.98,
          0.98,
          village ? (i === 5 || j === 5 ? '#e3c9a0' : '#a5c995') : (i + j) % 2 ? '#c6e0e4' : '#edf2e7',
        );
  if (village) {
    for (let [x, y, tone, label] of [
      [0.5, 5.9, '#bb604d', district()[0][0]],
      [5.9, 0.5, '#51799a', district()[1][0]],
      [0.55, 0.55, '#518770', district()[2][0]],
    ]) {
      box(x, y, 0, 3.1, 3, 2.28, cream);
      box(x - 0.1, y - 0.1, 2.28, 3.32, 3.22, 0.32, tone);
      box(x + 1, y + 3, 0.01, 1, 0.06, 1.7, ink);
      box(x + 3.1, y + 0.4, 0.64, 0.06, 2, 1.1, '#9dc9d6');
      for (let j = 0; j < 8; j++) box(x + j * 0.4, y + 3, 1.73, 0.4, 0.58, 0.16, j % 2 ? tone : cream);
      let [u, v] = project(x + 1.5, y + 1.5, 2.65);
      c.fillStyle = ink;
      c.font = 'bold 20px sans-serif';
      c.textAlign = 'center';
      c.fillText(label, u, v);
    }
    plant(6.1, 8.15, 0, 15);
    plant(9.3, 6.5, 0, 20);
    box(6.7, 8.8, 0, 1.8, 0.62, 0.53, oak);
  } else {
    let h = garden ? 1.1 : 3.94;
    box(-0.18, -0.18, 0, 0.18, 10.36, h, cream, wall);
    box(0, -0.18, 0, 10.18, 0.18, h, cream, wall, color(wall, -15));
    if (!garden) {
      paper();
      windowPane(6.1, 2.8);
      art(6.6, 2.85, 70, 70, 1);
    }
    flat(2, 3, 0.03, 5, 5, cream);
    flat(2.14, 3.14, 0.04, 4.72, 4.72, color(a, 40));
    if (garden) {
      for (let i = 0; i < 10; i++) {
        box(9.84, i, 0, 0.14, 0.1, 1.2, wood);
        box(i, 9.83, 0, 0.1, 0.14, 1.2, wood);
      }
      box(9.8, 0, 1.2, 0.23, 10, 0.12, oak);
      box(0, 9.8, 1.2, 10, 0.23, 0.12, oak);
      let growth = Math.min(
        14,
        state.log.filter((x) => ['Habit', 'Garden', 'Routine'].includes(x.kind)).length,
      );
      for (let i = 0; i < 5; i++)
        plant(1, 1.1 + i * 1.74, 0, 10 + growth + (i % 2) * 4, i % 2 ? cream : wood);
      round(7, 2.3, 0, 14, 1, wood);
      round(7, 2.3, 1, 68, 0.14, oak);
      book(7, 2.3, 1.14, a);
      plant(8.3, 7.8, 0, 24);
    } else if (bath) {
      box(0.6, 1, 0, 2, 3.7, 1.25, cream);
      flat(0.79, 1.2, 1.26, 1.6, 3.3, '#a0d8dc');
      for (let i = 0; i < 11; i++)
        oval(...project(1 + Math.sin(i) * 0.25, 1.5 + i * 0.18, 1.32), 7, 5, '#fffffff0');
      box(5.1, 0.38, 0, 3.3, 1.7, 1.26, '#87b9b1');
      box(5, 0.3, 1.26, 3.5, 1.9, 0.13, cream);
      round(6.65, 1.2, 1.39, 32, 0.15, '#dcedf3');
      box(5.46, 0.18, 1.81, 2.5, 0.12, 1.75, oak);
      box(5.55, 0.31, 1.9, 2.3, 0.04, 1.57, '#c0dfef');
    } else {
      for (let j = 0; j < 3; j++) {
        let x = 1 + j * 1.5;
        box(x, 0.1, 0, 1.44, 0.85, 3.45, oak);
        box(x + 0.08, 0.96, 0.18, 1.28, 0.04, 3.12, '#855634');
        if (name === 'Closet') {
          for (let i = 0; i < 4; i++) {
            let col = [a, '#ad504f', cream, '#6da99b'][i];
            box(x + 0.13 + i * 0.29, 1.03, 1.07, 0.22, 0.39, 1.69, col);
            box(x + 0.13 + i * 0.29, 1.01, 2.73, 0.22, 0.18, 0.23, wood);
          }
        } else
          for (let k = 0; k < 4; k++) {
            box(x, 1, 0.2 + k * 0.78, 1.45, 0.36, 0.08, oak);
            for (let i = 0; i < 7; i++)
              book(
                x + 0.11 + i * 0.18,
                1.08,
                0.29 + k * 0.78,
                [cream, a, '#994d40', '#6f8952'][(i + j + k) % 4],
                0.4 + 0.08 * (i % 3),
              );
          }
      }
      box(0.44, 5.84, 0, 2.45, 2.39, 0.74, a);
      box(0.34, 5.84, 0.74, 0.63, 2.39, 1.02, a);
      box(0.99, 5.89, 0.74, 1.89, 2.3, 0.2, color(a, 38));
      lamp(1.1, 5.2, 0);
      if (name === 'Studio') {
        box(0.1, 0.66, 0.76, 0.15, 4.32, 2.6, oak);
        for (let j = 0; j < 8; j++)
          box(
            0.26,
            1 + (j % 4),
            0.98 + Math.floor(j / 4) * 1.09,
            0.03,
            0.77,
            0.81,
            j % 2 ? '#ffc891' : cream,
          );
      }
      if (name === 'Closet') {
        box(6, 0.36, 0, 2, 0.24, 3.51, oak);
        box(6.1, 0.61, 0.12, 1.8, 0.03, 3.25, '#c2dae4');
      } else {
        legs(6.2, 1.8, 0, 2.7, 1.3, 1, wood);
        box(6.1, 1.7, 1, 3, 1.6, 0.17, oak);
        lamp(8.5, 2, 1.17);
        box(6.9, 2.3, 1.19, 1, 0.66, 0.07, cream);
      }
    }
    plant(8.99, 5.3, 0, 18, cream);
    plant(2, 9.4, 0, 14);
  }
  if (evening) {
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = '#28326a43';
    c.fillRect(0, 0, 900, 600);
    c.globalCompositeOperation = 'source-over';
  }
  c = g;
}
function effects(t) {
  if (sky?.rain || state.season === 'Snowfall')
    for (let i = 0; i < 72; i++) {
      let x = (i * 143.73) % 900,
        y = (i * 137 + t * (sky?.rain ? 210 : 34)) % 600;
      if (x > 140 && x < 760 && y > 90 && y < 485) continue;
      if (sky?.rain) line([x, y], [x - 3, y + 15], '#6083ae80', 2);
      else oval(x, y, 3, 3, '#fff');
    }
  if (roomName === 'Home') {
    let [x, y] = project(...pos('Table').slice(0, 2), 0.73);
    if (state.fire) {
      c.fillStyle = '#33313a';
      c.fillRect(x - 35, y - 48, 70, 48);
      for (let i = 0; i < 6; i++)
        oval(x - 21 + i * 8, y - 14, 6, 12 + Math.sin(t * 6 + i) * 7, i % 2 ? '#ffb94c' : '#ef6238');
    } else {
      round(...pos('Table').slice(0, 2), 0.72, 5, 0.24, cream);
      oval(x, y - 15, 3, 5 + Math.sin(t * 5), '#ffae47');
      glow(x, y - 15, 21, '#ffc36a');
    }
  }
}

const sources = [
  ['Book Nook', 'https://toolbox-nine-eta.vercel.app/reader/', 'books', 'title, author, cover'],
  [
    'Body Compass',
    'https://body-compass-nikkimasanis-projects.vercel.app',
    'workouts',
    'name, minutes, date',
  ],
  ['Bloom', 'https://toolbox-nine-eta.vercel.app/bloom/', 'habits', 'name, done'],
  ['Daybook', 'https://daybook-five-amber.vercel.app', 'plans', 'title, date, time'],
  ['Inner Loop Eats', 'https://downtown-eats-nine.vercel.app', 'visits', 'restaurant, date'],
  ['WTM', 'https://wtm-whats-the-move-cloudflare.pages.dev', 'events', 'title, date, time'],
  ['Pocketbook', 'https://pocketbook-seven.vercel.app', 'goals', 'name, saved, target'],
  ['Focus Nook', 'https://focus-nook.nikkimasani.workers.dev', 'sessions', 'title, minutes, date'],
  ['Recapp', 'https://meeting-notes-eta-ecru.vercel.app', 'meetings', 'title, date, time'],
];
if (location.protocol === 'https:') {
  for (let [i, p] of [
    [0, 'reader'],
    [2, 'bloom'],
    [3, 'daybook'],
    [8, 'recapp'],
  ])
    sources[i][1] = '/' + p + '/';
  if (location.hostname.endsWith('.pages.dev')) {
    sources[1][1] = 'https://body-compass-cloudflare.nikkimasani.workers.dev';
    sources[4][1] = 'https://nikkimasani-downtown-eats-cloudflare.pages.dev';
    sources[6][1] = 'https://pocketbook-cloudflare.nikkimasani.workers.dev';
  }
}
const appLink = (i) =>
  `<a class=launch target="_blank" rel="noopener noreferrer" href="${sources[i][1]}">Open ${sources[i][0]} ↗</a>`;
async function bookExport(direct = false) {
  let open = indexedDB.open('ReadVaultDB');
  open.onupgradeneeded = () => open.transaction.abort();
  open.onerror = () => alert('No Book Nook library here. Open your usual Book Nook address first.');
  open.onsuccess = () => {
    const db = open.result,
      books = [];
    let q = db.transaction('books').objectStore('books').openCursor();
    q.onsuccess = () => {
      let cur = q.result;
      if (cur) {
        let b = cur.value;
        books.push({ title: b.title, author: b.author, cover: typeof b.cover === 'string' ? b.cover : '' });
        cur.continue();
        return;
      }
      db.close();
      if (direct) return loadRecords(0, { text: async () => JSON.stringify({ books }) });
      let a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ books })], { type: 'application/json' }));
      a.download = 'Little-Hours-books.json';
      a.click();
    };
  };
}
function connectApps(i) {
  if (i == null)
    return pop(
      'Connections',
      `<p>Open an app or import selected records. Transfers are one-way. No background access.</p><div class=quick>${html(sources, ([n], j) => btn(n, 'connectApps(' + j + ')'))}</div>`,
    );
  let [name, url, k, fields] = sources[i];
  pop(
    name,
    `<div class=stack>${appLink(i)}<p>Import JSON containing a list or a “${k}” array. Fields: ${fields}. Use YYYY-MM-DD and 24-hour times. Choose only records you want saved to Little Hours.</p>${i === 0 ? `<button onclick="bookExport(true)">Import from Book Nook on this device</button><details><summary>Export covers from Book Nook</summary><p>On your computer, drag the link below to your bookmarks bar. Open Book Nook where your library is stored and click the bookmark. It downloads titles, authors and cover images only. Choose that file here.</p><a id=exporter>Export shelf</a></details>` : ''}<input type=file accept=".json" onchange="loadRecords(${i},this.files[0])"><small id=progress></small></div>`,
  );
  if (!i) $('#exporter').href = 'javascript:(' + bookExport.toString() + ')()';
}
function safeImage(s) {
  return typeof s === 'string' && /^(data:image\/(png|jpeg|webp|jpg);base64,|https:\/\/)/i.test(s) ? s : '';
}
async function thumb(s) {
  if (!safeImage(s)) return '';
  if (s.startsWith('https:')) return s;
  try {
    let im = new Image();
    im.src = s;
    await im.decode();
    let cv = document.createElement('canvas');
    cv.width = 76;
    cv.height = 110;
    cv.getContext('2d').drawImage(im, 0, 0, 76, 110);
    return cv.toDataURL('image/jpeg', 0.68);
  } catch {
    return '';
  }
}
async function loadRecords(i, file) {
  if (!file) return;
  let el = $('#progress'),
    before = JSON.stringify(state),
    data = JSON.parse(before),
    count = 0;
  try {
    const raw = JSON.parse(await file.text()),
      rows = Array.isArray(raw) ? raw : raw[sources[i][2]];
    if (!Array.isArray(rows) || !rows.length) throw Error();
    for (let row of rows) {
      if (!el?.isConnected) return;
      let x = typeof row === 'string' ? { title: row } : row || {},
        title = String(x.title || x.name || x.restaurant || x.exercise || '')
          .trim()
          .slice(0, 160),
        d = String(x.day || x.date || x.start || today()).slice(0, 10),
        time = String(x.time || x.start?.slice?.(11, 16) || '').slice(0, 5);
      if (!title || key(date(d)) !== d || !/^\d{4}-\d\d-\d\d$/.test(d)) continue;
      if (!/^\d\d:\d\d$/.test(time)) time = '';
      if (i === 0) {
        let author = String(x.author || '').slice(0, 120),
          a = (data.books ??= []),
          book = a.find((b) => b.title === title && b.author === author);
        let cover = await thumb(x.cover || x.coverUrl || x.image);
        if (book) {
          if (!cover || cover === book.cover) continue;
          book.cover = cover;
        } else a.push({ title, author, cover });
      } else if ([3, 5, 8].includes(i)) {
        if (
          !(x.date || x.day || x.start) ||
          data.plans.some((p) => p.title === title && p.day === d && p.time === time)
        )
          continue;
        data.plans.push({ id: id(), title, day: d, time, note: sources[i][0], done: !!x.done });
      } else if (i === 6) {
        if (data.goals.some((g) => g.name === title) || !(+x.target > 0)) continue;
        data.goals.push({
          id: id(),
          area: 'Money',
          name: title,
          steps: [{ title: String(+x.saved || 0) + ' of ' + Number(x.target), done: +x.saved >= +x.target }],
        });
      } else {
        let kind = { 1: 'Movement', 2: 'Habit', 4: 'Taste', 7: 'Focus' }[i];
        if (i === 2 && !(data.habitNames ??= []).includes(title)) data.habitNames.push(title);
        if (i === 2 && !x.done) {
          count++;
          continue;
        }
        if (data.log.some((l) => l.kind === kind && l.day === d && l.label === title && l.time === time))
          continue;
        data.log.unshift({
          id: id(),
          day: d,
          time,
          label: title,
          kind,
          n: Math.max(1, Math.min(1440, Math.floor(+x.minutes || 1))),
          coins: 0,
          note: sources[i][0],
        });
      }
      count++;
      el.textContent = 'Preparing ' + count;
    }
    if (!count) {
      el.textContent = 'No new matching records found.';
      return;
    }
    if (JSON.stringify(data).length > 4600000) {
      el.textContent = 'Too large. Use a smaller selection or remove covers.';
      return;
    }
    if (JSON.stringify(state) !== before) throw Error();
    if (!confirm('Import ' + count + ' records to Little Hours?')) return;
    state = data;
    buildRoom();
    commit(count + ' imported', before);
    if (i === 0) library();
    if (i === 1) act('Movement');
  } catch {
    el.textContent = 'Check the file format and try again. No import saved.';
  }
}
function library() {
  pop(
    'Bookshelf',
    `<div class=stack><div class=wrap>${btn('Book Nook', 'connectApps(0)')}${btn('Log reading', "activity('Read')")}</div><form class=row onsubmit="event.preventDefault();(state.books??=[]).unshift({title:this.book.value});save();library()"><input name=book required maxlength=150 placeholder="Book title"><button>Add</button></form><div class=shelf>${html(state.books || [], (x, i) => `<button onclick="finishBook(${i})">${safeImage(x.cover) ? `<img loading=lazy referrerpolicy=no-referrer src="${esc(x.cover)}" alt="" onerror="this.hidden=true">` : ''}${x.done ? '✓ ' : ''}${esc(x.title)}<small>${esc(x.author)}</small></button>`)}</div></div>`,
  );
}
function finishBook(i) {
  let b = state.books[i];
  if (b.done) return activity('Read');
  if (confirm('Finish ' + b.title + ' and earn 50 coins?')) {
    b.done = true;
    record('Book', b.title, '', 50);
    act('Read');
  }
}
function desktop() {
  pop(
    'Windows companion',
    `<p>Download a Windows PowerShell script with your current avatar. Run it with Windows PowerShell on your PC. It opens a transparent walking character. Double-click to open Little Hours, right-click to quit. No setup or startup changes.</p>${btn('Download Little Hours.ps1', 'downloadPet()', 'primary')}`,
  );
}
async function downloadPet() {
  let script = await (await fetch('./companion.txt')).text();
  if (!script.startsWith('Add-Type')) return alert('Could not load the companion.');
  let prev = c,
    old = pose,
    frames = [];
  try {
    pose = '';
    for (let j = 0; j < 12; j++) {
      let cv = document.createElement('canvas');
      cv.width = 100;
      cv.height = 148;
      c = cv.getContext('2d');
      let [x, y] = project(...here);
      c.translate(50 - x, 134 - y);
      avatar((j * Math.PI) / 78, true);
      frames.push(cv.toDataURL().split(',')[1]);
    }
  } finally {
    c = prev;
    pose = old;
  }
  let a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([script.replace('FRAMES', frames.join(','))], { type: 'application/octet-stream' }),
  );
  a.download = 'Little Hours.ps1';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function initLife() {
  updateLight();
  buildRoom();
  render();
  forecast();
  setInterval(tick, 1000);
  setInterval(refreshLight, 60000);
  setInterval(forecast, 1800000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick();
  });
  if (location.protocol === 'https:' && 'serviceWorker' in navigator)
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
}
