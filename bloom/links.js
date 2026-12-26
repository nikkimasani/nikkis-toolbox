const cf = location.hostname.includes('pages.dev'),
  desktop = navigator.userAgent.includes('Electron');
const linkUrls = {
  focus: 'https://focus-nook.nikkimasani.workers.dev/',
  money: cf
    ? 'https://pocketbook-cloudflare.nikkimasani.workers.dev/'
    : 'https://pocketbook-seven.vercel.app/',
  show: cf ? 'https://plugged-in-cloudflare.pages.dev/' : 'https://plugged-in-six.vercel.app/',
};
let portal, portalKey;
function launch(k) {
  let url = linkUrls[k] + '?bloom=1';
  if (k === 'show') {
    let x = entry(today());
    url +=
      '#' +
      [x.done.length, db.habits.filter((h) => due(h, today())).length, x.water, db.target]
        .map((v) => num(v))
        .join('-');
  }
  portalKey = k;
  portal = open(url, '_blank');
}
function connectedApps() {
  pop(
    'Connected apps',
    `<p><small>You control each connection. Imported summaries become part of your Bloom backup.</small></p>
<div class=stack>${list(
      [
        ['work', 'Body Compass', 'Completed workouts and minutes'],
        ['craft', 'Dabble', 'Project counts and hobby progress'],
        ['plan', 'Hobonichi', 'Selected day’s title and written notes'],
        ['read', 'Book Nook', 'Current progress, finished books and reading days in this Toolbox browser'],
      ],
      ([k, title, desc]) =>
        `<div>${row(title, '')}<small>${desc}</small><button class=wide onclick="toggleLink('${k}')">${db.links[k] ? 'Disconnect' : 'Connect'}</button></div>`,
    )}
<button onclick="refreshLinks(true)">Refresh connected apps</button>
<small>Body Compass, Dabble and Hobonichi require a signed-in account. Book Nook reads the local /reader/ library on the same Toolbox website.</small>
${db.craft ? '<p>Dabble · ' + num(db.craft.finished) + ' finished, ' + num(db.craft.active) + ' in progress</p>' : ''}
<button onclick="launch('focus')">Import Focus Nook minutes ↗</button><button onclick="launch('money')">Import Pocketbook goal totals ↗</button>
<small>Approve the transfer in the other app. If a code appears, paste it below.</small><form onsubmit="event.preventDefault();acceptCode(this.code.value)"><input name=code placeholder="Bloom transfer code" required><button>Import code</button></form>
<small>Plugged In receives only today’s habit and water counts when you tap below.</small>
<button onclick="launch('show')">Open morning summary in Plugged In ↗</button></div>`,
  );
}
function toggleLink(k) {
  if (db.links[k]) {
    db.links[k] = false;
    if(k==='read') db.currentBooks=[];
    update();
    connectedApps();
    return;
  }
  if (k !== 'read' && !auth) return login();
  if (k === 'read') return connectShelf();
  db.links[k] = true;
  save();
  refreshLinks(true);
}
function acceptCode(s) {
  try {
    let [type, dateStr, x, y] = s.trim().split('|');
    if (type === 'BloomBooks') {
      let rows = JSON.parse(s.trim().slice(11));
      if (!Array.isArray(rows)) throw Error();
      db.hidden = db.hidden.filter(w=>w!=='Reading');
      db.books = rows.map((b) => ({
        title: String(b.title || 'Book').slice(0, 200),
        finished: validDate(b.finished) ? b.finished : '',
      }));
      for (let b of db.books) {
        if (b.finished && b.finished <= today() && !db.days[b.finished]?.skipNook && !entry(b.finished).done.includes(4))
          entry(b.finished).done.push(4);
      }
    } else if (type === 'BloomFocus' && validDate(dateStr) && dateStr <= today() && Number.isFinite(+x)) {
      let v = entry(dateStr);
      v.focus = num(x, 1440);
      let h = db.habits.find((a) => a.id === 6);
      if (v.focus > 0 && h && !v.done.includes(6)) v.done.push(6);
    } else if (type === 'BloomSavings' && Number.isFinite(+x) && Number.isFinite(+y)) {
      db.savings = num(x, 1e9);
      db.savingsTarget = num(y, 1e9);
    } else throw Error();
    change();
    toast('Imported successfully');
  } catch {
    toast('Invalid transfer code');
  }
}
window.addEventListener('message', (e) => {
  if (
    portal &&
    e.source === portal &&
    e.origin === new URL(linkUrls[portalKey]).origin &&
    typeof e.data === 'string' &&
    e.data.startsWith(portalKey === 'focus' ? 'BloomFocus|' : 'BloomSavings|')
  ) {
    acceptCode(e.data);
    portal = null;
  }
});
// Read only catalog metadata. Never create or upgrade the reader database.
async function nookSnapshot() {
  const books = await new Promise((resolve, reject) => {
    const req = indexedDB.open('ReadVaultDB');
    req.onupgradeneeded = () => req.transaction.abort();
    req.onerror = req.onblocked = () => reject(Error('Reader unavailable'));
    req.onsuccess = () => {
      const db = req.result, rows = [];
      try {
        const tx = db.transaction('books');
        tx.oncomplete = () => resolve(rows);
        tx.onabort = () => reject(tx.error);
        const cursor = tx.objectStore('books').openCursor();
        cursor.onsuccess = () => {
          const c = cursor.result;
          if (!c) return;
          const b = c.value;
          if (b?.title && !b.generalJournal) {
            const progress = Math.max(0,Math.min(100,Math.round(+b.progress || 0)));
            const done = ['read','complete'].includes(b.status) || progress === 100 || (!b.status && !!b.dateFinished);
            const current = !done && (['current','reading'].includes(b.status) || (progress > 0 && (!b.status || b.status === 'active')));
            const finished = String(b.dateFinished || '').slice(0,10);
            rows.push({title:String(b.title),author:String(b.author || ''),progress,done,current,
              finished:done && /^\d{4}-\d\d-\d\d$/.test(finished) ? finished : ''});
          }
          c.continue();
        };
      } catch (e) { reject(e); }
      finally { db.close(); }
    };
  });
  const days = new Set();
  for (const s of JSON.parse(localStorage.getItem('bn2:sessions') || '[]'))
    if (s?.seconds > 0 && /^\d{4}-\d\d-\d\d$/.test(s.date)) days.add(s.date);
  for (const b of books) if (b.finished) days.add(b.finished);
  return {books, days};
}

let checkingShelf = false;
async function connectShelf() {
  if(checkingShelf || locked)return;
  checkingShelf = true;
  const state = db;
  pop('Book Nook','<p role="status">Checking your Toolbox library…</p>');
  try {
    const snapshot=await nookSnapshot();
    if(locked || db!==state || !modal.open)return;
    if(!snapshot.books.length) throw Error();
    db.links.read=true;
    db.hidden=db.hidden.filter(w=>w!=='Reading');
    applyShelf(snapshot);
    change();
    toast('Book Nook connected · '+db.currentBooks.length+' reading · '+db.books.length+' finished');
  } catch {
    if(!locked && db===state && modal.open) pop('Book Nook', `<p>No library found here. Open Book Nook in this same Toolbox and browser, load your books, then retry.</p>
      <div class=stack><a href="${desktop?'https://reader-hub-rust.vercel.app/':'/reader/'}" target="_blank" rel="noopener">Open Book Nook ↗</a><button onclick="connectShelf()">Retry</button><button onclick="connectedApps()">Connected apps</button></div>`);
  } finally {checkingShelf=false}
}
async function readShelf() {
  const state = db;
  const {books,days} = await nookSnapshot();
  if (locked || state !== db || !db.links.read) return;
  if (!books.length && db.books.length) throw Error('Empty library');
  applyShelf({books,days});
}
function applyShelf({books,days}){
  if(!db.nookCardEnabled){
    db.hidden=db.hidden.filter(w=>w!=='Reading');
    db.nookCardEnabled=true;
  }
  db.books = books.filter(b=>b.done);
  db.currentBooks = books.filter(b=>b.current);
  for (const date of days) {
    if (!validDate(date) || date > today() || db.days[date]?.skipNook) continue;
    const v = entry(date);
    if (!v.done.includes(4)) v.done.push(4);
  }
}
window.addEventListener('focus',()=>{if(!locked && db?.links?.read && !modal.open)refreshLinks()});
window.addEventListener('storage',e=>{
  if(e.key==='bn2:sessions' && !locked && db?.links?.read && !modal.open) refreshLinks();
});
let refreshing = false;
async function refreshLinks(manual = false) {
  if (locked || refreshing || !Object.values(db.links).some(Boolean)) return;
  refreshing = true;
  let before = JSON.stringify(db),
    failed = [];
  for (let k of ['work', 'plan', 'craft', 'read'])
    if (db.links[k])
      try {
        if (k === 'read') {
          await readShelf();
          continue;
        }
        if (!auth) {
          if (manual) throw Error();
          continue;
        }
        await session();
        let id = auth.user.id,
          s = day;
        if (k === 'work') {
          let rows = await api(
            '/rest/v1/workout_sessions?user_id=eq.' +
              id +
              '&select=started_at,completed_at&completed_at=not.is.null&order=completed_at.desc&limit=365',
          );
          let totals = {};
          for (let x of rows) {
            let t = key(new Date(x.completed_at));
            if (validDate(t) && t <= today())
              totals[t] =
                (totals[t] || 0) +
                num(Math.round((Date.parse(x.completed_at) - Date.parse(x.started_at)) / 60000), 1440);
          }
          for (let [t, n] of Object.entries(totals)) {
            let v = entry(t);
            v.bodyMinutes = n;
            if (!v.done.includes(1)) v.done.push(1);
          }
        }
        if (k === 'craft') {
          let [r] = await api('/rest/v1/dabble_states?user_id=eq.' + id + '&select=data&limit=1');
          if (!r) throw Error();
          let a = r.data.projects || [];
          db.craft = {
            finished: a.filter((p) => p.status === 'finished').length,
            active: a.filter((p) => p.status === 'inprogress').length,
          };
        }
        if (k === 'plan') {
          let a = await api(
            '/rest/v1/hobonichi_pages?user_id=eq.' + id + '&select=date,data&date=like.*' + s + '&limit=12',
          );
          entry(s).planner = a
            .filter((r) => !r.data.deleted)
            .map((r) =>
              [r.data.title, ...(r.data.texts || []).map((t) => t.text || t.content)]
                .filter(Boolean)
                .join(' · '),
            )
            .join('\n')
            .slice(0, 3000);
        }
      } catch {
        failed.push({ read: 'Book Nook', craft: 'Dabble', work: 'Body Compass', plan: 'Planner' }[k]);
      }
  refreshing = false;
  if (before !== JSON.stringify(db)) {
    save();
    if (!document.activeElement.matches('textarea,input') && !modal.open) render();
  }
  if (manual) {
    render();
    connectedApps();
    toast(failed.length ? 'Unavailable · ' + failed.join(', ') : 'Connected apps refreshed');
  }
}
function reminders() {
  pop(
    'Reminders',
    `<p>Reminders run while Bloom is open. Use calendar export for alerts when it’s closed. Times follow your device.</p>
<button onclick="enableAlerts()">${db.notify ? 'Turn off notifications' : 'Enable notifications'}</button><button onclick="calendarExport()">Export calendar</button>
<div class=row><label>Quiet from<input type=time value="${esc(db.quietFrom || '22:00')}" onchange="db.quietFrom=value;save()"></label><label>Until<input type=time value="${esc(db.quietTo || '07:00')}" onchange="db.quietTo=value;save()"></label></div>
<h3>Medication & supplements</h3>${list(db.meds, (m, i) => row(esc(m.name) + ' · ' + esc(m.time), `<button onclick="db.meds.splice(${i},1);save();reminders()">Remove</button>`))}
<form onsubmit="event.preventDefault();db.meds.push({...formData(this),id:uid()});save();reminders()"><input name=name required placeholder="Name"><input type=time name=time required><button class=primary>Add reminder</button></form><p><button onclick="manage()">Set habit reminders</button></p>`,
  );
}
async function enableAlerts() {
  if (db.notify) db.notify = false;
  else
    try {
      db.notify = (await Notification.requestPermission()) === 'granted';
      if (!db.notify) throw Error();
    } catch {
      return toast('Notifications unavailable. Try calendar export.');
    }
  save();
  reminders();
}
function reminderList() {
  return [...db.habits.filter((h) => h.time && !h.archived), ...db.meds];
}
let notified = '';
async function checkAlerts() {
  if (locked || !db.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  let now = new Date().toTimeString().slice(0, 5),
    a = db.quietFrom || '22:00',
    b = db.quietTo || '07:00';
  if ((a < b ? now >= a && now < b : a !== b && (now >= a || now < b)) || notified === today() + now) return;
  if (
    !reminderList().some(
      (m) =>
        m.time === now &&
        (m.days
          ? due(m, today()) && !db.days[today()]?.done.includes(m.id)
          : !db.days[today()]?.taken?.includes(m.id)),
    )
  )
    return;
  notified = today() + now;
  let opt = { body: 'Time for a scheduled check-in.', tag: 'bloom-reminder' };
  try {
    let sw = await navigator.serviceWorker?.getRegistration();
    if (sw) await sw.showNotification('Bloom', opt);
    else new Notification('Bloom', opt);
  } catch {
    toast('Time for a scheduled check-in.');
  }
}
function calendarExport() {
  let a = reminderList();
  if (!a.length) return toast('Add a reminder first.');
  let lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bloom//Reminders//EN'];
  for (let m of a) {
    let s = today();
    for (let i = 0; i < 7 && m.days && !scheduled(m, s); i++) s = add(s, 1);
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + uid() + '@bloom',
      'DTSTAMP:' + new Date().toISOString().replaceAll(/[-:]/g, '').split('.')[0] + 'Z',
      'DTSTART:' + s.replaceAll('-', '') + 'T' + m.time.replace(':', '') + '00',
      'DURATION:PT5M',
      'SUMMARY:Bloom check-in',
      'RRULE:FREQ=' +
        (m.days
          ? 'WEEKLY;BYDAY=' + m.days.map((j) => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][j]).join(',')
          : 'DAILY'),
      'BEGIN:VALARM',
      'TRIGGER:PT0S',
      'ACTION:DISPLAY',
      'DESCRIPTION:Bloom reminder',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  let el = document.createElement('a');
  el.href = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar' }));
  el.download = 'Bloom.ics';
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 3000);
}
