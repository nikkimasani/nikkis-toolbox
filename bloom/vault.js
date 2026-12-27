// Only ciphertext leaves this device. Local history uses the same lock as the current record.
const endpoint = 'https://bazjlrualnmbanmhiuau.supabase.co',
  pub = 'sb_publishable_ez3TVctnbFIUHqr_dMOUeQ_5WpsYEHs';
const enc = new TextEncoder(),
  dec = new TextDecoder(),
  randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
function b64(bytes) {
  let t = '';
  for (let i = 0; i < bytes.length; i += 16384) t += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(t);
}
const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function derive(password, salt = b64(randomBytes(16))) {
  let base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return {
    salt,
    key: await crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: un64(salt), iterations: 600000 },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    ),
  };
}
async function wrap(value, k) {
  if (!k) return { plain: value };
  let iv = randomBytes(12);
  return {
    salt: k.salt,
    iv: b64(iv),
    cipher: b64(
      new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, enc.encode(value))),
    ),
  };
}
async function unwrap(r, k) {
  if (r.plain != null) return r.plain;
  return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(r.iv) }, k.key, un64(r.cipher)));
}
let storeDB,
  localKey,
  cloudKey,
  auth,
  cloudBusy = false,
  pendingConflict = null,
  queue = Promise.resolve(),
  lastSaved = '',
  lastStamp = 0,
  dirty = false,
  remoteRev = 0,
  owner = '',
  syncState = 'Local only',
  pushTimer,
  locked = true,
  stale = false,
  writeError = false;
const status = (s) => {
  syncState = s;
  let el = $('#syncStatus');
  if (el) el.textContent = s;
};
function readLocal() {
  return new Promise((ok, no) => {
    let r = storeDB.transaction('vault').objectStore('vault').get('current');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
let historyRows = [],
  stamp = '';
async function commit(raw, remember = true) {
  if (stale) throw Error('Another tab has changed Bloom. Export this copy and reload.');
  let envelope = await wrap(raw, localKey);
  let rows = historyRows.slice();
  if (
    remember &&
    lastSaved &&
    raw !== lastSaved &&
    currentEnvelope &&
    (!rows.length || Date.now() - lastStamp > 1200)
  ) {
    rows.unshift({ time: Date.now(), value: currentEnvelope });
    rows = rows.slice(0, 8);
    lastStamp = Date.now();
  }
  let next = uid(),
    record = { stamp: next, envelope, rows, dirty, owner, remoteRev };
  await new Promise((ok, no) => {
    let tx = storeDB.transaction('vault', 'readwrite'),
      s = tx.objectStore('vault'),
      get = s.get('current');
    get.onsuccess = () => {
      if ((get.result?.stamp || '') !== stamp) {
        stale = true;
        tx.abort();
        return;
      }
      s.put(record, 'current');
    };
    tx.oncomplete = ok;
    tx.onabort = () =>
      no(
        Error(
          stale
            ? 'Another tab saved changes. Export this copy before reloading.'
            : 'Storage full or unavailable. Export a backup.',
        ),
      );
  });
  stamp = next;
  lastSaved = raw;
  historyRows = rows;
  currentEnvelope = envelope;
  writeError = false;
  $('#warning').textContent = '';
}
let currentEnvelope;
function persist(remember = true) {
  let raw = JSON.stringify(db);
  queue = queue
    .then(() => commit(raw, remember))
    .catch((e) => {
      writeError = true;
      $('#warning').textContent = e.message;
    });
  return queue;
}
function save() {
  if (locked) return false;
  dirty = true;
  persist();
  clearTimeout(pushTimer);
  if (auth) pushTimer = setTimeout(syncCloud, 2600);
  return true;
}
function update() {
  save();
  render();
}
async function boot() {
  try {
    storeDB = await new Promise((ok, no) => {
      let r = indexedDB.open('BloomGardenV2', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('vault');
      r.onblocked = () => no(Error('Close other Bloom tabs first'));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    let r = await readLocal();
    if (r) {
      stamp = r.stamp;
      currentEnvelope = r.envelope;
      historyRows = r.rows;
      dirty = r.dirty;
      remoteRev = r.remoteRev;
      owner = r.owner;
      if (r.envelope.cipher) return unlockPage();
      db = normalize(JSON.parse((lastSaved = r.envelope.plain)));
    } else {
      let old = localStorage.getItem('bloom1');
      db = normalize(old ? JSON.parse(old) : db);
      dirty = !!old;
      await commit(JSON.stringify(db), false);
      if (old) localStorage.removeItem('bloom1');
    }
    locked = false;
    render();
  } catch (e) {
    $('#warning').textContent =
      'Bloom could not open this device’s saved data. Your copy has been left in place. ' + e.message;
  }
}
function unlockPage() {
  document.querySelector('header').hidden = true;
  $('main').innerHTML =
    '<section class=unlock><h1>Bloom is locked</h1><form onsubmit="event.preventDefault();unlock(this)"><label>Device passphrase<input type=password name=secret required autocomplete=current-password></label><button class=primary>Unlock</button></form></section>';
}
async function unlock(f) {
  try {
    let k = await derive(f.secret.value, currentEnvelope.salt);
    let raw = await unwrap(currentEnvelope, k);
    db = normalize(JSON.parse(raw));
    lastSaved = raw;
    localKey = k;
    locked = false;
    document.querySelector('header').hidden = false;
    render();
  } catch {
    toast('Could not unlock. Check your passphrase.');
  }
}
async function lockNow() {
  await queue;
  if (!writeError && localKey) location.reload();
}
async function setLock(f) {
  let v = formData(f);
  if (v.secret !== v.again) return toast('Those two passphrases don’t match.');
  await queue;
  let k = await derive(v.secret),
    rows = [];
  for (let h of historyRows) rows.push({ ...h, value: await wrap(await unwrap(h.value, localKey), k) });
  localKey = k;
  historyRows = rows;
  await persist(false);
  if (!writeError) {
    localStorage.removeItem('bloom1');
    modal.close();
    toast('Device lock enabled. Keep your passphrase safe.');
  }
}
function vaultMenu() {
  pop(
    'Privacy & backups',
    `<div class=stack><small id=syncStatus>${esc(syncState)}</small>
${auth ? '<button onclick="syncCloud(true)">Sync now</button><button onclick="cloudHistory()">Cloud history</button><button onclick="disconnect()">Disconnect on this device</button>' : '<button class=primary onclick="login()">Connect encrypted sync</button>'}
${localKey ? '<button onclick="lockNow()">Lock now</button><small>Locks after five minutes away or when reopened.</small>' : '<details><summary>Lock this device</summary><form onsubmit="event.preventDefault();setLock(this)"><p>Encrypt this local copy and its history. A lost passphrase cannot be reset.</p><input name=secret required type=password minlength=12 placeholder="At least 12 characters"><input name=again type=password required placeholder="Repeat passphrase"><button>Enable lock</button></form></details>'}
<button onclick="versions()">Undo & recovery</button><button onclick="ask(\'Save a copy anyone can open? It includes your private notes and photos.\',\'Save copy\').then(ok=>ok&&backup())">Export backup</button>
<label>Restore a backup<input type=file accept=".json" onchange="restore(this.files[0])"></label><button onclick="modal.close();go(today())">Return to today</button></div>`,
  );
}
async function restore(file) {
  if (!file) return;
  try {
    let x = normalize(JSON.parse(await file.text()));
    if (await ask('Replace everything in Bloom with this backup?', 'Replace', { risky: true })) {
      lastStamp = 0;
      db = x;
      change();
    }
  } catch {
    toast('That file isn’t a Bloom backup. Nothing changed.');
  }
}
function versions() {
  pop(
    'Recovery',
    `<p>Open an earlier local save. Restoring replaces the current copy.</p><div class=stack>${list(historyRows, (h, i) => `<button onclick="rewind(${i})">${i === 0 ? 'Undo last change · ' : ''}${new Date(h.time).toLocaleString()}</button>`) || 'No earlier versions yet.'}</div>`,
  );
}
async function rewind(i) {
  await queue;
  if (!historyRows[i] || !(await ask('Go back to this version? It replaces what you have now.', 'Go back', { risky: true }))) return;
  let raw = await unwrap(historyRows[i].value, localKey);
  lastStamp = 0;
  db = normalize(JSON.parse(raw));
  change();
}
function login() {
  pop(
    'Encrypted sync',
    `<p>Use your Nikki’s Ventures account. Only encrypted Bloom backups are uploaded. Keep the same separate sync passphrase on every device. It cannot be recovered.</p><form onsubmit="event.preventDefault();connect(this,event.submitter.value)"><input required type=email name=email placeholder="Email" autocomplete=username><input required type=password name=password placeholder="Account password" autocomplete=current-password><input required type=password name=secret minlength=12 placeholder="Sync passphrase · 12+ characters" autocomplete=off><div class=row><button class=primary value=in>Sign in & sync</button><button value=new>Create account</button></div><p id=authMsg role=status></p></form><small>Sign in again after reopening. Entries remain local when disconnected.</small>`,
  );
}
async function api(url, body, token = auth?.access_token) {
  const headers = { apikey: pub, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  let r = await fetch(endpoint + url, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  let text = await r.text(),
    data = text ? JSON.parse(text) : {};
  if (!r.ok)
    throw Error(
      r.status === 409
        ? 'Conflict'
        : data.msg || data.message || data.error_description || 'Connection failed',
    );
  return data;
}
const table = '/rest/v1/bloom_backups';
async function connect(form, mode) {
  let v = formData(form),
    msg = $('#authMsg');
  msg.textContent = 'Connecting…';
  try {
    if (v.secret === v.password) throw Error('Use a different passphrase for backup encryption.');
    let a = await api(
      '/auth/v1/' + (mode === 'new' ? 'signup' : 'token?grant_type=password'),
      { email: v.email.trim(), password: v.password },
      null,
    );
    if (!a.access_token) {
      msg.textContent = 'Check your email to confirm, then sign in.';
      return;
    }
    if (owner && a.user.id !== owner)
      throw Error('This device is linked to another account. Use a separate browser profile.');
    let [r] = await api(table + '?select=revision,payload&order=revision.desc&limit=1', null, a.access_token);
    let packet = r && JSON.parse(r.payload),
      k = await derive(v.secret, packet?.salt);
    if (r)
      try {
        await unwrap(packet, k);
      } catch {
        throw Error('The sync passphrase does not unlock this backup.');
      }
    if (!r && !(await ask('Create your first encrypted backup? Keep your sync passphrase safe. It can’t be reset.', 'Create backup'))) return;
    auth = a;
    cloudKey = k;
    owner = a.user.id;
    if (!r) {
      remoteRev = 0;
      dirty = true;
    }
    modal.close();
    await syncCloud(true);
    if (!pendingConflict) refreshLinks();
  } catch (e) {
    msg.textContent = e.message;
  }
}
function disconnect() {
  auth = null;
  cloudKey = null;
  pendingConflict = null;
  status('Local only');
  vaultMenu();
}
async function session() {
  if (!auth) throw Error('Connect sync first.');
  if (auth.expires_at < Date.now() / 1000 + 90)
    auth = await api('/auth/v1/token?grant_type=refresh_token', { refresh_token: auth.refresh_token }, null);
}
async function syncCloud(manual = false) {
  if (!auth || cloudBusy || locked || stale) return;
  if (!navigator.onLine) {
    status('Offline · changes queued');
    if (manual === true) toast(syncState);
    return;
  }
  cloudBusy = true;
  try {
    await queue;
    if (writeError) throw Error('Save locally before syncing.');
    await session();
    let id = auth.user.id,
      head = (await api(table + '?select=revision,saved_at&order=revision.desc&limit=1'))[0],
      rev = head?.revision || 0;
    if (!auth || auth.user.id !== id) return;
    if (rev > remoteRev) {
      if (dirty) {
        pendingConflict = rev;
        status('Two versions · resolve in Settings');
        if (manual === true || !modal.open) conflict();
        return;
      }
      if (modal.open || document.activeElement.matches('input,textarea')) {
        status('New backup waiting');
        return;
      }
      await pull(rev, false);
    } else if (dirty) {
      let raw = JSON.stringify(db),
        payload = JSON.stringify(await wrap(raw, cloudKey));
      if (payload.length > 12000000) throw Error('Cloud backup too large. Export locally and reduce photos.');
      if (!auth) return;
      await api(table, { revision: remoteRev + 1, payload });
      remoteRev++;
      dirty = raw !== JSON.stringify(db);
      await persist(false);
    }
    pendingConflict = null;
    status('Synced · ' + new Date().toLocaleTimeString());
    if (manual === true) toast(syncState);
  } catch (e) {
    status(e.message === 'Conflict' ? 'Newer backup found. Sync again.' : 'Sync paused · ' + e.message);
    toast(syncState);
  } finally {
    cloudBusy = false;
  }
}
function conflict() {
  pop(
    'Two versions',
    `<p>This device and the cloud both have changes. Choose which to keep. Your previous version stays in recovery.</p><div class=stack><button onclick="pull(pendingConflict,true)">Use cloud version</button><button onclick="remoteRev=pendingConflict;modal.close();syncCloud(true)">Keep this device</button><button onclick="vaultMenu()">Backup options</button></div>`,
  );
}
async function pull(rev, force) {
  let r = (await api(table + '?select=payload&revision=eq.' + rev))[0];
  let x = normalize(JSON.parse(await unwrap(JSON.parse(r.payload), cloudKey)));
  if (!auth || (!force && dirty)) return;
  await queue;
  if (!force && dirty) return;
  pendingConflict = null;
  db = x;
  remoteRev = Math.max(remoteRev, rev);
  dirty = !!force;
  lastStamp = 0;
  await persist();
  modal.close();
  render();
  if (force) setTimeout(() => syncCloud(true), 400);
}
async function cloudHistory() {
  try {
    await session();
    let rows = await api(table + '?select=revision,saved_at&order=revision.desc&limit=6');
    pop(
      'Cloud backups',
      '<div class=stack>' +
        list(
          rows,
          (r) =>
            `<button onclick="ask('Replace this device’s copy with the cloud version?','Restore',{risky:true}).then(ok=>ok&&pull(${Number(r.revision)},true)).catch(()=>toast('Restore failed'))">${new Date(r.saved_at).toLocaleString()}</button>`,
        ) +
        '</div>',
    );
  } catch (e) {
    toast(e.message);
  }
}
window.addEventListener('online', () => syncCloud());
setInterval(() => {
  if (auth && !document.hidden) syncCloud();
}, 60000);
let away = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    away = Date.now();
    if (localKey) document.body.style.visibility = 'hidden';
  } else {
    if (localKey && away && Date.now() - away > 300000 && !writeError) return lockNow();
    document.body.style.visibility = '';
    if (auth) syncCloud();
  }
});
