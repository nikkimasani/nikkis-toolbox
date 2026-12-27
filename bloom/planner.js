const faces = ['😣', '🙁', '😐', '🙂', '😊'];
const fields = ['Energy', 'Fatigue', 'Stress', 'Anxiety', 'Pain', 'Sleep quality'];
function wellness() {
  pop(
    'Wellness check-in',
    `<form onsubmit="event.preventDefault();saveWellness(this)">${list(fields, (name, i) => `<label>${name}<select name=f${i}>${option('', 'Not logged', null)}${many(11, (k) => option(k, k + ' / 10', d[name.toLowerCase()] ?? -1))}</select></label>`)}
<div class=row><label>Bedtime<input name=bed type=time value="${esc(d.bed)}"></label><label>Movement (min)<input name=minutes type=number min=0 max=1440 value="${esc(d.minutes)}"></label></div>
<label>Workout<input name=workout value="${esc(d.workout)}" maxlength=120></label>
<label>Symptoms<textarea name=symptoms>${esc(d.symptoms)}</textarea></label>
<label><input name=period type=checkbox ${d.period ? 'checked' : ''}> Period today</label>
<label>Flow<select name=flow>${options(['Not logged', 'Light', 'Medium', 'Heavy'], d.flow)}</select></label>
<p><small>Recent cycle starts · ${
      daysList()
        .filter((s) => db.days[s].period && !db.days[add(s, -1)]?.period)
        .slice(0, 4)
        .join(', ') || 'No entries'
    }</small></p>
<h3>Medication & supplements</h3>${list(db.meds, (m, i) => `<label class=block><input type=checkbox name=m${i} ${d.taken?.includes(m.id) ? 'checked' : ''}> ${esc(m.name)} · ${esc(m.time)}</label>`)}
<p><button class=primary>Save check-in</button></p></form><button onclick="reminders()">Manage reminders</button>`,
  );
}
function saveWellness(f) {
  let v = formData(f);
  fields.forEach((n, i) => {
    let a = v['f' + i];
    d[n.toLowerCase()] = a === '' ? null : +a;
  });
  Object.assign(d, {
    bed: v.bed,
    minutes: v.minutes ? +v.minutes : null,
    workout: v.workout,
    symptoms: v.symptoms,
    period: !!v.period,
    flow: v.flow,
    taken: db.meds.filter((m, i) => v['m' + i]).map((m) => m.id),
  });
  change();
}
const prompts = [
  'What gave you a little more energy today?',
  'What would you like to leave behind tonight?',
  'Who made you laugh today?',
  'What felt easier than last week?',
  'What small win deserves a little credit?',
  'What did you make time for?',
  'What do you want to remember about today?',
];
let journalView = 0,
  searchText = '',
  journalMonth = '';
function journal() {
  return (
    `<div class=between><h1>Journal</h1><button onclick="wellness()">Wellness</button></div>
<div class="row wrap">${list(['Today', 'Calendar', 'Memories', 'Letters'], (s, i) => `<button class="${i === journalView ? 'active' : ''}" onclick="journalView=${i};render()">${s}</button>`)}<button onclick="printJournal()">Print / PDF</button></div>` +
    [daily, calendar, memories, letters][journalView]()
  );
}
function daily() {
  return `<div class=grid><section class="${db.rose ? 'rose' : ''}">${mood()}<label>Energy · <span id=rating>${d.energy ?? '–'}</span> / 10<input type=range min=0 max=10 value="${d.energy ?? 5}" oninput="rating.textContent=value;d.energy=+value;save()"></label>
<details ${d.intention ? 'open' : ''}><summary>Morning intention</summary><input placeholder="What matters most today?" value="${esc(d.intention)}" oninput="d.intention=value;save()"></details>
<h2>Three good things</h2><br>${many(3, (i) => `<input aria-label="Good thing ${i + 1}" placeholder="${['A moment you enjoyed', 'Something you did well', 'Someone you appreciated'][i]}" value="${esc(d['g' + i])}" oninput="d.g${i}=value;save()">`)}
${d.planner ? '<details><summary>From Hobonichi</summary><p>' + esc(d.planner) + '</p></details>' : ''}<label>On your mind<textarea id=note rows=7 placeholder="${prompts[date(day).getDay()]}" oninput="d.note=value;save()">${esc(d.note)}</textarea></label>
<div class="row wrap"><button onclick="template()">Prompts</button><button onclick="speakNote(this)">Dictate</button><button onclick="draw()">Handwrite</button><button onclick="$('#memory').click()">Photo</button><input hidden type=file accept="image/*" id=memory onchange="addImage(this.files[0],false)"></div>
${safePhoto(d.ink) ? '<img class=memory alt="Handwritten note" src="' + d.ink + '">' : ''}
${list(d.photos || [], (s, i) => (safePhoto(s) ? `<button onclick="removePhoto('${day}',${i})"><img class=memory alt="Photo memory" src="${s}"></button>` : ''))}
<p><button class=primary onclick="save();queue.then(()=>{if(!writeError)toast('Saved on this device')})">Save entry</button></p>
${rewards().includes('📔 Seven reflections') ? '<button onclick="db.rose=!db.rose;update()">Switch journal theme</button>' : ''}</section>
<section><h2>Recent entries</h2><input type=search placeholder="Search journal" value="${esc(searchText)}" oninput="searchText=value;$('#results').innerHTML=results()"><div id=results class=stack>${results()}</div></section></div>`;
}
function results() {
  return (
    list(
      daysList()
        .filter((s) => {
          let x = db.days[s];
          return (
            (x.note ||
              x.intention ||
              x.mood != null ||
              x.g0 ||
              x.g1 ||
              x.g2 ||
              x.photos?.length ||
              x.ink ||
              x.symptoms ||
              x.energy != null) &&
            [s, x.note, x.intention, x.g0, x.g1, x.g2, x.symptoms]
              .join(' ')
              .toLowerCase()
              .includes(searchText.toLowerCase())
          );
        })
        .slice(0, 80),
      (s) =>
        `<button onclick="go('${s}')">${s} ${faces[db.days[s].mood] || ''}<br><small>${esc(String(db.days[s].note || db.days[s].g0 || '').slice(0, 65))}</small></button>`,
    ) || '<small>Your entries will appear here.</small>'
  );
}
function calendar() {
  let m = journalMonth || day.slice(0, 7),
    first = date(m + '-01'),
    length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return `<section><input type=month aria-label="Journal month" value="${m}" max="${today().slice(0, 7)}" onchange="journalMonth=value;render()"><div class=month>${list('SMTWTFS'.split(''), (t) => '<small>' + t + '</small>')}${many(first.getDay(), () => '<span></span>')}${many(
    length,
    (i) => {
      let s = add(m + '-01', i),
        x = db.days[s];
      return `<button class="${s === day ? 'active' : ''}" ${s > today() ? 'disabled' : ''} onclick="journalView=0;go('${s}')">${i + 1}<br>${faces[x?.mood] || (x?.period ? '●' : x?.note ? '✎' : '')}</button>`;
    },
  )}</div></section>`;
}
function memories() {
  let a = daysList().filter((s) => s < day && (s.slice(5) === day.slice(5) || db.days[s].photos?.length));
  return `<section><h2>On this day & photo memories</h2><br><div class=stack>${list(a, (s) => `<button onclick="journalView=0;go('${s}')">${s} · ${esc(String(db.days[s].note || '').slice(0, 100))}${list((db.days[s].photos || []).filter(safePhoto), (p) => '<img class=memory src="' + p + '" alt="Memory">')}</button>`) || 'Photos and past anniversaries will appear here.'}</div></section>`;
}
function letters() {
  return `<section><h2>Dear future me</h2><form onsubmit="event.preventDefault();db.letters.push(formData(this));update()"><textarea required name=body placeholder="A letter to open later"></textarea><label>Open on<input type=date name=on required min="${add(today(), 1)}"></label><button class=primary>Seal letter</button></form>${list(db.letters, (l) => `<p>${esc(l.on)} · ${l.on <= today() ? esc(l.body) : 'Sealed'}</p>`)}</section>`;
}
function template() {
  pop(
    'Guided writing',
    '<div class=stack>' +
      list(
        ['Morning intentions', 'Evening reflection', 'Gratitude', 'Monthly reset', 'Year in review'],
        (s, i) => `<button onclick="insertPrompt(${i})">${s}</button>`,
      ) +
      '</div>',
  );
}
function insertPrompt(i) {
  let t = [
    'Today I want to feel…|One thing I can do…',
    'What felt good?|What was hard?|What can wait until tomorrow?',
    'A kindness I noticed…|Something I often take for granted…',
    'What helped last month?|What will I pause?|My priority next month…',
    'My favorite memory…|What changed?|What I am taking into next year…',
  ][i];
  d.note = (d.note ? d.note + '\n\n' : '') + t.replaceAll('|', '\n\n');
  change();
  $('#note').focus();
}
async function removePhoto(s, i) {
  if (!(await ask('Remove this photo?', 'Remove', { risky: true }))) return;
  entry(s).photos.splice(i, 1);
  update();
}
async function removeGoal(i) {
  let g = db.goals[i];
  if (!g || !(await ask(`Delete the goal “${g.name}”?`, 'Delete', { risky: true }))) return;
  db.goals.splice(db.goals.indexOf(g), 1);
  update();
}
async function speakNote(b) {
  let C = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!C) return toast('Use the microphone on your device keyboard.');
  if (!(await ask('Your browser may send your voice to its speech service to turn it into text. Start?', 'Start dictation'))) return;
  let r = new C(),
    s = day;
  r.onresult = (e) => {
    let x = entry(s);
    x.note = ((x.note || '') + ' ' + e.results[0][0].transcript).trim();
    save();
    if (day === s && $('#note')) $('#note').value = x.note;
  };
  r.onend = () => (b.textContent = 'Dictate');
  r.onerror = () => toast('Try your keyboard microphone.');
  r.start();
  b.textContent = 'Listening…';
}
function draw() {
  pop(
    'Handwriting',
    '<canvas width=1100 height=860></canvas><div class=between><button id=clearInk>Clear</button><button id=keepInk class=primary>Save drawing</button></div>',
  );
  let c = $('canvas'),
    g = c.getContext('2d'),
    clear = () => {
      g.fillStyle = '#fff7e9';
      g.fillRect(0, 0, c.width, c.height);
    };
  clear();
  if (safePhoto(d.ink)) {
    let im = new Image();
    im.onload = () => g.drawImage(im, 0, 0);
    im.src = d.ink;
  }
  function pt(e) {
    let b = c.getBoundingClientRect();
    return [((e.clientX - b.left) * c.width) / b.width, ((e.clientY - b.top) * c.height) / b.height];
  }
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    g.beginPath();
    g.moveTo(...pt(e));
    g.strokeStyle = '#343059';
    g.lineCap = 'round';
  };
  c.onpointermove = (e) => {
    if (c.hasPointerCapture(e.pointerId)) {
      g.lineWidth = 2 + 5 * (e.pressure || 0.5);
      g.lineTo(...pt(e));
      g.stroke();
    }
  };
  $('#clearInk').onclick = clear;
  $('#keepInk').onclick = () => {
    d.ink = c.toDataURL();
    change();
  };
}
async function addImage(f, board) {
  if (!f) return;
  let x = d,
    y = year;
  try {
    let im = await createImageBitmap(f),
      c = document.createElement('canvas'),
      k = Math.min(1, 850 / Math.max(im.width, im.height));
    c.width = im.width * k;
    c.height = im.height * k;
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    im.close();
    let src = c.toDataURL('image/jpeg', 0.78);
    if (board) db.pics.push({ year: y, src });
    else (x.photos ??= []).push(src);
    update();
  } catch {
    toast('Try a JPEG or PNG image.');
  }
}
async function printJournal() {
  if (!(await ask('Print this month of your journal, photos included? You can also save it as a PDF.', 'Print'))) return;
  let s = journalMonth || day.slice(0, 7),
    out = document.createElement('article');
  out.id = 'print';
  out.innerHTML =
    '<h1>Bloom · ' +
    esc(s) +
    '</h1>' +
    list(
      daysList()
        .reverse()
        .filter((k) => k.startsWith(s)),
      (k) => {
        let x = db.days[k];
        return (
          '<h2>' +
          k +
          ' ' +
          (faces[x.mood] || '') +
          '</h2><p>' +
          [x.intention, x.g0, x.g1, x.g2, x.note].filter(Boolean).map(esc).join('<br>') +
          '</p>' +
          list(
            [x.ink, ...(x.photos || [])].filter(safePhoto),
            (src) => '<img class=memory src="' + src + '">',
          )
        );
      },
    );
  document.body.append(out);
  Promise.all([...out.querySelectorAll('img')].map((im) => im.decode().catch(() => {}))).then(() => {
    window.print();
    out.remove();
  });
}
function goalN(g) {
  let n = g.n;
  if (g.link === 'books')
    n = db.books.filter(
      (b) =>
        b.finished &&
        (g.start ? b.finished >= g.start : b.finished.startsWith(String(g.year))) &&
        (!g.end || b.finished <= g.end),
    ).length;
  else if (g.link === 'savings') n = db.savings || 0;
  else if (g.link === 'craft') n = db.craft?.finished || 0;
  else if (g.link === 'steps') n = g.steps.filter((t) => t.done).length;
  else if (g.link?.startsWith('h'))
    n = daysList().filter(
      (s) =>
        (g.start ? s >= g.start : s.startsWith(String(g.year))) &&
        (!g.end || s <= g.end) &&
        db.days[s].done.includes(+g.link.slice(1)),
    ).length;
  return num(n, 1e9);
}
function goals() {
  return `<div class=between><h1>Goals for ${year}</h1><div class=row><button onclick="year--;render()">‹</button><button onclick="year++;render()">›</button></div></div>
<section>${db.savingsTarget ? row('Pocketbook savings', '$' + num(db.savings, 1e9) + ' / $' + num(db.savingsTarget, 1e9)) + meter(db.savings, db.savingsTarget) : ''}<form onsubmit="event.preventDefault();addGoal(this)"><label>What are you working toward?<input name=titleText required maxlength=90 placeholder="Read 24 books"></label>
<div class=row><label>Target<input name=total required type=number min=1 max=100000000 value=1></label><label>Period<select name=period>${options(['Annual', 'Quarterly', 'Monthly', 'Weekly', 'Custom'])}</select></label></div>
<details><summary>Dates & automatic progress</summary><div class=row><label>Start<input type=date name=start value="${year === +today().slice(0, 4) ? today() : year + '-01-01'}"></label><label>Deadline<input type=date name=end></label></div>
<label>Count<select name=link><option value="">Manual</option><option value="steps">Completed milestones</option><option value="books">Books finished this year</option><option value="savings">Pocketbook savings</option><option value="craft">Finished Dabble projects</option>${list(
    db.habits.filter((h) => !h.archived),
    (h) => option('h' + h.id, h.name + ' · days completed'),
  )}</select></label></details><button class=primary>+ Add goal</button></form></section>
${list(db.goals, (g, i) => {
  if (g.year !== year) return '';
  let n = goalN(g),
    days = Math.round((date(g.end) - date(today())) / 86400000);
  return `<section><div class=between><div class=goal><h2>${esc(g.name)}</h2><small>${n} / ${g.total} · ${n >= g.total ? 'Complete ✓' : g.end ? esc(g.end) + ' · ' + (days >= 0 ? days + ' days left' : 'Past deadline') : ''}</small></div>${g.link ? '' : `<button onclick="db.goals[${i}].n=Math.max(0,${n}-1);update()">−</button><button onclick="db.goals[${i}].n++;update()">+</button>`}<button aria-label="Delete goal" onclick="removeGoal(${i})">×</button></div>${meter(n, g.total)}<details><summary>Milestones & subtasks</summary>${list(g.steps, (t, j) => `<label class=block><input type=checkbox ${t.done ? 'checked' : ''} onchange="db.goals[${i}].steps[${j}].done=checked;update()">${esc(t.name)}</label>`)}<form class=row onsubmit="event.preventDefault();db.goals[${i}].steps.push({name:this.task.value,done:false});update()"><input name=task required placeholder="Next step"><button>Add</button></form><label>Deadline<input type=date value="${esc(g.end)}" onchange="db.goals[${i}].end=value;update()"></label></details></section>`;
})}${board()}`;
}
function addGoal(f) {
  let v = formData(f),
    s = v.start || year + '-01-01',
    dt = date(s);
  if (+s.slice(0, 4) !== year) return toast('Choose a start date in ' + year);
  if (!v.end) {
    if (v.period === 'Custom') return toast('Choose a deadline.');
    let m = dt.getMonth();
    v.end =
      v.period === 'Weekly'
        ? add(s, 6)
        : key(
            new Date(
              year,
              v.period === 'Monthly' ? m + 1 : v.period === 'Quarterly' ? Math.ceil((m + 1) / 3) * 3 : 12,
              0,
            ),
          );
  }
  if (v.end < s) return toast('Choose a deadline after the start.');
  db.goals.push({ ...v, year, name: v.titleText, total: +v.total, start: s, n: 0, steps: [] });
  update();
}
let selection = -1;
const backdrops = ['Plum', 'Sage', 'Night', 'Blush'];
function board() {
  let a = db.pics[selection];
  return `<section><div class=between><h2>Vision board</h2><select aria-label="Background" class=short onchange="db.background=value;update()">${options(backdrops, db.background)}</select></div>
<div class="board b${backdrops.indexOf(db.background)}">${list(db.pics, (p, i) => (p.year !== year ? '' : `<button data-item="${i}" aria-label="Board item ${i + 1}" class="piece ${selection === i ? 'selected' : ''}" style="left:${num(p.x ?? (i % 3) * 31 + 3, 85)}%;top:${num(p.y ?? (Math.floor(i / 3) % 3) * 31 + 2, 85)}%;width:${num(p.w || 25, 58)}%;transform:rotate(${Number(p.rotate) || 0}deg)">${p.src ? '<img draggable=false alt="Vision board" src="' + p.src + '">' : esc(p.text)}</button>`))}</div>
<div class="row wrap"><button onclick="$('#boardImage').click()">+ Photo</button><input hidden id=boardImage type=file accept="image/*" onchange="addImage(this.files[0],true)"><button onclick="newPiece()">+ Text</button>${list(['🌙', '✨', '🌻', '💙', '🦋', '🎯'], (s) => `<button onclick="newPiece('${s}')">${s}</button>`)}<button onclick="db.pics.filter(p=>p.year===year).forEach((p,i)=>Object.assign(p,{x:i%3*31+3,y:Math.floor(i/3)%3*31+2,w:24,rotate:0}));update()">Arrange</button></div>
${a?.year === year ? `<div class=row><label>Size<input type=range min=10 max=55 value="${num(a.w || 25)}" onchange="db.pics[selection].w=+value;update()"></label><label>Tilt<input type=range min=-35 max=35 value="${Number(a.rotate) || 0}" onchange="db.pics[selection].rotate=+value;update()"></label><button onclick="db.pics.splice(selection,1);selection=-1;update()">Remove</button></div>` : '<small>Drag items to move them. Select one to resize or rotate.</small>'}</section>`;
}
async function newPiece(text) {
  text = text || (await ask('What should it say?', 'Add', { field: 'A word, a quote, a plan' }));
  if (text) {
    selection = db.pics.length;
    db.pics.push({ year, text: text.slice(0, 100), w: text.length < 5 ? 15 : 30 });
    update();
  }
}
function wireBoard() {
  document.querySelectorAll('.piece').forEach((el) => {
    let box,
      dx,
      dy,
      p = db.pics[+el.dataset.item];
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      box = el.parentNode.getBoundingClientRect();
      dx = e.clientX - box.left - el.offsetLeft;
      dy = e.clientY - box.top - el.offsetTop;
      selection = +el.dataset.item;
    };
    el.onpointermove = (e) => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      let x = num(e.clientX - box.left - dx, box.width - el.offsetWidth),
        y = num(e.clientY - box.top - dy, box.height - el.offsetHeight);
      p.x = (x / box.width) * 100;
      p.y = (y / box.height) * 100;
      el.style.left = p.x + '%';
      el.style.top = p.y + '%';
    };
    el.onpointerup = () => update();
    el.onkeydown = (e) => {
      if (e.key === 'Enter') {
        selection = +el.dataset.item;
        render();
      }
    };
  });
}
let period = 7;
function progress() {
  let keys = dates(period, day).filter((s) =>
      period === 366 ? s.startsWith(day.slice(0, 4)) : period === 31 ? s.startsWith(day.slice(0, 7)) : true,
    ),
    a = keys.map((s) => db.days[s]).filter(Boolean),
    avg = (x) => (x.length ? (x.reduce((s, n) => s + n, 0) / x.length).toFixed(1) : '–'),
    values = (k) => a.map((x) => x[k]).filter(Number.isFinite);
  let pairs = a.filter((x) => x.sleep != null && x.energy != null),
    long = pairs.filter((x) => x.sleep >= db.sleepGoal),
    short = pairs.filter((x) => x.sleep < db.sleepGoal);
  let counts = db.habits
    .filter((h) => !h.archived)
    .map((h) => {
      let n = keys.filter((k) => db.days[k]?.done.includes(h.id)).length,
        t = keys.filter((k) => !skipped(h, k)).length;
      if (h.week) t = Math.min(t, Math.ceil(keys.length / 7) * h.week);
      return { h, n, t };
    })
    .sort((x, y) => y.n - x.n);
  return `<div class=between><h1>Your forest</h1><button onclick="gardenShop()">Garden shop</button></div><section class=calm><div class=between><div><h2>${date(day.slice(0, 7) + '-01').toLocaleDateString('en-US', { month: 'long' })} in review</h2><small>Your month on one page</small></div><button class=primary onclick="monthReview()">Open</button></div></section><div class=row>${list(['Week', 'Month', 'Year to date'], (s, i) => `<button class="${period === [7, 31, 366][i] ? 'active' : ''}" onclick="period=${[7, 31, 366][i]};render()">${s}</button>`)}</div><section><h2>Patterns through ${day}</h2>
 <p>${a.reduce((s, x) => s + x.done.length, 0)} check-ins · ${a.filter((x) => x.note || x.g0).length} reflections · ${a.reduce((s, x) => s + Math.max(num(x.minutes), num(x.bodyMinutes)), 0)} active minutes</p>
 ${list(['mood', 'sleep', 'energy'], (k, i) => {
   let v = values(k).map((n) => (i === 0 ? n + 1 : n));
   return (
     row(['Mood', 'Sleep', 'Energy'][i], avg(v) + [' / 5', ' h', ' / 10'][i] + ' · ' + v.length + ' logs') +
     (v.length ? '<div class=bars>' +
     list(keys.slice().reverse(), (s) => {
       let n = db.days[s]?.[k];
       return `<span title="${s} · ${n == null ? '–' : num(n) + (i === 0 ? 1 : 0)}" style="height:${n == null ? 2 : num(((+n + (i === 0 ? 1 : 0)) * 100) / [5, 12, 10][i], 100)}%;background:${n == null ? '#56566a' : colors[i]}"></span>`;
     }) +
     '</div>' : `<p class=quiet>${['Pick a face in your journal and your mood shows up here.', 'Drag the moon in the garden after you wake up.', 'Slide the energy bar in your journal at the end of the day.'][i]}</p>`)
   );
 })}
 ${long.length >= 3 && short.length >= 3 ? `<p>Average energy was ${avg(long.map((x) => x.energy))}/10 on ${long.length} days you met your sleep goal and ${avg(short.map((x) => x.energy))}/10 on ${short.length} shorter nights.</p>` : ''}
 <p>${counts[0]?.n ? 'Most logged · ' + esc(counts[0].h.name) + ' (' + counts[0].n + ' days)' : ''}</p><p>${a.reduce((s, x) => s + num(x.focus), 0)} focus minutes · ${a.reduce((s, x) => s + num(x.mindful), 0)} mindful minutes · ${db.books.filter((b) => keys.includes(b.finished)).length} books finished</p>
 ${
   period === 366
     ? '<h3>Year in review</h3>' +
       row(
         'Goals reached',
         db.goals.filter((g) => g.year === +day.slice(0, 4) && goalN(g) >= g.total).length,
       ) +
       row('Active days', a.filter((x) => x.done.length).length) +
       row(
         'Photo memories',
         a.reduce((n, x) => n + (x.photos?.length || 0), 0),
       ) +
       '<button onclick="journalView=0;tab(1);insertPrompt(4)">Write a year-end reflection</button>'
     : ''
 }
 <details><summary>Habit breakdown</summary>${list(counts, ({ h, n, t }) => row(esc(h.name), n + ' / ' + t + ' · ' + streak(h) + ' streak') + meter(n, t))}</details></section>${historyCard()}${tree().replace('<h1>Your forest</h1>', '')}${books()}`;
}
function monthReview(m = day.slice(0, 7)) {
  let first = date(m + '-01'),
    keys = Array.from({ length: new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() }, (_, i) => add(m + '-01', i)).filter((s) => s <= today()),
    a = keys.map((s) => [s, db.days[s]]).filter((x) => x[1]),
    v = (k) => a.map((x) => x[1][k]).filter(Number.isFinite),
    avg = (x) => (x.length ? (x.reduce((s, n) => s + n, 0) / x.length).toFixed(1) : ''),
    active = a.filter(([, x]) => x.done.length),
    top = db.habits.map((h) => ({ h, n: a.filter(([, x]) => x.done.includes(h.id)).length })).filter((x) => x.n).sort((x, y) => y.n - x.n).slice(0, 3),
    good = a.flatMap(([s, x]) => [x.g0, x.g1, x.g2].filter(Boolean).map((t) => [s, t])),
    best = a.filter(([, x]) => x.mood === 4).map((x) => x[0]),
    pics = a.flatMap(([, x]) => (x.photos || []).filter(safePhoto)).slice(-4),
    read = db.books.filter((b) => b.finished?.startsWith(m)),
    prev = add(m + '-01', -1).slice(0, 7),
    name = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    moodAvg = avg(v('mood').map((n) => n + 1));
  pop(
    name,
    `<div class=between><button onclick="monthReview('${prev}')">Earlier month</button>${m < today().slice(0, 7) ? `<button onclick="monthReview('${add(m + '-28', 7).slice(0, 7)}')">Later month</button>` : ''}</div>${
      a.length && (active.length || good.length || v('mood').length || v('sleep').length)
        ? `<p class=lead>You checked in on ${active.length} of ${keys.length} days${active.length ? `, with ${active.reduce((n, [, x]) => n + x.done.length, 0)} habits done` : ''}.</p>
<div class=monthdots aria-hidden=true>${list(keys, (s) => { let n = db.days[s]?.done.length || 0; return `<i style="background:${n ? 'hsl(246 68% ' + Math.min(83, 40 + n * 6) + '%)' : '#343444'}"></i>`; })}</div>
${top.length ? '<h3>What you kept up</h3>' + list(top, ({ h, n }) => row(esc(h.name), n + (n === 1 ? ' day' : ' days')) + meter(n, keys.length)) : ''}
${moodAvg || avg(v('sleep')) || avg(v('energy')) ? '<h3>How it felt</h3>' : ''}${moodAvg ? row('Mood', moodAvg + ' of 5') : ''}${avg(v('sleep')) ? row('Sleep', avg(v('sleep')) + ' hours a night') : ''}${avg(v('energy')) ? row('Energy', avg(v('energy')) + ' of 10') : ''}${best.length ? row('Great days', best.map((s) => +s.slice(8)).join(', ')) : ''}
${good.length ? '<h3>Good things you wrote down</h3>' + list(good.slice(-5), ([s, t]) => `<p class=good>${esc(t)} <small>${date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></p>`) : ''}
${read.length ? '<h3>Finished reading</h3>' + list(read, (b) => `<p class=good>${esc(b.title)}</p>`) : ''}
${pics.length ? '<h3>Photos</h3><div class=monthpics>' + list(pics, (p) => `<img alt="Photo from ${esc(name)}" src="${p}">`) + '</div>' : ''}`
        : '<p class=lead>Nothing logged this month yet. Tick a habit in the garden and this page starts to fill in.</p>'
    }`,
  );
}
function books() {
  return `<section><h2>Bookshelf</h2>${list(Array.isArray(db.currentBooks)?db.currentBooks:[], b=>row(esc(b.title),num(b.progress,100)+'%')+meter(b.progress,100))}<p>${db.books.length} finished · ${db.books.filter((b) => b.finished?.startsWith(day.slice(0, 4))).length} this year</p><div class=shelf>${list(db.books.slice(-9), (b, i) => `<span style="background:${colors[i % 8]}">${esc(b.title)}</span>`)}</div><button onclick="${db.links.read?'connectedApps()':'connectShelf()'}">${db.links.read?"Manage Book Nook":"Connect Book Nook"}</button></section>`;
}
