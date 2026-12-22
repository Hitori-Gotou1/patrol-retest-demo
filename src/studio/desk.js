import * as THREE from 'three';

// Local +Z faces the engineer. The drawings use the same coordinates as
// the physical knobs and faders, so tick marks stay aligned at any angle.
const labels = ['KICK', 'SNARE', 'HI-HAT', 'TOMS', 'BASS', 'Gt. L', 'Gt. R', 'Vo.', 'Cho.', 'ROOM'];
const levels = [.36, .43, .23, .15, .6, .52, .33, .71, .38, .17];
const stripX = i => 58 + i * 94;
const faderY = i => 534 - 140 * levels[i];

function drawConsole(ctx) {
  ctx.fillStyle = '#363140';
  ctx.fillRect(0, 0, 1280, 700);
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  labels.forEach((label, i) => {
    ctx.save();
    ctx.translate(stripX(i), 0);
    ctx.fillStyle = i % 2 ? '#2a2733' : '#302c39';
    ctx.fillRect(-45, 8, 90, 670);
    ctx.fillStyle = '#f2e1b9';
    ctx.fillText(String(i + 1).padStart(2, '0'), 0, 30);
    for (const y of [78, 166, 254]) {
      for (let j = -5; j <= 5; j++) {
        ctx.save();
        ctx.translate(0, y);
        ctx.rotate(j * .46);
        ctx.fillRect(-1, -36, 2, j % 5 ? 4 : 9);
        ctx.restore();
      }
    }
    ctx.fillRect(-32, 300, 64, 1);
    ctx.fillStyle = '#130f1b';
    ctx.fillRect(-6, 369, 12, 202);
    for (let j = 0; j <= 10; j++) {
      ctx.fillStyle = j === 4 ? '#ffc168' : '#a099a6';
      const w = j % 2 ? 8 : 17;
      ctx.fillRect(-13 - w, 378 + 18 * j, w, 2);
      ctx.fillRect(13, 378 + 18 * j, w, 2);
    }
    ctx.fillStyle = '#e0c7a7';
    ctx.fillText('∞', 0, 589);
    ctx.translate(0, 638);
    ctx.rotate(i % 3 * .05 - .04);
    ctx.fillStyle = ['#ffebbc', '#f8edcd', '#f7dcbd', '#ffecbf', '#a8d6f5', '#f8a2c1', '#ff9b89', '#fbdc83', '#f8e8c2', '#fcf0cd'][i];
    ctx.fillRect(-43, -24, 86, 48);
    ctx.fillStyle = '#211c28';
    ctx.font = 'italic bold 21px sans-serif';
    ctx.fillText(label, 0, 8, 76);
    ctx.restore();
  });
  ctx.fillStyle = '#e3d5b7';
  ctx.fillRect(965, 16, 2, 668);
  ctx.font = '900 italic 41px sans-serif';
  ctx.fillText('SOUND', 1123, 67);
  ctx.fillStyle = '#fb9fbe';
  ctx.font = 'bold 21px monospace';
  ctx.fillText('R O O M   /   10', 1123, 99);
  ctx.fillStyle = '#181520';
  ctx.fillRect(1000, 124, 245, 182);
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = i > 14 - row ? '#473340' : i > 13 ? '#fe786e' : i > 10 ? '#ffd96a' : '#83dfcb';
      ctx.fillRect(1014 + i * 12, 148 + row * 56, 9, 36);
    }
  }
  ctx.fillStyle = '#f7e6ce';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('LEVEL   L + R', 1123, 282);
  ctx.fillText('SEND', 1050, 353);
  ctx.fillText('GAIN', 1190, 353);
  ctx.fillText('M A S T E R', 1123, 643);
  ctx.fillStyle = '#17151f';
  ctx.fillRect(1006, 490, 234, 110);
}

function drawMeters(ctx) {
  ctx.fillStyle = '#1e1a27';
  ctx.fillRect(0, 0, 640, 240);
  for (let k = 0; k < 2; k++) {
    ctx.save();
    ctx.translate(162 + k * 316, 184);
    ctx.fillStyle = '#ffdb88';
    ctx.fillRect(-138, -159, 276, 185);
    ctx.fillStyle = '#2e2230';
    for (let i = -10; i <= 10; i++) {
      ctx.save();
      ctx.rotate(i * .084);
      ctx.fillStyle = i > 4 ? '#d34149' : '#372431';
      ctx.fillRect(-2, -139, 4, i % 2 ? 10 : 20);
      ctx.restore();
    }
    ctx.font = 'bold 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(k ? 'VU   R' : 'VU   L', 0, -39);
    ctx.rotate(k ? -.39 : .23);
    ctx.fillRect(-2, -148, 4, 160);
    ctx.fillRect(-10, -7, 20, 14);
    ctx.restore();
  }
}

function drawSetList(ctx) {
  ctx.fillStyle = '#ffefcb';
  ctx.fillRect(0, 0, 360, 420);
  ctx.fillStyle = '#e79989';
  ctx.fillRect(30, 55, 262, 26);
  ctx.font = 'bold italic 46px sans-serif';
  ctx.fillStyle = '#392a39';
  ctx.fillText('SET LIST', 33, 70);
  ctx.font = 'italic bold 26px sans-serif';
  ['01   SOUND CHECK', '02   ひとりの練習', '03   合奏 !!', '04   ENCORE ★'].forEach((song, i) => {
    ctx.fillText(song, 32, 134 + i * 64);
    ctx.fillRect(26, 150 + i * 64, 308, 2);
  });
  ctx.fillStyle = '#be4558';
  ctx.fillText('18 : 30   START  ♪', 86, 390);
}

export function buildDesk() {
  const root = new THREE.Group();
  const palette = new Map();
  const solid = color => {
    if (!palette.has(color)) palette.set(color, new THREE.MeshLambertMaterial({ color }));
    return palette.get(color);
  };
  const oak = solid(0xc27a4f), edge = solid(0xefaf72), walnut = solid(0x733f35);
  const black = solid(0x171521), rubber = solid(0x262231), graphite = solid(0x3c3747);
  const silver = solid(0x91899a), ivory = solid(0xf5dfbd), gold = solid(0xe99d3c);
  const pink = solid(0xee6993), blue = solid(0x559ac2), red = solid(0xe64d4d);
  const led = new THREE.MeshBasicMaterial({ color: 0x8affca });
  const signal = new THREE.MeshBasicMaterial({ color: 0xff665e });
  const cube = new THREE.BoxGeometry();
  const barrel = new THREE.CylinderGeometry(1, 1, 1, 12);
  const driver = new THREE.CylinderGeometry(1, 1, 1, 32);

  function mesh(parent, geometry, mat, x, y, z) {
    const part = new THREE.Mesh(geometry, mat);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  function box(parent, mat, x, y, z, width, height, depth) {
    const part = mesh(parent, cube, mat, x, y, z);
    part.scale.set(width, height, depth);
    return part;
  }
  function disk(parent, mat, x, y, z, radius, length, face = false) {
    const part = mesh(parent, radius > .047 ? driver : barrel, mat, x, y, z);
    part.scale.set(radius, length, radius);
    if (face) part.rotation.x = Math.PI / 2;
    return part;
  }
  function line(parent, mat, radius, coords) {
    const path = new THREE.CatmullRomCurve3(coords.map(p => new THREE.Vector3(...p)));
    return mesh(parent, new THREE.TubeGeometry(path, coords.length * 4, radius, 6), mat, 0, 0, 0);
  }
  function print(parent, paint, w, h, x, y, z, sideways = false) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d'));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map });
    const plane = new THREE.PlaneGeometry(w / 1000, h / 1000);
    const label = mesh(parent, plane, mat, x, y, z);
    if (!sideways) label.rotation.x = -Math.PI / 2;
    return label;
  }

  // Oak worktop, inset rack bays and a metal foot rail.
  box(root, oak, 0, .782, 0, 2.45, .076, 1.08);
  box(root, edge, 0, .794, .54, 2.45, .019, .004);
  box(root, walnut, 0, .723, -.02, 2.36, .042, 1.01);
  box(root, silver, 0, .142, -.22, 2.19, .047, .048);
  box(root, rubber, 0, .55, -.425, 2.19, .3, .035);
  for (const side of [-1, 1]) {
    const x = .945 * side;
    box(root, black, x, .36, -.016, .435, .72, .95);
    box(root, walnut, x + side * .22, .383, -.007, .048, .67, .988);
    box(root, walnut, x - side * .22, .383, -.007, .048, .67, .988);
    for (let n = 0; n < 4; n++) {
      const y = .622 - n * .149;
      box(root, n === 1 ? rubber : graphite, x, y, .465, .403, .132, .046);
      box(root, black, x - .074, y, .49, .16, .06, .008);
      for (let j = 0; j < 6; j++) {
        box(root, n === 0 ? led : black, x - .132 + .023 * j, y, .496, .012, .046, .004);
      }
      disk(root, silver, x + .103, y, .504, .039, .037, true);
      disk(root, rubber, x + .103, y, .526, .032, .012, true);
      disk(root, n === 0 ? signal : red, x + .168, y, .492, .009, .01, true);
    }
    line(root, black, .011, [[x * .58, .7, -.31], [x * .5, .3, -.37], [x * .4, .181, -.31], [x * .2, .62, -.32]]);
  }

  // Nearfield monitors with recessed cones, tweeters and isolation pads.
  for (const side of [-1, 1]) {
    const monitor = new THREE.Group();
    monitor.position.set(.949 * side, .82, -.303);
    monitor.rotation.y = -.16 * side;
    root.add(monitor);
    box(monitor, black, 0, .023, 0, .354, .046, .316);
    box(monitor, rubber, 0, .3, 0, .385, .514, .347);
    box(monitor, graphite, 0, .299, .173, .36, .486, .01);
    disk(monitor, black, 0, .232, .182, .149, .014, true);
    disk(monitor, gold, 0, .232, .191, .128, .01, true);
    disk(monitor, ivory, 0, .232, .198, .118, .006, true);
    disk(monitor, rubber, 0, .232, .204, .053, .014, true);
    disk(monitor, black, 0, .444, .18, .06, .014, true);
    disk(monitor, silver, 0, .444, .191, .031, .016, true);
    disk(monitor, led, .134, .44, .181, .0075, .012, true);
    for (const u of [-.15, .15]) {
      for (const h of [.085, .516]) disk(monitor, silver, u, h, .179, .007, .006, true);
    }
  }

  // Cassette deck and backlit stereo meter bridge.
  const deck = new THREE.Group();
  deck.position.y = .091;
  root.add(deck);
  box(root, walnut, 0, .865, -.37, 1.394, .094, .319);
  box(deck, walnut, 0, 1.01, -.37, 1.394, .376, .319);
  box(deck, black, 0, 1.048, -.364, 1.343, .302, .321);
  box(deck, edge, 0, 1.21, -.364, 1.405, .025, .337);
  box(deck, graphite, -.333, 1.057, -.199, .648, .251, .024);
  print(deck, drawMeters, 640, 240, -.333, 1.057, -.185, true);
  box(deck, silver, .333, 1.057, -.203, .64, .25, .032);
  box(deck, rubber, .249, 1.09, -.188, .433, .146, .02);
  box(deck, ivory, .249, 1.09, -.177, .345, .095, .005);
  for (const x of [.172, .326]) {
    disk(deck, walnut, x, 1.09, -.172, .043, .008, true);
    disk(deck, black, x, 1.09, -.166, .017, .006, true);
  }
  disk(deck, black, .553, 1.095, -.176, .061, .032, true);
  disk(deck, silver, .553, 1.095, -.155, .047, .016, true);
  disk(deck, signal, .579, .985, -.177, .012, .028, true);
  for (let i = 0; i < 7; i++) box(deck, i === 6 ? red : ivory, .075 + .067 * i, .98, -.17, .056, .044, .043);

  const panel = new THREE.Group();
  panel.position.set(0, .932, .164);
  panel.rotation.x = .173;
  root.add(panel);
  box(root, rubber, 0, .85, .163, 1.353, .06, .738);
  box(root, rubber, 0, .896, -.055, 1.353, .104, .302);
  box(panel, black, 0, -.027, 0, 1.35, .065, .742);
  for (const sign of [-1, 1]) box(panel, walnut, sign * .672, -.015, 0, .046, .082, .744);
  print(panel, drawConsole, 1280, 700, 0, .006, 0);

  function knob(x, z, mat, size, angle) {
    disk(panel, black, x, .011, z, size + .003, .008);
    disk(panel, mat, x, .035, z, size, .041);
    const bar = box(panel, ivory, x, .056, z, .004, .003, size * 1.73);
    bar.rotation.y = angle;
  }
  labels.forEach((_, i) => {
    const x = stripX(i) / 1000 - .64;
    const z = faderY(i) / 1000 - .35;
    knob(x, -.272, red, .023, 1.1 - levels[i] * 3);
    knob(x, -.184, blue, .023, levels[i] * 1.2);
    knob(x, -.096, silver, .023, 1.5 - levels[i] * 1.8);
    box(panel, i === 2 || i === 8 ? red : led, x - .018, .016, -.018, .025, .017, .026);
    box(panel, graphite, x + .018, .016, -.018, .025, .017, .026);
    box(panel, i >= 4 && i <= 7 ? [blue, pink, red, gold][i - 4] : ivory, x, .025, z, .066, .037, .04);
    box(panel, black, x, .045, z, .058, .003, .005);
  });
  knob(.41, .066, graphite, .05, .35);
  knob(.55, .066, graphite, .05, -.55);
  for (let i = 0; i < 4; i++) box(panel, [pink, gold, blue, red][i], .401 + i * .054, .02, .195, .042, .024, .071);

  // A resting headset, its cable, a scribbled set list and a pencil.
  line(root, black, .025, [[-1.079,.895,.22],[-1.13,.88,.06],[-1.052,.88,-.04],[-.9,.88,-.04],[-.806,.88,.058],[-.84,.897,.2]]);
  line(root, black, .007, [[-1.059,.863,.27],[-1.072,.83,.41],[-.96,.83,.44],[-.791,.83,.318],[-.835,.837,.376],[-.733,.83,.464],[-.667,.84,.493]]);
  for (const x of [-1.064, -.862]) {
    disk(root, black, x, .875, .222, .095, .078);
    disk(root, graphite, x, .926, .222, .081, .032);
    disk(root, pink, x, .944, .222, .064, .006);
    disk(root, rubber, x, .949, .222, .058, .008);
  }
  const paper = print(root, drawSetList, 360, 420, .945, .824, .225);
  paper.rotation.z = -.127;
  box(root, ivory, .925, .826, .018, .139, .002, .039).rotation.y = -.067;
  box(root, gold, 1.143, .834, .332, .013, .018, .246).rotation.y = -.16;
  box(root, pink, 1.162, .835, .211, .014, .018, .025).rotation.y = -.16;
  return root;
}
