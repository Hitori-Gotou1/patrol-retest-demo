import * as THREE from 'three';

const PI = Math.PI;
const up = new THREE.Vector3(0, 1, 0);

// Alternating threads over four recessed cones. Keep the fabric readable both
// at arm's length and a few metres from the cabinet, without alpha testing.
function speakerCloth() {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x % 128 - 64, y % 128 - 64);
      const weave = (x + y) % 4 === 0 ? 23 : (x - y) % 4 === 0 ? 11 : 0;
      const cone = d < 17 ? 26 : d < 48 ? -6 + d / 3 : d < 54 ? -4 : d < 57 ? 18 : 8;
      const v = 28 + weave + cone;
      pixels.set([v, v + 1, v + 7, 255], 4 * (y * size + x));
    }
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return new THREE.MeshLambertMaterial({ map });
}

// Metres, Y-up, audience facing +Z. The caller owns placement, batching and disposal.
export function buildInstruments(standOnly = false) {
  const paint = color => new THREE.MeshLambertMaterial({ color });
  const metal = (color, metalness = .25) => new THREE.MeshStandardMaterial({ color, metalness, roughness: .34 });
  const rubber = paint(0x18141e), black = paint(0x272633), charcoal = paint(0x41404c);
  const steel = metal(0xc3c9db), silver = metal(0xfafaff, .12), pewter = metal(0x797983);
  const gold = metal(0xe9a349), brass = metal(0xffd67b), lemon = paint(0xffe582);
  const cream = paint(0xffefd3), white = paint(0xe2e0d7), wood = paint(0x825143);
  const pink = paint(0xff6eac), blue = paint(0x61c5df), red = paint(0xdb394e);
  const light = new THREE.MeshBasicMaterial({ color: 0xff8793 });
  const unitBox = new THREE.BoxGeometry();
  const drums = new THREE.Group(), amp = new THREE.Group(), mic = new THREE.Group();
  const cylinders = new Map();

  function place(parent, obj, x, y, z) {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function group(parent, x, y, z) {
    return place(parent, new THREE.Group(), x, y, z);
  }
  function mesh(parent, material, geometry, x, y, z) {
    return place(parent, new THREE.Mesh(geometry, material), x, y, z);
  }
  function box(parent, material, x, y, z, w, h, d) {
    const obj = mesh(parent, material, unitBox, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  function drumShape(parent, material, x, y, z, radius, height, segments = 16) {
    if (!cylinders.has(segments)) cylinders.set(segments, new THREE.CylinderGeometry(1, 1, 1, segments));
    const obj = mesh(parent, material, cylinders.get(segments), x, y, z);
    obj.scale.set(radius, height, radius);
    return obj;
  }
  function rod(parent, material, a, b, radius = .009) {
    const direction = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const mid = new THREE.Vector3(...a).addScaledVector(direction, .5);
    const obj = drumShape(parent, material, mid.x, mid.y, mid.z, radius, direction.length(), 6);
    obj.quaternion.setFromUnitVectors(up, direction.normalize());
  }
  function cord(parent, points) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    mesh(parent, rubber, new THREE.TubeGeometry(curve, points.length * 4, .0055, 5), 0, 0, 0);
  }
  function ring(parent, material, y, radius, thickness) {
    mesh(parent, material, new THREE.TorusGeometry(radius, thickness, 5, 28), 0, y, 0).rotation.x = PI / 2;
  }
  function cut(parent, material, shape, z, depth = .002, bevel = 0) {
    return mesh(parent, material, new THREE.ExtrudeGeometry(shape, {
      depth, curveSegments: 8, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1
    }), 0, 0, z);
  }
  function polygon(parent, material, points, z, depth) {
    return cut(parent, material, new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), z, depth);
  }

  // House emblem, cut into the drum head and repeated on the amp badge.
  function star(parent, x, y, z, size) {
    const badge = group(parent, x, y, z);
    badge.scale.setScalar(size);
    polygon(badge, lemon, [[-.56,.6],[-.06,.34],[.78,1],[.38,.27],[1,.14],[.2,-.04],
      [.38,.23],[-.03,.16],[-.34,-.45],[-.4,-.08],[-1,-.2],[-.43,.18]], 0);
    polygon(badge, cream, [[.12,.14],[-.17,-.3],[.09,-.2],[-.68,-1],[.34,-.09],[.1,-.13],[.28,.17]], .01);
    polygon(badge, pink, [[.46,-.36],[.56,-.47],[.7,-.44],[.57,-.55],[.54,-.74],[.45,-.61],[.28,-.65],[.42,-.52]], .02);
  }
  function stand(parent, x, z, height, spread, finish = steel) {
    const base = group(parent, x, 0, z);
    const knee = Math.min(.29, height * .5);
    drumShape(base, finish, 0, height / 2 + .025, 0, .012, height - .05, 8);
    drumShape(base, rubber, 0, knee, 0, .022, .034, 8);
    drumShape(base, pewter, 0, height * .72, 0, .018, .04, 8);
    for (let i = 0; i < 3; i++) {
      const leg = group(base, 0, 0, 0);
      leg.rotation.y = 2 * i * PI / 3;
      rod(leg, finish, [0, knee, 0], [0, .02, spread]);
      rod(leg, finish, [0, .06, 0], [0, knee / 2, spread / 2], .005);
      drumShape(leg, rubber, 0, .016, spread, .019, .032, 6);
    }
    return base;
  }
  if (standOnly) return { guitar: guitarRack() };
  function shell(x, y, z, r, h, tilt, kick = false, finish = red) {
    const drum = group(drums, x, y, z);
    drum.rotation.x = tilt;
    drumShape(drum, finish, 0, 0, 0, r, h, 28);
    for (const side of [-1, 1]) {
      const end = side * h / 2;
      drumShape(drum, kick ? black : white, 0, end, 0, r, .01, 28);
      drumShape(drum, kick ? rubber : pewter, 0, end - side * .018, 0, r + .009, .026, 28);
      ring(drum, steel, end + side * .006, r, .009);
      ring(drum, kick ? gold : charcoal, end + side * .005, r - .022, .003);
    }
    for (let i = 0; i < 8; i++) {
      const lug = group(drum, 0, 0, 0);
      lug.rotation.y = i * PI / 4;
      box(lug, steel, 0, 0, r + .006, .009, h, .009);
      for (const side of [-1, 1]) {
        box(lug, silver, 0, side * h * .28, r + .006, .021, .042, .019);
      }
    }
  }

  shell(0, .356, .407, .336, .568, PI / 2, true);
  star(drums, 0, .38, .7, .22);
  const port = group(drums, .178, .217, .7);
  port.rotation.x = PI / 2;
  drumShape(port, rubber, 0, 0, 0, .049, .007);
  ring(port, pewter, 0, .048, .004);
  box(drums, pewter, 0, .026, .048, .097, .02, .235);
  box(drums, rubber, 0, .051, .048, .082, .022, .22).rotation.x = -.23;
  rod(drums, steel, [0, .055, .063], [0, .302, .077]);
  drumShape(drums, white, 0, .31, .082, .033, .047, 8);
  drumShape(drums, steel, 0, .733, .32, .022, .18);
  for (const side of [-1, 1]) {
    rod(drums, steel, [side * .279, .239, .5], [side * .41, .018, .6], .012);
    drumShape(drums, rubber, side * .41, .015, .6, .02, .03);
    shell(side * .196, .869, .288, side < 0 ? .165 : .178, .23, -.28);
  }
  box(drums, steel, 0, .816, .31, .125, .031, .03);
  shell(.55, .494, -.135, .218, .438, 0);
  for (const [x, z] of [[.36,-.04],[.75,-.04],[.55,-.36]]) {
    rod(drums, steel, [x, .43, z], [x, .02, z]);
    drumShape(drums, rubber, x, .016, z, .016, .032);
  }
  stand(drums, -.343, -.152, .58, .15);
  shell(-.343, .641, -.152, .18, .163, 0, false, gold);
  rod(drums, wood, [-.51,.743,-.265], [-.218,.743,-.041], .007);
  rod(drums, wood, [-.221,.757,-.303], [-.46,.757,.012], .007);
  stand(drums, .02, -.598, .48, .178).rotation.y = PI;
  drumShape(drums, rubber, .02, .505, -.598, .169, .075);
  drumShape(drums, charcoal, .02, .535, -.598, .166, .023);
  function cymbal(x, z, height, radius, lean, hat = false) {
    stand(drums, x, z, height, .2);
    const disc = group(drums, x, height, z);
    disc.rotation.z = lean;
    disc.rotation.x = -.1;
    mesh(disc, gold, new THREE.CylinderGeometry(.044, radius, .022, 32), 0, 0, 0);
    mesh(disc, brass, new THREE.CylinderGeometry(.02, .052, .021, 20), 0, .019, 0);
    ring(disc, brass, -.01, radius, .003);
    ring(disc, brass, -.005, radius * .7, .0018);
    if (hat) drumShape(disc, gold, 0, -.041, 0, radius, .009, 24);
    drumShape(disc, rubber, 0, .034, 0, .017, .016, 8);
    drumShape(disc, silver, 0, .05, 0, .005, .039, 6);
    box(disc, pewter, 0, .063, 0, .029, .01, .008);
  }
  cymbal(-.766, .217, 1.454, .245, -.205);
  cymbal(.757, .289, 1.194, .255, .255);
  cymbal(-.743, -.28, .905, .177, 0, true);

  function guitarRack() {
    const root = new THREE.Group();
    const rack = stand(root, 0, -.125, .694, .16, charcoal);
    rack.rotation.y = PI;
    for (const side of [-1, 1]) {
      const x = side * .121;
      rod(root, black, [0,.224,-.125], [x,.124,.038], .015);
      rod(root, rubber, [x,.124,.038], [x,.124,.135], .019);
      rod(root, rubber, [x,.124,.135], [x,.173,.152], .018);
      rod(root, rubber, [0,.677,-.125], [side*.058,.677,.061], .013);
    }
    return root;
  }
  function strings(bass) {
    const root = guitarRack();
    const body = group(root, 0, .098, .074);
    body.rotation.x = -.153;
    const finish = bass ? blue : rubber;
    const trim = bass ? cream : brass;
    const hardware = bass ? steel : gold;
    const outline = new THREE.Shape();
    if (bass) {
      outline.moveTo(-.028,.425)
        .bezierCurveTo(-.137,.368,-.088,.572,-.148,.54)
        .bezierCurveTo(-.238,.491,-.131,.344,-.148,.289)
        .bezierCurveTo(-.251,.105,-.154,.009,-.033,.006)
        .bezierCurveTo(.129,-.004,.263,.125,.172,.256)
        .bezierCurveTo(.114,.343,.2,.395,.156,.459)
        .bezierCurveTo(.114,.48,.111,.353,.028,.411);
    } else {
      outline.moveTo(-.02,.464)
        .bezierCurveTo(-.105,.49,-.189,.407,-.137,.311)
        .bezierCurveTo(-.102,.247,-.198,.227,-.196,.135)
        .bezierCurveTo(-.19,-.039,.161,-.048,.19,.118)
        .bezierCurveTo(.21,.218,.123,.243,.144,.306)
        .bezierCurveTo(.181,.403,.132,.443,.111,.429)
        .bezierCurveTo(.111,.372,.039,.369,.028,.442);
    }
    outline.closePath();
    cut(body, finish, outline, -.032, .051, .007);
    cut(body, trim, outline, .023, .006, .005);
    cut(body, finish, outline, .033, .003);
    // A scrolled bass pickguard and a small contrasting guitar guard.
    if (bass) {
      const guard = new THREE.Shape();
      guard.moveTo(-.034,.41).bezierCurveTo(-.127,.357,-.1,.522,-.14,.508)
        .bezierCurveTo(-.197,.466,-.104,.352,-.11,.284)
        .bezierCurveTo(-.087,.181,.074,.244,.104,.184)
        .bezierCurveTo(.146,.211,.08,.31,.14,.405)
        .bezierCurveTo(.082,.33,.033,.379,.033,.412);
      cut(body, cream, guard, .0365);
    } else {
      polygon(body, cream, [[.024,.247],[.113,.323],[.069,.372],[.021,.384]], .037);
      drumShape(body, cream, -.102, .37, .042, .021, .006).rotation.x = PI / 2;
      rod(body, gold, [-.102,.37,.045], [-.107,.385,.056], .005);
    }
    const nut = bass ? 1.035 : .98, bridge = bass ? .154 : .188;
    box(body, wood, 0, (nut + .385) / 2, -.004, .066, nut - .385, .064);
    box(body, trim, 0, (nut + .39) / 2, .033, .069, nut - .39, .011);
    box(body, black, 0, (nut + .394) / 2, .04, .063, nut - .394, .01);
    box(body, cream, 0, nut, .045, .066, .009, .012);
    for (let fret = 1; fret <= 22; fret++) {
      const y = bridge + (nut - bridge) * Math.pow(2, -fret / 12);
      if (y < .395) break;
      box(body, silver, 0, y, .046, .062, .002, .002);
      if ([3,5,7,9,12,15,17,19,21].includes(fret)) {
        box(body, cream, 0, y + (y - bridge) * .03, .046, bass ? .006 : .034, .006, .002);
      }
    }
    const head = group(body, 0, nut, .015);
    const crown = bass
      ? [[-.032,0],[-.054,.104],[-.076,.139],[-.066,.174],[-.034,.19],[-.003,.174],[.016,.079],[.038,.042],[.032,0]]
      : [[-.032,0],[-.057,.04],[-.055,.102],[-.063,.155],[0,.141],[.063,.155],[.055,.102],[.057,.04],[.032,0]];
    polygon(head, wood, crown, -.022, .043);
    polygon(head, finish, crown, .022, .005);
    if (!bass) star(head, 0, .079, .03, .034);
    const count = bass ? 4 : 6;
    for (let i = 0; i < count; i++) {
      const side = i < 3 || bass ? -1 : 1;
      const pos = bass || side < 0 ? i : 5-i;
      const postX = bass ? -.021 - pos * .008 : side*.039;
      const postY = .034 + pos * (bass ? .036 : .04);
      const x = (i / (count - 1) - .5) * .048;
      rod(body, silver, [x,bridge,.061], [x,nut,.055], bass ? .0015 : .00086);
      rod(head, silver, [x,0,.04], [postX,postY,.036], .001);
      drumShape(head, hardware, postX, postY, .033, .007, .015, 8).rotation.x = PI / 2;
      box(head, hardware, postX + .021 * side, postY, 0, .044, .007, .008);
      box(head, hardware, postX + .04 * side, postY, 0, .014, .023, .009);
    }
    for (const y of [.259,.351]) {
      box(body, hardware, 0, y, .042, .102, bass ? .026 : .048, .008);
      box(body, black, 0, y, .049, .093, bass ? .023 : .037, .009);
      for (let i = 0; i < count; i++) {
        box(body, silver, (i/(count-1)-.5)*.061, y+.005, .054, .004, .004, .002);
      }
    }
    box(body, hardware, 0, bridge, .046, .097, .019, .024);
    box(body, hardware, 0, .431, -.042, .068, .058, .008);
    box(body, hardware, 0, bridge-.044, .045, .083, .013, .016);
    for (const [x,y] of [[.103,.185],[.127,.138],[.086,.107]]) {
      drumShape(body, rubber, x, y, .046, .016, .018, 10).rotation.x = PI / 2;
      drumShape(body, hardware, x, y, .056, .012, .006, 10).rotation.x = PI / 2;
    }
    if (!bass) {
      const pick = new THREE.Shape();
      pick.moveTo(-.145,.173).bezierCurveTo(-.145,.195,-.08,.174,-.086,.156)
        .quadraticCurveTo(-.109,.117,-.136,.11).quadraticCurveTo(-.151,.118,-.145,.173);
      cut(body, pink, pick, .038);
      box(body, cream, -.116,.158,.042,.028,.005,.002).rotation.z = -.29;
    }
    return root;
  }

  // Valve head, cabinet, handle and corner protectors.
  for (const x of [-.386,.386]) {
    for (const z of [-.205,.205]) {
      box(amp, rubber, x,.031,z,.093,.062,.085);
      box(amp, rubber, x,.961,z,.086,.04,.061);
    }
  }
  box(amp, black, 0,.497,0,.972,.89,.568);
  box(amp, charcoal, 0,.5,.285,.924,.845,.012);
  box(amp, cream, 0,.5,.293,.909,.822,.006);
  box(amp, speakerCloth(), 0,.5,.3,.898,.811,.01);
  for (const x of [-.463,.463]) {
    for (const y of [.076,.919]) box(amp, pewter, x,y,.268,.051,.051,.049);
    box(amp, rubber, x,.5,0,.062,.146,.246);
    box(amp, pewter, x,.511,0,.074,.041,.215);
  }
  box(amp, rubber, 0,.755,.312,.226,.115,.014);
  star(amp, 0,.755,.322,.067);
  box(amp, black, 0,1.096,0,.94,.234,.483);
  box(amp, charcoal, 0,1.145,.243,.864,.086,.012);
  for (let i = 0; i < 4; i++) box(amp, rubber, 0,1.116+i*.019,.251,.859,.008,.006);
  box(amp, gold, 0,1.04,.248,.87,.082,.015);
  for (let i = 0; i < 11; i++) {
    const x = -.229+i*.052;
    drumShape(amp, black, x,1.042,.269,.019,.036,12).rotation.x = PI / 2;
    box(amp, white, x,1.052,.288,.003,.013,.002).rotation.z = -.36;
  }
  box(amp, light, -.383,1.044,.264,.028,.034,.018);
  box(amp, black, -.328,1.043,.265,.032,.045,.018);
  drumShape(amp, steel, .383,1.041,.281,.016,.055).rotation.x = PI / 2;
  cord(amp, [[.383,1.04,.3],[.408,.922,.329],[.508,.68,.24],[.51,.036,.183],[.42,.009,.187]]);
  box(amp, rubber, 0,1.279,0,.26,.034,.044);
  for (const x of [-.135,.135]) box(amp, pewter, x,1.245,0,.042,.082,.048);
  box(amp, pink, -.316, .223,.31,.126,.054,.004).rotation.z = -.3;
  box(amp, blue, -.268,.168,.314,.119,.042,.004).rotation.z = .09;

  // Recessed jack plate and ventilation slots on the back of the head.
  box(amp, rubber, 0,.5,-.285,.901,.817,.009);
  box(amp, charcoal, 0,.627,-.292,.187,.119,.013);
  for (const x of [-.045,.045]) {
    drumShape(amp, pewter, x,.628,-.299,.022,.01).rotation.x = PI / 2;
    drumShape(amp, rubber, x,.628,-.305,.014,.003).rotation.x = PI / 2;
  }
  for (let i = 0; i < 4; i++) box(amp, charcoal, 0,1.091+i*.022,-.243,.799,.01,.007);

  // Vocal mic on a weighted base, coloured tape identifies the channel.
  drumShape(mic, rubber, 0,.023,0,.183,.046,24);
  drumShape(mic, charcoal, 0,.048,0,.154,.021,24);
  drumShape(mic, pewter, 0,.081,0,.038,.063);
  drumShape(mic, black, 0,.55,0,.019,.934,12);
  drumShape(mic, steel, 0,1.205,0,.013,.49,12);
  for (const y of [.92,1.426]) {
    drumShape(mic, rubber, 0,y,0,.028,.067);
    box(mic, pewter, .032,y,0,.043,.014,.012);
  }
  drumShape(mic, pink, 0,1.01,0,.02,.036);
  const vocal = group(mic, 0,1.46,0);
  vocal.rotation.set(PI / 2 - .295, -.48, 0, 'YXZ');
  drumShape(vocal, rubber, 0,0,0,.029,.2);
  drumShape(vocal, steel, 0,.09,0,.033,.018);
  drumShape(vocal, pink, 0,.061,0,.03,.016);
  mesh(vocal, pewter, new THREE.SphereGeometry(.05,16,10), 0,.134,0);
  for (let i = 0; i < 5; i++) {
    const wire = group(vocal, 0, .134, 0);
    wire.rotation.set(PI / 2, i * PI / 5, 0, 'YXZ');
    ring(wire, charcoal, 0, .05, .0012);
  }
  for (let i = -3; i <= 3; i++) {
    ring(vocal, i === 0 ? black : steel, .134 + i*.012, Math.sqrt(.05**2-(i*.012)**2), i === 0 ? .003 : .001);
  }
  cord(mic, [[.044,1.43,-.083],[.09,1.384,-.161],[.11,1.19,-.111],[.018,.934,0],
    [-.044,.66,.028],[.02,.342,0],[.032,.071,-.069],[.136,.018,-.177]]);

  return { drums, guitar: strings(false), bass: strings(true), mic, amp };
}
