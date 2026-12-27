function scene() {
  let plants = db.habits.filter((h) => !h.archived);
  let seed = 42,
    R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    night = new Date().getHours() >= 20 || new Date().getHours() < 5;
  return `<div class="hero season${season()}"><svg viewBox="0 0 1200 300" preserveAspectRatio="none"><defs><linearGradient id=sky x2="0" y2="1">${sky(
    night,
  )
    .map((c, i) => `<stop offset="${i * 0.5}" stop-color="${c}"/>`)
    .join(
      '',
    )}</linearGradient><radialGradient id=glow><stop stop-color="#fff9ca" stop-opacity=".7"/><stop offset="1" stop-color="#fff3aa" stop-opacity="0"/></radialGradient><g id=pine><path d="M0 0L-8 23H-5L-13 36H-8L-17 51H17L8 36H13L5 23H8Z"/></g></defs>
<rect width="1200" height="205" fill="url(#sky)"/>${many(100, () => `<circle cx="${R() * 1200}" cy="${R() * 150}" r="${R() * 1.45}" fill="#fff5d9" opacity="${R()}"/>`)}
<g class=solar><circle cx="923" cy="62" r="92" fill="url(#glow)"/><circle cx="923" cy="62" r="26" fill="#fff5d4"/>${night ? '<circle cx="934" cy="55" r="23" fill="#494d8c"/>' : ''}</g>
${many(7, (i) => `<g transform="translate(${i * 220 - 50} ${i < 3 ? 148 : 90 + R() * 55}) scale(${0.55 + R()})" fill="#ffe3df" opacity=".34"><path d="M0 0Q0 -15 22 -13Q44 -50 70 -19Q90 -22 97 -7Q120 -9 124 0Z"/></g>`)}
<path fill="#79658a" d="M0 145L145 176L270 156L395 182L556 148L680 174L811 147L870 156L1020 130L1200 168V210H0Z"/>
<path fill="#514d75" d="M0 144Q180 205 385 177T790 180Q965 156 1200 140V210H0Z"/>
<rect y="191" width="1200" height="86" fill="#a885a4"/>${many(75, () => `<rect x="${R() * 1200}" y="${192 + R() * 56}" width="${R() * 60}" height="2" fill="#ffd7bf" opacity=".4"/>`)}
<path fill="#353957" d="M0 165Q245 210 540 248Q785 239 1200 166V300H0Z"/>
${many(68, (i) => `<use href="#pine" fill="#303455" transform="translate(${i < 34 ? R() * 327 : 950 + R() * 250} 211) scale(${0.35 + R() * 1.55}) translate(0 -50)"/>`)}
<g transform="translate(982 168)"><path fill="#5a445c" d="M0 42V8H64V42Z"/><path fill="#282840" d="M-8 13L16 -14H52L73 13Z"/><path fill="#ffdf88" d="M9 20H22V32H9ZM40 20H53V32H40Z"/><circle cx="28" cy="24" r="53" fill="url(#glow)"/></g>
<path fill="#202e43" d="M0 225Q300 243 555 248T1200 215V300H0Z"/>
${many(170, () => `<path d="M${R() * 1200} ${251 + R() * 49}l${R() * 10 - 5} -${R() * 14}" stroke="#456266" stroke-width="2"/>`)}
${many(plants.length, (i) => {
  let h = plants[i],
    full = d.done.includes(h.id),
    x = 100 + (i * 1000) / Math.max(1, plants.length - 1),
    y = full ? 65 + R() * 47 : 24 + R() * 28;
  return `<g class=plant transform="translate(${x} ${266 + R() * 18})"><path d="M0 0V-${y}" stroke="#88bfa4" stroke-width="3"/><path d="M0 -8Q-20 -8 -20 -24Q-2 -24 0 -8M0 -17Q2 -34 19 -35Q20 -20 0 -17" fill="#71af98"/><g transform="translate(0 -${y})">${full ? species(h, i) : quantity(h) > 0 ? species(h, i, 8) : '<ellipse rx="5" ry="9" fill="' + colors[i % 8] + '"/>'}</g></g>`;
})}
<g class=float>${many(25, () => `<circle cx="${R() * 1200}" cy="${180 + R() * 110}" r="2" fill="#ffeb9e" opacity="${R()}"/>`)}</g>${landscape()}</svg><div class=hello><h1>Good ${['morning', 'afternoon', 'evening'][new Date().getHours() < 12 ? 0 : new Date().getHours() < 17 ? 1 : 2]}${db.name ? ', ' + esc(db.name) : ''}</h1><small>${date(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · ${Math.round((date(day) - date(day.slice(0, 4) + '-01-01')) / 86400000) + 1} of ${date(day).getFullYear() % 4 ? 365 : 366} days</small></div></div>`;
}
function water() {
  let y = 189 - 136 * Math.min(d.water / db.target, 1);
  return `<section class=water><div class=between><h2>Drink water</h2>${d.water?'<button onclick="clearBloom(0)">Clear</button>':''}<small>${d.water} of ${db.target} glasses</small></div>
<svg class="glass" viewBox="0 0 250 220"><defs><linearGradient id=glass><stop stop-color="#defaff" stop-opacity=".5"/><stop offset=".2" stop-color="#defaff" stop-opacity=".06"/><stop offset=".85" stop-color="#defaff" stop-opacity=".16"/><stop offset="1" stop-color="#defaff" stop-opacity=".5"/></linearGradient><linearGradient id=blue x2="0" y2="1"><stop stop-color="#a7e4ff"/><stop offset="1" stop-color="#3786cf"/></linearGradient><clipPath id=cup><path d="M63 33L80 184Q125 199 170 184L187 33Z"/></clipPath></defs><ellipse cx="125" cy="195" rx="64" ry="9" fill="#151c33" opacity=".5"/><g class=stream><path d="M125 0v${y}" stroke="#b7eaff" stroke-width="6" /></g><g clip-path="url(#cup)">${d.water ? `<rect y="${y}" width="250" height="180" fill="url(#blue)"/><ellipse cx="125" cy="${y}" rx="61" ry="7" fill="#c1eeff"/>${many(15, (i) => `<circle cx="${87 + ((i * 31) % 76)}" cy="${y + 8 + ((i * 17) % 120)}" r="${1 + (i % 3)}" fill="#fff9"/>`)}` : ''}</g><path d="M60 32L77 189Q125 206 173 189L190 32Q125 52 60 32Z" fill="url(#glass)" stroke="#cff0ff99" stroke-width="2"/><ellipse cx="125" cy="32" rx="65" ry="9" fill="#c8edff22" stroke="#ddf9ff" stroke-width="2"/><path d="M69 45L77 114" stroke="white" stroke-width="4" opacity=".56"/></svg><div class=row><button aria-label="Remove a glass" onclick="pour(-1)" ${!d.water ? 'disabled' : ''}>−</button><button class=primary onclick="pour(1)">+ Pour a glass</button></div></section>`;
}
function tree() {
  let total = Object.values(db.days).reduce((a, x) => a + x.done.length, 0),
    week = Array.from({ length: 7 }, (_, i) => db.days[add(day, -i)] || {});
  return `<h1>Your forest</h1><div class=grid><section style="background:linear-gradient(#384351,#274841);text-align:center"><svg viewBox="0 0 400 220" width="100%" style="max-height:275px"><ellipse cx="200" cy="204" rx="120" ry="10" fill="#739c74"/><path d="M198 205Q210 120 165 80M200 160L253 80M199 135L135 112M203 130L214 45" stroke="#976f5b" stroke-width="9" fill="none"/>${many(105, (i) => `<circle cx="${200 + Math.cos(i * 2.4) * Math.sqrt(i) * 10}" cy="${85 + Math.sin(i * 2.4) * Math.sqrt(i) * 5.8}" r="16" fill="${['#528675', '#72af87', '#90bd92'][i % 3]}"/>`)}${many(Math.min(100, total), (i) => `<g transform="translate(${200 + Math.cos(i * 2.4) * Math.sqrt((i * 37) % 100) * 10} ${85 + Math.sin(i * 2.4) * Math.sqrt((i * 37) % 100) * 6})">${flower('#ffb8cd', 8)}</g>`)}</svg><h2>${total} habits completed</h2><small>One blossom per check-in, up to 100.</small></section><section><h2>Past week</h2>${db.habits
    .filter((h) => !h.archived)
    .map((h) => {
      let n = week.filter((x) => x.done?.includes(h.id)).length;
      return `<div class=between style="margin-top:10px"><small>${esc(h.name)}</small><small>${n}/7</small></div><div class=meter><div style="width:${(n / 7) * 100}%"></div></div>`;
    })
    .join('')}</section></div>`;
}
const parts = ['Morning', 'Afternoon', 'Evening', 'Anytime'],
  areas = ['Body', 'Mind', 'Life'];
const quantity = (h) => (h.id === 0 ? d.water : h.id === 2 ? d.sleep || 0 : d.counts?.[h.id] || 0);
const target = (h) => (h.id === 0 ? db.target : h.id === 2 ? db.sleepGoal : h.target);
function scheduled(h, s) {
  return h.days.includes(date(s).getDay()) && (!h.start || s >= h.start);
}
function skipped(h, s) {
  let v = db.days[s];
  return !scheduled(h, s) || v?.rest || (v?.low && !h.essential) || v?.skip?.includes(h.id);
}
function weekCount(h, s) {
  let first = add(s, -((date(s).getDay() + 6) % 7));
  return dates(7, add(first, 6)).filter((k) => k <= s && db.days[k]?.done.includes(h.id)).length;
}
function due(h, s) {
  return (
    !h.archived && !skipped(h, s) && (!h.week || weekCount(h, s) < h.week || db.days[s]?.done.includes(h.id))
  );
}
function streak(h) {
  let count = 0;
  if (h.week) {
    let s = day;
    for (let i = 0; i < 104; i++, s = add(s, -7)) {
      if (weekCount(h, s) >= h.week) count++;
      else if (i && dates(7, s).some((k) => !skipped(h, k))) break;
    }
    return count + ' wk';
  }
  for (let s of dates(730)) {
    if (db.days[s]?.done.includes(h.id)) count++;
    else if (s !== day && !skipped(h, s)) break;
  }
  return count + ' day';
}
function tick(id) {
  let h = db.habits.find((h) => h.id === id);
  if (target(h) > 1 || h.unit) return counter(h);
  sync(id, !d.done.includes(id));
  update();
  if (d.done.includes(id)) toast('Flower opened · +10 XP');
}
function counter(h) {
  let v = quantity(h),
    t = target(h),
    unit = h.id === 0 ? 'glasses' : h.id === 2 ? 'hours' : h.unit || 'times';
  pop(
    esc(h.name),
    `<p>${esc(v)} / ${t} ${esc(unit)}</p><form onsubmit="event.preventDefault();countIt(${h.id},+this.amount.value)"><div class=row><button type=button onclick="this.form.amount.stepDown()">−</button><input aria-label="Amount" name=amount type=number min=0 max="${h.id === 2 ? 24 : 1000000}" step="${h.id === 2 ? 0.5 : 1}" value="${num(v)}" required><button type=button onclick="this.form.amount.stepUp()">+</button></div><button class=primary>Save progress</button></form>`,
  );
}
function countIt(id, n) {
  let h = db.habits.find((h) => h.id === id);
  if (id === 0) d.water = n;
  else if (id === 2) d.sleep = n;
  else (d.counts ??= {})[id] = n;
  sync(id, n >= target(h));
  change();
}
function pour(n) {
  countIt(0, Math.max(0, d.water + n));
  if (n > 0) $('.glass')?.classList.add('pouring');
}
function card(h) {
  let i = db.habits.indexOf(h),
    yes = d.done.includes(h.id),
    v = quantity(h),
    t = target(h);
  return `<button class="tile ${yes ? 'done' : ''}" style="--c:${colors[i % 8]}" aria-pressed="${yes}" onclick="tick(${h.id})"><span class=between><svg width=26 height=26 viewBox="0 0 24 24" stroke=currentColor stroke-width="1.6" fill=none stroke-linejoin=round><path d="${icons[i % 8]}"/></svg>${yes ? '✓' : '○'}</span><span><b>${esc(h.name)}</b><small>${t > 1 || h.unit ? esc(v) + ' / ' + t + ' ' + esc(h.id === 0 ? 'glasses' : h.id === 2 ? 'hours' : h.unit || '') : h.week ? weekCount(h, day) + ' / ' + h.week + ' this week' : yes ? streak(h) + ' streak' : esc(h.part || h.area)}</small></span></button>`;
}
function habits() {
  let a = db.habits.filter((h) => due(h, day));
  return `<section class=hab><div class=between><div><h2>Habits</h2><small>${a.filter((h) => d.done.includes(h.id)).length} of ${a.length} done</small></div><button onclick="manage()">Edit habits</button></div>${
    list(parts, (p) => {
      let group = a.filter((h) => (h.part || 'Anytime') === p);
      return group.length
        ? `${p === 'Anytime' ? '' : '<h3>' + p + '</h3>'}<div class=tiles>${list(group, card)}</div>`
        : '';
    }) || '<p>Take the time you need today.</p>'
  }</section>`;
}
function move(a, i, j) {
  if (j >= 0 && j < a.length) a.splice(j, 0, a.splice(i, 1)[0]);
  update();
}
function dragList(id, a, again) {
  let from;
  document.querySelectorAll('#' + id + ' [draggable]').forEach((e, i) => {
    e.ondragstart = (t) => {
      from = i;
      t.dataTransfer.setData('text/plain', i);
    };
    e.ondragover = (t) => t.preventDefault();
    e.ondrop = (t) => {
      t.preventDefault();
      if (from != null) {
        move(a, from, i);
        again();
      }
    };
  });
}
function manage() {
  pop(
    'Your habits',
    `<button class="primary wide" onclick="editHabit(-1)">+ New habit</button><div id=habitList>${list(db.habits, (h, i) => `<div class="row reorder" draggable=true><button class=grow onclick="editHabit(${i})">${esc(h.name)}${h.archived ? ' · Archived' : ''}</button><button aria-label="Move earlier" onclick="move(db.habits,${i},${i - 1});manage()">↑</button><button aria-label="Move later" onclick="move(db.habits,${i},${i + 1});manage()">↓</button></div>`)}</div>`,
  );
  dragList('habitList', db.habits, manage);
}
function editHabit(i) {
  let h = db.habits[i] || { name: '', days: [0, 1, 2, 3, 4, 5, 6], target: 1 },
    fixed = [0, 2].includes(h.id);
  pop(
    'Habit details',
    `<form onsubmit="event.preventDefault();writeHabit(this,${i})"><label>Name<input required name=title maxlength=42 value="${esc(h.name)}"></label><div class=row><label>Routine<select name=part>${options(parts, h.part || 'Anytime')}</select></label><label>Balance<select name=area>${options(areas, h.area)}</select></label></div>
${fixed ? '<small>Set the water and sleep targets in Settings.</small>' : `<div class=row><label>Daily target<input name=target type=number min=1 max=1000000 required value="${num(h.target)}"></label><label>Unit<input name=unit maxlength=16 placeholder="pages, min, steps" value="${esc(h.unit)}"></label></div>`}
<div class=between>${list('SMTWTFS'.split(''), (t, j) => `<label>${t}<br><input name=days type=checkbox value=${j} ${h.days.includes(j) ? 'checked' : ''}></label>`)}</div>
<label>Weekly target<select name=week>${option(0, 'Every selected day', h.week)}${many(7, (k) => option(k + 1, k + 1 + ' per week', h.week))}</select></label><label>Reminder<input name=time type=time value="${esc(h.time)}"></label>
<label><input type=checkbox name=essential ${h.essential ? 'checked' : ''}> Keep on low energy days</label><p><button class=primary>Save habit</button></p></form>${i >= 0 ? `<div class=between><button onclick="skip(${h.id})">${d.skip?.includes(h.id) ? 'Resume today' : 'Skip today'}</button><button onclick="db.habits[${i}].archived=!db.habits[${i}].archived;update();manage()">${h.archived ? 'Unarchive' : 'Archive'}</button></div>` : ''}`,
  );
}
function skip(id) {
  d.skip = (d.skip || []).includes(id) ? d.skip.filter((x) => x !== id) : [...(d.skip || []), id];
  change();
}
function writeHabit(f, i) {
  let v = formData(f),
    days = new FormData(f).getAll('days').map(Number);
  if (!days.length || days.length < +v.week || !v.title.trim())
    return toast('Enter a name and select enough days for the target.');
  let h = db.habits[i] || { id: Date.now(), start: day };
  Object.assign(h, {
    name: v.title.trim(),
    part: v.part,
    days,
    week: +v.week,
    target: +v.target || 1,
    unit: v.unit || '',
    essential: !!v.essential,
    area: v.area,
    time: v.time,
  });
  if (i < 0) db.habits.push(h);
  change();
}
function sleep() {
  return `<section class=sleep><div class=between><h2>Sleep</h2>${d.sleep!=null?'<button onclick="clearBloom(2)">Clear</button>':''}<small>Last night</small></div><div class=moon><svg viewBox="0 0 200 115"><path d="M12 101 A88 88 0 0 1 188 101" fill=none stroke="#ffffff30" stroke-width="8" stroke-linecap=round/><path id=arc d="M12 101 A88 88 0 0 1 188 101" pathLength="16" fill=none stroke="#e4caff" stroke-width="8" stroke-linecap=round/><text id=luna font-size="28" fill="white" text-anchor="middle">☾</text></svg><div id=hours></div><input aria-label="Sleep hours" type=range min=0 max=16 step=.5 value="${d.sleep ?? 8}"></div><small>Drag the moon · Goal ${db.sleepGoal} h</small></section>`;
}
function wireMoon() {
  let m = $('.moon');
  if (!m) return;
  let input = m.querySelector('input'),
    v = d.sleep;
  function paint() {
    let a = (Math.PI * num(v, 16)) / 16;
    $('#arc').setAttribute('stroke-dasharray', num(v, 16) + ' 17');
    $('#luna').setAttribute('x', 100 - 88 * Math.cos(a));
    $('#luna').setAttribute('y', 109 - 88 * Math.sin(a));
    $('#hours').textContent = (v ?? '–') + ' h';
  }
  function set(e) {
    let b = m.getBoundingClientRect();
    v =
      Math.round(
        (Math.atan2(Math.max(0, b.top + b.height * 0.88 - e.clientY), b.left + b.width / 2 - e.clientX) *
          32) /
          Math.PI,
      ) / 2;
    input.value = v;
    paint();
  }
  m.onpointerdown = (e) => {
    e.preventDefault();
    m.setPointerCapture(e.pointerId);
    set(e);
  };
  m.onpointermove = (e) => {
    if (m.hasPointerCapture(e.pointerId)) set(e);
  };
  m.onpointerup = (e) => {
    set(e);
    countIt(2, v);
  };
  input.onchange = () => countIt(2, +input.value);
  paint();
}
function layout() {
  pop(
    'Dashboard',
    `<small>Drag to reorder or use the arrows. Choose wide cards for more space.</small><div id=widgetList>${list(db.layout, (w, i) => `<div class="row reorder" draggable=true><label class=grow><input type=checkbox ${db.hidden.includes(w) ? '' : 'checked'} onchange="toggleList('hidden',${i})"> ${w}</label><button class="${db.large.includes(w) ? 'active' : ''}" onclick="toggleList('large',${i})">Wide</button><button onclick="move(db.layout,${i},${i - 1});layout()">↑</button><button onclick="move(db.layout,${i},${i + 1});layout()">↓</button></div>`)}</div>`,
  );
  dragList('widgetList', db.layout, layout);
}
function toggleList(k, i) {
  let w = db.layout[i];
  db[k] = db[k].includes(w) ? db[k].filter((x) => x !== w) : [...db[k], w];
  update();
  layout();
}
function balance() {
  return `<section><h2>Life balance</h2><div class=row><svg width=120 viewBox="0 0 112 112">${list(
    areas,
    (a, i) => {
      let x = db.habits.filter((h) => h.area === a && due(h, day)),
        v = x.length ? (100 * x.filter((h) => d.done.includes(h.id)).length) / x.length : 0;
      return `<circle cx="56" cy="56" r="${49 - i * 14}" stroke="#ffffff14" stroke-width="9" fill="none"/><circle cx="56" cy="56" r="${49 - i * 14}" stroke="${colors[i]}" stroke-width="9" stroke-dasharray="${v} 100" pathLength="100" transform="rotate(-90 56 56)" fill="none"/>`;
    },
  )}</svg><div class=grow>${list(areas, (a, i) => {
    let x = db.habits.filter((h) => h.area === a && due(h, day));
    return row(
      '<span style="color:' + colors[i] + '">' + a + '</span>',
      x.filter((h) => d.done.includes(h.id)).length + '/' + x.length,
    );
  })}</div></div><button class=wide onclick="wellness()">Wellness check-in</button></section>`;
}
async function clearBloom(id) {
  let s = day,
    when = s === today() ? 'today' : date(s).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  if (id === 0 || id === 2) {
    if (!(await ask(`Clear ${id === 0 ? 'water' : 'sleep'} for ${when}?`, 'Clear', { risky: true }))) return;
    let x = entry(s);
    if (id === 0) x.water = 0;
    else delete x.sleep;
    x.done = x.done.filter((n) => n !== id);
  } else {
    if (
      !(await ask(
        `Clear everything logged for ${when}? That covers check-ins, habits, journal text and photos. Other days, goals and Book Nook stay. Connected apps may bring back workouts or planner notes.`,
        'Clear the day',
        { risky: true },
      ))
    )
      return;
    db.days[s] = { done: [], water: 0, skipNook: true };
  }
  change();
  toast('Cleared. To undo, open Settings, then Undo & recovery');
}
let sharedAgenda=[];
addEventListener('message',event=>{
  if(parent===window||event.source!==parent||event.origin!==location.origin||event.data?.type!=='toolbox-agenda'||!Array.isArray(event.data.events))return;
  sharedAgenda=event.data.events;
  if(!locked&&page===0&&db&&!modal.open&&!document.activeElement.matches('input,textarea'))render();
});
if(window!==parent)parent.postMessage({type:'agenda-ready'},location.origin);
function agendaSection(){
  const items=sharedAgenda.filter(e=>e.d===day);
  return items.length?'<section><h2>Calendar</h2>'+list(items,e=>row(esc(e.t),esc(e.s||'All day')) )+'</section>':'';
}
function home() {
  if(db.simpleView) return scene()+agendaSection()+`<div class="between toolbar"><button onclick="db.simpleView=false;update()">Dashboard</button><button onclick="clearBloom()">Clear day</button></div>
  <section><h2>Daily log</h2>${list(db.habits.filter(h=>!h.archived && due(h,day)), h=>`<button class="wide" onclick="tick(${h.id})">${d.done.includes(h.id)?'✓ ':''}${esc(h.name)} ${h.id===0?d.water+' glasses':h.id===2?(d.sleep??'–')+' h':''}</button>`)}</section>${db.links.read?books():''}`;

  let widgetsByName = {
    Habits: habits,
    Water: water,
    Sleep: sleep,
    Balance: balance,
    Consistency: historyCard,
    Reading: books,
    Goals: () =>
      '<section><h2>Goals</h2>' +
      list(
        db.goals.filter((g) => g.year === year).slice(0, 3),
        (g) => esc(g.name) + meter(goalN(g), g.total),
      ) +
      '<button onclick="tab(2)">View goals</button></section>',
    Wellness: () =>
      '<section><h2>Wellness</h2><p>Energy · ' +
      num(d.energy) +
      '/10</p><button onclick="wellness()">Check in</button></section>',
    Mood: () =>
      '<section>' + mood() + '<button class=wide onclick="tab(1)">Open journal ↗</button></section>',
    Breathe: breathCard,
  };
  return (
    scene() + agendaSection() +
    `<div class="between toolbar" style="flex-wrap:wrap"><div class=row style="flex-wrap:wrap"><button onclick="db.simpleView=true;update()">List view</button><button onclick="dayMode('low')" class="${d.low ? 'active' : ''}">Low energy</button><button onclick="dayMode('rest')" class="${d.rest ? 'active' : ''}">Rest day</button></div><div class=row><button onclick="gardenShop()" aria-label="Garden shop">${points()} XP</button><button aria-label="Dashboard layout" onclick="layout()">☷</button></div></div>${d.planner || d.focus || d.bodyMinutes ? '<details class=connections><summary>From your apps</summary>' + esc(d.planner) + (d.focus ? '<p>Focus Nook · ' + num(d.focus) + ' minutes</p>' : '') + (d.bodyMinutes ? '<p>Body Compass · ' + num(d.bodyMinutes) + ' minutes</p>' : '') + '</details>' : ''}<div class=dashboard>${list(
      db.layout.filter((w) => !db.hidden.includes(w)),
      (w) =>
        '<div class="' +
        (db.large.includes(w) ? 'span ' : '') +
        (w === 'Consistency' ? 'consistency' : '') +
        '">' +
        widgetsByName[w]() +
        '</div>',
    )}</div>`
  );
}
function fixLandscape() {
  let svg = $('.hero svg');
  if (!svg) return;
  let box = svg.getBoundingClientRect(),
    ratio = (4 * box.height) / box.width;
  svg
    .querySelector('.solar')
    ?.setAttribute('transform', 'translate(923 62) scale(' + ratio + ' 1) translate(-923 -62)');
  svg.querySelectorAll('.plant').forEach((el) => {
    el.setAttribute(
      'transform',
      el.getAttribute('transform').split(' scale')[0] + ' scale(' + Math.min(2, ratio) + ' 1)',
    );
  });
}
window.addEventListener('resize', fixLandscape);
function dayMode(k) {
  let on = !d[k];
  d.low = d.rest = false;
  d[k] = on;
  update();
}
let duration = 60,
  until = 0,
  breathDay;
function breathCard() {
  return `<section class=calm><div class=between><h2>Breathe</h2><small id=remaining></small></div><button id=breath class=orb onclick="breathe()">Begin</button><div class=row>${list([1, 3, 5, 10], (n) => `<button class="${duration === n * 60 ? 'active' : ''}" onclick="if(!timer){duration=${n * 60};render()}">${n}m</button>`)}<button onclick="soundMenu()">♫</button></div></section>`;
}
function paintTimer() {
  if (!$('#breath')) return;
  let left = Math.ceil((until - Date.now()) / 1000);
  $('#breath').classList.toggle('playing', !!timer);
  $('#breath').textContent = timer ? ((duration - left) % 10 < 4 ? 'Breathe in' : 'Breathe out') : 'Begin';
  $('#remaining').textContent = timer ? Math.max(0, left) + 's · tap to stop' : (d.sessions || 0) + ' today';
}
function breathe() {
  if (timer) {
    clearInterval(timer);
    timer = null;
    paintTimer();
    return;
  }
  breathDay = day;
  until = Date.now() + duration * 1000;
  timer = setInterval(() => {
    if (Date.now() >= until) {
      breathe();
      let x = entry(breathDay);
      x.sessions = (x.sessions || 0) + 1;
      x.mindful = (x.mindful || 0) + duration / 60;
      save();
      toast('Session complete');
    }
    paintTimer();
  }, 400);
  paintTimer();
}
function season() {
  return (
    db.season || ['Winter', 'Spring', 'Summer', 'Autumn'][Math.floor(((date(day).getMonth() + 1) % 12) / 3)]
  );
}
function sky(night) {
  let h = new Date().getHours();
  return night
    ? ['#161c48', '#4d5097', '#b984b4']
    : h < 10
      ? ['#647bad', '#f3b3b8', '#ffe5ab']
      : h < 17
        ? ['#406999', '#91bfd7', '#fce4bc']
        : ['#41467e', '#c7809c', '#ffbf8e'];
}
function species(h, i, r = 15) {
  let c = colors[i % 8];
  return [
    flower(c, r),
    `<path d="M-17 -17L-6 -9L0 -21L7 -9L17 -17Q16 9 0 7Q-16 9 -17 -17" fill="${c}" transform="scale(${r / 15})"/>`,
    many(4, (j) => `<g transform="translate(0 -${j * r * 0.75})">${flower(c, r * (0.6 - j * 0.08))}</g>`),
    `<g transform="rotate(23)">${flower('#ffe590', r)}<circle r="${r * 0.71}" fill="#8c5344"/></g>`,
  ][i % 4];
}
function points() {
  return Object.values(db.days).reduce(
    (n, x) => n + x.done.length * 10 + (x.note || x.g0 ? 5 : 0) + (x.sessions || 0) * 5,
    0,
  );
}
const shop = [
  ['Pond', '🪷', 20],
  ['Cat', '🐈', 30],
  ['Lantern', '🏮', 50],
  ['Rabbit', '🐇', 75],
  ['Cottage', '🏡', 100],
  ['Cherry tree', '🌸', 120],
  ['Fireflies', '✨', 140],
];
function rewards() {
  let a = daysList(),
    awards = [];
  if (a.some((s) => db.days[s].done.length)) awards.push('🌱 First bloom');
  if (
    a.some((s) => {
      let hs = db.habits.filter((h) => due(h, s));
      return hs.length && hs.every((h) => db.days[s].done.includes(h.id));
    })
  )
    awards.push('🌞 Full routine');
  if (a.some((s) => dates(7, s).every((t) => db.days[t]?.done.length))) awards.push('🌺 Seven days');
  if (a.filter((s) => db.days[s].note || db.days[s].g0).length >= 7) awards.push('📔 Seven reflections');
  if (db.goals.some((g) => goalN(g) >= g.total)) awards.push('🏆 Goal reached');
  return awards;
}
function coins() {
  return points() + rewards().length * 15 - db.items.reduce((n, i) => n + (shop[i]?.[2] || 0), 0);
}
function landscape() {
  let s = season(),
    effect = db.weather || 'Seasonal',
    fall =
      effect === 'Seasonal'
        ? { Autumn: 'Leaves', Winter: 'Snow', Spring: 'Petals', Summer: 'Clear' }[s]
        : effect;
  let extra = Math.min(10, Math.floor(points() / 100));
  return `<g pointer-events="none">${many(extra, (i) => `<g transform="translate(${52 + i * 112} 289)">${flower(colors[i % 8], 9)}</g>`)}
 ${many(fall === 'Clear' ? 0 : fall === 'Rain' ? 64 : 20, (i) => `<g class="fall" style="animation-duration:${fall === 'Rain' ? 1 : 7 + (i % 6)}s;animation-delay:-${(i * 0.73) % 9}s"><ellipse cx="${(i * 139) % 1200}" cy="0" rx="${fall === 'Rain' ? 1 : 4}" ry="${fall === 'Rain' ? 9 : 3}" fill="${{ Rain: '#cde3ff', Leaves: '#ffb051', Petals: '#ffbcdf', Snow: '#fff' }[fall] || '#fff'}" opacity=".65"/></g>`)}
 <text class=fly x="675" y="130" font-size="23">🦋</text>
 ${list(shop, ([name, icon], i) => (db.items.includes(i) && !db.stashed?.includes(i) ? `<text class="float" font-size="${i === 4 ? 50 : 31}" x="${[335, 800, 955, 435, 140, 230, 550][i]}" y="${[218, 270, 199, 270, 218, 225, 167][i]}">${icon}</text>` : ''))}
 ${rewards().includes('🌺 Seven days') ? '<g transform="translate(620 218)">' + flower('#ff78ae', 19) + '</g>' : ''}</g>`;
}
function gardenShop() {
  let xp = points();
  pop(
    'Your garden',
    `<div class=between><span>Level ${1 + Math.floor(xp / 100)} · ${xp} XP</span><span>✦ ${coins()} seeds</span></div>${meter(xp % 100, 100)}
 <small>Earn 10 seeds per habit, 5 per reflection or breathing session and 15 per badge. Each level adds a flower to the border.</small><p>${rewards().join(' · ')}</p>
 <div class=row><label>Season<select onchange="db.season=value;update()">${option('', 'Automatic', db.season)}${options(['Spring', 'Summer', 'Autumn', 'Winter'], db.season)}</select></label><label>Weather<select onchange="db.weather=value;update()">${options(['Seasonal', 'Clear', 'Rain', 'Snow', 'Leaves', 'Petals'], db.weather)}</select></label></div>
 <button class=wide onclick="soundMenu()">Ambient sounds</button><h3>Garden shop</h3><div class=tiles>${list(shop, ([name, icon, c], i) => `<button ${db.items.includes(i) || c <= coins() ? '' : 'disabled'} onclick="buy(${i})">${icon} ${name}<br>${db.items.includes(i) ? (db.stashed?.includes(i) ? 'Place' : 'Put away') : c + ' seeds'}</button>`)}</div>
 <p><small>Seven consecutive active days unlock a rare flower. Seven reflections unlock a rose journal theme.</small></p>`,
  );
}
function buy(i) {
  db.stashed ??= [];
  if (db.items.includes(i))
    db.stashed = db.stashed.includes(i) ? db.stashed.filter((j) => j !== i) : [...db.stashed, i];
  else if (coins() >= shop[i][2]) db.items.push(i);
  update();
  gardenShop();
}
let audioCtx, chirps;
function soundMenu() {
  pop(
    'Ambient sounds',
    `<div class=stack>${list(['Rain', 'Birdsong', 'Fireplace', 'Off'], (s, i) => `<button onclick="sound(${i})">${s}</button>`)}</div>`,
  );
}
function sound(i) {
  audioCtx?.close();
  clearInterval(chirps);
  if (i === 3) {
    audioCtx = null;
    toast('Sounds off');
    return;
  }
  let a = (audioCtx = new AudioContext()),
    gain = a.createGain();
  gain.gain.value = 0.08;
  gain.connect(a.destination);
  if (i === 1) {
    let bird = () => {
      let osc = a.createOscillator(),
        g = a.createGain(),
        t = a.currentTime;
      osc.frequency.value = 1200 + Math.random() * 650;
      osc.frequency.exponentialRampToValueAtTime(2800, t + 0.12);
      g.gain.value = 0.4;
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
      osc.connect(g).connect(gain);
      osc.start();
      osc.stop(t + 0.3);
    };
    bird();
    chirps = setInterval(bird, 1800);
    return;
  }
  let buf = a.createBuffer(1, a.sampleRate * 6, a.sampleRate),
    data = buf.getChannelData(0),
    v = 0;
  for (let n = 0; n < data.length; n++) {
    let x = Math.random() * 2 - 1;
    v = 0.983 * v + 0.08 * x;
    data[n] = i === 0 ? 0.45 * x + v : v + (Math.random() < 0.0008 ? x * 2 : 0);
  }
  let source = a.createBufferSource();
  source.buffer = buf;
  source.loop = true;
  source.connect(gain);
  source.start();
}
