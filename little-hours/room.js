// Axonometric room. Coordinates are in floor tiles, z points up.
const canvas = document.querySelector('#room'),
  g = canvas.getContext('2d');
let c = g,
  scale = 1,
  base,
  destinations = [],
  evening = false,
  lights = [],
  weatherBits = [];
const project = (x, y, z = 0) => [
  450 + (x - y) * 40,
  178 + (x + y) * (camera === 'Overhead' ? 21.4 : 18) - z * (camera === 'Overhead' ? 38 : 42),
];
const color = (s, d) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.max(0, Math.min(255, parseInt(s.slice(i, i + 2), 16) + d))
        .toString(16)
        .padStart(2, 0),
    )
    .join('');
function path(a, fill, stroke, w = 1, close = true) {
  c.beginPath();
  a.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = w;
    c.strokeStyle = stroke;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke();
  }
}
function line(a, b, col, w) {
  path([a, b], null, col, w, false);
}
function oval(x, y, w, h, col, r = 0) {
  c.beginPath();
  c.ellipse(x, y, Math.abs(w), Math.abs(h), r, 0, Math.PI * 2);
  c.fillStyle = col;
  c.fill();
}
function blob(x, y, w, h, col) {
  let l = c.createRadialGradient(x - w * 0.3, y - h * 0.44, 1, x, y, Math.max(w, h) * 1.05);
  l.addColorStop(0, color(col, 15));
  l.addColorStop(0.62, col);
  l.addColorStop(1, color(col, -30));
  oval(x, y, w, h, l);
}
function glow(x, y, r, rgb) {
  let l = c.createRadialGradient(x, y, 0, x, y, r);
  l.addColorStop(0, rgb + 'ae');
  l.addColorStop(1, rgb + '00');
  oval(x, y, r, r, l);
}
function flat(x, y, z, w, h, col) {
  path([project(x, y, z), project(x + w, y, z), project(x + w, y + h, z), project(x, y + h, z)], col);
}
function box(x, y, z, w, h, k, col, front, side) {
  let a = project(x + w, y, z + k),
    b = project(x + w, y + h, z + k),
    d = project(x, y + h, z + k),
    B = project(x + w, y + h, z);
  path([a, b, B, project(x + w, y, z)], front || color(col, -27));
  path([d, b, B, project(x, y + h, z)], side || color(col, -45));
  flat(x, y, z + k, w, h, col);
  if (k > 0.08) line(d, b, '#ffffff4d', 0.8);
}
const wood = '#c88858',
  oak = '#e5af78',
  cream = '#fff5e2',
  ink = '#3d4456',
  leaf = '#548464';
function round(x, y, z, r, h, col) {
  let [u, v] = project(x, y, z),
    t = h * 42;
  let grad = c.createLinearGradient(u - r, v, u + r, v);
  grad.addColorStop(0, color(col, -30));
  grad.addColorStop(0.48, col);
  grad.addColorStop(1, color(col, -20));
  oval(u, v, r, r * 0.43, grad);
  c.fillStyle = grad;
  c.fillRect(u - r, v - t, r * 2, t);
  oval(u, v - t, r, r * 0.44, color(col, 13));
}
function shadow(x, y, w, h, z = 0) {
  let [u, v] = project(x, y, z);
  c.save();
  c.filter = 'blur(4px)';
  oval(u, v + 3, w, h, '#603c3340');
  c.restore();
}
function plant(x, y, z, r, pot = '#e8a06c') {
  let [u, v] = project(x, y, z);
  shadow(x, y, r * 1.5, r * 0.45, z);
  round(x, y, z, r, 0.029 * r, pot);
  round(x, y, z + 0.025 * r, r * 1.1, 0.008 * r, pot);
  v -= r * 1.4;
  oval(u, v, r * 0.94, r * 0.35, '#715140');
  for (let i = 0; i < 11; i++) {
    let a = i * 2.41,
      dx = Math.cos(a) * r * ((i % 2) + 1) * 0.73,
      dy = -r * (0.7 + (i % 5) * 0.54 + Math.sin(a) * 0.5);
    line([u, v], [u + dx, v + dy], leaf, r * 0.09);
    oval(
      u + dx,
      v + dy,
      r * 0.43,
      r * 0.95,
      ['#44705a', '#699b63', '#87ac65', '#477d53'][i % 4],
      (dx * 0.67) / r,
    );
  }
}
function book(x, y, z, col, h = 0.46, w = 0.13) {
  box(x, y, z, w, 0.36, h, col);
  box(x + 0.02, y + 0.36, z + h * 0.68, w - 0.04, 0.01, 0.027, cream);
}
function windowPane(y, w) {
  // Wall-local painting coordinates, vertical down.
  let [u, v] = project(0.03, y, 3.43);
  c.save();
  c.setTransform(scale, -0.45 * scale, 0, scale, u * scale, v * scale);
  let W = w * 40,
    H = 78;
  c.fillStyle = '#ad7454';
  c.fillRect(-W - 5, -5, W + 10, H + 12);
  let grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, evening ? '#3d527c' : '#97c9ed');
  grad.addColorStop(1, evening ? '#c48c97' : '#fff5d8');
  c.fillStyle = grad;
  c.fillRect(-W, 0, W, H);
  for (let i = 0; i < 12; i++)
    oval(
      -W + 8 + (i * (W - 16)) / 11,
      H - 8,
      9,
      10 + ((i * 13) % 24),
      ['#99ac94', '#9dbab3', '#628f77'][i % 3],
    );
  c.fillStyle = '#fffae9';
  for (let i = 0; i < 4; i++) c.fillRect(-W + (i * W) / 3 - 2, -1, 4, H + 2);
  for (let i of [0, 0.42, 1]) c.fillRect(-W - 2, i * H - 2, W + 4, 4);
  for (let i of [-W - 6, -1]) {
    for (let j = 0; j < 4; j++) {
      c.fillStyle = ['#b9c9d9', '#dce6ee', '#9badc3', '#cadbea'][j];
      c.fillRect(i + j * 4, -7, 4, H + 16 - (j % 2) * 3);
    }
  }
  c.fillStyle = '#815838';
  c.fillRect(-W - 10, -9, W + 23, 3);
  c.restore();
  box(0, y - 0.13, 1.39, 0.29, w + 0.26, 0.11, cream);
}
function art(x, z, w, h, style = 0) {
  let [u, v] = project(x, 0.06, z);
  c.save();
  c.setTransform(scale, 0.45 * scale, 0, scale, u * scale, v * scale);
  c.fillStyle = '#906044';
  c.fillRect(-4, -4, w + 8, h + 8);
  c.fillStyle = '#fffae9';
  c.fillRect(-1, -1, w + 2, h + 2);
  c.fillStyle = style ? '#e6a987' : '#abd2d8';
  c.fillRect(4, 4, w - 8, h - 8);
  oval(w * 0.62, h * 0.35, h * 0.16, h * 0.16, style ? cream : '#fff0b7');
  path(
    [
      [4, h - 4],
      [4, h * 0.66],
      [w * 0.32, h * 0.46],
      [w * 0.68, h * 0.73],
      [w - 4, h * 0.48],
      [w - 4, h - 4],
    ],
    style ? '#97443d' : '#56787e',
  );
  c.restore();
}
function legs(x, y, z, w, h, height, col = wood) {
  for (let i of [0, w - 0.12]) for (let j of [0, h - 0.12]) box(x + i, y + j, z, 0.12, 0.12, height, col);
}
function lamp(x, y, z) {
  let [u, v] = project(x, y, z);
  round(x, y, z, 9, 0.055, wood);
  line([u, v], [u, v - 24], ink, 3);
  glow(u, v - 25, 44, '#ffdd84');
  path(
    [
      [u - 13, v - 20],
      [u - 8, v - 37],
      [u + 8, v - 37],
      [u + 13, v - 20],
    ],
    '#ffcd78',
  );
  oval(u, v - 20, 13, 4, '#fff1ba');
  oval(u, v - 37, 8, 3, '#ffeda9');
}
function buildRoom() {
  base = document.createElement('canvas');
  scale = 1.75;
  base.width = 900 * scale;
  base.height = 600 * scale;
  c = base.getContext('2d');
  c.scale(scale, scale);
  lights = [];
  let a = state.accent || '#577aa6',
    wall = state.wall || '#fff0d7';
  c.save();
  c.filter = 'blur(16px)';
  flat(0.15, 0.15, -0.78, 9.95, 9.95, '#43598851');
  c.restore();
  box(-0.18, -0.18, -0.48, 10.36, 10.36, 0.47, '#ffefd7', '#d9b58f', '#c49372');
  for (let j = 0; j < 20; j++) {
    for (let i = 0; i < 11; i += 2) {
      let X = Math.max(0, i - (j % 2)),
        W = Math.min(10, i + 2 - (j % 2)) - X;
      if (W <= 0) continue;
      flat(
        X,
        j / 2,
        0,
        W,
        0.5,
        color(['#edc092', '#b57e59', '#f6dfbf'][state.floor] || '#edc092', ((j * 7 + i * 3) % 17) - 8),
      );
      flat(X + 0.02, j / 2 + 0.08, 0.001, W - 0.08, 0.013, '#fff0ca69');
      flat(X, j / 2, 0.002, 0.014, 0.5, '#93694b40');
      flat(X, j / 2, 0.002, W, 0.015, '#93694b33');
    }
  }
  if (roomName !== 'Home') return sideRoom(a, wall);
  const divided = state.layout !== 'open';
  if (divided) {
    // Inset the tiled kitchen and a cork exercise floor into the planks.
    flat(6, 0, 0.01, 4, 4, '#fff9eb');
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++)
        flat(
          6 + (i * 2) / 3 + 0.015,
          (j * 2) / 3 + 0.015,
          0.02,
          0.635,
          0.635,
          (i + j) % 2 ? '#d9e5dc' : '#faf3dd',
        );
    flat(6, 4, 0.01, 4, 0.065, wood);
    flat(6, 0, 0.01, 0.065, 4, wood);
    flat(7.29, 4.55, 0.01, 2.71, 3.49, '#b47b52');
    flat(7.35, 4.61, 0.012, 2.65, 3.37, '#dba678');
    flat(7.43, 4.69, 0.013, 2.57, 3.21, '#efcfa5');
  }
  box(-0.18, -0.18, 0, 0.18, 10.36, 3.94, '#fff6e9', wall);
  box(0, -0.18, 0, 10.18, 0.18, 3.94, '#fff9f3', wall, color(wall, -18));
  box(0, 0, 0, 0.08, 10, 0.19, cream);
  box(0, 0, 0, 10, 0.08, 0.19, cream);
  paper();
  windowPane(1.15, 2.85);
  windowPane(6.14, 2.48);
  for (let j = 0; j < 3; j++) flat(0.1, 6.2 + j * 0.8, 0.01, 3.9, 0.67, '#fff6b951');
  art(1, 2.98, 44, 53);
  art(2.55, 3.22, 29, 34, 1);
  art(3.38, 2.94, 24, 29);
  offset('Desk'); // Back wall desk and books.
  shadow(2.54, 0.86, 87, 36);
  legs(1.06, 0.25, 0, 2.97, 1.08, 1);
  box(0.96, 0.15, 1, 3.2, 1.3, 0.14, oak);
  box(1.48, 0.23, 0.1, 0.8, 0.98, 0.88, wood);
  for (let i = 0; i < 3; i++) {
    box(1.51, 1.19, 0.14 + i * 0.28, 0.74, 0.1, 0.24, oak);
    box(1.76, 1.29, 0.23 + i * 0.28, 0.19, 0.06, 0.045, ink);
  }
  box(2.39, 0.45, 1.15, 1.12, 0.74, 0.04, ink);
  box(2.39, 0.46, 1.17, 1.12, 0.08, 0.76, ink);
  box(2.45, 0.54, 1.25, 1, 0.017, 0.61, '#8fc6d4', '#a5cbdf', '#93bed6');
  for (let j = 0; j < 3; j++)
    box(2.55, 0.55, 1.38 + 0.12 * j, 0.26 + j * 0.13, 0.02, 0.045, cream, cream, cream);
  lamp(1.44, 0.76, 1.15);
  plant(3.85, 0.55, 1.15, 7);
  for (let i = 0; i < 2; i++) {
    box(4.2, 0.04, 1.99 + i * 0.92, 1.75, 0.51, 0.11, oak);
    for (let j = 0; j < 6; j++)
      book(
        4.4 + j * 0.15,
        0.11,
        2.1 + i * 0.92,
        [a, '#a44839', cream, '#688365'][j % 4],
        0.42 + (j % 3) * 0.08,
      );
  }
  plant(5.6, 0.28, 2.1, 7);
  round(5.64, 0.3, 3.02, 8, 0.34, '#df895b');
  shadow(2.95, 1.94, 35, 17);
  legs(2.54, 1.58, 0, 0.82, 0.74, 0.57);
  box(2.47, 1.5, 0.57, 0.96, 0.86, 0.15, a);
  box(2.47, 2.25, 0.58, 0.96, 0.13, 0.87, a);
  c.restore();
  if (divided) {
    // Separate the study from the kitchen and the head of the bed.
    box(6.01, 0, 0, 0.22, 2.32, 1.68, wall);
    box(5.96, 0, 1.68, 0.32, 2.37, 0.09, oak);
    plant(6.12, 1.92, 1.77, 7, cream);
    box(0.05, 2.27, 0, 2.22, 0.19, 1.77, wall);
    box(0.05, 2.23, 1.77, 2.26, 0.27, 0.1, oak);
  }
  offset('Kitchen'); // Kitchen cabinetry.
  shadow(7.96, 0.85, 110, 49);
  box(6.35, 0.1, 0, 3.5, 1.23, 1.21, '#88a99f');
  for (let i = 0; i < 4; i++) {
    box(6.4 + i * 0.86, 1.32, 0.12, 0.78, 0.07, 1.04, '#a4bfb2');
    box(6.67 + i * 0.86, 1.41, 0.92, 0.26, 0.06, 0.05, '#ffd887');
  }
  box(6.25, 0.01, 1.2, 3.7, 1.49, 0.16, cream);
  flat(7.47, 0.29, 1.38, 1.16, 0.86, '#818c94');
  flat(7.54, 0.36, 1.39, 1.02, 0.72, '#536673');
  round(7.98, 0.21, 1.38, 2.5, 0.48, ink);
  box(7.95, 0.19, 1.82, 0.08, 0.39, 0.07, ink);
  round(7.99, 0.55, 1.7, 2.4, 0.13, ink);
  for (let i = 0; i < 3; i++) {
    box(6.46 + 1.09 * i, 0.01, 2.51, 1.04, 0.58, 0.99, cream);
    box(6.54 + 1.09 * i, 0.59, 2.61, 0.86, 0.04, 0.78, '#ffefda');
    round(6.9 + 1.09 * i, 0.68, 2.65, 3, 0.08, wood);
  }
  box(9, 0.34, 1.38, 0.59, 0.59, 0.52, '#464350');
  round(9.31, 1.1, 1.36, 6, 0.23, '#fc7c58');
  plant(6.68, 0.57, 1.37, 10);
  c.restore();
  offset('Bed'); // Bed, blanket and pillows.
  shadow(2, 3.46, 120, 55);
  box(0.1, 2.51, 0, 3.8, 2.35, 0.45, wood);
  box(0.11, 2.5, 0.36, 0.16, 2.36, 1.08, oak);
  box(0.29, 2.54, 0.46, 3.64, 2.28, 0.36, cream);
  for (let i of [2.63, 3.74]) {
    box(0.35, i, 0.84, 0.75, 0.98, 0.17, '#fffdf0');
    box(0.44, i + 0.08, 1.01, 0.5, 0.82, 0.03, '#fff8eb');
  }
  box(1.29, 2.49, 0.63, 2.67, 2.38, 0.27, color(a, 22));
  box(1.28, 2.46, 0.87, 0.39, 2.44, 0.12, cream);
  for (let i = 0; i < 5; i++) flat(2.99 + i * 0.17, 2.48, 0.91, 0.04, 2.35, '#ffffffaa');
  c.restore();
  if (divided) {
    // Short privacy screen with a lower ledge beside the foot of the bed.
    box(0.04, 4.94, 0, 3.65, 0.36, 0.81, wall);
    box(0.04, 4.89, 0.81, 3.73, 0.46, 0.11, oak);
    for (let i = 0; i < 7; i++) box(0.1 + i * 0.29, 5, 0.92, 0.105, 0.16, 1.92, oak);
    box(0.04, 4.96, 2.84, 2, 0.24, 0.1, oak);
    lamp(2.4, 5.13, 0.92);
    plant(3.46, 5.12, 0.92, 7, cream);
  } else {
    box(0.18, 4.98, 0, 1, 1, 0.84, oak);
    lamp(0.71, 5.45, 0.85);
  }
  offset('Rug'); // Woven bordered rug.
  const rug = state.owned.includes(0) ? '#ad5141' : '#c8785e';
  for (let i = 0; i < 5; i++) {
    let k = [0, 0.07, 0.16, 0.26, 0.37][i];
    flat(
      2.25 + k,
      5.07 + k,
      0.02 + i * 0.003,
      4.4 - 2 * k,
      3.98 - 2 * k,
      [cream, rug, cream, rug, '#f6e3c4'][i],
    );
  }
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++) {
      let x = 2.83 + i * 0.63,
        y = 5.68 + j * 0.64;
      path(
        [
          project(x - 0.14, y, 0.04),
          project(x, y + 0.17, 0.04),
          project(x + 0.14, y, 0.04),
          project(x, y - 0.17, 0.04),
        ],
        (i + j) % 2 ? '#ddad84' : '#deb698',
      );
    }
  c.restore();
  offset('Sofa'); // Sofa.
  shadow(1.45, 7.85, 119, 55);
  legs(0.38, 6.15, 0.01, 1.63, 3.29, 0.26);
  box(0.22, 6, 0.24, 1.99, 3.58, 0.45, a);
  box(0.18, 5.98, 0.53, 0.51, 3.62, 1.05, a);
  for (let i = 0; i < 3; i++) {
    box(0.71, 6.3 + i, 0.68, 1.5, 0.96, 0.26, color(a, 24));
    box(0.54, 6.3 + i, 0.87, 0.39, 0.95, 0.7, color(a, 9));
  }
  for (let j of [5.98, 9.28]) box(0.33, j, 0.65, 1.92, 0.35, 0.55, color(a, 8));
  for (let j of [6.7, 8.84]) {
    let [x, y] = project(1.05, j, 1.3);
    c.save();
    c.translate(x, y);
    c.rotate(-0.34);
    c.fillStyle = j < 8 ? '#fff4dd' : '#e7895c';
    c.beginPath();
    c.roundRect(-16, -17, 32, 33, 6);
    c.fill();
    c.restore();
  }
  c.restore();
  offset('Table'); // Coffee table, books, cup.
  shadow(3.8, 7.53, 54, 24);
  round(3.8, 7.53, 0.05, 24, 0.53, wood);
  round(3.8, 7.53, 0.58, 55, 0.13, oak);
  box(3.35, 7.44, 0.73, 0.58, 0.44, 0.07, '#bc6050');
  box(3.37, 7.47, 0.8, 0.56, 0.43, 0.09, cream);
  round(4.15, 7.44, 0.72, 8, 0.23, a);
  round(4.15, 7.44, 0.95, 6, 0.01, '#6a4332');
  c.restore();
  offset('Yoga');
  flat(7.67, 4.93, 0.015, 1.24, 2.78, '#8aab9a');
  for (let i = 0; i < 3; i++) flat(7.71, 5.13 + i * 0.12, 0.03, 1.16, 0.04, cream);
  for (let i = 0; i < 2; i++) {
    let [u, v] = project(9.26, 5.49 + i * 0.44, 0.17);
    line([u - 9, v - 4], [u + 9, v + 4], ink, 4);
    for (let k of [-1, 1]) blob(u + 9 * k, v + 4 * k, 6, 8, a);
  }
  c.restore();
  if (divided) {
    box(8.02, 3.32, 0, 1.93, 0.65, 1.04, '#a4bfb2');
    for (let i = 0; i < 8; i++) box(8.09 + i * 0.24, 3.97, 0.06, 0.045, 0.03, 0.95, '#bccec0');
    box(7.92, 3.23, 1.04, 2.08, 0.84, 0.12, cream);
    round(8.46, 3.7, 1.16, 11, 0.09, wood);
    for (let i = 0; i < 3; i++)
      round(8.32 + i * 0.14, 3.68, 1.26, 4, 0.14, ['#de7347', '#e9af46', '#98ad56'][i]);
    plant(9.54, 3.61, 1.16, 11, cream);
  } else plant(9.24, 2.4, 0.02, 19, cream);
  plant(0.77, 9.77, 0, 12);
  if (state.owned.includes(1)) plant(9.31, divided ? 2.2 : 4, 0, 17);
  if (state.owned.includes(2)) {
    for (let i = 0; i < 2; i++) art(4.06 + i * 0.73, 1.73, 20, 28, i);
  }
  if (state.owned.includes(3)) {
    let prev;
    for (let j = 0; j < 23; j++) {
      let p = project(j * 0.45, 0.77, 3.99 - 0.24 * Math.sin((j / 22) * Math.PI * 3) ** 2);
      if (prev) line(prev, p, ink, 1);
      prev = p;
      glow(...p, 12, '#ffd47b');
      oval(...p, 3, 3, '#ffffbe');
      lights.push(p);
    }
  }
  if (state.owned.includes(4)) {
    box(8.74, 7.29, 0, 0.96, 1.43, 0.73, oak);
    box(8.72, 7.27, 0.75, 1, 1.47, 0.79, '#98ddeb', '#82c5d9', '#68b8c6');
    box(8.7, 7.26, 1.54, 1.05, 1.51, 0.09, ink);
  }
  if (state.owned.includes(5)) {
    round(6.8, 9, 0, 38, 0.19, '#bd5c42');
    round(6.8, 9, 0.2, 30, 0.03, '#f4c18a');
  }
  decorated();
  if (evening) {
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = '#39437a40';
    c.fillRect(0, 0, 900, 600);
    c.globalCompositeOperation = 'source-over';
    for (let p of [divided ? project(2.4, 5.13, 1.57) : project(0.71, 5.45, 1.5), project(1.44, 0.76, 1.75)])
      glow(...p, 98, '#ffc164');
  }
  c = g;
}

let here = [5.4, 4.86],
  walk = null,
  pose = '',
  poseUntil = 0,
  petting = 0;
const places = {
  Water: [7.54, 2.15],
  Food: [6.49, 2.02],
  Movement: [8.23, 6.45],
  People: [4.85, 6.16],
  Read: [2.65, 6.67],
  Focus: [3.2, 2.76],
  Rest: [3.07, 3.7],
  Journal: [3.55, 2.75],
  Pack: [6.38, 6.44],
  Pet: [6.6, 7.24],
  Plan: [5.1, 3.25],
};
// Move in floor coordinates. Find a reachable stopping point even for taps on walls.
const slowMotion = matchMedia('(prefers-reduced-motion: reduce)');
let roam = !slowMotion.matches,
  nextStroll = performance.now() + 1600,
  excursion = 0,
  headingX = 1,
  headingY = 0,
  travelPixels = 0;
let selectedTool = null,
  selectedLabel = '',
  lastMotion = '',
  lastSpace = '',
  grabbing = null;
const motionBox = document.createElement('div');
motionBox.id = 'movementControls';
motionBox.innerHTML =
  '<div class="motionText" role="status"></div><div class="motionButtons"><button id="interaction" hidden></button><button id="moveActions">Actions</button><button id="roaming"></button></div>';
canvas.parentElement.after(motionBox);
const cssMotion = document.createElement('style');
cssMotion.textContent = `
#movementControls{margin:10px 0 0;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;font-size:14px}
#movementControls[hidden],#movementControls button[hidden]{display:none}
.motionText{font-weight:550;color:#394e65}
.motionButtons{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
#movementControls button{font-size:14px;min-height:40px;border-radius:24px;padding:6px 13px}
#movementControls #interaction{background:#29486b;color:white}
.scene.expanded #movementControls{position:absolute;z-index:4;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:95%;padding:9px;background:#fffdf5ee;border-radius:22px}
#room{touch-action:none!important;-webkit-user-select:none;user-select:none}
@media(max-width:650px){#movementControls{gap:5px;font-size:13px}#movementControls button{padding:5px 10px;font-size:13px}}
`;
document.head.append(cssMotion);
canvas.tabIndex = 0;
canvas.setAttribute(
  'aria-label',
  'Tap the floor to walk or use the arrow keys. Tap furniture to act. Drag your character to move.',
);
const moveStatus = motionBox.firstElementChild,
  roamBtn = motionBox.querySelector('#roaming'),
  interactBtn = motionBox.querySelector('#interaction');
const moves = {
  Read: 'Reading',
  Water: 'Drinking water',
  Movement: 'Exercising',
  Rest: 'Sleeping',
  Food: 'Cooking',
  Focus: 'Working',
  People: 'Waving',
  Pet: 'Playing with your puppy',
  Journal: 'Writing',
  Pack: 'Packing',
  Plan: 'Celebrating',
  Dance: 'Dancing',
  Garden: 'Watering plants',
};
function motionUI() {
  let expanded = hero.classList.contains('expanded');
  if (expanded && motionBox.parentElement !== hero) hero.append(motionBox);
  if (!expanded && motionBox.parentElement === hero) hero.after(motionBox);
  if (motionBox.hidden !== (page !== 0 || editing)) motionBox.hidden = page !== 0 || editing;
  if (lastSpace !== roomName) {
    selectedTool = null;
    lastSpace = roomName;
    nextStroll = performance.now() + 3000;
  }
  let line = walk ? 'Walking…' : moves[pose] || 'Tap the floor to walk or furniture to act';
  if (lastMotion !== line) {
    moveStatus.textContent = line;
    lastMotion = line;
  }
  interactBtn.hidden = !selectedTool;
  if (selectedTool && interactBtn.textContent !== selectedLabel) interactBtn.textContent = selectedLabel;
  let title = roam ? 'Pause roaming' : 'Roam';
  if (roamBtn.textContent !== title) roamBtn.textContent = title;
}
interactBtn.onclick = () => selectedTool?.();
roamBtn.onclick = () => {
  roam = !roam;
  if (roam) nextStroll = 0;
  else if (walk?.automatic) {
    walk = null;
    pose = '';
  }
  motionUI();
};
const activities = {
  Desk: ['Focus', 'Desk', () => focusClock()],
  Kitchen: ['Food', 'Kitchen', () => kitchen()],
  Bed: ['Rest', 'Sleep log', () => sleep()],
  Sofa: ['Read', 'Living room TV', () => tv()],
  Table: ['Read', 'Bookshelf', () => library()],
  Yoga: ['Movement', 'Log workout', () => activity('Movement')],
  Puppy: ['Pet', 'Pet care', () => pets()],
};
function useObject(k) {
  let [action, name, fn] = activities[k];
  act(action, undefined, false, name, fn);
}
function chooseMove(k) {
  dlg.close();
  if (k === 'Walk') {
    selectedTool = null;
    act('', [here[0] < 5 ? 6.5 : 3.2, here[1] < 5 ? 7.5 : 3.4]);
    return;
  }
  let obj = Object.keys(activities).find((key) => activities[key][0] === k);
  if (obj && roomName === 'Home') useObject(obj);
  else act(k, ['Dance', 'People'].includes(k) ? here : undefined);
}
function actionSheet() {
  pop(
    'Move & play',
    '<p>These actions don’t change your logs.</p><div class="quick">' +
      Object.entries({
        Walk: 'Walk across',
        Dance: 'Dance',
        People: 'Wave',
        Pet: 'Play fetch',
        Movement: 'Exercise',
        Read: 'Read',
        Rest: 'Sleep',
        Food: 'Cook',
        Water: 'Drink',
        Focus: 'Work',
        Journal: 'Write',
        Garden: 'Water plants',
      })
        .map(([k, v]) => '<button data-play="' + k + '">' + v + '</button>')
        .join('') +
      '</div><br>' +
      btn('Routines & queue', 'routines()'),
  );
  dlg.querySelectorAll('[data-play]').forEach((el) => (el.onclick = () => chooseMove(el.dataset.play)));
}
motionBox.querySelector('#moveActions').onclick = actionSheet;
function routeSteps(start, end) {
  const n = 20,
    occupied = new Set(),
    index = (x, y) => x * n + y;
  function block(x, y, w, h) {
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++)
        if (Math.abs(a / 2 + 0.25 - x) < w && Math.abs(b / 2 + 0.25 - y) < h) occupied.add(index(a, b));
  }
  if (roomName === 'Home') {
    for (let [k, w, h] of [
      ['Sofa', 1.09, 1.85],
      ['Desk', 1.62, 1.23],
      ['Bed', 2, 1.26],
      ['Kitchen', 1.85, 0.91],
      ['Table', 0.81, 0.81],
    ])
      block(...pos(k).slice(0, 2), w, h);
    if (state.layout !== 'open') {
      block(1.8, 5.1, 2, 0.31);
      block(6, 1.85, 0.29, 1.94);
      block(6.5, 3.7, 0.52, 0.25);
      block(9, 3.7, 1.1, 0.46);
    }
  } else if (roomName === 'Village') {
    block(2, 2, 1.8, 1.8);
    block(7.4, 2, 1.7, 1.7);
    block(2, 7.4, 1.7, 1.7);
  }
  if (roomName === 'Bath') {
    block(1.6, 2.9, 1.1, 1.95);
    block(6.65, 1.25, 1.8, 1.12);
  }
  if (['Closet', 'Library', 'Studio'].includes(roomName)) block(3, 0.6, 2.5, 0.95);
  if (roomName === 'Balcony') {
    block(1, 4.6, 0.65, 4.5);
    block(7, 2.3, 1.25, 1.25);
  }
  const snap = (v) => Math.max(0, Math.min(n - 1, Math.floor(v * 2))),
    first = index(...start.map(snap));
  // Leave the bed or any furniture just placed on the character.
  if (occupied.has(first)) {
    let exit,
      shortest = Infinity;
    for (let i = 0; i < n * n; i++) {
      if (occupied.has(i)) continue;
      const tile = [Math.floor(i / n) * 0.5 + 0.25, (i % n) * 0.5 + 0.25];
      const dist = Math.hypot(start[0] - tile[0], start[1] - tile[1]);
      if (dist < shortest) {
        shortest = dist;
        exit = tile;
      }
    }
    if (exit) return [exit, ...routeSteps(exit, end)];
  }
  let queue = [first],
    prev = new Map([[first, null]]),
    best = first,
    score = Infinity;
  const xy = (i) => [Math.floor(i / n) * 0.5 + 0.25, (i % n) * 0.5 + 0.25];
  for (let i of queue) {
    let [x, y] = xy(i),
      d = Math.hypot(x - end[0], y - end[1]);
    if (d < score) {
      best = i;
      score = d;
    }
    if (d < 0.34) break;
    for (let [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ]) {
      let j = i + u * n + v;
      if (j < 0 || j >= 400 || (i % n) + v < 0 || (i % n) + v >= n || prev.has(j) || occupied.has(j))
        continue;
      if (u && v && (occupied.has(i + u * n) || occupied.has(i + v))) continue;
      prev.set(j, i);
      queue.push(j);
    }
  }
  let path = [];
  for (let i = best; i !== first; i = prev.get(i)) path.unshift(xy(i));
  if (score < 0.36) path.splice(-1, 1, end);
  return path;
}
function act(kind, point, automatic = false, label = '', tool = null) {
  selectedTool = tool;
  selectedLabel = label;
  if (!automatic && !runningStep) itinerary = [];
  if (kind === 'Pet' && !automatic && !tool && petMode === 'Walk') {
    point = here[0] < 5 ? [7, 6.7] : [3.8, 6.35];
  }
  let unit = {
    Rest: 'Bed',
    Focus: 'Desk',
    Movement: 'Yoga',
    Food: 'Kitchen',
    Water: 'Kitchen',
    Read: 'Sofa',
    Journal: 'Desk',
  }[kind];
  if (roomName === 'Home' && ['Fridge', 'Chop'].includes(kind)) {
    let [u, v] = pos('Kitchen');
    point = [u + (kind === 'Fridge' ? 0.52 : -0.56), v + 1.52];
  }
  let end = point ||
    (roomName === 'Home' ? routineList[kind]?.[1] : null) ||
    { Pet: [6.7, 7.4], Garden: [2.4, 6], Dance: here, People: here }[kind] ||
    (roomName === 'Home' ? places[kind] : [5.3, 4.1]) || [5, 5];
  if (!point && unit && roomName === 'Home' && state.positions?.[unit]) {
    let [x, y] = pos(unit);
    end = [x + (unit === 'Sofa' ? 1.3 : 0), y + (['Kitchen', 'Desk'].includes(unit) ? 1.55 : 0)];
  }
  end = end.map((v) => Math.max(0.35, Math.min(9.65, v)));
  let path = routeSteps(here, end);
  if (roomName === 'Home' && ['Rest', 'Read', 'Watch'].includes(kind)) {
    let [x, y] = pos(kind === 'Rest' ? 'Bed' : 'Sofa');
    path.push(kind === 'Rest' ? [x + 0.48, y] : [x + 0.34, y]);
  }
  // Ease sharp bends inside the free part of the current tile.
  path = path.flatMap((p, i, a) => {
    let l = a[i - 1] || here,
      r = a[i + 1];
    if (!r) return [p];
    let mix = (q) => q.map((x, j) => p[j] + Math.max(-0.16, Math.min(0.16, (x - p[j]) * 0.28)));
    let u = mix(l),
      v = mix(r);
    return [u, p.map((x, j) => (2 * x + u[j] + v[j]) / 4), v];
  });
  let pts = [here, ...path],
    total = 0;
  let segments = path.map((p, i) => {
    let a = pts[i],
      length = Math.hypot(p[0] - a[0], p[1] - a[1]);
    total += length;
    return { a, p, length, to: total };
  });
  pose = '';
  petting = 0;
  walk = {
    kind,
    automatic,
    segments,
    total,
    time: performance.now(),
    duration: slowMotion.matches ? 160 : Math.max(320, Math.min(4200, total * 345)),
    end: pts.at(-1),
  };
  nextStroll = walk.time + walk.duration + (automatic ? 6500 : 17000);
  motionUI();
}
function updateMotion(now) {
  motionUI();
  if (editing || grabbing || dlg.open) return;
  if (!walk && itinerary.length && (!pose || now >= poseUntil - 7000)) runStep();
  if (!walk && !itinerary.length && roam && now >= nextStroll) {
    let sequence = roomName === 'Home' ? dayCycle() : ['People', 'Dance', 'Read', 'Pet'];
    let action = sequence[excursion++ % sequence.length];
    act(
      action,
      roomName === 'Home' || action === 'Pet'
        ? undefined
        : [
            [3, 5],
            [6.5, 6],
            [4, 7],
            [5, 5],
          ][excursion % 4],
      true,
    );
  }
  if (walk) {
    const p = Math.min(1, Math.max(0, (now - walk.time) / walk.duration)),
      dist = p * walk.total;
    let seg = walk.segments.find((s) => s.to >= dist && s.length);
    if (seg) {
      let { a, p: b, to, length } = seg,
        amount = 1 - (to - dist) / length;
      const prev = project(...here);
      here = a.map((x, i) => x + (b[i] - x) * amount);
      const next = project(...here),
        start = project(...a),
        finish = project(...b);
      const dx = finish[0] - start[0],
        dy = finish[1] - start[1],
        len = Math.hypot(dx, dy);
      if (len > 0.001) {
        headingX = dx / len;
        headingY = dy / len;
      }
      travelPixels += Math.hypot(next[0] - prev[0], next[1] - prev[1]);
    }
    if (p >= 1) {
      here = walk.end;
      pose = walk.kind;
      poseUntil = now + (walk.automatic ? 5200 : 12000);
      if (pose === 'Pet') {
        petting = now + 6100;
        if (!petMode || walk.automatic || selectedTool) petMode = 'Play';
      }
      walk = null;
    }
  }
  if (now > poseUntil) pose = '';
}
function floorPoint(x, y) {
  let s = (y - 178) / (camera === 'Overhead' ? 42.8 : 36),
    d = (x - 450) / 80;
  return [s + d, s - d].map((v) => Math.max(0.35, Math.min(9.65, v)));
}
function tapRoom(x, y) {
  if (worldTap(x, y)) return;
  const [u, v] = project(...here),
    [px, py] = project(...dogAt);
  if (Math.hypot(x - px, y - py + 22) < 36) return useObject('Puppy');
  if (Math.abs(x - u) < 31 && y > v - 114 && y < v - 13)
    return act('People', here, false, 'Customize', customize);
  let target = floorPoint(x, y);
  if (roomName === 'Bath') {
    if (target[0] < 3 && target[1] < 5) return doStep('Shower');
    if (target[0] > 4.6 && target[1] < 2.6) return doStep('Care');
  }
  if (roomName === 'Home') {
    let obj = locate(x, y);
    if (obj && obj !== 'Rug') return useObject(obj);
    if (state.layout !== 'open' && target[0] > 7.25 && target[1] > 2 && target[1] < 3.75)
      return useObject('Kitchen');
  } else {
    let [a, b] = target,
      side = {
        Bath: [
          ['Water', 2, 3],
          ['People', 6, 1],
        ],
        Closet: [
          ['People', 3, 1],
          ['Dance', 7, 1],
        ],
        Balcony: [
          ['Garden', 1, 4],
          ['Journal', 7, 2],
        ],
        Library: [
          ['Read', 3, 1],
          ['Read', 1.5, 6.8],
          ['Focus', 7, 2],
        ],
        Village: [
          ['Food', 2, 7],
          ['Movement', 7, 2],
          ['Pet', 8, 8],
          ['Pack', 2, 2],
        ],
        Studio: [
          ['Journal', 1, 3],
          ['Focus', 7, 2],
          ['People', 1, 7],
        ],
      }[roomName];
    let i = side?.findIndex(([, x, y]) => Math.hypot(a - x, b - y) < 2);
    if (i >= 0) {
      let [title, fn] = spots[roomName][i];
      return act(side[i][0], i === 2 && roomName === 'Village' ? [6.7, 7.4] : target, false, title, fn);
    }
  }
  act('', target);
}
canvas.addEventListener('pointerdown', (e) => {
  if (editing || !e.isPrimary || e.button !== 0) return;
  const [x, y] = pointer(e),
    [u, v] = project(...here);
  grabbing = { id: e.pointerId, x, y, offset: Math.abs(x - u) < 40 && v - y > 0 && v - y < 130 ? v - y : 0 };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointerup', (e) => {
  if (!grabbing || grabbing.id !== e.pointerId) return;
  let { x, y, offset } = grabbing,
    [a, b] = pointer(e);
  grabbing = null;
  if (editing) return;
  if (Math.hypot(x - a, y - b) > 11) act('', floorPoint(a, b + offset));
  else tapRoom(a, b);
});
canvas.addEventListener('pointercancel', () => (grabbing = null));
canvas.addEventListener('click', (e) => {
  if (!editing && e.detail === 0 && !e.pointerType) actionSheet();
});
document.addEventListener('keydown', (e) => {
  if (
    page ||
    editing ||
    dlg.open ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    e.target.matches('input,textarea,select')
  )
    return;
  let dir = { ArrowUp: [-1, -1], ArrowDown: [1, 1], ArrowLeft: [-1, 1], ArrowRight: [1, -1] }[e.key];
  if (!dir) return;
  e.preventDefault();
  act(
    '',
    here.map((v, i) => Math.max(0.4, Math.min(9.6, v + dir[i]))),
  );
});

function pup(x, y, t) {
  c.save();
  c.translate(x, y);
  oval(1, 3, 29, 8, '#4b332b33');
  let wag = Math.sin(t * 8) * 0.5;
  if (dogNap()) c.scale(1, 0.66);
  oval(23, -21, 6, 13, '#fff5da', 0.9 + wag);
  for (let i of [-14, -4, 9, 16]) blob(i, -3, 5, 7, '#fff3db');
  blob(3, -15, 21, 12, '#f7efdf');
  blob(10, -17, 10, 9, ['#a57959', '#434250', '#d99343'][state.fur || 0]);
  line([-18, -15], [5, -15], ['#cd554a', '#407ea2', '#58a386'][state.collar || 0] || ink, 5);
  c.translate(-9, -25 + Math.sin(t * 2));
  blob(0, 0, 17, 16, '#fff5e7');
  for (let i of [-1, 1]) {
    oval(
      i * 14,
      state.breed === 1 ? -11 : 0,
      state.breed === 2 ? 10 : 6.9,
      state.breed === 2 ? 17 : 13,
      ['#654d42', '#39383d', '#c28c55'][state.fur || 0],
      -i * 0.3,
    );
    oval(i * 7, 0, 6, 8, '#986e50');
    oval(i * 6, 0, 3.4, dogNap() ? 0.7 : 4, '#211c20');
    if (!dogNap()) oval(i * 6 - 1, -1, 1, 1, 'white');
  }
  oval(0, 10, 3, 4.2, '#e07879');
  oval(0, 6, 8, 5, '#fff7ed');
  oval(0, 4, 3.6, 2.4, '#332727');
  if (performance.now() < petting) {
    c.fillStyle = '#c54747';
    c.font = '24px sans-serif';
    c.fillText('♥', 0, -26);
  }
  c.restore();
}
function avatar(t, moving) {
  const [x, y] = project(...here),
    skin = state.skin || '#bd8059',
    hair = state.hair || '#3d2726',
    pajamas = state.outfit === 'Pajamas' || (evening && !state.noPJs),
    top = pajamas ? '#8886ba' : state.outfit === 'Activewear' ? '#257e79' : state.top || '#bc4e46',
    bob = Math.sin(t * 3) * 1.1,
    step = moving ? Math.sin(t * 13) : 0;
  c.save();
  c.translate(x, y);
  if (pose === 'Rest' && roomName === 'Home') c.translate(0, -24);
  oval(0, 1, 25, 7, '#52342142');
  if (moving) {
    const companion = c !== g,
      vx = companion ? 1 : headingX,
      vy = companion ? 0 : headingY;
    drawWalker(companion ? t * 13 : (travelPixels * Math.PI) / 22, vx, vy, skin, hair, top, pajamas);
    c.restore();
    return;
  }
  if (pose === 'Dance') {
    c.translate(Math.sin(t * 5) * 12, -Math.abs(Math.sin(t * 5)) * 13);
    c.rotate(0.19 * Math.sin(t * 5));
  }
  if (pose === 'Pet') {
    c.translate(0, 6);
    c.rotate(-0.13 + 0.08 * Math.sin(t * 6));
  }
  if (pose === 'Rest') {
    c.scale(1, 1 + Math.sin(t * 3) * 0.045);
  }
  if (pose === 'Rest') {
    c.translate(8, -37);
    c.rotate(-1.11);
    c.scale(0.88, 0.88);
  }
  let jump = pose === 'Movement' ? Math.max(0, Math.sin(t * 5)) : 0;
  c.translate(0, -10 * jump - Math.abs(step) * 3);
  for (let i of [-1, 1]) {
    if (['Read', 'Watch'].includes(pose) && roomName === 'Home') {
      let knee = [i * 11 + 9, -35],
        foot = [i * 10 + 18, -18];
      line([i * 7, -40], knee, ink, 13);
      line(knee, foot, ink, 12);
      blob(...foot, 9, 5, cream);
      continue;
    }
    let foot = i * (9 + step * 9 + jump * 11);
    line([i * 7, -39], [foot, -6 + i * step * 7], pajamas ? top : '#384967', 13);
    blob(foot, -4 + i * step * 7, 9, 5, '#fff8ed');
  }
  c.translate(0, bob);
  if (state.style !== 'Bun') blob(0, -76, 27, state.style === 'Long' ? 39 : 26, hair);
  path(
    [
      [-13, -65],
      [-17, -33],
      [17, -33],
      [13, -65],
    ],
    top,
  );
  oval(0, -34, 17, 4, top);
  oval(0, -63, 13, 5, top);
  if (state.outfit === 'Skirt' && !pajamas)
    path(
      [
        [-14, -40],
        [14, -40],
        [24, -21],
        [-24, -21],
      ],
      '#263c5c',
    );
  line([0, -56], [0, -36], color(top, -22), 1.5);
  for (let j = 0; j < 3; j++) oval(0, -39 - 6 * j, 1.35, 1.35, cream);
  for (let i of [-1, 1]) {
    let lift =
      pose === 'Movement' ? 22 + jump * 28 : pose === 'People' && i === 1 ? 34 + Math.sin(t * 7) * 7 : 0;
    if (pose === 'Stretch') lift = 45 + 17 * Math.sin(t * 3);
    if (pose === 'Dance' || pose === 'Plan') lift = 34 + 19 * Math.sin(t * 6 + i * 1.6);
    if (pose === 'Pet' && i === -1) lift = 24 + 23 * Math.sin(t * 5);
    let hand = [i * (19 + step * 3 + lift * 0.26), -36 - step * 7 * i - lift];
    if (['Read', 'Journal', 'Focus', 'Pack'].includes(pose)) hand = [i * 11, -42];
    if (pose === 'Care' || pose === 'Yawn') hand = [i * 10, -73 + 4 * Math.sin(t * 6)];
    if (pose === 'Clean' && i === 1) hand = [25 + Math.sin(t * 4) * 12, -39];
    if (pose === 'Chop' && i === 1) hand = [10, -52 + Math.sin(t * 8) * 6];
    if (pose === 'Focus') hand = [i * 12, -42 + 4 * Math.sin(14 * t + i * 2)];
    if (pose === 'Garden' && i === 1) {
      hand = [27, -40 + Math.sin(t * 4) * 5];
      blob(31, hand[1], 10, 8, '#469aab');
      line([34, hand[1]], [48, hand[1] - 3], ink, 4);
      for (let j = 0; j < 4; j++) oval(48 + j * 2, hand[1] + ((t * 40 + j * 10) % 40), 2, 3, '#53a8df');
    }
    if (i === 1 && ['Water', 'Food'].includes(pose)) hand = [12, -53 - 8 * Math.sin(t * 4)];
    line([i * 12, -58], [i * 20, -48 - lift * 0.38], top, 12);
    line([i * 20, -48 - lift * 0.38], hand, top, 10);
    blob(...hand, 5, 6, skin);
    if (i === 1 && pose === 'Water') {
      c.fillStyle = '#9ee4fa';
      c.fillRect(hand[0] - 5, hand[1] - 12, 11, 14);
    }
    if (i === 1 && pose === 'Food') blob(hand[0], hand[1] - 6, 7, 7, '#f39a44');
  }
  if (pose === 'Food') {
    oval(-10, -38, 17, 6, ink);
    line([-14, -37], [-25, -32], ink, 5);
    oval(-10, -41, 13, 4, '#f9db8a');
    for (let j = 0; j < 3; j++)
      oval(-18 + j * 7 + Math.sin(t * 3), -43 - ((t * 16 + j * 5) % 14), 2, 4, '#ffffffa0');
  }
  if (pose === 'Focus') {
    c.fillStyle = ink;
    c.fillRect(-21, -40, 42, 5);
    c.fillStyle = '#567e9e';
    c.fillRect(-18, -59, 36, 20);
    oval(0, -50, 4, 4, cream);
  }
  if (['Read', 'Journal'].includes(pose)) {
    for (let i of [-1, 1])
      path(
        [
          [0, -36],
          [14 * i, -40],
          [14 * i, -52],
          [0, -48],
        ],
        i < 0 ? '#fbf5cc' : '#dfca98',
        '#745844',
        1,
      );
  }
  if (pose === 'Read') {
    let x = Math.cos(t * 3) * 14;
    path(
      [
        [0, -48],
        [x, -54],
        [x, -42],
        [0, -36],
      ],
      cream,
    );
  }
  if (pose === 'Journal') line([6 + Math.sin(t * 7) * 6, -45], [18 + Math.sin(t * 7) * 6, -61], ink, 3);
  if (pose === 'Pack') {
    c.fillStyle = wood;
    c.fillRect(-14, -49, 28, 18);
  }
  c.translate(!pose ? Math.sin(t * 1.5) * 2 : 0, -84);
  if (state.style === 'Pigtails')
    for (let side of [-1, 1]) {
      blob(26 * side, -6, 11, 15, hair);
      oval(21 * side, -13, 4, 5, top);
    }
  if (state.style === 'Braids')
    for (let side of [-1, 1])
      for (let i = 0; i < 6; i++) blob((21 + (i % 2) * 3) * side, 8 + i * 6, 6, 6, hair);
  if (state.style === 'Bun') blob(4, -27, 15, 15, hair);
  blob(0, -5, 27, 26, hair);
  blob(0, 1, 23, 23, skin);
  for (let i of [-1, 1]) {
    oval(i * 14, 8, 4, 2.6, '#ec8a7b99');
    oval(i * 9, 3, 2.9, Math.sin(t * 1.8) > 0.982 || pose === 'Rest' ? 0.65 : 4.1, '#302122');
    if (Math.sin(t * 1.8) < 0.982 && pose !== 'Rest') oval(i * 9 - 1, 1.9, 1, 1, '#fff6e2');
    oval(i * 22, 7, 2.2, 2.7, '#ffcf68');
  }
  c.beginPath();
  let mood = state.log.find((x) => x.kind === 'Mood' && x.day === today())?.label;
  if (pose === 'Yawn') oval(0, 11, 4, 5, '#8a4636');
  else if (!pose && ['Sad', 'Stressed', 'Tired'].includes(mood)) c.arc(0, 14, 4, 3.55, 5.9);
  else c.arc(0, 8, pose ? 5 : 4, 0.35, 2.78);
  c.strokeStyle = '#8a4636';
  c.lineWidth = 1.6;
  c.stroke();
  oval(-11, -15, 17, 8.6, hair, -0.65);
  oval(13, -16, 15, 9, hair, 0.66);
  if (state.style === 'Curls')
    for (let i = 0; i < 9; i++) blob(24 * Math.cos(i * 0.4), -3 - 21 * Math.sin(i * 0.4), 7, 8, hair);
  if (state.accessory === 'Glasses') {
    for (let x of [-9, 9]) {
      c.beginPath();
      c.arc(x, 4, 7, 0, 2 * Math.PI);
      c.strokeStyle = ink;
      c.lineWidth = 1.7;
      c.stroke();
    }
    line([-2, 3], [2, 3], ink, 2);
  }
  if (state.accessory === 'Bow') {
    oval(-18, -18, 7, 5, '#de5757', 0.45);
    oval(-6, -18, 7, 5, '#de5757', -0.45);
  }
  if (!state.accessory || state.accessory === 'Clip') line([-20, -14], [-14, -19], '#ffce78', 3);
  c.restore();
}
function animate(now) {
  requestAnimationFrame(animate);
  if (!base || document.hidden || now - lastFrame < 32) return;
  if (canvas.parentElement.hidden) {
    motionBox.hidden = true;
    return;
  }
  lastFrame = now;
  let t = now / 1000;
  updateMotion(now);
  c = g;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.drawImage(base, 0, 0, canvas.width, canvas.height);
  c.scale(canvas.width / 900, canvas.height / 600);
  for (let p of lights) glow(...p, 14 + Math.sin(t * 3 + p[0]) * 3, '#ffcd69');
  if (roomName === 'Home' && state.owned.includes(4)) {
    for (let i = 0; i < 3; i++) oval(494 + Math.sin(t + i * 4) * 11, 429 + i * 6, 5, 2.7, '#ff9653');
  }
  if (walk) {
    let [x, y] = project(...walk.end);
    oval(x, y, 21 + Math.sin(t * 8) * 4, 10, '#ffffffbd');
    oval(x, y, 13, 6, '#295772');
    oval(x, y, 7, 3, 'white');
  }
  worldBehind(t);
  avatar(t, !!walk && walk.total > 0.03);
  effects(t);
  worldFront(t);
  let playing = now < petting;
  let [px, py] = project(...dogAt);
  if (playing && petMode === 'Feed') {
    oval(px - 27, py + 5, 15, 7, '#9e4e35');
    py += Math.sin(t * 9) * 4;
  }
  if (playing && petMode === 'Play') {
    py -= Math.abs(Math.sin(t * 6)) * 20;
    px += Math.cos(t * 4) * 39;
    let bx = px - 40,
      by = py - 8;
    if (state.toy === 2) {
      line([bx - 8, by], [bx + 8, by], cream, 6);
      for (let k of [-1, 1]) for (let j of [-1, 1]) oval(bx + k * 8, by + j * 3, 4, 4, cream);
    } else oval(bx, by, state.toy ? 15 : 7, state.toy ? 4 : 7, '#dd8138');
  }
  if ((playing || walk?.kind === 'Pet') && petMode === 'Walk') {
    line(project(...here, 0.95), [px, py - 15], ink, 2);
    py += Math.sin(t * 12) * 3;
  }
  pup(px, py, t);
  if (pose && pose !== 'Pet') {
    let [x, y] = project(...here);
    y = Math.max(38, y - 148);
    let label =
      {
        Water: 'Hydrated!',
        Food: 'Cooking',
        Dance: '♫  ♪',
        Garden: 'Growing!',
        Movement: 'Let’s move!',
        People: 'Hello!',
        Rest: 'Z z z',
        Plan: 'Done!',
        Read: 'One more page',
        Focus: 'In the zone',
        Journal: 'Dear diary…',
        Pack: 'Let’s go!',
      }[pose] || moves[pose];
    if (label) {
      c.font = '600 17px sans-serif';
      let w = c.measureText(label).width + 24;
      c.fillStyle = '#fffdf6';
      c.beginPath();
      c.roundRect(x - w / 2, y - 13, w, 32, 14);
      c.fill();
      c.fillStyle = '#243752';
      c.textAlign = 'center';
      c.fillText(label, x, y + 9);
    }
  }
}
let lastFrame = 0;
requestAnimationFrame(animate);

function portrait() {
  const previous = c,
    activity = pose,
    [x, y] = project(...here);
  try {
    c = document.querySelector('#portrait').getContext('2d');
    pose = '';
    c.setTransform(2, 0, 0, 2, 130 - 2 * x, 244 - 2 * y);
    avatar(0, false);
  } finally {
    c = previous;
    pose = activity;
  }
}

// A full gait covers 44 screen units. During the support half of each
// stride the planted shoe travels back relative to the advancing hips.
function drawWalker(phase, vx, vy, skin, hair, shirt, pajamas) {
  const side = Math.abs(vx),
    back = vy < -0.18,
    profile = side > 0.35;
  const pant = pajamas ? shirt : '#384967',
    bob = Math.abs(Math.sin(phase)) * 3;
  c.scale(vx < 0 ? -1 : 1, 1);
  const far = vy < 0 ? 1 : -1;
  function limb(i, arm) {
    const u = (phase / (2 * Math.PI) + (i === 1 ? 0.5 : 0)) % 1;
    const swing = Math.max(0, Math.sin((u - 0.5) * 2 * Math.PI));
    const stride = u < 0.5 ? 11 - 44 * u : -11 * Math.cos((u - 0.5) * 2 * Math.PI);
    const across = i * (1 - side * 0.75);
    if (arm) {
      const shoulder = [across * 13 + 2 * side, -56 - bob];
      const elbow = [across * 16 - stride * side * 0.68, -45 - bob];
      const hand = [across * 17 - stride * side * 1.24 + 3, -34 - bob - stride * vy * 0.47 - 6 * swing];
      line(shoulder, elbow, shirt, 11);
      line(elbow, hand, shirt, 10);
      blob(...hand, 5, 5, skin);
    } else {
      const hip = [across * 8, -34 - bob],
        foot = [across * 8 + side * stride, -5 + vy * stride * 0.53 - 9 * swing + i * side * 1.7];
      const knee = [(hip[0] + foot[0]) / 2 + side * (2 + 7 * swing), (hip[1] + foot[1]) / 2];
      line(hip, knee, pant, 12);
      line(knee, foot, pant, 11);
      oval(foot[0] + 3 * side, foot[1], 8 + side * 2, 5, '#fff9ee', -0.22 * swing);
    }
  }
  limb(far, false);
  limb(-far, false);
  limb(far, true);
  c.save();
  c.translate(0, -bob);
  const w = 17 - side * 4;
  path(
    [
      [-w + 3, -65],
      [w, -65],
      [w, -32],
      [-w, -32],
    ],
    shirt,
  );
  oval(0, -32, w, 4, shirt);
  if (!back) for (let j = 0; j < 3; j++) oval(side * 10, -54 + j * 8, 1.45, 1.45, cream);
  if (state.outfit === 'Skirt' && !pajamas)
    path(
      [
        [-13, -39],
        [13, -39],
        [20, -20],
        [-20, -20],
      ],
      '#263c5c',
    );
  c.restore();
  limb(-far, true);
  c.translate(3 * side, -85 - bob);
  if (state.style === 'Long' && !back && profile) oval(-16 * side, -1, 24, 36, hair, 0.13 * Math.sin(phase));
  if (state.style === 'Bun') blob(-14 * side, -26, 14, 14, hair);
  if (state.style === 'Pigtails' || state.style === 'Braids')
    for (let i of [-1, 1]) {
      if (state.style === 'Pigtails') blob(i * 25 - 6 * side, -5 + 3 * Math.sin(phase), 11, 15, hair);
      else
        for (let j = 0; j < 6; j++)
          blob(i * 22 - 7 * side + 2 * Math.sin(phase + j * 0.7), j * 6, 6, 7, hair);
    }
  blob(0, -4, 27, 27, hair);
  if (state.style === 'Curls')
    for (let j = 0; j < 10; j++) blob(Math.cos(j * 0.36) * 24, -Math.sin(j * 0.36) * 23, 7, 9, hair);
  if (back) {
    if (profile) {
      oval(21, 4, 6, 12, skin);
      oval(19, 10, 2, 2, '#ffd06c');
    }
    oval(-3, -14, 14, 4, '#ffffff19', -0.25);
    if (state.style === 'Long') oval(-4 * side, 8, 25, 29, hair);
    if (state.accessory === 'Bow')
      for (let i of [-1, 1]) oval(-6 * side + i * 6, 1, 7, 6, '#d65758', i * 0.35);
    return;
  }
  c.translate(side * 9, 0);
  oval(0, 1, 23 - 4 * side, 23, skin);
  if (profile) {
    oval(18, 6, 4, 3, skin);
    oval(-16, 6, 5, 6, skin);
    oval(-16, 11, 2, 2, '#ffcc72');
  }
  for (const i of profile ? [1] : [-1, 1]) {
    let eye = profile ? 9 : i * 9;
    oval(eye, 3, 3, 4, ink);
    oval(eye + 1, 2, 1, 1, cream);
    oval(profile ? 3 : i * 14, 9, 4, 2.7, '#ec8a7b99');
    if (state.accessory === 'Glasses') {
      c.beginPath();
      c.arc(eye, 4, 7, 0, 6.29);
      c.strokeStyle = ink;
      c.lineWidth = 1.6;
      c.stroke();
    }
  }
  c.beginPath();
  c.arc(side * 13, 9, 4, 0.28, 2.72);
  c.strokeStyle = '#8a4636';
  c.lineWidth = 1.7;
  c.stroke();
  oval(-9, -16, 17, 8, hair, -0.65);
  oval(12, -16, 14, 8, hair, 0.55);
  if (!state.accessory || state.accessory === 'Clip') line([-18, -14], [-12, -19], '#ffce78', 3);
  if (state.accessory === 'Bow') for (let i of [-1, 1]) oval(-12 + i * 6, -18, 7, 5, '#d65758', i * 0.35);
}
