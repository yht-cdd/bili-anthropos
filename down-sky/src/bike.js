import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, TAU = 2 * PI;
const { sin, cos } = Math;
const v = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const up = v(0, 1), sides = [-1, 1];
const polar = (r, a, z = 0) => v(r * cos(a), r * sin(a), z);
const between = (a, b, t) => a.clone().lerp(b, t);

export function makeBike(parent) {
  const bike = new THREE.Group();
  bike.name = 'Randonneuse';
  parent.add(bike);
  const group = (name, origin) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.copy(origin);
    bike.add(g);
    return g;
  };
  const F = v(-1.06, .66), R = v(1.06, .66), B = v(.1, .67);
  const front = group('Front wheel', F), rear = group('Rear wheel', R);
  const cranks = group('Crankset', B);
  const pedals = sides.map(s => group(`Pedal ${s}`, v(0, 0, s * .36)));

  // Colour is baked per vertex, so the small fittings share the same draw call.
  const paint = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: .38,
    roughness: .29, clearcoat: .82, clearcoatRoughness: .19 });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .84, roughness: .29 });
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .76 });
  const hide = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .53,
    clearcoat: .22, clearcoatRoughness: .42 });
  const teal = [paint, 0x075459], shadow = [paint, 0x0a353b];
  const brass = [metal, 0xe2b773], bronze = [metal, 0xae7840], nickel = [metal, 0xcad2d0];
  const steel = [metal, 0x848c8a], iron = [metal, 0x4a4843], wire = [matte, 0x302b27];
  const leather = [hide, 0x904226], edge = [hide, 0x502416], thread = [hide, 0xd59559];
  const rubber = [matte, 0x242324], cream = [matte, 0xe9d4a7];
  const batches = new Map();
  let target = bike;
  function add(geo, [material, tint]) {
    const n = geo.attributes.position.count;
    if (!geo.index) geo.setIndex(Array.from({ length: n }, (_, i) => i));
    geo.deleteAttribute('uv');
    const color = new THREE.Color(tint), colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) color.toArray(colors, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (!batches.has(target)) batches.set(target, new Map());
    const batch = batches.get(target);
    if (!batch.has(material)) batch.set(material, []);
    batch.get(material).push(geo);
  }
  function rod(a, b, r, finish, end = r, segments = 12) {
    const axis = b.clone().sub(a), center = between(a, b, .5);
    const g = new THREE.CylinderGeometry(end, r, axis.length(), segments);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()));
    add(g.translate(...center.toArray()), finish);
  }
  function collar(a, b, t, length, r, finish) {
    const d = length / (2 * a.distanceTo(b));
    rod(between(a, b, t - d), between(a, b, t + d), r, finish, r, 20);
  }
  function axle(p, radius, length, finish, n = 20) {
    rod(v(p.x, p.y, p.z - length / 2), v(p.x, p.y, p.z + length / 2), radius, finish, radius, n);
  }
  function oval(p, x, y, z, finish, n = 16) {
    add(new THREE.SphereGeometry(1, n, Math.ceil(n * .62)).scale(x, y, z).translate(...p.toArray()), finish);
  }
  function block(p, x, y, z, finish) {
    add(new THREE.BoxGeometry(x, y, z).translate(...p.toArray()), finish);
  }
  function bend(points, r, finish, steps = 16, facets = 8) {
    const line = new THREE.CatmullRomCurve3(points);
    add(new THREE.TubeGeometry(line, steps, r, facets), finish);
  }
  // Revolve a radial/axial profile about Z. The same section works for partial mudguards.
  function lathe(p, profile, finish, n = 96, start = 0, arc = TAU) {
    const section = profile.map(([r, z]) => new THREE.Vector2(r, z));
    add(new THREE.LatheGeometry(section, n, start + PI / 2, arc).rotateX(PI / 2)
      .translate(...p.toArray()), finish);
  }
  const origin = v(0, 0);
  const chainZ = .157;
  // A 49/20 freewheel pair. Solve the pitch so the two external tangents and
  // the wrap arcs close on an even number of links, including the axle offset.
  const distance = B.distanceTo(R), direction = Math.atan2(R.y - B.y, R.x - B.x);
  const links = 122;
  let pitch = .022, big, small, wrap, span;
  for (let i = 0; i < 10; ++i) {
    big = 49 * pitch / TAU;
    small = 20 * pitch / TAU;
    wrap = Math.acos((big - small) / distance);
    span = distance * sin(wrap);
    pitch = (2 * span + (TAU - 2 * wrap) * big + 2 * wrap * small) / links;
  }
  function sprocket(radius, count, bore, z, finish) {
    const shape = new THREE.Shape();
    for (let i = 0; i < count; ++i) {
      for (const [part, depth] of [[-.44, -.006], [-.17, .003], [.17, .003], [.44, -.006]]) {
        const a = TAU * (i + part) / count, r = radius + depth;
        if (!i && part === -.44) shape.moveTo(r * cos(a), r * sin(a));
        else shape.lineTo(r * cos(a), r * sin(a));
      }
    }
    shape.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, bore, 0, TAU, true);
    shape.holes.push(hole);
    add(new THREE.ExtrudeGeometry(shape, { depth: .009, bevelEnabled: false, curveSegments: 36 })
      .translate(0, 0, z - .0045), finish);
  }

  for (const wheel of [front, rear]) {
    target = wheel;
    lathe(origin, [[.631, -.038], [.641, -.033], [.652, -.024], [.659, -.011],
      [.66, 0], [.659, .011], [.652, .024], [.641, .033], [.631, .038]], rubber, 128);
    lathe(origin, [[.631, .038], [.621, .041], [.607, .04], [.591, .032], [.583, .022],
      [.583, -.022], [.591, -.032], [.607, -.04], [.621, -.041], [.631, -.038]], cream, 128);
    lathe(origin, [[.59, -.031], [.594, -.027], [.594, .027], [.59, .031], [.569, .029],
      [.557, .012], [.557, -.012], [.569, -.029], [.59, -.031]], nickel);
    lathe(origin, [[.575, -.03], [.574, -.031], [.569, -.03]], bronze);
    lathe(origin, [[.569, .03], [.574, .031], [.575, .03]], bronze);
    axle(origin, .033, .173, steel);
    for (const s of sides) {
      axle(v(0, 0, .071 * s), .056, .012, nickel);
      axle(v(0, 0, .09 * s), .036, .026, brass);
    }
    for (let i = 0; i < 32; ++i) {
      const a = i * TAU / 32, s = i % 2 ? -1 : 1;
      const base = polar(.046, a + (i % 4 < 2 ? 1 : -1) * PI / 4, s * .075);
      const tip = polar(.562, a, s * .006);
      rod(base, tip, .00255, nickel, .0023, 5);
      rod(between(base, tip, .948), tip, .0044, bronze, .0053, 6);
    }
    rod(v(0, -.559), v(0, -.518), .0058, brass, .0058, 8);
    rod(v(0, -.521), v(0, -.506), .007, rubber, .007, 8);
    if (wheel === rear) {
      axle(v(0, 0, .125), .045, .062, iron);
      sprocket(small, 20, .039, chainZ, steel);
    }
  }

  target = bike;
  const lower = v(-.79, 1.41), upper = v(-.74, 1.592), cluster = v(.299, 1.444);
  const top = between(lower, upper, .66);
  for (const [a, b, r] of [[lower, upper, .049], [B, lower, .038],
    [B, cluster, .035], [top, cluster, .032]]) {
    rod(a, b, r, teal, r, 24);
    for (const t of [0, 1]) {
      const sign = 1 - 2 * t, d = a.distanceTo(b);
      collar(a, b, t + sign * .038 / d, .078, r + .004, shadow);
      collar(a, b, t + sign * .077 / d, .007, r + .0045, brass);
    }
  }
  // Twin coach lines and a small winged lozenge on both faces of the down tube.
  for (const s of sides) {
    const point = (t, w) => between(B, lower, t).add(v(.64 * w, .77 * w, s * .038));
    for (const k of sides) {
      rod(point(.145, k * .009), point(.855, k * .009), .00165, brass, .00165, 5);
      bend([point(.4, 0), point(.49, k * .021), point(.58, 0)], .0026, brass, 8, 5);
    }
    oval(point(.49, 0), .012, .012, .004, brass, 10);
    const lug = v(1.06, .66, .114 * s);
    bend([v(.1, .67, .065 * s), v(.32, .666, .099 * s),
      v(.65, .668, .109 * s), lug], .019, teal);
    bend([v(.293, 1.446, .027 * s), v(.47, 1.264, .088 * s),
      v(.75, .98, .108 * s), lug], .0165, teal);
    const dropout = v(-1.06, .66, .114 * s);
    bend([v(-.803, 1.363, .081 * s), v(-.898, 1.045, .105 * s),
      v(-.968, .797, .112 * s), dropout], .023, teal, 22, 12);
    rod(v(-.803, 1.363, .081 * s), v(-.843, 1.229, .095 * s), .032, shadow, .023);
    rod(v(-.84, 1.24, .094 * s), v(-.844, 1.228, .095 * s), .025, brass);
    for (const p of [lug, dropout]) {
      axle(p, .038, .024, shadow);
      axle(v(p.x, p.y, s * .13), .028, .013, nickel);
      axle(v(p.x, p.y, s * .142), .021, .018, brass, 6);
      axle(v(p.x, p.y, s * .154), .0105, .008, iron, 10);
    }
  }
  axle(v(-.803, 1.367), .036, .173, shadow);
  rod(v(-.804, 1.357), lower, .041, nickel);
  for (const t of [0, 1]) collar(lower, upper, t, .023, .057, brass);
  oval(v(-.821, 1.504), .017, .041, .031, brass);
  oval(v(-.837, 1.504), .008, .026, .02, teal);
  axle(B, .065, .18, shadow);
  axle(B, .046, .395, nickel);
  for (const s of sides) axle(v(.1, .67, s * .093), .057, .018, brass);

  for (const [p, start, end] of [[F, .19, 2.19], [R, -.24, 2.98]]) {
    const shape = [[.678, -.055], [.69, -.046], [.699, -.028], [.703, 0],
      [.699, .028], [.69, .046], [.678, .055], [.674, .051], [.686, .043],
      [.695, .026], [.698, 0], [.695, -.026], [.686, -.043], [.674, -.051], [.678, -.055]];
    lathe(p, shape, teal, 64, start, end - start);
    for (const s of sides) {
      const z = s * .054;
      lathe(p, [[.679, z - .004], [.682, z], [.679, z + .004], [.674, z], [.679, z - .004]],
        brass, 60, start, end - start);
      for (const a of (p === F ? [.33] : [-.10, .62])) {
        const at = polar(.683, a, z).add(p);
        rod(v(p.x, p.y, s * .118), at, .0056, steel, .0056, 7);
        oval(at, .011, .011, .009, brass, 8);
      }
    }
  }
  const reflector = polar(.704, .055).add(R);
  oval(reflector, .022, .043, .038, bronze);
  oval(reflector.clone().add(v(.015, 0)), .017, .031, .029, [paint, 0x9f2818]);

  // Swept-back bars. The straight grip axes pass exactly through the hand targets.
  const stem = v(-.699, 1.741), clamp = v(-.881, 1.79);
  rod(upper, stem, .028, nickel);
  rod(stem, clamp, .026, nickel, .031);
  oval(stem, .034, .034, .034, nickel);
  axle(clamp, .041, .112, brass);
  axle(clamp, .022, .34, nickel);
  for (const s of sides) {
    const hand = v(-.78, 1.84, s * .47), sweep = v(.85, 0, .527 * s);
    const grip = d => hand.clone().addScaledVector(sweep, d);
    bend([v(-.881, 1.79, s * .15), v(-.91, 1.81, s * .266),
      v(-.91, 1.835, s * .36), grip(-.114), grip(-.08)], .021, nickel, 18, 12);
    rod(grip(-.111), grip(.111), .033, leather, .036, 20);
    for (const d of [-.108, .11]) rod(grip(d - .008), grip(d + .008), .037, brass, .037, 18);
    for (let j = -4; j <= 4; j++) {
      const d = j * .021;
      rod(grip(d), grip(d + .003), .0357 + d * .014, edge, .0357 + d * .014);
    }
    const lever = v(-.912, 1.817, .37 * s);
    oval(lever, .03, .03, .03, bronze);
    bend([lever, v(-.947, 1.77, .42 * s), v(-.874, 1.773, .508 * s),
      v(-.833, 1.786, .531 * s)], .009, nickel, 12);
    bend([lever, v(-1, 1.775, .257 * s), v(-1.032, 1.635, .13 * s),
      v(-.89, 1.522, .075 * s), v(-.815, 1.393, .036 * s)], .0057, wire, 24, 6);
  }
  rod(v(-.89, 1.795, .216), v(-.89, 1.852, .216), .014, iron);
  rod(v(-.89, 1.833, .216), v(-.89, 1.848, .216), .052, iron);
  oval(v(-.89, 1.857, .216), .056, .042, .056, brass, 20);
  oval(v(-.89, 1.9, .216), .009, .007, .009, bronze, 10);
  rod(v(-.89, 1.841, .216), v(-.817, 1.841, .248), .005, nickel);
  oval(v(-.817, 1.841, .248), .014, .014, .014, iron, 10);

  // Bullet dynamo lamp with a warm fluted lens, not a scene light.
  bend([v(-.812, 1.391), v(-.921, 1.389), v(-1.031, 1.435)], .013, steel);
  oval(v(-1.028, 1.497), .135, .084, .084, shadow, 24);
  const lens = [new THREE.MeshPhysicalMaterial({ vertexColors: true, emissive: 0xffbe64,
    emissiveIntensity: .28, metalness: .15, roughness: .19, clearcoat: 1 }), 0xffe2ac];
  rod(v(-1.143, 1.497), v(-1.067, 1.497), .083, teal, .08, 32);
  rod(v(-1.158, 1.497), v(-1.127, 1.497), .084, brass, .088, 32);
  rod(v(-1.162, 1.497), v(-1.154, 1.497), .076, bronze, .079, 32);
  oval(v(-1.161, 1.497), .025, .069, .069, lens, 24);
  for (let j = -3; j <= 3; j++) {
    const z = j * .016, h = Math.sqrt(.068 ** 2 - z ** 2);
    bend([v(-1.163, 1.497 - h, z), v(-1.162 - .025 * h / .068, 1.497, z),
      v(-1.163, 1.497 + h, z)], .0016, lens, 8, 4);
  }

  // Sprung leather saddle, lofted from narrow nose to flared cantle.
  rod(cluster, v(.335, 1.575), .026, nickel);
  rod(v(.296, 1.434), v(.303, 1.461), .044, brass);
  axle(v(.33, 1.56), .027, .144, steel);
  const sections = [
    [.082, 1.61, .006, .006], [.093, 1.61, .041, .022], [.15, 1.611, .058, .028],
    [.235, 1.613, .067, .029], [.298, 1.615, .096, .037], [.35, 1.617, .133, .043],
    [.42, 1.617, .166, .043], [.485, 1.622, .162, .038], [.539, 1.627, .115, .031],
    [.559, 1.628, .066, .026], [.566, 1.63, .003, .003],
  ];
  const positions = [], indices = [], slices = 24;
  for (const [i, [x, y, width, height]] of sections.entries()) {
    for (let j = 0; j < slices; j++) {
      const a = j * TAU / slices;
      positions.push(x, y + height * cos(a), width * sin(a));
      if (i === 0) continue;
      const u = (i - 1) * slices + j, w = (i - 1) * slices + (j + 1) % slices;
      indices.push(u, w, u + slices, w, w + slices, u + slices);
    }
  }
  const saddle = new THREE.BufferGeometry();
  saddle.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  saddle.setIndex(indices);
  saddle.computeVertexNormals();
  add(saddle, leather);
  for (const s of sides) {
    bend(sections.map(([x, y, w]) => v(x, y, s * w)), .0045, edge, 32, 6);
    bend(sections.map(([x, y, w, h]) => v(x, y + h * .31, s * w * .956)), .00175, thread, 32, 5);
    for (const i of [2, 6, 7, 8]) {
      const [x, y, width] = sections[i];
      oval(v(x, y + .001, width * s), .008, .008, .005, brass, 10);
    }
    bend([v(.123, 1.595, .036 * s), v(.23, 1.55, .054 * s),
      v(.33, 1.55, .054 * s), v(.451, 1.507, .089 * s)], .009, steel);
    const coil = [];
    for (let i = 0; i <= 48; i++) {
      const a = TAU * i / 12;
      coil.push(v(.45 + .033 * cos(a), 1.504 + .093 * i / 48, s * .089 + .033 * sin(a)));
    }
    bend(coil, .0065, bronze, 64, 6);
  }

  target = cranks;
  sprocket(big, 49, big - .028, chainZ, nickel);
  lathe(v(0, 0, chainZ + .005), [[big - .017, 0], [big - .019, .002], [big - .022, 0]], brass, 72);
  axle(v(0, 0, chainZ), .051, .026, brass);
  for (let j = 0; j < 5; j++) {
    const a = TAU * j / 5;
    for (const s of sides) {
      bend([polar(.035, a, chainZ), polar(.09, a + s * .075, chainZ),
        polar(big - .021, a + s * .28, chainZ)], .008, nickel, 9, 7);
      axle(polar(big - .02, a + s * .28, chainZ + .008), .007, .011, brass, 8);
    }
  }
  for (const [i, s] of sides.entries()) {
    target = cranks;
    const arm = v(.265 * s, 0, s * .23);
    rod(v(0, 0, s * .2), arm, .026, nickel, .018, 16);
    axle(v(0, 0, s * .199), .036, .039, nickel);
    axle(v(0, 0, s * .223), .019, .016, bronze, 6);
    axle(arm, .026, .045, brass);
    axle(v(arm.x, 0, s * .299), .014, .149, nickel);
    target = pedals[i];
    axle(origin, .02, .194, steel);
    for (const k of sides) {
      block(v(0, 0, k * .089), .157, .028, .01, brass);
      block(v(k * .056, .003, 0), .046, .054, .165, rubber);
      for (const d of [-.014, 0, .014]) block(v(k * .056 + d, .031, 0), .007, .008, .165, wire);
      block(v(k * .08, 0, 0), .005, .018, .117, [paint, 0xd97d1b]);
    }
    axle(v(0, 0, .099 * s), .012, .013, brass, 6);
  }

  function attach(g, mesh) {
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  for (const [g, batch] of batches) {
    for (const [mat, pieces] of batch) {
      attach(g, new THREE.Mesh(mergeGeometries(pieces), mat));
      for (const part of pieces) part.dispose();
    }
  }
  batches.clear();

  // Link plates sit either side of the teeth. Each instance follows the same
  // analytic chain path, so arbitrary frame seeks do not require integration.
  target = bike;
  for (const s of sides) block(v(0, 0, s * .008), pitch * 1.03, .012, .004, iron);
  axle(v(-pitch / 2, 0), .0045, .023, steel, 6);
  const linkGeo = mergeGeometries(batches.get(bike).get(metal));
  const chain = new THREE.InstancedMesh(linkGeo, metal, links);
  chain.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  chain.boundingSphere = new THREE.Sphere(between(B, R, .5).setZ(chainZ), distance / 2 + big + .02);
  attach(bike, chain);
  const matrix = new THREE.Matrix4(), a0 = direction + wrap, a1 = direction - wrap;
  const arcBig = big * (TAU - 2 * wrap), arcSmall = small * 2 * wrap;
  function arc(center, r, a) {
    matrix.makeRotationZ(a + PI / 2).setPosition(center.x + r * cos(a), center.y + r * sin(a), chainZ);
  }
  function run(center, r, a, d) {
    matrix.makeRotationZ(a + PI / 2).setPosition(center.x + r * cos(a) - d * sin(a),
      center.y + r * sin(a) + d * cos(a), chainZ);
  }
  function update(phase, t) {
    front.rotation.z = rear.rotation.z = 2.45 * phase;
    cranks.rotation.z = phase;
    for (let i = 0; i < 2; i++) {
      const a = phase + (i === 0 ? PI : 0);
      pedals[i].position.set(.1 + .265 * cos(a), .67 + .265 * sin(a), .36 * sides[i]);
      pedals[i].rotation.z = -a;
    }
    const offset = THREE.MathUtils.euclideanModulo(phase * big, pitch);
    for (let i = 0; i < links; i++) {
      const d = i * pitch + offset;
      if (d < arcBig) arc(B, big, a0 + d / big);
      else if (d < arcBig + span) run(B, big, a1, d - arcBig);
      else if (d < arcBig + span + arcSmall) arc(R, small, a1 + (d - arcBig - span) / small);
      else run(R, small, a0, d - arcBig - span - arcSmall);
      chain.setMatrixAt(i, matrix);
    }
    chain.instanceMatrix.needsUpdate = true;
  }
  update(0, 0);
  return update;
}
