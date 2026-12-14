import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SLOTS } from './progression.js';

export const ROUND_SECONDS = 30;
const BALL_SPEED = 22;
const HIT_POINTS = 1;
const FENCE_Z = -3;
const BALL_RADIUS = 0.14;
const LIFT_SECONDS = 0.10;
const TOSS_SECONDS = 0.12;
const SWING_SECONDS = 0.27;
const clamp = T.MathUtils.clamp;

function mesh(parent, geometry, color, x, y, z) {
  const object = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }));
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function box(parent, color, x, y, z, width, height, depth) {
  return mesh(parent, new T.BoxGeometry(width, height, depth), color, x, y, z);
}

function roundedBox(parent, color, x, y, z, width, height, depth, radius) {
  return mesh(parent, new RoundedBoxGeometry(width, height, depth, 2, radius), color, x, y, z);
}

function oval(parent, color, x, y, z, width, height, depth) {
  const object = mesh(parent, new T.SphereGeometry(1, 18, 12), color, x, y, z);
  object.scale.set(width, height, depth);
  return object;
}

function makeCourtTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  // Keep the surface grain independent of the random calls that drive bot movement.
  let seed = 17;
  for (let index = 0; index < pixels.length; index += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const value = 218 + (seed >>> 27);
    pixels.set([value, value, value, 255], index);
  }
  const texture = new T.DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function buildArenaBackdrop(scene) {
  const arena = new T.Group();
  arena.name = 'Court terraces and lanterns';
  scene.add(arena);
  const stone = 0x64736c;
  const coping = 0xd2ba8b;
  const iron = 0x254d49;
  const lamps = [];

  const foundation = roundedBox(arena, stone, 0, -0.20, 1.75, 12.75, 0.22, 11.85, 0.08);
  foundation.receiveShadow = true;
  for (const side of [-1, 1]) {
    const curb = roundedBox(arena, coping, side * 6.12, -0.025, 1.75, 0.22, 0.11, 11.7, 0.045);
    curb.receiveShadow = true;
    for (let step = 0; step < 3; step++) {
      const level = step * 0.24;
      const z = -5.3 - step * 0.62;
      roundedBox(arena, stone, side * 3.55, level * 0.5, z, 5.2, 0.25 + level, 0.63, 0.09).receiveShadow = true;
      box(arena, coping, side * 3.55, level + 0.14, z, 5.22, 0.09, 0.68);
    }

    const tower = new T.Group();
    tower.position.set(side * 6.15, 0, -4.35);
    arena.add(tower);
    box(tower, stone, 0, 0.2, 0, 0.86, 0.4, 0.82).castShadow = true;
    box(tower, coping, 0, 0.43, 0, 0.94, 0.11, 0.9);
    roundedBox(tower, stone, 0, 0.98, 0, 0.64, 1.05, 0.64, 0.085).castShadow = true;
    box(tower, coping, 0, 1.52, 0, 0.81, 0.13, 0.81);
    box(tower, iron, 0, 1.65, 0, 0.6, 0.16, 0.6);
    const lantern = roundedBox(tower, 0xffdd95, 0, 1.94, 0, 0.42, 0.43, 0.42, 0.08);
    lantern.material.emissive.setHex(0xffc36c);
    lantern.material.emissiveIntensity = 0.45;
    lamps.push(lantern);
    for (const x of [-0.23, 0.23]) {
      for (const z of [-0.23, 0.23]) box(tower, iron, x, 1.94, z, 0.055, 0.5, 0.055);
    }
    const roof = mesh(tower, new T.ConeGeometry(0.47, 0.27, 4), iron, 0, 2.28, 0);
    roof.rotation.y = Math.PI / 4;

    const planterX = side * 6.85;
    roundedBox(arena, stone, planterX, 0.11, -5.95, 0.78, 0.4, 2.65, 0.10);
    box(arena, coping, planterX, 0.32, -5.95, 0.88, 0.13, 2.74);
    for (const z of [-5.15, -5.95, -6.75]) oval(arena, 0x648c59, planterX, 0.55, z, 0.44, 0.36, 0.48);

    // Place the closer seating and banner beyond the court boundary.
    const benchX = side * 6.75;
    for (const z of [-1.25, 0.5]) {
      roundedBox(arena, stone, benchX, 0.14, z, 0.58, 0.36, 0.34, 0.07);
    }
    roundedBox(arena, 0xbd7c51, benchX, 0.38, -0.38, 0.72, 0.20, 2.25, 0.09).castShadow = true;
    roundedBox(arena, iron, benchX + side * 0.31, 0.65, -0.38, 0.16, 0.42, 2.16, 0.06);

    const flagX = side * 7.1;
    const flagZ = -8.0;
    mesh(arena, new T.CylinderGeometry(0.045, 0.07, 3.9, 10), iron, flagX, 1.95, flagZ);
    oval(arena, coping, flagX, 3.94, flagZ, 0.11, 0.11, 0.11);
    const flag = new T.Shape();
    flag.moveTo(0, 0);
    flag.lineTo(side * 1.08, -0.09);
    flag.lineTo(side * 0.82, -0.39);
    flag.lineTo(side * 1.04, -0.64);
    flag.lineTo(0, -0.7);
    flag.closePath();
    const banner = mesh(arena, new T.ExtrudeGeometry(flag, {
      depth: 0.055, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2,
    }), side === -1 ? 0xba5947 : 0x368278, flagX, 3.83, flagZ);
    banner.rotation.y = side * 0.16;
  }
  return lamps;
}

const LANDSCAPE_PALETTES = {
  court: { horizon: 0xffe1ad, hills: [0x83a9ad, 0x779d89, 0x5a8766], cloud: 0xffefd7 },
  night: { horizon: 0x566086, hills: [0x4a5378, 0x374f69, 0x2b5261], cloud: 0x9eaac9 },
  peach: { horizon: 0xffe0b9, hills: [0xbc98a4, 0xb89b9a, 0x9f8a79], cloud: 0xffecd8 },
};

function buildLandscape(scene) {
  const layers = [
    [[-16, -46, 15, 8], [-1, -52, 15, 7], [17, -47, 16, 9]],
    [[-12, -34, 12, 6], [5, -38, 13, 5], [18, -34, 11, 7]],
    [[-12, -23, 8, 4], [11, -25, 9, 4.7]],
  ].map((row) => row.map(([x, z, width, height]) =>
    oval(scene, 0xffffff, x, -1.6, z, width, height, 4.8)));

  const clouds = [];
  for (const [x, y, z, scale] of [[-12, 10, -41, 1], [3, 11, -48, 1.3], [15, 12, -44, 0.9]]) {
    for (const [offset, lift, width] of [[-1.1, 0, 1.45], [0, 0.3, 1.85], [1.4, 0.08, 1.35]]) {
      clouds.push(oval(scene, 0xffffff, x + offset * scale, y + lift * scale, z,
        width * scale, 0.52 * scale, 0.65 * scale));
    }
  }

  const sky = new T.DataTexture(new Uint8Array(64 * 4), 1, 64);
  sky.colorSpace = T.SRGBColorSpace;
  sky.magFilter = T.LinearFilter;
  sky.minFilter = T.LinearFilter;
  return { layers, clouds, sky };
}

function colorLandscape(landscape, theme) {
  const palette = LANDSCAPE_PALETTES[theme.id];
  landscape.layers.forEach((layer, index) => {
    for (const hill of layer) hill.material.color.setHex(palette.hills[index]);
  });
  for (const cloud of landscape.clouds) cloud.material.color.setHex(palette.cloud);

  const horizon = new T.Color(palette.horizon);
  const zenith = new T.Color(theme.sky);
  const color = new T.Color();
  const { data, height } = landscape.sky.image;
  for (let row = 0; row < height; row++) {
    const blend = T.MathUtils.smoothstep(row / (height - 1), 0.2, 0.9);
    color.copy(horizon).lerp(zenith, blend).convertLinearToSRGB();
    data.set([color.r * 255, color.g * 255, color.b * 255, 255], row * 4);
  }
  landscape.sky.needsUpdate = true;
}

function buildField(scene) {
  const grass = box(scene, 0x9cc97c, 0, -0.36, 0, 80, 0.55, 80);
  const foliage = [];
  const lamps = buildArenaBackdrop(scene);
  grass.receiveShadow = true;
  const surface = box(scene, 0xca8459, 0, -0.10, 2, 12, 0.2, 11);
  const grain = makeCourtTexture();
  surface.material.map = grain;
  surface.material.roughness = 0.94;
  surface.receiveShadow = true;
  for (const side of [-1, 1]) {
    box(scene, 0xffedc1, side * 5.5, 0.012, 2, 0.07, 0.025, 10).receiveShadow = true;
    box(scene, 0x177976, side * 5.45, 2.95, FENCE_Z, 0.22, 5.9, 0.24).castShadow = true;
    for (let i = 0; i < 5; i++) {
      const x = side * (7 + (i % 2) * 2.3);
      const z = -5 - i * 2.4;
      const height = 1.85 + 0.24 * (i % 3);
      box(scene, 0x987555, x, height * 0.38, z, 0.25, height * 0.76, 0.23).castShadow = true;
      const crown = oval(scene, 0x67a968, x, height, z, 0.94, 1.12, 0.87);
      crown.castShadow = true;
      foliage.push(
        crown,
        oval(scene, 0x76ba73, x - side * 0.58, height - 0.22, z + 0.17, 0.73, 0.77, 0.66),
        oval(scene, 0x67a968, x + side * 0.62, height + 0.1, z - 0.32, 0.69, 0.86, 0.69),
      );
    }
  }
  for (let i = -5; i <= 5; i++) {
    const height = 0.58 + (Math.abs(i) % 3) * 0.16;
    foliage.push(oval(scene, 0x67a968, i * 2.6, height * 0.42, -16 - (Math.abs(i) % 2) * 1.1,
      1.7, height, 0.9));
  }
  for (const y of [0.85, 5.75]) {
    box(scene, 0x177976, 0, y, FENCE_Z, 11.05, 0.18, 0.24);
  }
  for (const z of [0, 6.8]) box(scene, 0xffedc1, 0, 0.012, z, 11, 0.025, 0.07);

  const wires = [];
  const width = 10.7;
  const height = 4.75;
  for (const slope of [-1, 1]) {
    for (let offset = -height; offset <= width + height; offset += 0.42) {
      const from = Math.max(0, slope > 0 ? -offset : offset - width);
      const to = Math.min(height, slope > 0 ? width - offset : offset);
      if (from >= to) continue;
      for (const y of [from, to]) wires.push(offset + slope * y - width / 2, y + 0.93, FENCE_Z);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(wires, 3));
  scene.add(new T.LineSegments(geometry, new T.LineBasicMaterial({
    color: 0x248d85, transparent: true, opacity: 0.55,
  })));
  return { grass, foliage, grain, lamps };
}

const ANIMALS = [
  { kind: 'mole', color: 0x825844, x: -3.35, y: 2.35, pace: 1.2 },
  { kind: 'raccoon', color: 0x8b9baa, x: 0, y: 4.3, pace: 1.15 },
  { kind: 'chick', color: 0xffc84b, x: 3.35, y: 2.9, pace: 0.98 },
];

function makeAnimal(scene, type) {
  const model = new T.Group();
  scene.add(model);
  oval(model, type.color, 0, -0.12, 0, 0.31, 0.37, 0.22);
  const head = new T.Group();
  head.position.y = 0.23;
  model.add(head);
  oval(head, type.color, 0, 0, 0, 0.34, 0.28, 0.24);
  const feet = [];
  for (const side of [-1, 1]) {
    oval(model, 0xfff6da, side * 0.31, -0.04, 0.08, 0.12, 0.11, 0.1);
    feet.push(oval(model, type.kind === 'chick' ? 0xef8640 : 0x415363,
      side * 0.17, -0.41, 0.09, 0.14, 0.09, 0.14));
    if (type.kind === 'raccoon') {
      oval(head, 0x4c5c70, side * 0.22, 0.22, 0, 0.11, 0.12, 0.08);
      oval(head, 0x414758, side * 0.13, 0.015, 0.211, 0.112, 0.079, 0.037);
    }
    oval(head, 0x252d31, side * 0.11, 0.037, 0.237, 0.032, 0.044, 0.023);
  }
  if (type.kind === 'chick') {
    oval(head, 0xea8134, 0, -0.075, 0.245, 0.103, 0.063, 0.08);
    oval(head, 0xffdd73, 0.04, 0.245, 0, 0.09, 0.13, 0.075);
  } else {
    oval(head, 0xffdfc4, 0, -0.075, 0.214, 0.144, 0.095, 0.077);
    oval(head, type.kind === 'mole' ? 0xef8d97 : 0x333740,
      0, -0.044, 0.278, 0.069, 0.043, 0.036);
  }
  const cueGeometry = new T.BufferGeometry();
  cueGeometry.setAttribute('position', new T.Float32BufferAttribute([
    -0.13, -0.09, 0, 0, 0.08, 0, 0.13, -0.09, 0,
  ], 3));
  const cueMarker = new T.Line(cueGeometry, new T.LineBasicMaterial({ color: 0xffdf6b }));
  scene.add(cueMarker);
  return { ...type, model, head, feet, cueMarker, from: new T.Vector2(), to: new T.Vector2(),
    center: new T.Vector2(), motion: 0, hit: 0 };
}

function nextMove(bot) {
  bot.from.copy(bot.center);
  const step = bot.kind === 'chick' ? 1.42 : 1.65;
  const directions = [new T.Vector2(step, 0), new T.Vector2(-step, 0),
    new T.Vector2(0, step * 0.72), new T.Vector2(0, -step * 0.72)];
  const choices = directions.map((direction) => direction.add(bot.from))
    .filter(({ x, y }) => Math.abs(x - bot.x) <= 1.7 && y >= 1.5 && y <= 5.05);
  bot.to.copy(choices[Math.floor(Math.random() * choices.length)] || bot.from);
}

function updateAnimal(bot, delta) {
  const cue = 0.30;
  bot.motion += delta;
  if (bot.motion >= bot.pace) {
    bot.center.copy(bot.to);
    bot.motion = 0;
    nextMove(bot);
  }
  const direction = bot.to.clone().sub(bot.from).normalize();
  const progress = clamp((bot.motion - cue) / (bot.pace - cue), 0, 1);
  const preparing = bot.motion < cue;
  bot.center.lerpVectors(bot.from, bot.to, T.MathUtils.smoothstep(progress, 0, 1));
  bot.model.position.set(bot.center.x, bot.center.y, FENCE_Z + 0.30);
  bot.model.rotation.z = -direction.x * (preparing ? 0.28 : 0.10);
  bot.head.rotation.x = preparing ? -direction.y * 0.42 : 0;
  bot.cueMarker.visible = preparing && direction.lengthSq() > 0;
  bot.cueMarker.position.set(bot.center.x + direction.x * 0.54,
    bot.center.y + direction.y * 0.50, FENCE_Z + 0.74);
  bot.cueMarker.rotation.z = Math.atan2(-direction.x, direction.y);
  bot.head.rotation.y = bot.kind === 'raccoon' ? direction.x * 0.64 : direction.x * 0.20;
  bot.feet.forEach((foot, index) => {
    foot.position.y = -0.41 + (bot.kind === 'mole' && !preparing ? Math.sin(progress * 12 + index * Math.PI) * 0.065 : 0);
  });
  bot.hit = Math.max(0, bot.hit - delta);
  const pulse = 1 + bot.hit * 0.65;
  bot.model.scale.set(pulse, pulse * (preparing && bot.kind === 'chick' ? 0.76 : 1), pulse);
}

function makePlayer(scene) {
  const group = new T.Group();
  scene.add(group);
  const shirt = oval(group, 0xe46659, 0, 0.54, 0, 0.40, 0.46, 0.27);
  const cap = oval(group, 0x395c80, 0, 1.10, -0.05, 0.34, 0.32, 0.27);
  const arms = [];
  const sleeves = [];
  for (const side of [-1, 1]) {
    const x = side * 0.24;
    oval(group, 0x303f55, x, 0.28, 0, 0.145, 0.17, 0.15);
    oval(group, 0xf4eee2, x, 0.14, 0.01, 0.15, 0.1, 0.22);
    oval(group, 0x263743, x, 0.065, 0.01, 0.16, 0.045, 0.23);
    oval(group, 0xe8bd8f, side * 0.29, 1.04, -0.025, 0.072, 0.084, 0.062);
    const sleeve = oval(group, 0xe46659, side * 0.35, 0.68, 0.015, 0.12, 0.15, 0.12);
    sleeve.rotation.z = side * 0.22;
    sleeves.push(sleeve);
    arms.push(oval(group, 0xe8bd8f, side * 0.40, 0.54, -0.025, 0.08, 0.12, 0.082));
  }
  const brim = oval(group, 0x395c80, 0, 1.11, -0.28, 0.28, 0.045, 0.22);
  const collar = oval(group, 0xffe4aa, 0, 0.87, 0.026, 0.23, 0.045, 0.20);
  collar.rotation.x = -0.12;
  const badge = mesh(group, new T.IcosahedronGeometry(0.13), 0xffe5a4, 0, 0.64, 0.253);
  badge.scale.set(1, 1, 0.16);
  box(group, 0xfff1db, 0, 0.4, 0.255, 0.31, 0.045, 0.025);
  const racket = new T.Group();
  racket.position.set(0.39, 0.72, -0.08);
  group.add(racket);
  box(racket, 0xf8cf62, 0, 0.23, 0, 0.083, 0.46, 0.083);
  const rim = mesh(racket, new T.TorusGeometry(0.27, 0.035, 10, 32), 0xf8cf62, 0, 0.65, 0);
  rim.scale.y = 1.23;
  const strings = [];
  for (const gap of [-0.15, -0.075, 0, 0.075, 0.15]) {
    const end = Math.sqrt(0.245 ** 2 - gap ** 2);
    strings.push(-end, 0.65 + gap * 1.23, 0, end, 0.65 + gap * 1.23, 0,
      gap, 0.65 - end * 1.23, 0, gap, 0.65 + end * 1.23, 0);
  }
  const geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(strings, 3));
  racket.add(new T.LineSegments(geometry, new T.LineBasicMaterial({ color: 0xfff4cd })));
  const rabbit = new T.Group();
  const frog = new T.Group();
  group.add(rabbit, frog);
  for (const side of [-1, 1]) {
    const ear = new T.Group();
    ear.position.set(side * 0.155, 1.46, -0.05);
    ear.rotation.z = -side * 0.15;
    rabbit.add(ear);
    oval(ear, 0xf0e9f5, 0, 0.08, 0, 0.087, 0.25, 0.085);
    oval(ear, 0xb98cce, 0, 0.12, 0.056, 0.047, 0.17, 0.027);
    oval(frog, 0x75ad63, side * 0.19, 1.34, -0.05, 0.125, 0.135, 0.12);
    oval(frog, 0xfff0bf, side * 0.19, 1.37, -0.135, 0.075, 0.08, 0.038);
    oval(frog, 0x2b3d2c, side * 0.19, 1.37, -0.165, 0.035, 0.052, 0.024);
  }
  oval(rabbit, 0xf0e9f5, 0, 0.315, 0.29, 0.10, 0.105, 0.10);
  return { group, racket, shirt, cap, brim, sleeves, arms, rabbit, frog };
}

function makeOtter(scene) {
  const model = new T.Group();
  model.position.set(4.55, 0, 0.85);
  scene.add(model);
  const body = oval(model, 0x995938, 0, 0.40, 0, 0.34, 0.39, 0.25);
  oval(model, 0xffdfac, 0, 0.36, 0.16, 0.22, 0.27, 0.14);
  const head = oval(model, 0xaf7046, 0, 0.86, 0.03, 0.37, 0.30, 0.28);
  oval(model, 0xffdfac, 0, 0.78, 0.25, 0.22, 0.14, 0.11);
  oval(model, 0x50362e, 0, 0.85, 0.345, 0.069, 0.045, 0.037);
  const paws = [];
  const furParts = [body, head];
  for (const side of [-1, 1]) {
    furParts.push(oval(model, 0x995938, side * 0.30, 1.03, 0.01, 0.11, 0.115, 0.085));
    oval(model, 0xf5ad89, side * 0.30, 1.04, 0.075, 0.063, 0.064, 0.038);
    oval(model, 0x302429, side * 0.13, 0.917, 0.268, 0.034, 0.045, 0.025);
    oval(model, 0xfff6d9, side * 0.138, 0.939, 0.287, 0.012, 0.014, 0.009);
    furParts.push(oval(model, 0x995938, side * 0.19, 0.09, 0.1, 0.14, 0.09, 0.15));
    paws.push(oval(model, 0xcf9468, side * 0.22, 0.55, 0.27, 0.105, 0.11, 0.09));
  }
  box(model, 0x4d9b91, 0.62, 0.16, 0.24, 0.48, 0.30, 0.40);
  box(model, 0x31766e, 0.62, 0.31, 0.24, 0.54, 0.09, 0.46);
  for (const x of [0.52, 0.72]) oval(model, 0xe5f45e, x, 0.38, 0.24, 0.10, 0.10, 0.10);
  const scarf = oval(model, 0x257c72, 0, 0.65, 0.08, 0.31, 0.07, 0.238);
  const scarfFold = oval(model, 0x257c72, 0.18, 0.52, 0.23, 0.09, 0.15, 0.035);
  scarfFold.rotation.z = 0.3;
  const knot = mesh(model, new T.IcosahedronGeometry(0.095), 0xffd481, 0.16, 0.59, 0.275);
  knot.scale.set(0.8, 1.1, 0.45);

  const squirrel = new T.Group();
  const panda = new T.Group();
  const otter = new T.Group();
  model.add(squirrel, panda, otter);
  const curledTail = oval(squirrel, 0xbb6b33, -0.41, 0.65, -0.19, 0.23, 0.43, 0.20);
  curledTail.rotation.z = 0.55;
  const tailTip = oval(squirrel, 0xe59a55, -0.56, 0.86, -0.18, 0.20, 0.22, 0.17);
  tailTip.rotation.z = 0.55;
  oval(otter, 0x995938, -0.37, 0.10, -0.13, 0.31, 0.09, 0.13).rotation.y = 0.45;
  for (let index = 0; index < 5; index++) {
    const x = -0.23 - index * 0.11;
    const y = 0.19 + index * 0.06;
    oval(panda, index % 2 ? 0x6d352a : 0xc67445, x, y, -0.17, 0.116, 0.12, 0.132);
  }
  for (const side of [-1, 1]) {
    oval(squirrel, 0xca793b, side * 0.265, 1.125, 0.025, 0.08, 0.125, 0.068).rotation.z = -side * 0.24;
    oval(panda, 0xffedcf, side * 0.174, 0.855, 0.284, 0.115, 0.082, 0.065);
  }
  return { model, paws, furParts, scarf, scarfFold, variants: { otter, squirrel, panda } };
}

export function createCourt(host, report, onFinish) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  host.append(renderer.domElement);
  const scene = new T.Scene();
  const landscape = buildLandscape(scene);
  scene.background = landscape.sky;
  scene.fog = new T.Fog(0xc9e9da, 24, 72);
  scene.add(new T.HemisphereLight(0xe3edff, 0x8e624b, 1.85));
  const sun = new T.DirectionalLight(0xffdfad, 2.5);
  sun.position.set(-9, 10, -5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 0.5, far: 35 });
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 2;
  scene.add(sun);
  const rimLight = new T.DirectionalLight(0xbad9ff, 0.8);
  rimLight.position.set(5, 4, 5);
  scene.add(rimLight);
  const field = buildField(scene);
  const camera = new T.PerspectiveCamera(44, 1, 0.1, 75);
  const player = makePlayer(scene);
  const bots = ANIMALS.map((type) => makeAnimal(scene, type));
  const otter = makeOtter(scene);
  for (const character of [player.group, otter.model, ...bots.map((bot) => bot.model)]) {
    character.traverse((object) => {
      if (object.isMesh) object.castShadow = true;
    });
  }
  const supplyBall = oval(scene, 0xe5f45e, 0, 0, 0, BALL_RADIUS, BALL_RADIUS, BALL_RADIUS);
  const marking = mesh(supplyBall, new T.TorusGeometry(0.96, 0.035, 8, 24), 0xffffff, 0, 0, 0.24);
  const trail = oval(scene, 0xffffff, 0, 0, 0, BALL_RADIUS * 0.55, BALL_RADIUS * 0.55, BALL_RADIUS * 0.55);
  trail.visible = false;
  const aim = mesh(scene, new T.RingGeometry(0.13, 0.19, 24), 0xffec85, 0, 3, FENCE_Z + 0.48);
  const shots = [];
  const racketBall = new T.Vector3();
  const basket = otter.model.position.clone().add(new T.Vector3(0.62, 0.40, 0.24));
  const release = otter.model.position.clone().add(new T.Vector3(0, 1.40, 0.27));
  const previous = new T.Vector3();
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2(0, 0);
  const target = new T.Vector3(0, 3, FENCE_Z + 0.3);
  const plane = new T.Plane(new T.Vector3(0, 0, 1), -target.z);
  const keys = new Set();
  let phase = 'lobby';
  let seconds = ROUND_SECONDS;
  let score = 0;
  let deadline = 0;
  let previousTime;
  let supplyTime = 0;
  let canHit = false;
  let swing = 0;
  let mascot = SLOTS.mascot.items[0];
  function setCosmetics(equipped) {
    const theme = SLOTS.theme.items.find(({ id }) => id === equipped.theme) ?? SLOTS.theme.items[0];
    const themeId = theme.id;
    colorLandscape(landscape, theme);
    scene.fog.color.setHex(theme.fog);
    field.grass.material.color.setHex(theme.grass);
    const lampColor = { court: 0xffc36c, night: 0x9ecfff, peach: 0xffa681 }[themeId];
    for (const lamp of field.lamps) {
      lamp.material.color.setHex(lampColor);
      lamp.material.emissive.setHex(lampColor);
      lamp.material.emissiveIntensity = themeId === 'night' ? 1.2 : 0.45;
    }
    field.foliage.forEach((tree, index) => {
      tree.material.color.setHex(theme.leaves).multiplyScalar(index % 2 ? 1.18 : 1);
    });

    const outfit = SLOTS.player.items.find(({ id }) => id === equipped.player);
    mascot = SLOTS.mascot.items.find(({ id }) => id === equipped.mascot);
    player.shirt.material.color.setHex(outfit.shirt);
    player.cap.material.color.setHex(outfit.cap);
    player.brim.material.color.setHex(outfit.cap);
    for (const sleeve of player.sleeves) sleeve.material.color.setHex(outfit.shirt);
    for (const arm of player.arms) {
      arm.material.color.setHex(outfit.id === 'frog' ? 0x8db96b : outfit.id === 'rabbit' ? 0xf0e9f5 : 0xe8bd8f);
    }
    player.rabbit.visible = outfit.id === 'rabbit';
    player.frog.visible = outfit.id === 'frog';
    player.brim.visible = outfit.id === 'starter';

    const fur = { otter: 0x995938, squirrel: 0xbb6b33, panda: 0xa94c31 }[mascot.id];
    for (const part of otter.furParts) part.material.color.setHex(fur);
    for (const [id, variant] of Object.entries(otter.variants)) variant.visible = id === mascot.id;
    const scarfColor = { otter: 0x257c72, squirrel: 0x46758e, panda: 0xc28442 }[mascot.id];
    otter.scarf.material.color.setHex(scarfColor);
    otter.scarfFold.material.color.setHex(scarfColor).multiplyScalar(0.8);
    supplyBall.material.color.setHex(mascot.ball);
    marking.visible = Boolean(mascot.marking);
    if (mascot.marking) {
      marking.material.color.setHex(mascot.marking);
      trail.material.color.setHex(mascot.marking);
    }
  }
  const publish = () => report?.({ phase, seconds, score, canHit });

  function clearBalls() {
    for (const shot of shots) scene.remove(shot.ball, shot.trail);
    shots.length = 0;
    canHit = false;
    supplyTime = 0;
    supplyBall.visible = false;
    otter.model.rotation.set(0, 0, 0);
    otter.paws.forEach((paw, index) => {
      paw.position.set(index === 0 ? -0.22 : 0.22, 0.55, 0.27);
    });
  }

  function reset() {
    score = 0;
    seconds = ROUND_SECONDS;
    clearBalls();
    swing = 0;
    keys.clear();
    pointer.set(0, 0);
    player.group.position.set(0, 0, 3.45);
    bots.forEach((bot) => {
      bot.center.set(bot.x, bot.y);
      bot.motion = 0;
      bot.hit = 0;
      nextMove(bot);
      updateAnimal(bot, 0);
    });
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function aimAtPointer() {
    raycaster.setFromCamera(pointer, camera);
    if (!raycaster.ray.intersectPlane(plane, target)) return;
    target.x = clamp(target.x, -5.25, 5.25);
    target.y = clamp(target.y, 1, 5.56);
    aim.position.set(target.x, target.y, target.z + 0.21);
  }

  function serve() {
    if (phase !== 'playing' || !canHit || performance.now() >= deadline) return;
    aimAtPointer();
    const ball = supplyBall.clone();
    const shotTrail = trail.clone();
    scene.add(ball, shotTrail);
    const velocity = target.clone().sub(ball.position).normalize().multiplyScalar(BALL_SPEED);
    shots.push({ ball, velocity, trail: shotTrail });
    supplyTime = 0;
    canHit = false;
    supplyBall.position.copy(basket);
    swing = SWING_SECONDS;
    publish();
  }

  function pointerMove(event) {
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (event.clientY - bounds.top) / bounds.height * 2);
  }

  function pointerDown(event) {
    if (event.button !== 0) return;
    pointerMove(event);
    serve();
  }

  function keyDown(event) {
    if (phase !== 'playing' || event.altKey || event.metaKey || event.ctrlKey) return;
    if (['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
      keys.add(event.code);
      if (event.code === 'Space' && !event.repeat) serve();
    }
  }

  function keyUp(event) { keys.delete(event.code); }
  function clearKeys() { keys.clear(); }

  function stepSupply(delta) {
    racketBall.set(player.group.position.x + 0.38, 1.18, 3.18);
    supplyBall.visible = true;
    if (canHit) {
      supplyBall.position.copy(racketBall);
      return;
    }
    supplyTime += delta;
    const lift = clamp(supplyTime / LIFT_SECONDS, 0, 1);
    const toss = clamp((supplyTime - LIFT_SECONDS) / TOSS_SECONDS, 0, 1);
    const rise = T.MathUtils.smoothstep(lift, 0, 1);
    const recover = 1 - T.MathUtils.smoothstep(toss, 0, 1);
    const reach = rise * recover;
    const followThrough = Math.sin(Math.PI * toss) * recover;
    const twist = mascot.id === 'squirrel' ? -0.68 : -0.27;
    const lean = mascot.id === 'panda' ? -0.34 : -0.19;
    otter.model.rotation.y = twist * reach + 0.28 * followThrough;
    otter.model.rotation.z = lean * (reach + followThrough);
    otter.model.rotation.x = 0.13 * reach - 0.20 * followThrough;
    otter.paws.forEach((paw, index) => {
      const side = index === 0 ? -1 : 1;
      const lead = mascot.id === 'squirrel' && side === -1 ? 0.75 : 1;
      paw.position.set(
        side * (0.22 - 0.10 * reach) + 0.11 * reach - 0.16 * followThrough,
        0.55 + 0.73 * reach * lead + 0.12 * followThrough,
        0.27 - 0.09 * reach + 0.21 * followThrough,
      );
    });
    if (lift < 1) {
      supplyBall.position.lerpVectors(basket, release, lift);
    } else {
      supplyBall.position.lerpVectors(release, racketBall, toss);
      supplyBall.position.y += Math.sin(Math.PI * toss) * 0.35;
    }
    if (toss === 1) {
      canHit = true;
      publish();
    }
  }

  function stepShots(delta) {
    for (let index = shots.length - 1; index >= 0; index--) {
      const { ball, velocity, trail: shotTrail } = shots[index];
      previous.copy(ball.position);
      ball.position.addScaledVector(velocity, delta);
      ball.rotation.x += delta * 10;
      shotTrail.visible = Boolean(mascot.marking);
      shotTrail.position.copy(ball.position).addScaledVector(velocity, -0.016);
      if (ball.position.z > target.z) continue;
      // Interpolate to the target plane even when a frame spans it.
      const fraction = (previous.z - target.z) / (previous.z - ball.position.z);
      const x = T.MathUtils.lerp(previous.x, ball.position.x, fraction);
      const y = T.MathUtils.lerp(previous.y, ball.position.y, fraction);
      const hit = bots.find((bot) => Math.hypot(x - bot.center.x, y - bot.center.y) <= 0.48 + BALL_RADIUS);
      if (hit) {
        score += HIT_POINTS;
        hit.hit = 0.34;
        publish();
      }
      scene.remove(ball, shotTrail);
      shots.splice(index, 1);
    }
  }

  function posePlayer(delta) {
    const progress = 1 - swing / SWING_SECONDS;
    const strike = (1 - T.MathUtils.smoothstep(progress, 0.10, 1));
    const follow = Math.sin(Math.PI * T.MathUtils.smoothstep(progress, 0, 1));
    const ready = phase === 'playing' && canHit ? 1 - strike : 0;
    const yaw = -0.36 * ready + 0.66 * strike + 0.34 * follow;
    const reach = 0.065 * strike + 0.035 * follow;

    player.group.rotation.y = yaw;
    player.group.rotation.z = -0.09 * strike + 0.05 * ready;
    player.racket.rotation.set(-0.58 * strike - 0.35 * follow, -0.40 * ready + 0.57 * follow,
      -0.30 - 0.45 * ready + 1.08 * strike + 0.3 * follow);
    player.racket.position.set(0.39 + reach, 0.72 + 0.11 * strike, -0.08 - reach);
    player.arms[1].position.set(0.40 + reach, 0.54 + 0.17 * strike + 0.1 * follow, -0.025 - reach);
    player.arms[1].rotation.z = 0.22 + 1.05 * strike + 0.5 * follow;
    player.sleeves[1].rotation.z = 0.22 + 0.55 * strike;

    swing = Math.max(0, swing - delta);
  }

  function frame(now) {
    const delta = Math.min((now - (previousTime ?? now)) / 1000, 0.05);
    previousTime = now;
    if (phase === 'playing') {
      const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
      if (remaining === 0) {
        phase = 'finished';
        swing = 0;
        onFinish?.(score);
        clearBalls();
        clearKeys();
      }
      if (remaining !== seconds) {
        seconds = remaining;
        publish();
      }
    }
    if (phase === 'playing') {
      const left = keys.has('KeyA') || keys.has('ArrowLeft');
      const right = keys.has('KeyD') || keys.has('ArrowRight');
      player.group.position.x = clamp(player.group.position.x + (Number(right) - Number(left)) * 4.8 * delta, -4.7, 4.7);
      bots.forEach((bot) => updateAnimal(bot, delta));
      stepShots(delta);
      stepSupply(delta);
    }
    camera.position.set(player.group.position.x * 0.18, 4.65, 11.9);
    camera.lookAt(0, 2.7, -1.25);
    camera.updateMatrixWorld();
    aimAtPointer();
    aim.visible = phase === 'playing';
    posePlayer(delta);
    renderer.render(scene, camera);
  }

  setCosmetics({ theme: 'court', player: 'starter', mascot: 'otter' });
  reset();
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  if (report) {
    renderer.domElement.addEventListener('pointermove', pointerMove);
    renderer.domElement.addEventListener('pointerdown', pointerDown);
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', clearKeys);
  }
  renderer.setAnimationLoop(frame);

  return {
    setCosmetics,
    start() {
      if (!report) return;
      reset();
      deadline = performance.now() + ROUND_SECONDS * 1000;
      phase = 'playing';
      publish();
    },
    returnToLobby() {
      reset();
      phase = 'lobby';
      publish();
    },
    dispose() {
      landscape.sky.dispose();
      clearBalls();
      renderer.setAnimationLoop(null);
      observer.disconnect();
      renderer.domElement.removeEventListener('pointermove', pointerMove);
      renderer.domElement.removeEventListener('pointerdown', pointerDown);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', clearKeys);
      scene.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
      field.grain.dispose();
      sun.shadow.dispose();
      renderer.forceContextLoss();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
