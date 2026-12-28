let itinerary = [],
  runningStep = false,
  street = 0,
  dogAt = [7.4, 7.4],
  dogPath = [],
  dogTime = 0,
  dogNext = 0,
  door = 0,
  curtain = 0;
let bar,
  detailsOpen = false,
  zoom = 1,
  shift = [0, 0],
  touches = new Map(),
  pinch,
  pan,
  relaxing = false;
const privateHome = 'https://little-hours.nikkimasani.chatgpt.site/';
const cloudEdition = typeof sync === 'function';
function startWorld() {
  if (!cloudEdition) {
    try {
      if (
        localStorage.getItem('lh-prefer-cloud') === '1' &&
        navigator.onLine &&
        location.protocol === 'https:' &&
        window === window.top &&
        !location.search.includes('local')
      ) {
        location.replace(privateHome);
        return;
      }
    } catch {}
  }
  Object.assign(moves, {
    Care: 'Skincare',
    Shower: 'A warm shower',
    Clean: 'Vacuuming',
    Chop: 'Prepping dinner',
    Stretch: 'Stretching',
    Yawn: 'Sleepy…',
    Watch: 'Movie time',
    Wake: 'Good morning!',
    Fridge: 'Choosing ingredients',
    Tea: 'Tea with a friend',
  });
  bar = document.createElement('div');
  bar.id = 'modeBar';
  hero.before(bar);
  const plus = document.createElement('button');
  plus.id = 'moreLife';
  plus.textContent = '•••';
  plus.setAttribute('aria-label', 'More in Little Hours');
  plus.onclick = lifeMenu;
  hero.append(plus);
  modesBar();
  checkpoint();
  spots.Bath = [
    ['Shower', () => doStep('Shower')],
    ['Vanity', () => doStep('Care')],
    ['Log skincare', mirror],
  ];
  spots.Beach = [
    ['Collect a shell', shellGift],
    ['Watch the waves', () => quietView()],
    ['Home', () => visit('Home')],
  ];
  labels();
}
function modesBar() {
  if (!bar) return;
  bar.hidden = page !== 0;
  panel.hidden = !page && !detailsOpen;
  bar.innerHTML =
    btn('Live', 'arrange(false)', editing ? '' : 'active') +
    btn('Build', 'buildMenu()', editing ? 'active' : '') +
    btn('Planner', 'route(1)') +
    btn(
      detailsOpen ? 'Hide today' : 'Today',
      "detailsOpen=!detailsOpen;modesBar();if(detailsOpen)panel.scrollIntoView({block:'start'})",
    );
}
function lifeMenu() {
  if (relaxing) return quietView();
  pop(
    'Little Hours',
    '<div class=quick>' +
      [
        ['Routines', 'routines()'],
        ['Explore rooms', 'tour()'],
        ['Neighborhood', 'town()'],
        ['Build & decorate', 'buildMenu()'],
        ['Pet care', 'pets()'],
        ['Mail & milestones', 'mailbox()'],
        ['Sound & weather', 'ambience()'],
        ['Relax', 'quietView()'],
        ['Take photo', 'snapHome()'],
        ['Scrapbook', 'album()'],
        ['Saves & sync', 'savesMenu()'],
        ['Settings', 'settings()'],
      ]
        .map(([s, a]) => btn(s, a))
        .join('') +
      '</div><p>Drag her to walk. Pinch to zoom, then drag the room to pan. Double-click to reset.</p>',
  );
}
function quietView() {
  dlg.close();
  relaxing = !relaxing;
  if (hero.classList.contains('expanded') !== relaxing) expandRoom();
  hero.classList.toggle('quietMode', relaxing);
  $('#moreLife').textContent = relaxing ? 'Exit' : '•••';
}
addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Escape' && relaxing) {
      e.stopImmediatePropagation();
      quietView();
    }
  },
  true,
);
function resetView() {
  zoom = 1;
  shift = [0, 0];
  pinch = pan = null;
  touches.clear();
  canvas.style.transform = 'translate(-50%,-50%)';
}
function transformRoom() {
  let r = hero.getBoundingClientRect();
  shift = shift.map(
    (v, i) =>
      Math.max(-1, Math.min(1, v / ((i ? r.height : r.width) * 0.5 * (zoom - 1) || 1))) *
      (i ? r.height : r.width) *
      0.5 *
      (zoom - 1),
  );
  canvas.style.transform =
    'translate(-50%,-50%) translate(' + shift[0] + 'px,' + shift[1] + 'px) scale(' + zoom + ')';
}
const gap = () => {
  let [a, b] = touches.values();
  return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
};
canvas.addEventListener(
  'pointerdown',
  (e) => {
    if (editing) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.setPointerCapture(e.pointerId);
    let [x, y] = pointer(e),
      [a, b] = project(...here);
    if (touches.size === 2) {
      pinch = zoom / gap();
      pan = null;
    } else if (zoom > 1 && (Math.abs(x - a) > 42 || b - y < 0 || b - y > 130))
      pan = [e.clientX - shift[0], e.clientY - shift[1]];
    if (pinch) {
      grabbing = null;
      e.stopImmediatePropagation();
    }
  },
  true,
);
canvas.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && touches.size === 2) zoom = Math.max(1, Math.min(3, pinch * gap()));
  else if (pan) {
    let next = [e.clientX - pan[0], e.clientY - pan[1]];
    if (grabbing && Math.hypot(next[0] - shift[0], next[1] - shift[1]) < 6) return;
    grabbing = null;
    shift = next;
  } else return;
  transformRoom();
});
for (let ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  canvas.addEventListener(
    ev,
    (e) => {
      touches.delete(e.pointerId);
      if (!touches.size) pinch = pan = null;
    },
    true,
  );
canvas.addEventListener('dblclick', () => viewRoom('Wide'));
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!e.ctrlKey || editing) return;
    e.preventDefault();
    zoom = Math.max(1, Math.min(3, zoom - e.deltaY * 0.004));
    transformRoom();
  },
  { passive: false },
);
const routineList = {
  Wake: ['Home', [1, 5.85]],
  Stretch: ['Home', [6, 6]],
  Shower: ['Bath', [2.9, 3]],
  Care: ['Bath', [6.6, 2.5]],
  Water: ['Home'],
  Focus: ['Home'],
  Movement: ['Home'],
  Clean: ['Home', [5.5, 7.5]],
  Fridge: ['Home', [9, 2.2]],
  Chop: ['Home', [7, 2.1]],
  Food: ['Home'],
  Read: ['Home'],
  Watch: ['Home', [2.6, 7.8]],
  Yawn: ['Home', [4.4, 4]],
  Rest: ['Home'],
};
const cycles = [
  ['Wake', 'Stretch', 'Shower', 'Care', 'Water'],
  ['Focus', 'Movement', 'Clean', 'Read'],
  ['Fridge', 'Chop', 'Food', 'Watch', 'Yawn', 'Rest'],
];
function dayCycle() {
  let h = new Date().getHours();
  return h < 6 || h >= 22
    ? ['Yawn', 'Rest', 'Rest']
    : h < 11
      ? ['Wake', 'Stretch', 'Water', 'Food', 'Pet']
      : h < 17
        ? ['Focus', 'Water', 'Movement', 'Clean', 'Pet']
        : cycles[2];
}
function routines() {
  pop(
    'Routines',
    '<p>' +
      (itinerary.join(' → ') || 'Pick a routine or add steps in order.') +
      '</p><div class=wrap>' +
      ['Morning', 'Daytime', 'Evening']
        .map((s, i) => btn(s, 'itinerary=cycles[' + i + '].slice();beginSteps()'))
        .join('') +
      '</div><label>Add a step</label><div class=wrap>' +
      Object.keys(routineList)
        .map((k) => btn(k, "if(itinerary.length<16)itinerary.push('" + k + "');routines()"))
        .join('') +
      '</div><br><div class=wrap>' +
      btn('Start queue', 'beginSteps()', 'primary') +
      btn('Clear', 'itinerary=[];routines()') +
      '</div><p>Tap the floor to interrupt. Animated activities never mark your real tasks complete.</p>',
  );
}
function beginSteps() {
  if (!itinerary.length) return;
  dlg.close();
  runStep();
}
function runStep() {
  doStep(itinerary.shift());
}
function doStep(k) {
  let [r, p] = routineList[k];
  runningStep = true;
  try {
    if (roomName !== r || editing) visit(r);
    dlg.close();
    act(k, p, false, k === 'Care' ? 'Log skincare' : '', k === 'Care' ? mirror : null);
  } finally {
    runningStep = false;
  }
}
const streets = [
  [
    ['Bakery', 'Food', restaurant],
    ['Pilates', 'Movement', () => activity('Movement')],
    ['Market', 'Pack', kitchen],
    ['Dog park', 'Pet', pets],
  ],
  [
    ['Bookshop', 'Read', library],
    ['Boutique', 'People', closet],
    ['Cinema', 'Watch', tv],
    ['Meet Jo', 'Tea', friend],
  ],
  [
    ['Coffee', 'Water', restaurant],
    ['Gym', 'Movement', () => activity('Movement')],
    ['Library', 'Read', () => visit('Library')],
    ['Beach bus', 'Pack', () => visit('Beach')],
  ],
];
const district = () => streets[street];
function neighborhood() {
  spots.Village = district().map(([s], i) => [s, () => stroll(i)]);
  spots.Village.push(['Map', town]);
}
function town() {
  pop(
    'Neighborhood',
    streets
      .map(
        (a, j) =>
          '<label>' +
          ['Market Square', 'Arts District', 'Harbor Lane'][j] +
          '</label><div class=quick>' +
          a.map(([s], i) => btn(s, 'street=' + j + ';stroll(' + i + ')')).join('') +
          '</div>',
      )
      .join(''),
  );
}
function stroll(i) {
  if (roomName !== 'Village') visit('Village');
  else {
    dlg.close();
    buildRoom();
    render();
  }
  let [name, k, fn] = district()[i];
  act(
    k,
    [
      [2, 9.35],
      [7.5, 4.2],
      [2, 4.2],
      [7.7, 7.8],
    ][i],
    false,
    name,
    fn,
  );
}
function friend() {
  let n = state.log.filter((x) => x.label === 'Tea with Jo').length;
  pop(
    'Jo · ' + (n < 3 ? 'Neighbor' : 'Friend'),
    '<p>' +
      [
        'I brought cinnamon rolls. Want to share?',
        'I found a new bookshop. Come with me?',
        'Shall we walk the dogs by the water?',
      ][n % 3] +
      '</p>' +
      btn(
        'Have tea together',
        "record('People','Tea with Jo','',logs().some(x=>x.label==='Tea with Jo')?0:3)",
      ) +
      btn('Visit the bookshop', 'street=1;stroll(0)'),
  );
}
function petOptions() {
  return (
    '<p>Bond · ' +
    Math.min(100, state.log.filter((x) => x.kind === 'Pet').length * 5) +
    '%</p>' +
    Object.entries({
      breed: ['Shih Tzu', 'Spitz', 'Spaniel'],
      collar: ['Coral', 'Ocean', 'Mint'],
      temper: ['Curious', 'Loyal', 'Sleepy'],
      toy: ['Ball', 'Frisbee', 'Bone'],
    })
      .map(
        ([k, a]) =>
          '<label>' +
          { breed: 'Breed', collar: 'Collar', temper: 'Personality', toy: 'Toy' }[k] +
          '</label><div class=wrap>' +
          a
            .map((s, i) =>
              btn(s, 'state.' + k + '=' + i + ';save();pets()', (state[k] || 0) === i ? 'active' : ''),
            )
            .join('') +
          '</div>',
      )
      .join('')
  );
}
function dogNap() {
  return (
    !walk && performance.now() > petting && (pose === 'Rest' || state.temper === 2) && dogPath.length === 0
  );
}
function walkDog(t) {
  let dt = Math.min(0.09, t - dogTime);
  dogTime = t;
  if (t >= dogNext || (walk?.kind === 'Pet' && dogNext > t + 0.6)) {
    dogNext = t + (walk?.kind === 'Pet' || state.temper === 1 ? 0.55 : 2);
    let follow = state.temper === 1 || pose === 'Pet' || walk?.kind === 'Pet';
    let goal =
      pose === 'Rest'
        ? [here[0] + 1.4, here[1] + 0.6]
        : follow
          ? [here[0] + 0.85, here[1] + 0.65]
          : state.temper === 2 || slowMotion.matches
            ? [7.4, 7.4]
            : [
                [7, 7],
                [5, 6],
                [4.6, 4.2],
                [6.6, 6],
              ][Math.floor(t / 5) % 4];
    dogPath = routeSteps(dogAt, goal);
  }
  if (dogPath.length) {
    let d = dogPath[0].map((v, i) => v - dogAt[i]),
      len = Math.hypot(...d);
    if (len < dt * 3 + 0.001) dogAt = dogPath.shift();
    else dogAt = dogAt.map((x, i) => x + (d[i] * dt * 3) / len);
  }
}
function buildMenu() {
  pop(
    'Build',
    '<div class=quick>' +
      btn('Arrange furniture', 'arrange(true);modesBar()') +
      btn('Room shop', 'route(4)') +
      btn('Renovate', 'ambience()') +
      btn(
        'Cutaway walls',
        "state.layout=state.layout==='open'?'divided':'open';buildRoom();commit('Walls updated')",
      ) +
      '</div><label>Homes · each remembers your furniture</label><div class=stack>' +
      ['City apartment', 'Sea glass cottage', 'Rosewood loft']
        .map((s, i) =>
          btn(
            s + (level() <= i ? ' · Level ' + (i + 1) : ''),
            'moveHome(' + i + ')',
            (state.house || 0) === i ? 'active' : '',
          ),
        )
        .join('') +
      '</div>',
  );
}
function moveHome(i) {
  if (level() <= i) return rewards();
  let prev = JSON.stringify(state);
  (state.homes ??= {})[state.house || 0] = {
    positions: state.positions || {},
    accent: state.accent,
    wall: state.wall,
    floor: state.floor,
    layout: state.layout,
  };
  let preset = [
    {},
    { Yoga: [7.4, 7.8], Table: [3.7, 6.8], Sofa: [1.2, 7.4] },
    { Desk: [3.6, 1.15], Table: [4.1, 8.4], Yoga: [7, 6] },
  ][i];
  Object.assign(
    state,
    state.homes[i] || {
      positions: preset,
      accent: ['#577aa6', '#428a87', '#a05961'][i],
      wall: ['#fff0d7', '#e5f2dc', '#f6d9cb'][i],
      floor: [0, 2, 1][i],
      layout: i === 2 ? 'open' : 'divided',
    },
  );
  state.house = i;
  visit('Home');
  commit('Moved in', prev);
}
const seasonStamp = () => today().slice(0, 4) + '-' + Math.floor(new Date().getMonth() / 3);
function mailbox() {
  let xp = state.log.length + state.plans.filter((p) => p.done).length;
  pop(
    'Mail & milestones',
    '<p>Level ' +
      level() +
      ' · ' +
      xp +
      ' XP · ' +
      state.owned.length +
      ' of ' +
      shop.length +
      ' shop pieces. Finish a plan to earn 5 coins and 1 XP.</p><div class=stack>' +
      (state.letter === today()
        ? 'Mail collected today'
        : btn(
            'Open today’s letter · +3 coins',
            "state.letter=today();state.coins+=3;commit('A little gift · +3 coins')",
          )) +
      '<label>' +
      ['Winter lanterns', 'Spring garden', 'Summer skies', 'Autumn harvest'][
        Math.floor(new Date().getMonth() / 3)
      ] +
      '</label>' +
      (state.festival === seasonStamp()
        ? 'Seasonal star earned'
        : logs().length >= 3
          ? btn(
              'Collect star & 10 coins',
              "state.festival=seasonStamp();state.coins+=10;commit('A new star at home')",
            )
          : 'Log three activities today to earn a star and 10 coins.') +
      '<label>Vacation fund · ' +
      (Number(state.fund) || 0) +
      ' / 15</label>' +
      btn(
        'Set aside 5 coins',
        'if(state.coins>=5){state.coins-=5;state.fund=(Number(state.fund)||0)+5;save();mailbox()}else notifyFunds()',
      ) +
      btn('Beach getaway', 'bookBeach()') +
      '<p>Shell collection · ' +
      (Number(state.shells) || 0) +
      '</p></div>',
  );
}
function notifyFunds() {
  dlg.insertAdjacentHTML('beforeend', '<p>Complete a plan to earn 5 coins first.</p>');
}
function bookBeach() {
  if (state.pass !== today()) {
    if (!(state.fund >= 15))
      return dlg.insertAdjacentHTML('beforeend', '<p>Save 15 coins for a day pass.</p>');
    state.fund -= 15;
    state.pass = today();
    save();
  }
  visit('Beach');
}
function shellGift() {
  if (state.shellDay === today()) return notify('One shell each day');
  state.shellDay = today();
  state.shells = (Number(state.shells) || 0) + 1;
  record('Travel', 'Seashell', 'Beach', 0);
}
function worldTap(x, y) {
  let near = (a, b, z, w, h) => {
    let [u, v] = project(a, b, z);
    return Math.abs(x - u) < w && Math.abs(y - v) < h;
  };
  if (roomName === 'Village') {
    let i = [
      [2, 7.4],
      [7.4, 2],
      [2, 2],
      [7.7, 7.8],
    ].findIndex(([a, b], j) => near(a, b, j === 3 ? 0.55 : 1.5, 108, 83));
    if (i >= 0) {
      stroll(i);
      return true;
    }
  }
  if (roomName === 'Beach' && near(7, 7, 0, 40, 30)) {
    shellGift();
    return true;
  }
  if (roomName !== 'Home') return false;
  let [a, b] = pos('Kitchen');
  if (near(a + 1.13, b + 0.25, 2, 35, 71) || near(a, b, 3, 64, 24)) {
    act('Fridge', [a + 0.55, b + 1.55], false, 'Groceries', kitchen);
    return true;
  }
  if (near(0.1, 7.2, 2.6, 45, 35)) {
    doStep('Watch');
    selectedTool = tv;
    selectedLabel = 'Television';
    return true;
  }
  if (near(5, 5, 6.1, 50, 18)) {
    state.fan = !state.fan;
    save();
    return true;
  }
  if (state.layout !== 'open' && near(7, 3.7, 1, 37, 42)) {
    doStep('Food');
    return true;
  }
  return false;
}
function coastline() {
  flat(0, 0, 0.01, 10, 10, '#f6d6a1');
  for (let i = 0; i < 6; i++)
    flat(0, i * 0.69, 0.03, 10, 0.7, ['#457fa4', '#5098ae', '#5cb5bf', '#74c7c7', '#a1ded3', '#fff7d9'][i]);
  for (let i = 0; i < 5; i++) flat(2 + i * 0.28, 6, 0.05, 0.28, 2.6, i % 2 ? cream : '#dd785a');
  round(2, 6, 0, 4, 2.7, wood);
  let top = project(2, 6, 3.2),
    [u, v] = project(2, 6, 2.5);
  for (let i = 0; i < 12; i++) {
    let pt = (j) => [u + Math.cos((j * Math.PI) / 6) * 84, v + Math.sin((j * Math.PI) / 6) * 32];
    path([top, pt(i), pt(i + 1)], i % 2 ? cream : '#cb594f');
  }
  plant(9, 7, 0, 27);
  plant(0.8, 8, 0, 21);
  c = g;
}
function screenAt(x, y, t, w) {
  c.save();
  c.translate(x, y);
  c.transform(1, -0.42, 0, 1, 0, 0);
  c.scale(w / 90, w / 90);
  c.fillStyle = ink;
  c.fillRect(-47, -30, 94, 60);
  c.fillStyle = '#72acca';
  c.fillRect(-43, -26, 86, 52);
  oval(20, -13, 8, 8, '#ffe9aa');
  oval(-10, 17, 32, 9, leaf);
  oval(22, 19, 21, 6, '#8dc489');
  let x1 = 30 * Math.sin(t);
  oval(x1, 6 + Math.sin(t * 6) * 4, 9, 5, cream);
  oval(x1 + 5, -2 + Math.sin(t * 6) * 4, 3, 7, cream);
  c.restore();
}
function worldBehind(t) {
  walkDog(t);
  stepSounds(t);
  if (roomName === 'Home') {
    let open = pose === 'Fridge' || pose === 'Chop';
    offset('Kitchen');
    box(8.83, 0.05, 0, 1.12, 1.55, 3.2, '#e3efe8');
    if (open) {
      box(8.89, 1.62, 0.17, 1, 0.04, 2.89, '#779599');
      for (let i = 0; i < 3; i++) {
        box(8.9, 1.65, 0.46 + i * 0.82, 0.98, 0.23, 0.06, cream);
        for (let j = 0; j < 3; j++)
          round(
            9.05 + j * 0.3,
            1.8,
            0.52 + i * 0.82,
            5,
            0.22 + (i === 2 ? 0.24 : 0),
            ['#c14d44', '#80ab50', '#ffbc57', cream][(i + j) % 4],
          );
      }
      box(9.89, 1.62, 0, 0.14, 1.08, 3.2, cream);
      box(7.49, 0.64, 2.56, 1, 0.08, 0.87, wood);
      for (let i = 0; i < 3; i++) round(7.66 + i * 0.29, 0.83, 2.62, 5, 0.37, cream);
      box(7.5, 0.7, 2.52, 0.09, 0.89, 0.96, cream);
    } else {
      box(8.83, 1.62, 0, 1.12, 0.11, 3.2, '#faf6e5');
      box(8.96, 1.74, 1.3, 0.08, 0.09, 0.78, ink);
      box(8.84, 1.75, 2.22, 1.1, 0.02, 0.03, ink);
    }
    c.restore();
    if (state.layout !== 'open') {
      let near = Math.hypot(here[0] - 7, here[1] - 3.7) < 1.65 || (here[0] > 6 && here[1] < 4);
      door += (Number(near) - door) * 0.18;
      let h = near ? 0.47 : 1.35;
      box(6, 2.32, 0, 0.2, 1.42, h, state.wall || cream);
      box(6, 3.57, 0, 1, 0.2, h, state.wall || cream);
      box(7 + door, 3.6, 0, 1, 0.12, 1.55, '#a5c6ba');
      box(7.1 + door, 3.74, 0.65, 0.09, 0.08, 0.24, wood);
    }
    curtain = pose === 'Wake' ? Math.max(0, (poseUntil - performance.now()) / 1000 - (walk ? 0 : 9)) / 3 : 0;
    for (let i of [0, 1]) {
      let w = 0.24 + Math.min(1, curtain) * 1.15;
      box(0.05, i ? 4 - w : 1.15, 1.62, 0.08, w, 1.92, '#f8d6b5');
    }
    if (pose === 'Watch') screenAt(...project(0.1, 7.2, 2.6), t, 86);
    else {
      let [u, v] = project(0.1, 7.2, 2.6);
      oval(u, v, 15, 15, '#29486bc7');
      path(
        [
          [u - 4, v - 7],
          [u + 7, v],
          [u - 4, v + 7],
        ],
        cream,
      );
    }
    let [x, y] = project(5, 5, 6.1);
    line([x, y - 20], [x, y], ink, 3);
    for (let i = 0; i < 4; i++) {
      let r = (i * Math.PI) / 2 + (state.fan ? t * 4 : 0.34);
      line([x, y], [x + Math.cos(r) * 49, y + Math.sin(r) * 16], wood, 9);
    }
    oval(x, y, 9, 6, cream);
    oval(...project(7.4, 7.4, 0.01), 38, 17, '#b85f49');
    oval(...project(7.4, 7.4, 0.05), 31, 12, '#f1c7aa');
    let count = Math.min(5, level() - 1 + (state.festival ? 1 : 0));
    for (let i = 0; i < count; i++) {
      let p = project(4.37 + i * 0.3, 0.45, 3.78);
      oval(...p, 6, 7, '#ffb540');
      line(p, [p[0], p[1] + 10], wood, 3);
    }
    if (state.shells) oval(...project(4.15, 0.5, 3.31), 8, 6, '#f8bcb0');
  } else if (roomName === 'Bath') {
    line(project(0.5, 2, 1.25), project(0.5, 2, 3.65), ink, 4);
    line(project(0.5, 2, 3.65), project(1.6, 2.6, 3.65), ink, 4);
    oval(...project(1.6, 2.6, 3.65), 17, 6, ink);
    for (let j = 0; j < 3; j++) round(5.4 + j * 0.3, 1.4, 1.4, 5, 0.3 + j * 0.08, ['#eb958c', cream, ink][j]);
  } else if (roomName === 'Village') {
    if (street === 1) {
      screenAt(...project(3.7, 2, 1.24), t, 70);
      let [a, b] = project(8.3, 8.6);
      oval(a, b - 43, 17, 29, '#ac6452');
      oval(a, b - 75, 23, 23, ink);
      oval(a, b - 70, 18, 16, '#935b41');
      for (let i of [-1, 1]) {
        oval(a + i * 7, b - 69, 2, 3, ink);
        line([a + i * 8, b - 20], [a + i * 9, b], ink, 8);
      }
      line([a - 12, b - 47], [a - 28, b - 70 + 6 * Math.sin(t * 4)], '#935b41', 8);
    }
  } else if (roomName === 'Beach') {
    for (let i = 0; i < 22; i++)
      oval(...project(i * 0.45, 3.93 + 0.15 * Math.sin(t * 2 + i), 0.1), 15, 5, '#fffdeaab');
    if (state.shellDay !== today())
      for (let i = -2; i <= 2; i++) {
        let [a, b] = project(7, 7);
        oval(a + i * 4, b, 4, 10, '#e69389', i * 0.28);
      }
  } else if (roomName === 'Balcony') {
    for (let j = 0; j < 5; j++) {
      let [a, b] = project(1, 1.1 + j * 1.74, 1.15);
      for (let i = 0; i < 4; i++)
        oval(
          a + i * 6 - 9,
          b + Math.sin(i + t) * 4,
          4,
          5,
          ['#fff7eb', '#f593ae', '#f8c950', '#dc734a'][Math.floor(new Date().getMonth() / 3)],
        );
    }
  }
}
function worldFront(t) {
  let [x, y] = project(...here),
    s = Math.sin(t * 4);
  if (pose === 'Rest' && roomName === 'Home') {
    offset('Bed');
    box(1.33, 2.52, 0.86, 2.6, 2.26, 0.28 + 0.04 * Math.sin(t * 3), color(state.accent || '#577aa6', 20));
    box(1.32, 2.51, 1.15, 0.3, 2.28, 0.05, cream);
    c.restore();
  }
  if (pose === 'Clean') {
    line([x + 25 + s * 12, y - 39], [x + 42 + s * 18, y], ink, 5);
    oval(x + 42 + s * 18, y, 20, 7, '#438595');
  }
  if (pose === 'Chop') {
    oval(x, y - 36, 32, 8, wood);
    for (let i = 0; i < 5; i++) oval(x + i * 7 - 19, y - 39, 4, 4, '#82ac59');
    line([x + 10, y - 48 + 6 * Math.sin(t * 8)], [x - 7, y - 48 + 6 * Math.sin(t * 8)], '#b1c4d0', 6);
  }
  if (pose === 'Care') for (let i of [-1, 1]) oval(x + i * 13, y - 75 + Math.sin(t * 6) * 3, 6, 4, cream);
  if (pose === 'Shower') {
    for (let i = 0; i < 23; i++) {
      let u = (t * 1.5 + i * 0.23) % 1;
      let [a, b] = project(1.6, 2.6, 3.65);
      oval(a + (x - a + ((i % 7) - 3) * 10) * u, b + (y - b) * u, 1.6, 5, '#88daef');
    }
    for (let i = 0; i < 12; i++)
      oval(
        x - 25 + (i % 6) * 10,
        y - 35 - 14 * Math.floor(i / 6) + Math.sin(t * 3 + i) * 4,
        12,
        12,
        '#ffffffeb',
      );
  }
  if (state.storm) {
    for (let i = 0; i < 90; i++) {
      let u = (i * 193) % 900,
        v = (i * 17 + t * 330) % 600;
      if (u < 110 || u > 790 || v < 65) line([u, v], [u - 5, v + 17], '#547495a6', 2);
    }
  }
}
let music,
  beatTimer,
  beatIndex = 0,
  lastStep = 0;
function tone(hz, vol, dur) {
  if (!music) return;
  let o = music.createOscillator(),
    v = music.createGain(),
    n = music.currentTime;
  o.frequency.value = hz;
  v.gain.setValueAtTime(vol, n);
  v.gain.exponentialRampToValueAtTime(0.0001, n + dur);
  o.connect(v);
  v.connect(music.destination);
  o.start();
  o.stop(n + dur);
}
function playTune(mode) {
  clearInterval(beatTimer);
  music?.close();
  music = null;
  if (!mode) return;
  music = new AudioContext();
  beatIndex = 0;
  if (mode !== 3)
    beatTimer = setInterval(
      () => {
        if (!document.hidden)
          tone(
            [262, 330, 392, 494, 440, 392, 330, 294][beatIndex++ % 8] * (mode === 1 ? 1 : 0.75),
            0.035,
            1.2,
          );
      },
      mode === 1 ? 470 : 760,
    );
}
function stepSounds(t) {
  if (music && walk && t > lastStep + 0.29) {
    lastStep = t;
    tone(91, 0.034, 0.09);
  }
}
function ambience() {
  atmosphere();
  dlg.insertAdjacentHTML(
    'afterbegin',
    '<div class=wrap>' +
      ['Mute music', 'Daylight', 'Moonlight', 'Steps only']
        .map((s, i) => btn(s, 'playTune(' + i + ')'))
        .join('') +
      btn(
        state.storm ? 'Stop storm' : 'Rainstorm',
        'state.storm=!state.storm;sound(state.storm?1:0);save();ambience()',
      ) +
      btn(
        state.fire ? 'Extinguish' : 'Light fireplace',
        'state.fire=!state.fire;sound(state.fire?2:0);save();ambience()',
      ) +
      '</div>',
  );
}
// Local history is kept separate from the save to avoid recursive backups.
let archiveDB,
  lastCopy = 0;
function libraryDB() {
  return (archiveDB ??= new Promise((resolve, reject) => {
    let r = indexedDB.open('little-hours-history', 1);
    r.onupgradeneeded = () => {
      for (let name of ['history', 'photos']) r.result.createObjectStore(name, { autoIncrement: true });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}
async function archiveRow(store, data, limit) {
  let db = await libraryDB();
  return new Promise((resolve, reject) => {
    let tx = db.transaction(store, 'readwrite'),
      s = tx.objectStore(store);
    s.add({ when: Date.now(), data });
    let keys = s.getAllKeys();
    keys.onsuccess = () => keys.result.slice(0, -limit).forEach((k) => s.delete(k));
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
  });
}
async function checkpoint(force = false) {
  try {
    let data = localStorage.getItem(storage);
    if (!data || (!force && Date.now() - lastCopy < 60000)) return;
    lastCopy = Date.now();
    await archiveRow('history', data, 10);
  } catch {
    lastCopy = 0;
  }
}
function listRows(store) {
  return libraryDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        let r = db.transaction(store).objectStore(store).getAll();
        r.onsuccess = () => resolve(r.result.reverse());
        r.onerror = () => reject(r.error);
      }),
  );
}
async function savesMenu() {
  let rows = await listRows('history').catch(() => null);
  pop(
    'Saves & sync',
    (cloudEdition
      ? '<p>Private edition · ' + esc(syncText) + '</p>'
      : '<p>This copy saves on this device. Open the private app on each device for automatic account sync. To transfer existing progress, export here and restore in the private app. Restoring replaces that save.</p><a href="' +
        privateHome +
        '" target="_blank" rel="noopener">Open shared private edition ↗</a>') +
      '<div class=stack>' +
      btn('Export current save', 'backup()') +
      btn('Import backup', 'settings()') +
      '<label>Automatic backups on this device</label>' +
      (rows
        ? rows
            .map(
              (r, i) => '<button data-recover="' + i + '">' + new Date(r.when).toLocaleString() + '</button>',
            )
            .join('') || 'No saved changes yet.'
        : 'History unavailable. Use Export instead.') +
      '</div>',
  );
  if (!cloudEdition && location.protocol === 'https:' && window === window.top) {
    let use = localStorage.getItem('lh-prefer-cloud') === '1';
    dlg.insertAdjacentHTML(
      'beforeend',
      '<p>Open this Toolbox URL with ?local to return to this device copy.</p>' +
        btn(
          use ? 'Keep opening locally' : 'Always open private edition online',
          "localStorage.setItem('lh-prefer-cloud','" +
            (use ? '0' : '1') +
            "');" +
            (use ? 'savesMenu()' : 'location.assign(privateHome)'),
        ),
    );
  }
  dlg
    .querySelectorAll('[data-recover]')
    .forEach((b) => (b.onclick = () => restore(new Blob([rows[b.dataset.recover].data]))));
}
async function snapHome() {
  dlg.close();
  let photo = document.createElement('canvas');
  photo.width = 1080;
  photo.height = 720;
  let ctx = photo.getContext('2d'),
    grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, evening ? '#273053' : '#abcfe8');
  grad.addColorStop(1, evening ? '#826e80' : '#f7e7d9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 720);
  ctx.drawImage(canvas, 0, 0, 1080, 720);
  try {
    await archiveRow('photos', photo.toDataURL('image/jpeg', 0.89), 40);
    notify('Photo added to scrapbook');
  } catch {
    notify('Unable to save photo on this device');
  }
}
async function album() {
  let rows = await listRows('photos').catch(() => null);
  pop(
    'Scrapbook',
    '<p>Last 40 photos on this device. Tap a photo to download.</p>' +
      (rows
        ? rows
            .filter((r) => /^data:image\/jpeg;base64,[\w+/=]+$/.test(r.data))
            .map(
              (r) =>
                '<a download="Little-Hours-' +
                r.when +
                '.jpg" href="' +
                r.data +
                '"><img style="width:100%;border-radius:16px" alt="Room photo" src="' +
                r.data +
                '"></a><p>' +
                new Date(r.when).toLocaleString() +
                '</p>',
            )
            .join('') || 'Use Take photo to start your album.'
        : 'Photo storage unavailable.'),
  );
}
