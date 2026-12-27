import * as THREE from 'three';
import type { CharacterKey } from '../types';
import {
  createAnimeEyeTexture,
  createBlushTexture,
  createEmblemDecalTexture,
  createFoamArtTexture,
  createKnitTextures,
  createPedestalTexture,
  createPlaidTexture,
  createPlushBumpTexture,
  createSoftShadowTexture,
  createTextureBag,
  createVelvetBumpTexture,
  makeVinylMat,
} from './avatarMaterials';
import type { DisposableTextureBag, EmblemKind } from './avatarMaterials';

export interface Avatar3DPalette {
  bg: string;
  pedestalTop: string;
  pedestalSide: string;
  rim: string;
}

const DEFAULT_PALETTE: Avatar3DPalette = {
  bg: '#FAF6F0',
  pedestalTop: '#FFFDF8',
  pedestalSide: '#E7E0D3',
  rim: '#C8A96B',
};

const CHARACTER_PALETTES: Record<CharacterKey, Avatar3DPalette> = {
  capy: { bg: '#F2F5EE', pedestalTop: '#FFFDF8', pedestalSide: '#D8E0D1', rim: '#6C8A5B' },
  miku: { bg: '#EDF6F5', pedestalTop: '#FFFDF8', pedestalSide: '#CCE2DE', rim: '#37A49A' },
  'baby-capy': { bg: '#FAF3E9', pedestalTop: '#FFFDF8', pedestalSide: '#E7D6C0', rim: '#BE8954' },
  'latte-duck': { bg: '#FCF6EA', pedestalTop: '#FFFDF8', pedestalSide: '#EAE0C8', rim: '#C8953E' },
  'espresso-frog': { bg: '#EFF5EA', pedestalTop: '#FFFDF8', pedestalSide: '#CEE0C2', rim: '#6F9854' },
  fox: { bg: '#FBF1E8', pedestalTop: '#FFFDF8', pedestalSide: '#E9CEB7', rim: '#CA6E35' },
  owl: { bg: '#F3EFE9', pedestalTop: '#FFFDF8', pedestalSide: '#DDD1C2', rim: '#7E5E44' },
  'boba-bear': { bg: '#F7EFE6', pedestalTop: '#FFFDF8', pedestalSide: '#DFCEBC', rim: '#9A6C46' },
  'chai-panda': { bg: '#F8F2EA', pedestalTop: '#FFFDF8', pedestalSide: '#E2D4C4', rim: '#8C6B4E' },
  bunny: { bg: '#FBF2F3', pedestalTop: '#FFFDF8', pedestalSide: '#EAD4D8', rim: '#BA8570' },
  'pumpkin-hedgehog': { bg: '#FAF1E6', pedestalTop: '#FFFDF8', pedestalSide: '#E6CEB2', rim: '#C06D32' },
  'yuzu-shiba': { bg: '#FAF5E4', pedestalTop: '#FFFDF8', pedestalSide: '#E8DAA6', rim: '#C6A630' },
  cat: { bg: '#EFEBF7', pedestalTop: '#FFFDF8', pedestalSide: '#D5CBE6', rim: '#846EB2' },
  'matcha-otter': { bg: '#EFF5EA', pedestalTop: '#FFFDF8', pedestalSide: '#CEE0C2', rim: '#5B7E42' },
  'pancake-hamster': { bg: '#FCF4E6', pedestalTop: '#FFFDF8', pedestalSide: '#EBD5B6', rim: '#C78A38' },
  'acorn-squirrel': { bg: '#FAF0E6', pedestalTop: '#FFFDF8', pedestalSide: '#E8CCB4', rim: '#B8622E' },
  'espresso-penguin': { bg: '#F2EFEC', pedestalTop: '#FFFDF8', pedestalSide: '#D6CFC8', rim: '#6C523D' },
  'study-axolotl': { bg: '#FCF0F4', pedestalTop: '#FFFDF8', pedestalSide: '#EED0DC', rim: '#D96D91' },
  'yeti-mug': { bg: '#EDF4FA', pedestalTop: '#FFFDF8', pedestalSide: '#C8DAEA', rim: '#4C7BA2' },
};

export function getCharacter3DPalette(key: CharacterKey): Avatar3DPalette {
  return CHARACTER_PALETTES[key] ?? DEFAULT_PALETTE;
}

// ============================================================
// SCULPTED GEOMETRY & MATERIAL HELPERS
// ============================================================

function makePlushMat(
  color: string | number,
  plushBump: THREE.Texture,
  options: {
    roughness?: number;
    sheen?: number;
    sheenColor?: string | number;
    bumpScale?: number;
    clearcoat?: number;
    map?: THREE.Texture | null;
    bumpMap?: THREE.Texture | null;
    side?: THREE.Side;
  } = {}
): THREE.MeshPhysicalMaterial {
  return makeVinylMat(color, plushBump, {
    roughness: options.roughness ?? 0.88,
    sheen: options.sheen ?? 0.72,
    sheenColor: options.sheenColor ?? 0xfff8ee,
    clearcoat: options.clearcoat ?? 0.04,
    bumpScale: options.bumpScale ?? 0.015,
    map: options.map ?? null,
    bumpMap: options.bumpMap !== undefined ? options.bumpMap : plushBump,
    side: options.side ?? THREE.FrontSide,
  });
}

/** Smooth chunky sitting pear body with wide flat grounded bottom. */
function makePearBodyGeo(width = 0.62, height = 1.0, hipY = 0.34, segments = 42): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 22;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r: number;
    if (t < 0.08) {
      r = width * (t / 0.08) * 0.76;
    } else if (t < hipY) {
      const k = (t - 0.08) / (hipY - 0.08);
      r = width * (0.76 + Math.sin(k * Math.PI * 0.5) * 0.24);
    } else {
      const k = (t - hipY) / (1 - hipY);
      r = width * Math.cos(k * Math.PI * 0.5) * (1 - 0.05 * k);
    }
    pts.push(new THREE.Vector2(Math.max(0.002, r), t * height));
  }
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

/** Soft round chubby head slightly fuller in the lower cheeks. */
function makeChibiHeadGeo(rx = 0.56, ry = 0.49, rz = 0.54, cheekChub = 0.16): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(1, 44, 34);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const cheekFactor = Math.exp(-Math.pow((y + 0.22) * 2.3, 2));
    const frontFactor = Math.max(0, z + 0.25);
    const widen = 1 + cheekChub * cheekFactor * (0.55 + 0.45 * frontFactor);
    x *= rx * widen;
    y *= ry;
    z *= rz * (1 + cheekChub * 0.3 * cheekFactor * frontFactor);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Organic rounded superellipsoid block (no harsh primitives). */
function makeSoftPuffGeo(rx: number, ry: number, rz: number, power = 0.62): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(1, 32, 24);
  const pos = geo.attributes.position;
  const sgnPow = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p);
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      sgnPow(pos.getX(i), power) * rx,
      sgnPow(pos.getY(i), power) * ry,
      sgnPow(pos.getZ(i), power) * rz
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/** Tapered smooth curved tube for twin-tails, fluffy tails, hair bangs & ears. */
function makeTaperedStrandGeo(
  curve: THREE.CatmullRomCurve3,
  radiusAt: (t: number) => number,
  tubularSegments = 34,
  radialSegments = 16,
  capEnds = true
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);
    const r = Math.max(0.004, radiusAt(t));
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      positions.push(
        p.x + r * (cos * n.x + sin * b.x),
        p.y + r * (cos * n.y + sin * b.y),
        p.z + r * (cos * n.z + sin * b.z)
      );
      uvs.push(t, j / radialSegments);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const bb = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, bb, d);
      indices.push(bb, c, d);
    }
  }

  if (capEnds) {
    const startCenterIdx = positions.length / 3;
    const ps = curve.getPointAt(0);
    positions.push(ps.x, ps.y, ps.z);
    uvs.push(0, 0.5);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(startCenterIdx, j, j + 1);
    }
    const endCenterIdx = positions.length / 3;
    const pe = curve.getPointAt(1);
    positions.push(pe.x, pe.y, pe.z);
    uvs.push(1, 0.5);
    const base = tubularSegments * stride;
    for (let j = 0; j < radialSegments; j++) {
      indices.push(endCenterIdx, base + j + 1, base + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Soft beveled rounded teardrop ear. */
function makeBeveledEarGeo(width = 0.28, height = 0.44, depth = 0.09): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(-width * 0.62, height * 0.14, -width * 0.36, height * 0.68);
  shape.quadraticCurveTo(0, height * 1.12, width * 0.36, height * 0.68);
  shape.quadraticCurveTo(width * 0.62, height * 0.14, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.55,
    bevelSize: depth * 0.42,
    bevelSegments: 5,
    curveSegments: 16,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Tiny rounded leaf sprout. */
function makeLeafGeo(len = 0.24, w = 0.11): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-w, len * 0.32, -w * 0.85, len * 0.78, 0, len);
  shape.bezierCurveTo(w * 0.85, len * 0.78, w, len * 0.32, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Cute beveled 5-point star charm. */
function makeStarGeo(outerR = 0.1, innerR = 0.048, depth = 0.032): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.45,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Cute puffy beveled floating heart charm (Croissant Bunny!). */
function makeHeartGeo(size = 0.11, depth = 0.032): THREE.ExtrudeGeometry {
  const s = size;
  const shape = new THREE.Shape();
  shape.moveTo(0, -s * 0.72);
  shape.bezierCurveTo(s * 0.95, -s * 0.1, s * 0.95, s * 0.72, 0, s * 0.34);
  shape.bezierCurveTo(-s * 0.95, s * 0.72, -s * 0.95, -s * 0.1, 0, -s * 0.72);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.55,
    bevelSize: s * 0.08,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Clean curved decal sitting flush against a cup or shirt surface (zero Z-fighting). */
function addEmblemDecal(
  parent: THREE.Object3D,
  bag: DisposableTextureBag,
  kind: EmblemKind,
  pos: [number, number, number],
  size: number,
  rot: [number, number, number] = [0, 0, 0]
) {
  const tex = createEmblemDecalTexture(bag, kind);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  mesh.renderOrder = 6;
  parent.add(mesh);
}

/** Curved sprout with two plump green leaves (Capy & Baby Capy!). */
function addDoubleSprout(parent: THREE.Group, pos: [number, number, number], scale = 1) {
  const g = new THREE.Group();
  g.position.set(...pos);
  g.scale.setScalar(scale);
  const stemMat = makeVinylMat(0x5d8d3b, null, { roughness: 0.52, clearcoat: 0.15 });
  const leafMat = makeVinylMat(0x74a946, null, { roughness: 0.44, clearcoat: 0.22, sheen: 0.35 });

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.01, 0.09, 0),
    new THREE.Vector3(0, 0.16, 0),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.022, 8, false), stemMat));

  const leafGeo = makeLeafGeo(0.24, 0.095);
  [-1, 1].forEach((side) => {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(0, 0.15, 0);
    leaf.rotation.set(0.32, side * 1.15, side * -0.45);
    g.add(leaf);
  });
  parent.add(g);
}

/** Cute curved `w` / smile mouth. */
function addSmileMouth(
  parent: THREE.Group,
  pos: [number, number, number],
  width = 0.14,
  color = 0x3b2318,
  catW = false,
  tubeR = 0.016
) {
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.18 });
  if (catW) {
    [-1, 1].forEach((side) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.014, 0.012),
        new THREE.Vector3(side * width * 0.34, -0.028, 0.008),
        new THREE.Vector3(side * width * 0.64, 0.018, -0.018),
      ]);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, tubeR, 8, false), mat);
      mesh.position.set(...pos);
      parent.add(mesh);
    });
  } else {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-width * 0.5, 0.022, -0.012),
      new THREE.Vector3(0, -0.026, 0.016),
      new THREE.Vector3(width * 0.5, 0.022, -0.012),
    ]);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, tubeR, 8, false), mat);
    mesh.position.set(...pos);
    parent.add(mesh);
  }
}

/** Airbrushed soft gradient cheek blush decals. */
function addBlushDecals(
  parent: THREE.Group,
  bag: DisposableTextureBag,
  options: { y: number; z: number; spread: number; size?: number; color?: string; tiltY?: number }
) {
  const tex = createBlushTexture(bag, options.color ?? '#F2949C');
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const s = options.size ?? 0.24;
  [-1, 1].forEach((side) => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(s * 1.18, s * 0.72), mat);
    plane.position.set(side * options.spread, options.y, options.z);
    plane.rotation.y = side * (options.tiltY ?? 0.38);
    parent.add(plane);
  });
}

/** Glossy kawaii animal eyes OR happy closed smiling arcs (`^ ^` / peaceful sleeping arcs). */
function addKawaiiEyes(
  parent: THREE.Group,
  bag: DisposableTextureBag,
  options: {
    y: number;
    z: number;
    spread: number;
    radius?: number;
    color?: number;
    blushColor?: string;
    blushYOffset?: number;
    blushSpread?: number;
    blushZ?: number;
    mode?: 'open' | 'happy' | 'sleep';
    tiltY?: number;
    tiltZ?: number;
  }
) {
  const r = options.radius ?? 0.088;
  const mode = options.mode ?? 'open';
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: options.color ?? 0x201511,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  [-1, 1].forEach((side) => {
    if (mode === 'happy' || mode === 'sleep') {
      const sign = mode === 'happy' ? 1 : -1;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-r * 1.08, -sign * r * 0.22, -r * 0.14),
        new THREE.Vector3(0, sign * r * 0.44, r * 0.14),
        new THREE.Vector3(r * 1.08, -sign * r * 0.22, -r * 0.14),
      ]);
      const lid = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, r * 0.26, 10, false), eyeMat);
      lid.position.set(side * options.spread, options.y, options.z);
      lid.rotation.y = side * (options.tiltY ?? 0.24);
      if (options.tiltZ) lid.rotation.z = side * options.tiltZ;
      parent.add(lid);
    } else {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * options.spread, options.y, options.z);
      eyeGroup.rotation.y = side * (options.tiltY ?? 0.22);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 18), eyeMat);
      eye.scale.set(0.95, 1.08, 0.62);
      eyeGroup.add(eye);

      const g1 = new THREE.Mesh(new THREE.SphereGeometry(r * 0.34, 12, 10), glintMat);
      g1.position.set(-side * r * 0.24, r * 0.34, r * 0.56);
      eyeGroup.add(g1);

      const g2 = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 10, 8), glintMat);
      g2.position.set(side * r * 0.24, -r * 0.28, r * 0.52);
      eyeGroup.add(g2);

      parent.add(eyeGroup);
    }
  });

  addBlushDecals(parent, bag, {
    y: options.y + (options.blushYOffset ?? -r * 1.38),
    z: options.blushZ ?? options.z - 0.04,
    spread: options.blushSpread ?? options.spread + r * 1.55,
    size: r * 2.6,
    color: options.blushColor ?? '#F2949C',
    tiltY: (options.tiltY ?? 0.22) + 0.18,
  });
}

/** Cozy chubby sitting feet splayed forward on the ceramic coaster. */
function addSittingPaws(
  parent: THREE.Group,
  color: number,
  plushBump: THREE.Texture,
  options: { y?: number; x?: number; z?: number; rx?: number; ry?: number; rz?: number; yaw?: number; padColor?: number } = {}
) {
  const mat = makePlushMat(color, plushBump, { roughness: 0.86, sheen: 0.65 });
  const padMat = options.padColor ? makeVinylMat(options.padColor, plushBump, { roughness: 0.65 }) : null;
  [-1, 1].forEach((side) => {
    const foot = new THREE.Group();
    foot.position.set(side * (options.x ?? 0.34), options.y ?? 0.13, options.z ?? 0.38);
    foot.rotation.set(-0.22, side * (options.yaw ?? 0.26), 0);

    const paw = new THREE.Mesh(
      makeSoftPuffGeo(options.rx ?? 0.18, options.ry ?? 0.16, options.rz ?? 0.18, 0.72),
      mat
    );
    foot.add(paw);

    if (padMat) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), padMat);
      pad.scale.set(1, 0.88, 0.38);
      pad.position.set(0, -0.015, (options.rz ?? 0.18) * 0.84);
      foot.add(pad);
    }

    parent.add(foot);
  });
}

/** Knit ribbed scarf wrapped snugly with soft hanging fringed tail. */
function addKnitScarf(
  parent: THREE.Group,
  bag: DisposableTextureBag,
  baseHex: string,
  darkHex: string,
  y: number,
  radius: number,
  thickness = 0.105,
  tailSide: -1 | 1 = -1
) {
  const { map, bumpMap } = createKnitTextures(bag, baseHex, darkHex, 6, 1.8);
  const mat = makePlushMat(0xffffff, bumpMap, {
    map,
    bumpMap,
    bumpScale: 0.022,
    roughness: 0.92,
    sheen: 0.82,
    clearcoat: 0,
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 20, 46), mat);
  ring.position.y = y;
  ring.rotation.x = Math.PI / 2 + 0.08;
  parent.add(ring);

  // Plush second folded wrap layer
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.96, thickness * 0.8, 18, 42), mat);
  ring2.position.y = y + thickness * 0.72;
  ring2.rotation.x = Math.PI / 2 - 0.05;
  parent.add(ring2);

  // Softly draping scarf tail with chunky fringe
  const tailGeo = makeSoftPuffGeo(0.135, 0.28, 0.055, 0.55);
  const tail = new THREE.Mesh(tailGeo, mat);
  tail.position.set(tailSide * radius * 0.72, y - 0.22, radius * 0.72);
  tail.rotation.set(-0.24, tailSide * 0.42, tailSide * -0.18);
  parent.add(tail);

  [-0.065, -0.022, 0.022, 0.065].forEach((fx) => {
    const fringe = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.065, 6, 8), mat);
    fringe.position.set(tailSide * radius * 0.72 + fx, y - 0.49, radius * 0.79);
    parent.add(fringe);
  });
}

/** Sculpted cafe cup (layered iced matcha, boba milk tea, caramel macchiato, latte to-go, or espresso mug). */
function addDesignerCup(
  parent: THREE.Group,
  bag: DisposableTextureBag,
  options: {
    pos: [number, number, number];
    scale?: number;
    liquidHex?: string;
    bottomHex?: string;
    cupColor?: number;
    style: 'iced-dome' | 'iced-flat' | 'togo-open' | 'ceramic-mug' | 'sleeve-whip';
    sleeveHex?: string;
    strawHex?: number;
    decal?: EmblemKind;
    decalSize?: number;
    bobaPearls?: boolean;
    caramelDrizzle?: boolean;
    rot?: [number, number, number];
    handleSide?: -1 | 1;
  }
) {
  const cup = new THREE.Group();
  const s = options.scale ?? 1;
  cup.scale.setScalar(s);
  cup.position.set(...options.pos);
  if (options.rot) cup.rotation.set(...options.rot);

  const liquidHex = options.liquidHex ?? '#78A053';
  const isClear = options.style === 'iced-dome' || options.style === 'iced-flat';

  const cupPts =
    options.style === 'ceramic-mug'
      ? [
          new THREE.Vector2(0.002, 0),
          new THREE.Vector2(0.145, 0),
          new THREE.Vector2(0.165, 0.25),
          new THREE.Vector2(0.175, 0.27),
          new THREE.Vector2(0.15, 0.275),
          new THREE.Vector2(0.135, 0.03),
          new THREE.Vector2(0.002, 0.03),
        ]
      : [
          new THREE.Vector2(0.002, 0),
          new THREE.Vector2(0.155, 0),
          new THREE.Vector2(0.225, 0.48),
          new THREE.Vector2(0.238, 0.5),
          new THREE.Vector2(0.215, 0.505),
          new THREE.Vector2(0.142, 0.03),
          new THREE.Vector2(0.002, 0.03),
        ];

  const cupMat = makeVinylMat(options.cupColor ?? (isClear ? 0xffffff : 0xfffaf2), null, {
    roughness: isClear ? 0.09 : 0.28,
    clearcoat: isClear ? 1.0 : 0.5,
    clearcoatRoughness: 0.08,
    transparent: isClear,
    opacity: isClear ? 0.36 : 1,
    bumpScale: 0,
  });
  const cupMesh = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 34), cupMat);
  if (isClear) cupMesh.renderOrder = 3;
  cup.add(cupMesh);

  if (options.style === 'ceramic-mug') {
    const liq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.152, 0.135, 0.19, 26),
      makeVinylMat(liquidHex, null, { roughness: 0.2, clearcoat: 0.72 })
    );
    liq.position.y = 0.14;
    cup.add(liq);

    const hSide = options.handleSide ?? -1;
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hSide * 0.15, 0.22, 0),
      new THREE.Vector3(hSide * 0.27, 0.19, 0),
      new THREE.Vector3(hSide * 0.27, 0.09, 0),
      new THREE.Vector3(hSide * 0.14, 0.07, 0),
    ]);
    cup.add(new THREE.Mesh(new THREE.TubeGeometry(hCurve, 18, 0.028, 10, false), cupMat));
  } else {
    // Rich liquid fill
    const liqH = options.style === 'togo-open' ? 0.45 : 0.41;
    const liq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.206, 0.144, liqH, 28),
      makeVinylMat(liquidHex, null, { roughness: 0.3, clearcoat: 0.35 })
    );
    liq.position.y = 0.03 + liqH / 2;
    cup.add(liq);

    // Optional creamy upper milk layer (layered matcha latte!)
    if (options.bottomHex) {
      const topMilk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.208, 0.184, 0.14, 28),
        makeVinylMat(options.bottomHex, null, { roughness: 0.42 })
      );
      topMilk.position.y = 0.37;
      cup.add(topMilk);
    }

    // Optional glossy tapioca boba pearls!
    if (options.bobaPearls) {
      const pearlMat = makeVinylMat(0x281b15, null, { roughness: 0.08, clearcoat: 1 });
      const pearls: [number, number, number][] = [
        [-0.085, 0.065, 0.095],
        [-0.02, 0.062, 0.115],
        [0.055, 0.065, 0.1],
        [0.105, 0.07, 0.04],
        [-0.105, 0.075, 0.02],
        [-0.055, 0.125, 0.112],
        [0.025, 0.122, 0.118],
        [0.092, 0.128, 0.068],
        [0.0, 0.065, -0.095],
      ];
      pearls.forEach(([px, py, pz]) => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), pearlMat);
        p.position.set(px, py, pz);
        cup.add(p);
      });
    }

    // Optional kraft/brown sleeve band
    if (options.sleeveHex) {
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.214, 0.175, 0.24, 30, 1, true),
        makeVinylMat(options.sleeveHex, null, { roughness: 0.88, side: THREE.DoubleSide })
      );
      sleeve.position.y = 0.24;
      cup.add(sleeve);
    }

    // Top lids / latte art / whipped cream
    if (options.style === 'iced-dome') {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.018, 10, 32), cupMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.49;
      cup.add(rim);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.228, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
        makeVinylMat(0xffffff, null, {
          roughness: 0.06,
          clearcoat: 1,
          transparent: true,
          opacity: 0.36,
          side: THREE.DoubleSide,
        })
      );
      dome.position.y = 0.49;
      dome.renderOrder = 4;
      cup.add(dome);
    } else if (options.style === 'iced-flat') {
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.242, 0.242, 0.032, 32),
        makeVinylMat(0xfffdf8, null, { roughness: 0.22, clearcoat: 0.7, transparent: true, opacity: 0.88 })
      );
      lid.position.y = 0.5;
      cup.add(lid);
    } else if (options.style === 'togo-open') {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.228, 0.022, 12, 34),
        makeVinylMat(0xfffaf2, null, { roughness: 0.3 })
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.495;
      cup.add(cuff);
      const artTex = createFoamArtTexture(bag, liquidHex, '#FFFDF7');
      const foam = new THREE.Mesh(
        new THREE.CircleGeometry(0.214, 30),
        makeVinylMat(0xffffff, null, { map: artTex, roughness: 0.45, clearcoat: 0.18 })
      );
      foam.rotation.x = -Math.PI / 2;
      foam.position.y = 0.492;
      cup.add(foam);
    } else if (options.style === 'sleeve-whip') {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.228, 0.02, 12, 34),
        makeVinylMat(0xfffaf2, null, { roughness: 0.3 })
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.49;
      cup.add(cuff);
      // Whipped cream swirl
      const creamMat = makeVinylMat(0xfffcf4, null, { roughness: 0.52, sheen: 0.65 });
      const swirlPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const angle = t * Math.PI * 4.4;
        const r = 0.16 * (1 - t * 0.88);
        swirlPts.push(new THREE.Vector3(Math.cos(angle) * r, 0.49 + t * 0.21, Math.sin(angle) * r));
      }
      const swirlGeo = makeTaperedStrandGeo(new THREE.CatmullRomCurve3(swirlPts), (t) => 0.064 * (1 - t * 0.52), 32, 12);
      cup.add(new THREE.Mesh(swirlGeo, creamMat));
      if (options.caramelDrizzle) {
        const drizzleMat = makeVinylMat(0xc87424, null, { roughness: 0.16, clearcoat: 0.95 });
        const dPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          const angle = t * Math.PI * 3.8 + 0.6;
          const r = 0.175 * (1 - t * 0.82);
          dPts.push(new THREE.Vector3(Math.cos(angle) * r, 0.51 + t * 0.19, Math.sin(angle) * r));
        }
        cup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dPts), 24, 0.012, 8, false), drizzleMat));
      }
    }

    // Straw for iced cups
    if (options.strawHex !== undefined) {
      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(options.bobaPearls ? 0.044 : 0.028, options.bobaPearls ? 0.044 : 0.028, 0.48, 16),
        makeVinylMat(options.strawHex, null, { roughness: 0.35, clearcoat: 0.32 })
      );
      straw.position.set(0, 0.62, -0.01);
      cup.add(straw);
    }

    // Printed front decal!
    if (options.decal) {
      addEmblemDecal(cup, bag, options.decal, [0, 0.25, 0.222], options.decalSize ?? 0.24, [-0.14, 0, 0]);
    }
  }

  parent.add(cup);
  return cup;
}

// ============================================================
// 10 REDESIGNED PLUSH-CLAY 3D FIGURINES (MATCHING USER SHEET!)
// ============================================================

/** 1. MATCHA CAPY — Green fleece hoodie, double head sprout, happy closed eyes, layered iced matcha! */
function buildCapy(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const furMat = makePlushMat(0xb87e4b, plush, { roughness: 0.9, sheen: 0.78, sheenColor: 0xffebd6 });
  const snoutMat = makePlushMat(0x7c4e30, plush, { roughness: 0.85, sheen: 0.55 });
  const hoodieMat = makePlushMat(0x526b3b, plush, { roughness: 0.92, sheen: 0.72, sheenColor: 0xbfd0a8 });
  const hoodieDark = makePlushMat(0x3b4f2b, plush, { roughness: 0.92, sheen: 0.6 });

  // Chunky sitting body wrapped in forest-green hoodie
  const body = new THREE.Mesh(makePearBodyGeo(0.66, 0.98, 0.34), hoodieMat);
  body.position.set(0, 0.04, -0.04);
  group.add(body);

  // Draped puffy hood behind neck!
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.145, 18, 38), hoodieMat);
  hood.position.set(0, 0.92, -0.06);
  hood.rotation.x = Math.PI / 2 - 0.18;
  group.add(hood);
  const backHood = new THREE.Mesh(makeSoftPuffGeo(0.46, 0.26, 0.3, 0.72), hoodieDark);
  backHood.position.set(0, 0.88, -0.44);
  backHood.rotation.x = 0.25;
  group.add(backHood);

  // Round cozy capy head
  const head = new THREE.Mesh(makeChibiHeadGeo(0.56, 0.49, 0.58, 0.14), furMat);
  head.position.set(0, 1.36, 0.04);
  group.add(head);

  // Signature wide sculpted brown snout
  const snout = new THREE.Mesh(makeSoftPuffGeo(0.28, 0.24, 0.24, 0.58), snoutMat);
  snout.position.set(0, 1.24, 0.54);
  group.add(snout);

  // Tiny sculpted nostril slits & smiling lip seam
  const seamMat = new THREE.MeshBasicMaterial({ color: 0x3b2214 });
  [-1, 1].forEach((side) => {
    const nostril = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.05, 6, 8), seamMat);
    nostril.position.set(side * 0.075, 1.31, 0.765);
    nostril.rotation.z = side * 0.38;
    group.add(nostril);
  });
  const lipLine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8), seamMat);
  lipLine.position.set(0, 1.15, 0.77);
  group.add(lipLine);

  // Cute small rounded ears peeking behind brow
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(makeSoftPuffGeo(0.125, 0.115, 0.07, 0.72), snoutMat);
    ear.position.set(side * 0.44, 1.72, -0.1);
    ear.rotation.z = side * -0.45;
    group.add(ear);

    // Chubby hoodie sleeves hugging the iced matcha cup!
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.28, 12, 16), hoodieMat);
    arm.position.set(side * 0.42, 0.62, 0.32);
    arm.rotation.set(0.65, 0, side * 0.58);
    group.add(arm);

    const paw = new THREE.Mesh(makeSoftPuffGeo(0.115, 0.105, 0.11, 0.72), snoutMat);
    paw.position.set(side * 0.28, 0.56, 0.56);
    group.add(paw);
  });

  // Leaf patch decal on left hoodie sleeve!
  addEmblemDecal(group, bag, 'leaf-white', [-0.52, 0.58, 0.32], 0.22, [0, -0.82, 0.2]);

  addKawaiiEyes(group, bag, {
    y: 1.48,
    z: 0.54,
    spread: 0.28,
    radius: 0.078,
    mode: 'happy',
    blushColor: '#EA9188',
    blushSpread: 0.41,
    blushYOffset: -0.14,
    blushZ: 0.48,
    tiltZ: -0.12,
  });
  addSittingPaws(group, 0x6c4228, plush, { y: 0.13, x: 0.34, z: 0.36, rx: 0.19, ry: 0.16, rz: 0.18 });
  addDoubleSprout(group, [0, 1.83, 0.04], 1.15);

  // Layered iced matcha latte held tight with straw reaching snout!
  addDesignerCup(group, bag, {
    pos: [0, 0.32, 0.58],
    scale: 0.9,
    style: 'iced-dome',
    liquidHex: '#739846',
    bottomHex: '#EFF3E5',
    strawHex: 0x2a2523,
    decal: 'leaf-circle',
    decalSize: 0.25,
  });
}

/** 2. MATCHA MIKU — Chunky sitting chibi Miku, pink-glow headphones, winking face, leaf clip, black/teal idol outfit! */
function buildMiku(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const skinMat = makePlushMat(0xf4cfbb, plush, { roughness: 0.82, sheen: 0.45, bumpScale: 0.008 });
  const hairMat = makePlushMat(0x52c2be, plush, { roughness: 0.62, sheen: 0.72, sheenColor: 0xcffffb, clearcoat: 0.12 });
  const hairDarkMat = makePlushMat(0x319a97, plush, { roughness: 0.66, sheen: 0.55 });
  const outfitMat = makePlushMat(0x28272e, plush, { roughness: 0.82, sheen: 0.4 });
  const tealTrim = makeVinylMat(0x36c7c0, null, { roughness: 0.36, clearcoat: 0.35 });
  const neonPink = makeVinylMat(0xff2d88, null, {
    roughness: 0.22,
    clearcoat: 0.75,
    emissive: 0xff217d,
    emissiveIntensity: 0.72,
  });

  // Chunky sitting idol skirt (pleated flare touching coaster!)
  const skirtGeo = new THREE.CylinderGeometry(0.32, 0.58, 0.4, 52, 4, false);
  const spos = skirtGeo.attributes.position;
  for (let i = 0; i < spos.count; i++) {
    const x = spos.getX(i);
    const y = spos.getY(i);
    const z = spos.getZ(i);
    const ang = Math.atan2(z, x);
    const hemT = Math.max(0, (0.2 - y) / 0.4);
    const pleat = 1 + Math.sin(ang * 10) * 0.042 * hemT;
    spos.setXYZ(i, x * pleat, y, z * pleat);
  }
  skirtGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(skirtGeo, outfitMat);
  skirt.position.set(0, 0.36, 0);
  group.add(skirt);

  // Cyan hem trim stripe
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.022, 10, 48), tealTrim);
  hem.position.set(0, 0.19, 0);
  hem.rotation.x = Math.PI / 2;
  group.add(hem);

  // Upper cozy black sleeveless torso + teal tie
  const torso = new THREE.Mesh(makePearBodyGeo(0.38, 0.62, 0.34), outfitMat);
  torso.position.set(0, 0.42, 0);
  group.add(torso);
  const tie = new THREE.Mesh(makeBeveledEarGeo(0.11, 0.28, 0.03), tealTrim);
  tie.position.set(0, 0.85, 0.29);
  tie.rotation.z = Math.PI;
  group.add(tie);

  // Cute chunky sitting legs/boots splayed forward!
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(makeSoftPuffGeo(0.15, 0.14, 0.22, 0.72), outfitMat);
    leg.position.set(side * 0.25, 0.14, 0.42);
    leg.rotation.y = side * 0.26;
    group.add(leg);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.018, 10, 22), tealTrim);
    cuff.position.set(side * 0.23, 0.17, 0.33);
    cuff.rotation.set(0.3, side * 0.26, 0);
    group.add(cuff);
  });

  // Arms hugging iced matcha latte
  [-1, 1].forEach((side) => {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.24, 10, 14), outfitMat);
    sleeve.position.set(side * 0.36, 0.68, 0.28);
    sleeve.rotation.set(0.62, 0, side * 0.56);
    group.add(sleeve);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 18), tealTrim);
    band.position.set(side * 0.28, 0.6, 0.44);
    band.rotation.x = Math.PI / 2;
    group.add(band);
  });

  // Round super-chibi head
  const headY = 1.32;
  const head = new THREE.Mesh(makeChibiHeadGeo(0.55, 0.47, 0.51, 0.18), skinMat);
  head.position.set(0, headY, 0.02);
  group.add(head);

  // Cute winking kawaii face! (Left eye = glossy oval bead, right eye = happy wink arc!)
  const eyeMat = makeVinylMat(0x231816, null, { roughness: 0.05, clearcoat: 1 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), eyeMat);
  lEye.scale.set(1.08, 0.88, 0.55);
  lEye.position.set(-0.22, headY - 0.02, 0.495);
  lEye.rotation.y = -0.22;
  group.add(lEye);
  const g1 = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), whiteMat);
  g1.position.set(-0.24, headY + 0.015, 0.542);
  group.add(g1);

  const winkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.078, -0.024, -0.01),
    new THREE.Vector3(0, 0.036, 0.015),
    new THREE.Vector3(0.078, -0.022, -0.01),
  ]);
  const rWink = new THREE.Mesh(new THREE.TubeGeometry(winkCurve, 14, 0.021, 8, false), eyeMat);
  rWink.position.set(0.22, headY - 0.015, 0.498);
  rWink.rotation.y = 0.22;
  rWink.rotation.z = -0.14;
  group.add(rWink);

  addBlushDecals(group, bag, { y: headY - 0.14, z: 0.465, spread: 0.31, size: 0.21, color: '#F28E96', tiltY: 0.36 });
  addSmileMouth(group, [0, headY - 0.125, 0.525], 0.14, 0x452822, true, 0.014);

  // Thick turquoise sculpted hair dome + soft sweeping bangs + leaf clip!
  const hairShellMat = hairMat.clone();
  hairShellMat.side = THREE.DoubleSide;
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.575, 42, 30, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairShellMat
  );
  hairCap.scale.set(1.03, 0.96, 1.04);
  hairCap.position.set(0, headY + 0.09, -0.04);
  hairCap.rotation.x = -0.28;
  group.add(hairCap);

  const backHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.57, 30, 22, Math.PI * 0.5, Math.PI, Math.PI * 0.18, Math.PI * 0.7),
    hairShellMat
  );
  backHair.position.set(0, headY + 0.02, -0.06);
  backHair.rotation.y = Math.PI * 0.5;
  group.add(backHair);

  // Puffy arched bangs clear above eyes
  [
    { x: -0.34, endX: -0.42, endY: headY + 0.1, z: 0.34, r: 0.12 },
    { x: -0.16, endX: -0.22, endY: headY + 0.18, z: 0.44, r: 0.115 },
    { x: 0.04, endX: -0.02, endY: headY + 0.17, z: 0.46, r: 0.12 },
    { x: 0.22, endX: 0.28, endY: headY + 0.18, z: 0.42, r: 0.11 },
    { x: 0.36, endX: 0.44, endY: headY + 0.1, z: 0.33, r: 0.11 },
  ].forEach(({ x, endX, endY, z, r }) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x * 0.52, headY + 0.5, 0.12),
      new THREE.Vector3(x, headY + 0.36, z + 0.08),
      new THREE.Vector3(endX, endY, z + 0.09),
    ]);
    group.add(new THREE.Mesh(makeTaperedStrandGeo(curve, (t) => r * (1 - t * 0.72), 18, 12), hairMat));
  });

  // Signature tiny green matcha leaf tucked on her bangs!
  const clipLeaf = new THREE.Mesh(makeLeafGeo(0.24, 0.095), makeVinylMat(0x74aa46, null, { roughness: 0.48 }));
  clipLeaf.position.set(0.14, headY + 0.41, 0.44);
  clipLeaf.rotation.set(0.85, 0.45, -0.55);
  group.add(clipLeaf);

  // MASSIVE sweeping wavy turquoise twin-tails touching pedestal!
  [-1, 1].forEach((side) => {
    const ttCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.54, headY + 0.32, -0.08),
      new THREE.Vector3(side * 0.86, headY + 0.16, -0.14),
      new THREE.Vector3(side * 0.94, headY - 0.32, -0.16),
      new THREE.Vector3(side * 0.86, headY - 0.84, -0.14),
      new THREE.Vector3(side * 0.68, 0.16, -0.1),
    ]);
    group.add(
      new THREE.Mesh(
        makeTaperedStrandGeo(ttCurve, (t) => (t < 0.2 ? 0.16 + t * 0.65 : 0.29 * (1 - (t - 0.2) * 0.52)), 38, 18),
        hairMat
      )
    );
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.62, headY + 0.22, -0.02),
      new THREE.Vector3(side * 0.98, headY - 0.1, 0.04),
      new THREE.Vector3(side * 1.02, headY - 0.66, 0.06),
      new THREE.Vector3(side * 0.82, 0.2, 0.06),
    ]);
    group.add(new THREE.Mesh(makeTaperedStrandGeo(outerCurve, (t) => 0.135 * (1 - t * 0.45), 24, 12), hairDarkMat));
  });

  // Black headphones with NEON MAGENTA glow rims & cyan bar accents!
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.055, 14, 42, Math.PI), outfitMat);
  band.position.set(0, headY + 0.05, 0.02);
  group.add(band);
  const bandGlow = new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.016, 8, 42, Math.PI * 0.92), neonPink);
  bandGlow.position.set(0, headY + 0.05, 0.02);
  bandGlow.rotation.z = Math.PI * 0.04;
  group.add(bandGlow);

  [-1, 1].forEach((side) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 26), outfitMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.59, headY - 0.02, 0.04);
    group.add(cup);
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 12, 26), neonPink);
    glowRing.rotation.y = Math.PI / 2;
    glowRing.position.set(side * 0.65, headY - 0.02, 0.04);
    group.add(glowRing);
    [-0.036, 0.036].forEach((oy) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.068, 0.02), tealTrim);
      bar.position.set(side * 0.655, headY - 0.02 + oy * 0.2, 0.04 + oy * 0.8);
      group.add(bar);
    });
  });

  // Layered iced matcha latte held cozy in front!
  addDesignerCup(group, bag, {
    pos: [0, 0.34, 0.56],
    scale: 0.84,
    style: 'iced-dome',
    liquidHex: '#739846',
    bottomHex: '#EFF3E5',
    strawHex: 0x221d1c,
    decal: 'leaf-circle',
    decalSize: 0.24,
  });
}

/** 3. BABY CAPY — Cozy Mama Capybara hugging a tiny sleeping Baby Capybara! */
function buildBabyCapy(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const furMat = makePlushMat(0xc48b53, plush, { roughness: 0.92, sheen: 0.84, sheenColor: 0xffebd6, bumpScale: 0.022 });
  const snoutMat = makePlushMat(0x805130, plush, { roughness: 0.88, sheen: 0.5 });

  // Extra fluffy chunky sitting Mama Capy
  const body = new THREE.Mesh(makePearBodyGeo(0.68, 1.02, 0.34), furMat);
  body.position.set(0, 0.04, -0.06);
  group.add(body);

  const head = new THREE.Mesh(makeChibiHeadGeo(0.58, 0.5, 0.58, 0.14), furMat);
  head.position.set(0, 1.24, 0.02);
  group.add(head);

  const snout = new THREE.Mesh(makeSoftPuffGeo(0.28, 0.25, 0.24, 0.56), snoutMat);
  snout.position.set(0, 1.13, 0.53);
  group.add(snout);

  const seamMat = new THREE.MeshBasicMaterial({ color: 0x3a2213 });
  [-1, 1].forEach((side) => {
    const nostril = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.05, 6, 8), seamMat);
    nostril.position.set(side * 0.075, 1.2, 0.75);
    nostril.rotation.z = side * 0.36;
    group.add(nostril);

    const ear = new THREE.Mesh(makeSoftPuffGeo(0.135, 0.12, 0.075, 0.72), snoutMat);
    ear.position.set(side * 0.44, 1.63, -0.08);
    ear.rotation.z = side * -0.45;
    group.add(ear);

    // Mama's big protective arms wrapping around Baby!
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.34, 12, 16), furMat);
    arm.position.set(side * 0.48, 0.56, 0.26);
    arm.rotation.set(0.68, 0, side * 0.48);
    group.add(arm);
  });

  addKawaiiEyes(group, bag, {
    y: 1.32,
    z: 0.54,
    spread: 0.3,
    radius: 0.078,
    mode: 'sleep',
    blushColor: '#EA9188',
    blushSpread: 0.42,
    blushYOffset: -0.14,
    blushZ: 0.48,
  });
  addSittingPaws(group, 0xc48b53, plush, { y: 0.14, x: 0.38, z: 0.34, rx: 0.2, ry: 0.17, rz: 0.2 });
  addDoubleSprout(group, [0, 1.72, 0.04], 1.12);

  // Tiny adorable Baby Capybara snuggled in front!
  const baby = new THREE.Group();
  baby.position.set(0, 0.06, 0.52);
  const bBody = new THREE.Mesh(makePearBodyGeo(0.32, 0.44, 0.38), furMat);
  baby.add(bBody);
  const bHead = new THREE.Mesh(makeChibiHeadGeo(0.28, 0.25, 0.27, 0.12), furMat);
  bHead.position.set(0, 0.54, 0.02);
  baby.add(bHead);
  const bSnout = new THREE.Mesh(makeSoftPuffGeo(0.135, 0.115, 0.12, 0.58), snoutMat);
  bSnout.position.set(0, 0.5, 0.25);
  baby.add(bSnout);
  [-1, 1].forEach((side) => {
    const bEar = new THREE.Mesh(makeSoftPuffGeo(0.065, 0.06, 0.04, 0.72), snoutMat);
    bEar.position.set(side * 0.22, 0.74, -0.02);
    baby.add(bEar);
    const bPaw = new THREE.Mesh(makeSoftPuffGeo(0.085, 0.075, 0.09, 0.72), snoutMat);
    bPaw.position.set(side * 0.16, 0.08, 0.2);
    baby.add(bPaw);
    const bArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.12, 8, 12), furMat);
    bArm.position.set(side * 0.18, 0.32, 0.19);
    bArm.rotation.set(0.6, 0, side * 0.5);
    baby.add(bArm);
  });
  addKawaiiEyes(baby, bag, {
    y: 0.57,
    z: 0.24,
    spread: 0.145,
    radius: 0.036,
    mode: 'sleep',
    blushColor: '#EE958B',
    blushSpread: 0.2,
    blushYOffset: -0.06,
    blushZ: 0.23,
  });
  group.add(baby);
}

/** 4. LATTE DUCK — Round cream duck, espresso barista cap + apron, steaming cup decal, tall heart latte! */
function buildLatteDuck(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const featherMat = makePlushMat(0xfcf3e5, plush, { roughness: 0.88, sheen: 0.78 });
  const beakMat = makeVinylMat(0xf19c28, null, { roughness: 0.32, clearcoat: 0.45 });
  const apronMat = makePlushMat(0x633f28, plush, { roughness: 0.9, sheen: 0.55, side: THREE.DoubleSide });
  const capMat = makePlushMat(0x5c3c27, plush, { roughness: 0.88, sheen: 0.62 });

  const body = new THREE.Mesh(makePearBodyGeo(0.65, 0.98, 0.36), featherMat);
  body.position.set(0, 0.05, 0);
  group.add(body);

  // Espresso barista apron wrapped over chest & belly
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.62, 0.72, 36, 1, true, -Math.PI * 0.44, Math.PI * 0.88),
    apronMat
  );
  apron.position.set(0, 0.52, 0.08);
  group.add(apron);
  // White steaming cup logo on apron!
  addEmblemDecal(group, bag, 'steaming-cup', [0.22, 0.52, 0.56], 0.26, [-0.14, 0.35, 0]);

  const head = new THREE.Mesh(makeChibiHeadGeo(0.55, 0.49, 0.53, 0.16), featherMat);
  head.position.set(0, 1.32, 0.04);
  group.add(head);

  // Soft wide sculpted orange duck bill
  const beak = new THREE.Mesh(makeSoftPuffGeo(0.24, 0.095, 0.19, 0.68), beakMat);
  beak.position.set(0, 1.24, 0.55);
  group.add(beak);
  const beakBot = new THREE.Mesh(makeSoftPuffGeo(0.18, 0.05, 0.14, 0.72), beakMat);
  beakBot.position.set(0, 1.18, 0.51);
  group.add(beakBot);

  // Cute wings + orange webbed feet splayed out!
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(makeSoftPuffGeo(0.15, 0.28, 0.3, 0.68), featherMat);
    wing.position.set(side * 0.56, 0.62, 0.08);
    wing.rotation.set(0.25, 0, side * -0.28);
    group.add(wing);

    const foot = new THREE.Mesh(makeSoftPuffGeo(0.21, 0.075, 0.26, 0.64), beakMat);
    foot.position.set(side * 0.29, 0.07, 0.34);
    foot.rotation.y = side * 0.26;
    group.add(foot);
  });

  // Cute curved tail tuft in back
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.42, -0.52),
    new THREE.Vector3(0, 0.58, -0.78),
    new THREE.Vector3(0, 0.74, -0.7),
  ]);
  group.add(new THREE.Mesh(makeTaperedStrandGeo(tailCurve, (t) => 0.19 * (1 - t * 0.72), 18, 12), featherMat));

  // Espresso barista newsboy cap with curved front visor & gold coffee-bean button!
  const capDome = new THREE.Mesh(makeSoftPuffGeo(0.56, 0.32, 0.56, 0.76), capMat);
  capDome.position.set(0, 1.72, -0.02);
  capDome.rotation.x = -0.18;
  group.add(capDome);
  const brim = new THREE.Mesh(makeSoftPuffGeo(0.42, 0.06, 0.32, 0.62), capMat);
  brim.position.set(0, 1.62, 0.46);
  brim.rotation.x = 0.22;
  group.add(brim);
  // Gold coffee bean button on front of cap
  const btn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.035, 22),
    makeVinylMat(0xddb36e, null, { roughness: 0.35, metalness: 0.45 })
  );
  btn.rotation.x = Math.PI / 2 - 0.24;
  btn.position.set(0, 1.84, 0.49);
  group.add(btn);
  addEmblemDecal(group, bag, 'coffee-bean', [0, 1.845, 0.515], 0.15, [-0.24, 0, 0]);

  addKawaiiEyes(group, bag, {
    y: 1.32,
    z: 0.52,
    spread: 0.25,
    radius: 0.072,
    blushColor: '#F6ACA0',
    blushSpread: 0.35,
    blushYOffset: -0.13,
  });

  // Tall dark-brown latte to-go cup with white rim & rosetta/heart latte art!
  addDesignerCup(group, bag, {
    pos: [-0.2, 0.36, 0.56],
    scale: 0.88,
    style: 'togo-open',
    cupColor: 0x61381f,
    liquidHex: '#AE7649',
    rot: [0.06, 0.24, -0.04],
  });
}

/** 5. ESPRESSO FROG — Chartreuse frog, huge dark bulbous eyes, dark espresso hoodie + coffee bean patch, tiny white espresso mug! */
function buildEspressoFrog(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const skinMat = makeVinylMat(0x8bb13e, plush, { roughness: 0.58, sheen: 0.35, clearcoat: 0.24, bumpScale: 0.008 });
  const bellyMat = makeVinylMat(0xc5db72, plush, { roughness: 0.72, sheen: 0.4 });
  const hoodieMat = makePlushMat(0x3a2d28, plush, { roughness: 0.92, sheen: 0.62 });

  // Chunky dark espresso hoodie body
  const body = new THREE.Mesh(makePearBodyGeo(0.68, 0.96, 0.38), hoodieMat);
  body.position.set(0, 0.04, 0);
  group.add(body);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.14, 18, 40), hoodieMat);
  collar.position.set(0, 0.92, -0.02);
  collar.rotation.x = Math.PI / 2 - 0.12;
  group.add(collar);
  // Sculpted coffee-bean patch emblem on hoodie front!
  addEmblemDecal(group, bag, 'coffee-bean', [0.16, 0.54, 0.65], 0.3, [-0.14, 0.26, 0]);

  // Plump green frog head + smiling jawline
  const head = new THREE.Mesh(makeChibiHeadGeo(0.62, 0.41, 0.55, 0.16), skinMat);
  head.position.set(0, 1.24, 0.02);
  group.add(head);
  const chin = new THREE.Mesh(makeSoftPuffGeo(0.46, 0.14, 0.34, 0.72), bellyMat);
  chin.position.set(0, 1.0, 0.2);
  group.add(chin);

  // Two HUGE glossy adorable raised frog eyes on top of head!
  const eyeDarkMat = makeVinylMat(0x211714, null, { roughness: 0.04, clearcoat: 1 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-1, 1].forEach((side) => {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.265, 28, 22), skinMat);
    dome.position.set(side * 0.38, 1.56, 0.12);
    group.add(dome);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 18), eyeDarkMat);
    orb.scale.set(1, 1, 0.68);
    orb.position.set(side * 0.39, 1.56, 0.28);
    orb.rotation.y = side * 0.24;
    group.add(orb);

    const g1 = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), whiteMat);
    g1.position.set(side * 0.33, 1.63, 0.39);
    group.add(g1);
    const g2 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), whiteMat);
    g2.position.set(side * 0.44, 1.5, 0.395);
    group.add(g2);

    // Chubby hoodie arm holding espresso cup
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.26, 10, 14), hoodieMat);
    arm.position.set(side * 0.48, 0.56, 0.3);
    arm.rotation.set(0.65, 0, side * 0.58);
    group.add(arm);

    const hand = new THREE.Mesh(makeSoftPuffGeo(0.115, 0.1, 0.11, 0.72), skinMat);
    hand.position.set(side * 0.32, 0.52, 0.52);
    group.add(hand);

    // Splayed green webbed frog feet
    const thigh = new THREE.Mesh(makeSoftPuffGeo(0.26, 0.17, 0.24, 0.72), skinMat);
    thigh.position.set(side * 0.48, 0.15, 0.14);
    thigh.rotation.y = side * -0.3;
    group.add(thigh);
    const web = new THREE.Mesh(makeSoftPuffGeo(0.21, 0.065, 0.24, 0.62), skinMat);
    web.position.set(side * 0.34, 0.06, 0.4);
    web.rotation.y = side * 0.28;
    group.add(web);
  });

  addBlushDecals(group, bag, { y: 1.24, z: 0.515, spread: 0.41, size: 0.24, color: '#F5989B', tiltY: 0.42 });
  addSmileMouth(group, [0, 1.32, 0.565], 0.19, 0x2f3b19, true, 0.017);

  // Cute tiny white porcelain espresso cup held with right hand!
  addDesignerCup(group, bag, {
    pos: [-0.14, 0.46, 0.62],
    scale: 0.92,
    style: 'ceramic-mug',
    cupColor: 0xfffdf8,
    liquidHex: '#43281A',
    handleSide: -1,
    rot: [0.06, 0.25, 0],
  });
}

/** 6. MACCHIATO FOX — Orange fluffy fox, brown scarf clasp, huge curled tail, whipped caramel macchiato! */
function buildFox(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const orangeMat = makePlushMat(0xe7842e, plush, { roughness: 0.92, sheen: 0.84, sheenColor: 0xffebd6, bumpScale: 0.022 });
  const creamMat = makePlushMat(0xfdf5e6, plush, { roughness: 0.92, sheen: 0.78 });
  const darkMat = makePlushMat(0x523120, plush, { roughness: 0.86, sheen: 0.5 });
  const scarfMat = makePlushMat(0x7c4f2b, plush, { roughness: 0.92, sheen: 0.68 });

  const body = new THREE.Mesh(makePearBodyGeo(0.58, 0.96, 0.36), orangeMat);
  body.position.set(0, 0.04, 0);
  group.add(body);
  const chest = new THREE.Mesh(makeSoftPuffGeo(0.39, 0.38, 0.24, 0.72), creamMat);
  chest.position.set(0, 0.48, 0.38);
  group.add(chest);

  const head = new THREE.Mesh(makeChibiHeadGeo(0.56, 0.46, 0.51, 0.2), orangeMat);
  head.position.set(0, 1.32, 0.04);
  group.add(head);

  // Cream lower cheeks/muzzle mask
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(makeSoftPuffGeo(0.3, 0.2, 0.25, 0.72), creamMat);
    cheek.position.set(side * 0.28, 1.15, 0.28);
    group.add(cheek);

    // Tall fluffy fox ears with dark rim tips + cream inner fur
    const ear = new THREE.Mesh(makeBeveledEarGeo(0.38, 0.56, 0.11), orangeMat);
    ear.position.set(side * 0.38, 1.84, -0.02);
    ear.rotation.z = side * -0.26;
    group.add(ear);
    const tip = new THREE.Mesh(makeBeveledEarGeo(0.24, 0.22, 0.1), darkMat);
    tip.position.set(side * 0.46, 2.02, -0.02);
    tip.rotation.z = side * -0.26;
    group.add(tip);
    const earIn = new THREE.Mesh(makeBeveledEarGeo(0.22, 0.34, 0.05), creamMat);
    earIn.position.set(side * 0.38, 1.82, 0.05);
    earIn.rotation.z = side * -0.26;
    group.add(earIn);
  });

  const muzzle = new THREE.Mesh(makeSoftPuffGeo(0.2, 0.13, 0.2, 0.68), creamMat);
  muzzle.position.set(0, 1.18, 0.48);
  group.add(muzzle);
  const nose = new THREE.Mesh(makeSoftPuffGeo(0.068, 0.05, 0.05, 0.65), darkMat);
  nose.position.set(0, 1.24, 0.67);
  group.add(nose);

  // Huge lush fluffy fox tail wrapping up on the left!
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.22, -0.44),
    new THREE.Vector3(-0.56, 0.34, -0.48),
    new THREE.Vector3(-0.82, 0.72, -0.34),
    new THREE.Vector3(-0.7, 1.12, -0.18),
  ]);
  group.add(new THREE.Mesh(makeTaperedStrandGeo(tailCurve, (t) => 0.18 + Math.sin(t * Math.PI) * 0.17, 32, 16), orangeMat));
  const tailTip = new THREE.Mesh(makeSoftPuffGeo(0.18, 0.22, 0.18, 0.75), creamMat);
  tailTip.position.set(-0.7, 1.12, -0.18);
  group.add(tailTip);

  // Warm brown hooded scarf with coffee-bean clasp button!
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.125, 18, 40), scarfMat);
  scarf.position.y = 0.88;
  scarf.rotation.x = Math.PI / 2 + 0.08;
  group.add(scarf);
  const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 22), darkMat);
  clasp.rotation.x = Math.PI / 2;
  clasp.position.set(-0.22, 0.86, 0.51);
  group.add(clasp);
  addEmblemDecal(group, bag, 'coffee-bean', [-0.22, 0.86, 0.54], 0.15);

  addKawaiiEyes(group, bag, {
    y: 1.38,
    z: 0.51,
    spread: 0.26,
    radius: 0.076,
    mode: 'happy',
    blushColor: '#F3948B',
    blushSpread: 0.39,
    blushYOffset: -0.13,
  });
  addSittingPaws(group, 0x523120, plush, { y: 0.12, x: 0.31, z: 0.36, rx: 0.16, ry: 0.14, rz: 0.16 });

  // Caramel macchiato cup with whipped cream swirl & golden drizzle!
  addDesignerCup(group, bag, {
    pos: [0.16, 0.36, 0.54],
    scale: 0.82,
    style: 'sleeve-whip',
    cupColor: 0xfffaf2,
    liquidHex: '#9A633C',
    sleeveHex: '#C8AE90',
    decal: 'coffee-bean',
    decalSize: 0.2,
    caramelDrizzle: true,
    rot: [0.06, -0.22, 0.04],
  });
}

/** Properly constructed closed hardcover book with overhanging boards, rounded spine, and clearly visible recessed cream pages. */
function makeStackedBookGroup(
  width: number,
  depth: number,
  height: number,
  coverColor: number,
  goldColor = 0xdca93c
): THREE.Group {
  const g = new THREE.Group();
  const coverMat = makeVinylMat(coverColor, null, { roughness: 0.58, clearcoat: 0.12 });
  const pageMat = makeVinylMat(0xf7eed8, null, { roughness: 0.9 });
  const goldMat = makeVinylMat(goldColor, null, { roughness: 0.3, metalness: 0.72 });

  const boardT = 0.026;
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(width, boardT, depth), coverMat);
  bottom.position.y = boardT * 0.5;
  g.add(bottom);

  const top = new THREE.Mesh(new THREE.BoxGeometry(width, boardT, depth), coverMat);
  top.position.y = height - boardT * 0.5;
  g.add(top);

  // Spine along the left (-X) side with subtle gold bands
  const spineW = 0.04;
  const spine = new THREE.Mesh(new THREE.BoxGeometry(spineW, height, depth), coverMat);
  spine.position.set(-width * 0.5 + spineW * 0.5, height * 0.5, 0);
  g.add(spine);

  const spineCap = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.5, height * 0.5, depth, 14), coverMat);
  spineCap.rotation.x = Math.PI / 2;
  spineCap.scale.set(0.32, 1, 1);
  spineCap.position.set(-width * 0.5 + 0.008, height * 0.5, 0);
  g.add(spineCap);

  [-depth * 0.28, depth * 0.28].forEach((sz) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.022, height * 0.96, 0.032), goldMat);
    band.position.set(-width * 0.5 - 0.004, height * 0.5, sz);
    g.add(band);
  });

  // Recessed cream page block clearly visible on front (+Z), right (+X), and back (-Z)!
  const pageW = width - spineW - 0.035;
  const pageD = depth - 0.07;
  const pageH = height - boardT * 2 + 0.002;
  const pages = new THREE.Mesh(new THREE.BoxGeometry(pageW, pageH, pageD), pageMat);
  pages.position.set(-width * 0.5 + spineW + pageW * 0.5, height * 0.5, 0);
  g.add(pages);

  return g;
}

/** Properly spine-hinged open hardcover book: covers meet cleanly at x=0, curve gently toward character (-Z), pages sit on reading side, decal attaches flush to cover! */
function makeOpenBookGroup(
  bag: DisposableTextureBag,
  options: {
    pageWidth: number;
    pageHeight: number;
    coverColor: number;
    openAngle?: number;
    decal?: EmblemKind;
    decalSize?: number;
    decalSide?: -1 | 1;
  }
): THREE.Group {
  const { pageWidth: w, pageHeight: h, coverColor, openAngle = 0.34, decal, decalSize = 0.19, decalSide = 1 } = options;
  const book = new THREE.Group();
  const coverMat = makeVinylMat(coverColor, null, { roughness: 0.62, clearcoat: 0.08 });
  const pageMat = makeVinylMat(0xfbf5e6, null, { roughness: 0.88 });

  // Rounded central spine binding joining both halves seamlessly
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, h + 0.004, 16), coverMat);
  spine.position.set(0, 0, 0.008);
  book.add(spine);

  ([-1, 1] as const).forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, 0);
    // Positive angle for right (+X) and negative for left (-X) folds BOTH halves toward -Z (facing character)!
    pivot.rotation.y = side * openAngle;

    const cover = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), coverMat);
    cover.position.set(side * (w * 0.5), 0, 0);
    pivot.add(cover);

    // Cream page block on the character's reading side (-Z), peeking slightly past thickness for clear layered book silhouette
    const pageW = w - 0.036;
    const pageH = h - 0.038;
    const pages = new THREE.Mesh(new THREE.BoxGeometry(pageW, pageH, 0.046), pageMat);
    pages.position.set(side * (pageW * 0.5 + 0.008), 0, -0.038);
    pivot.add(pages);

    if (decal && side === decalSide) {
      addEmblemDecal(pivot, bag, decal, [side * (w * 0.5), 0, 0.019], decalSize, [0, 0, 0]);
    }

    book.add(pivot);
  });

  return book;
}

/** 7. STUDY OWL — Mocha owl perched on 2 stacked books, mortarboard cap + gold tassel, oversized round glasses, open leaf book! */
function buildOwl(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const brownMat = makePlushMat(0x7c5339, plush, { roughness: 0.92, sheen: 0.72, bumpScale: 0.02 });
  const creamMat = makePlushMat(0xefe0cc, plush, { roughness: 0.92, sheen: 0.65 });
  const darkMat = makePlushMat(0x3a2e2c, plush, { roughness: 0.8, sheen: 0.4 });
  const goldMat = makeVinylMat(0xdca93c, null, { roughness: 0.24, metalness: 0.88, clearcoat: 0.6 });
  const beakMat = makeVinylMat(0xdc932a, null, { roughness: 0.36, clearcoat: 0.4 });

  // TWO STACKED HARDCOVER STUDY BOOKS resting solidly on the plinth (y=0..0.15 and y=0.15..0.30)!
  const b1 = makeStackedBookGroup(1.42, 1.04, 0.15, 0x363a4d);
  b1.position.set(0, 0.0, 0.04);
  b1.rotation.y = 0.22;
  group.add(b1);

  const b2 = makeStackedBookGroup(1.24, 0.92, 0.15, 0x7e5a3b);
  b2.position.set(0.03, 0.15, 0.0);
  b2.rotation.y = -0.18;
  group.add(b2);

  // Round fluffy owl body resting squarely on top book (y=0.30)
  const owlBaseY = 0.3;
  const body = new THREE.Mesh(makePearBodyGeo(0.62, 1.18, 0.44), brownMat);
  body.position.set(0, owlBaseY, 0);
  group.add(body);
  const belly = new THREE.Mesh(makeSoftPuffGeo(0.45, 0.44, 0.24, 0.78), creamMat);
  belly.position.set(0, owlBaseY + 0.34, 0.36);
  group.add(belly);

  // Sculpted layered tail feather fan peeking behind above top book
  [-0.28, 0, 0.28].forEach((rotZ, idx) => {
    const feather = new THREE.Mesh(makeBeveledEarGeo(0.16, 0.34, 0.06), idx === 1 ? darkMat : brownMat);
    feather.position.set(Math.sin(rotZ) * -0.14, owlBaseY + 0.24, -0.5);
    feather.rotation.set(Math.PI * 0.68, 0, rotZ);
    group.add(feather);
  });

  // Heart facial disks + oversized round glasses + tiny ear tufts!
  [-1, 1].forEach((side) => {
    const disk = new THREE.Mesh(makeSoftPuffGeo(0.3, 0.3, 0.12, 0.78), creamMat);
    disk.position.set(side * 0.23, owlBaseY + 0.78, 0.42);
    group.add(disk);

    const tuft = new THREE.Mesh(makeBeveledEarGeo(0.18, 0.24, 0.07), brownMat);
    tuft.position.set(side * 0.4, owlBaseY + 1.14, 0.04);
    tuft.rotation.z = side * -0.45;
    group.add(tuft);

    // Oversized round tortoise/dark-bronze spectacles!
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.025, 14, 34), darkMat);
    frame.position.set(side * 0.255, owlBaseY + 0.77, 0.56);
    group.add(frame);

    // Big shiny amber-brown eyes!
    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 22, 18),
      makeVinylMat(0x52341c, null, { roughness: 0.08, clearcoat: 1 })
    );
    iris.scale.set(1, 1, 0.55);
    iris.position.set(side * 0.245, owlBaseY + 0.77, 0.51);
    group.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), makeVinylMat(0x160f0c, null, { roughness: 0.04, clearcoat: 1 }));
    pupil.scale.set(1, 1, 0.5);
    pupil.position.set(side * 0.245, owlBaseY + 0.77, 0.56);
    group.add(pupil);
    const g1 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    g1.position.set(side * 0.21, owlBaseY + 0.82, 0.6);
    group.add(g1);

    const wing = new THREE.Mesh(makeSoftPuffGeo(0.14, 0.34, 0.25, 0.68), makePlushMat(0x5e3c28, plush));
    wing.position.set(side * 0.54, owlBaseY + 0.38, 0.08);
    wing.rotation.set(0.18, 0, side * -0.22);
    group.add(wing);

    // Cute orange owl feet perched cleanly on top of the stacked study book!
    const foot = new THREE.Mesh(makeSoftPuffGeo(0.14, 0.065, 0.16, 0.7), beakMat);
    foot.position.set(side * 0.24, owlBaseY + 0.04, 0.36);
    foot.rotation.y = side * 0.22;
    group.add(foot);
  });

  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 10), darkMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, owlBaseY + 0.77, 0.56);
  group.add(bridge);
  const beak = new THREE.Mesh(makeSoftPuffGeo(0.075, 0.105, 0.1, 0.56), beakMat);
  beak.position.set(0, owlBaseY + 0.63, 0.56);
  group.add(beak);

  // Tilted graduation mortarboard cap with dangling GOLD tassel!
  const cap = new THREE.Group();
  cap.position.set(-0.04, owlBaseY + 1.24, -0.02);
  cap.rotation.set(0.06, 0.32, 0.08);
  const skull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.16, 28), darkMat);
  cap.add(skull);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.96), darkMat);
  board.position.y = 0.095;
  cap.add(board);
  const topBtn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), goldMat);
  topBtn.position.y = 0.125;
  cap.add(topBtn);
  const tasselCord = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, 0),
    new THREE.Vector3(-0.46, 0.11, 0.12),
    new THREE.Vector3(-0.5, -0.18, 0.12),
  ]);
  cap.add(new THREE.Mesh(new THREE.TubeGeometry(tasselCord, 18, 0.018, 8, false), goldMat));
  const tasselEnd = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.18, 12), goldMat);
  tasselEnd.position.set(-0.5, -0.25, 0.12);
  cap.add(tasselEnd);
  group.add(cap);
}

/** 8. BOBA BEAR — Extra-chubby round warm brown teddy hugging giant iced milk-tea boba cup with bear logo! */
function buildBobaBear(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const furMat = makePlushMat(0x9c6742, plush, { roughness: 0.94, sheen: 0.85, sheenColor: 0xffe4c4, bumpScale: 0.024 });
  const darkMat = makePlushMat(0x6b4328, plush, { roughness: 0.9, sheen: 0.55 });
  const creamMat = makePlushMat(0xf4dfc4, plush, { roughness: 0.92, sheen: 0.65 });

  const body = new THREE.Mesh(makePearBodyGeo(0.68, 1.0, 0.36), furMat);
  body.position.set(0, 0.04, -0.04);
  group.add(body);

  // Cute round fluffy bear tail
  const tail = new THREE.Mesh(makeSoftPuffGeo(0.16, 0.15, 0.16, 0.82), furMat);
  tail.position.set(0, 0.3, -0.6);
  group.add(tail);

  const head = new THREE.Mesh(makeChibiHeadGeo(0.58, 0.51, 0.54, 0.18), furMat);
  head.position.set(0, 1.34, 0.02);
  group.add(head);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(makeSoftPuffGeo(0.19, 0.19, 0.11, 0.78), furMat);
    ear.position.set(side * 0.44, 1.74, -0.04);
    group.add(ear);
    const earIn = new THREE.Mesh(makeSoftPuffGeo(0.105, 0.105, 0.06, 0.78), creamMat);
    earIn.position.set(side * 0.44, 1.74, 0.035);
    group.add(earIn);

    // Chubby bear arms wrapping right around the boba cup!
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.28, 12, 16), furMat);
    arm.position.set(side * 0.45, 0.6, 0.3);
    arm.rotation.set(0.68, 0, side * 0.56);
    group.add(arm);
  });

  const muzzle = new THREE.Mesh(makeSoftPuffGeo(0.22, 0.16, 0.14, 0.72), creamMat);
  muzzle.position.set(0, 1.24, 0.51);
  group.add(muzzle);
  const nose = new THREE.Mesh(makeSoftPuffGeo(0.062, 0.045, 0.042, 0.68), darkMat);
  nose.position.set(0, 1.29, 0.635);
  group.add(nose);
  addSmileMouth(group, [0, 1.2, 0.625], 0.12, 0x3b2418, true, 0.014);

  addKawaiiEyes(group, bag, {
    y: 1.38,
    z: 0.51,
    spread: 0.26,
    radius: 0.078,
    blushColor: '#F39498',
    blushSpread: 0.4,
    blushYOffset: -0.14,
  });
  addSittingPaws(group, 0x9c6742, plush, { y: 0.16, x: 0.38, z: 0.34, rx: 0.22, ry: 0.2, rz: 0.22, padColor: 0x6b4328 });

  // Huge clear iced milk-tea boba cup with visible glossy pearls, fat dark straw & cute bear decal!
  addDesignerCup(group, bag, {
    pos: [0, 0.16, 0.58],
    scale: 1.05,
    style: 'iced-flat',
    liquidHex: '#DEBC97',
    bobaPearls: true,
    strawHex: 0x26324d,
    decal: 'bear-face',
    decalSize: 0.26,
  });
}

/** 9. CHAI PANDA — Cream fluffy panda, happy closed-arc dark patches, chunky oatmeal knit scarf, chai cup w/ leaf logo! */
function buildChaiPanda(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const whiteMat = makePlushMat(0xfaf3e8, plush, { roughness: 0.92, sheen: 0.78 });
  const darkMat = makePlushMat(0x2f2927, plush, { roughness: 0.9, sheen: 0.45 });

  const body = new THREE.Mesh(makePearBodyGeo(0.65, 0.98, 0.36), whiteMat);
  body.position.set(0, 0.04, 0);
  group.add(body);

  // Cute round dark panda tail
  const tail = new THREE.Mesh(makeSoftPuffGeo(0.15, 0.14, 0.15, 0.82), darkMat);
  tail.position.set(0, 0.28, -0.56);
  group.add(tail);
  const head = new THREE.Mesh(makeChibiHeadGeo(0.57, 0.49, 0.53, 0.18), whiteMat);
  head.position.set(0, 1.32, 0.02);
  group.add(head);

  const happyMat = new THREE.MeshBasicMaterial({ color: 0xf7eee2 });

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(makeSoftPuffGeo(0.21, 0.21, 0.12, 0.76), darkMat);
    ear.position.set(side * 0.45, 1.72, -0.02);
    group.add(ear);

    // Angled dark panda eye patches WITH happy upward smiling closed arcs inside (matches sheet!)
    const patch = new THREE.Mesh(makeSoftPuffGeo(0.175, 0.135, 0.055, 0.75), darkMat);
    patch.position.set(side * 0.24, 1.35, 0.49);
    patch.rotation.set(-0.08, side * 0.26, side * -0.22);
    group.add(patch);

    const smileArc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.075, -0.02, 0),
      new THREE.Vector3(0, 0.045, 0.015),
      new THREE.Vector3(0.075, -0.02, 0),
    ]);
    const arcMesh = new THREE.Mesh(new THREE.TubeGeometry(smileArc, 14, 0.024, 8, false), happyMat);
    arcMesh.position.set(side * 0.24, 1.345, 0.542);
    arcMesh.rotation.set(-0.08, side * 0.26, side * -0.18);
    group.add(arcMesh);

    // Chubby dark arms hugging chai cup
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.28, 10, 14), darkMat);
    arm.position.set(side * 0.44, 0.58, 0.28);
    arm.rotation.set(0.66, 0, side * 0.54);
    group.add(arm);
  });

  addBlushDecals(group, bag, { y: 1.2, z: 0.49, spread: 0.37, size: 0.21, color: '#F29DA0', tiltY: 0.42 });
  const nose = new THREE.Mesh(makeSoftPuffGeo(0.06, 0.042, 0.04, 0.65), darkMat);
  nose.position.set(0, 1.24, 0.575);
  group.add(nose);
  addSmileMouth(group, [0, 1.18, 0.555], 0.12, 0x2f2927, true, 0.013);

  addSittingPaws(group, 0x2f2927, plush, { y: 0.16, x: 0.36, z: 0.36, rx: 0.22, ry: 0.2, rz: 0.2 });
  addKnitScarf(group, bag, '#D0AB7F', '#9D754A', 0.9, 0.47, 0.105, -1);

  // Cream ceramic chai cup with brown bottom band & brown leaf emblem!
  const cup = addDesignerCup(group, bag, {
    pos: [0.06, 0.32, 0.56],
    scale: 0.84,
    style: 'togo-open',
    cupColor: 0xf7edde,
    liquidHex: '#B67241',
    decal: 'leaf-brown',
    decalSize: 0.22,
  });
  const baseWrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.156, 0.14, 28),
    makeVinylMat(0x5c3c24, null, { roughness: 0.72 })
  );
  baseWrap.position.y = 0.07;
  cup.add(baseWrap);
}

/** 10. CROISSANT BUNNY — Cream bunny, tilted dark beret, neck bow, hugging giant golden croissant, floating gold heart! */
function buildBunny(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const furMat = makePlushMat(0xfdf2ee, plush, { roughness: 0.92, sheen: 0.82 });
  const pinkMat = makePlushMat(0xf2bcc3, plush, { roughness: 0.9, sheen: 0.55 });
  const chocoMat = makePlushMat(0x573b2c, plush, { roughness: 0.86, sheen: 0.62 });
  const pastryMat = makeVinylMat(0xdc8c2c, plush, { roughness: 0.38, clearcoat: 0.48, bumpScale: 0.014 });

  const body = new THREE.Mesh(makePearBodyGeo(0.6, 0.96, 0.36), furMat);
  body.position.set(0, 0.04, 0);
  group.add(body);
  const head = new THREE.Mesh(makeChibiHeadGeo(0.55, 0.49, 0.52, 0.18), furMat);
  head.position.set(0, 1.32, 0.02);
  group.add(head);

  // Two soft plush tall ears (slightly tilted & cute inner pink!)
  [-1, 1].forEach((side) => {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.2, 1.72, -0.02),
      new THREE.Vector3(side * 0.26, 2.12, -0.02),
      new THREE.Vector3(side * 0.2, 2.38, 0.04),
    ]);
    group.add(new THREE.Mesh(makeTaperedStrandGeo(earCurve, (t) => 0.155 * Math.sin(0.45 + t * 2.1), 24, 16), furMat));

    const inCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.2, 1.78, 0.06),
      new THREE.Vector3(side * 0.25, 2.1, 0.06),
      new THREE.Vector3(side * 0.21, 2.28, 0.1),
    ]);
    group.add(new THREE.Mesh(makeTaperedStrandGeo(inCurve, (t) => 0.088 * Math.sin(0.4 + t * 2.1), 20, 12), pinkMat));
  });

  // Tilted dark-chocolate French beret!
  const beret = new THREE.Mesh(makeSoftPuffGeo(0.42, 0.145, 0.4, 0.72), chocoMat);
  beret.position.set(-0.28, 1.66, 0.14);
  beret.rotation.set(0.24, 0.2, 0.62);
  group.add(beret);

  // Cute chocolate bow ribbon under chin!
  const bow = new THREE.Group();
  bow.position.set(-0.1, 0.9, 0.46);
  bow.rotation.set(-0.18, -0.15, 0.1);
  bow.add(new THREE.Mesh(makeSoftPuffGeo(0.068, 0.062, 0.055, 0.72), chocoMat));
  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(makeSoftPuffGeo(0.14, 0.095, 0.06, 0.65), chocoMat);
    loop.position.set(side * 0.13, 0, -0.01);
    loop.rotation.z = side * -0.18;
    bow.add(loop);
  });
  group.add(bow);

  // Fluffy cotton puff tail
  const tail = new THREE.Mesh(makeSoftPuffGeo(0.21, 0.2, 0.21, 0.8), furMat);
  tail.position.set(0, 0.3, -0.55);
  group.add(tail);

  // GIANT golden-baked flaky multi-segment crescent croissant hugged tightly!
  const croissant = new THREE.Group();
  croissant.position.set(0.14, 0.48, 0.5);
  croissant.rotation.set(0.25, -0.22, -0.58);
  [-3, -2, -1, 0, 1, 2, 3].forEach((idx) => {
    const k = Math.abs(idx);
    const seg = new THREE.Mesh(
      makeSoftPuffGeo(0.14 - k * 0.015, 0.165 - k * 0.025, 0.145 - k * 0.02, 0.68),
      pastryMat
    );
    const a = idx * 0.26;
    seg.position.set(Math.sin(a) * 0.34, Math.cos(a) * 0.14 - 0.12, 0);
    seg.rotation.z = -a * 1.15;
    croissant.add(seg);
  });
  group.add(croissant);

  // Bunny's soft arms hugging croissant
  const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.24, 10, 14), furMat);
  lArm.position.set(-0.34, 0.52, 0.34);
  lArm.rotation.set(0.65, 0, -0.58);
  group.add(lArm);
  const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.26, 10, 14), furMat);
  rArm.position.set(0.38, 0.48, 0.36);
  rArm.rotation.set(0.75, 0, 0.62);
  group.add(rArm);

  // Cute tiny floating GOLDEN HEART charm beside her ear!
  const heart = new THREE.Mesh(
    makeHeartGeo(0.115, 0.036),
    makeVinylMat(0xf5b342, null, { roughness: 0.25, metalness: 0.4, emissive: 0xd18a1a, emissiveIntensity: 0.22 })
  );
  heart.position.set(0.68, 1.88, 0.12);
  heart.rotation.z = -0.22;
  group.add(heart);

  addKawaiiEyes(group, bag, {
    y: 1.32,
    z: 0.5,
    spread: 0.23,
    radius: 0.075,
    mode: 'happy',
    blushColor: '#F39FA8',
    blushSpread: 0.36,
    blushYOffset: -0.13,
  });
  addSmileMouth(group, [0, 1.21, 0.55], 0.115, 0x6f4348, true, 0.013);
  addSittingPaws(group, 0xfdf2ee, plush, { y: 0.12, x: 0.28, z: 0.34, rx: 0.17, ry: 0.14, rz: 0.16 });
}

// ============================================================
// BATCH 2: 10 PLUSH-CLAY 3D FIGURINES (MATCHING USER SHEET!)
// ============================================================

/** 11. PUMPKIN HEDGEHOG — Orange hooded pumpkin cloak, spiky brown quills, stem & leaf, carved pumpkin bucket! */
function buildPumpkinHedgehog(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const faceMat = makePlushMat(0xf5e2cf, plush, { roughness: 0.9, sheen: 0.75 });
  const quillMat = makePlushMat(0x8a5634, plush, { roughness: 0.88, sheen: 0.45 });
  const orangeMat = makePlushMat(0xf07a24, plush, { roughness: 0.82, sheen: 0.65, sheenColor: 0xffd19d });
  const stemMat = makeVinylMat(0x636c34, plush, { roughness: 0.68, clearcoat: 0.12 });
  const leafMat = makeVinylMat(0x6f9442, plush, { roughness: 0.56, sheen: 0.4 });
  const noseMat = makeVinylMat(0x2d1d16, null, { roughness: 0.12, clearcoat: 1 });

  // Soft hooded cape body
  const body = new THREE.Mesh(makePearBodyGeo(0.64, 1.05, 0.36), orangeMat);
  body.position.set(0, 0.04, 0);
  group.add(body);

  // Cream belly peeking slightly
  const belly = new THREE.Mesh(makeSoftPuffGeo(0.32, 0.32, 0.2, 0.72), faceMat);
  belly.position.set(0, 0.38, 0.44);
  group.add(belly);

  // Plush orange pumpkin hood enclosing head
  const hood = new THREE.Mesh(makeChibiHeadGeo(0.61, 0.56, 0.57, 0.15), orangeMat);
  hood.position.set(0, 1.18, -0.02);
  group.add(hood);

  // Ribbed pumpkin hood segments
  [-0.55, -0.25, 0.25, 0.55].forEach((a) => {
    const rib = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), orangeMat);
    rib.scale.set(0.36, 0.96, 0.92);
    rib.position.set(Math.sin(a) * 0.26, 1.18, -0.06);
    rib.rotation.z = -a * 0.32;
    group.add(rib);
  });

  // Cream hedgehog face framed snugly inside hood opening
  const face = new THREE.Mesh(makeChibiHeadGeo(0.46, 0.42, 0.42, 0.16), faceMat);
  face.position.set(0, 1.14, 0.22);
  group.add(face);

  // Layered spiky brown fur quills fanning OUTWARD behind hood & sides
  const quillOut = new THREE.Vector3();
  for (let row = 0; row < 4; row++) {
    const count = 7 + row;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.56 + (i / (count - 1)) * Math.PI * 1.12;
      const quill = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.34, 12), quillMat);
      const r = 0.62 - Math.abs(row - 1.5) * 0.04;
      const qx = Math.sin(ang) * r;
      const qy = 0.56 + row * 0.29;
      const qz = -Math.cos(ang) * r * 0.72 - 0.14;
      quill.position.set(qx, qy, qz);
      quillOut.set(qx * 2.1, qy + 0.12 + row * 0.08, qz - 0.7);
      quill.lookAt(quillOut);
      quill.rotateX(Math.PI / 2);
      group.add(quill);
    }
  }

  // Curved pumpkin stem + green leaf on top
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.69, -0.02),
    new THREE.Vector3(0.05, 1.9, -0.04),
    new THREE.Vector3(0.16, 2.02, -0.01),
  ]);
  group.add(new THREE.Mesh(makeTaperedStrandGeo(stemCurve, (t) => 0.065 * (1 - t * 0.4), 16, 12), stemMat));
  const topLeaf = new THREE.Mesh(makeLeafGeo(0.32, 0.15), leafMat);
  topLeaf.position.set(-0.02, 1.78, 0.04);
  topLeaf.rotation.set(0.28, -0.5, 0.58);
  group.add(topLeaf);

  // Carved jack-o'-lantern candy bucket held in front!
  const bucket = new THREE.Group();
  bucket.position.set(0.04, 0.38, 0.6);
  const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), makePlushMat(0xf57822, plush, { roughness: 0.48, clearcoat: 0.3 }));
  bBody.scale.set(1.12, 0.9, 1.0);
  bucket.add(bBody);
  const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 10, 26), makeVinylMat(0xd65e14, null, { roughness: 0.5 }));
  bRim.rotation.x = Math.PI / 2;
  bRim.position.y = 0.19;
  bucket.add(bRim);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.02, 10, 26, Math.PI), makeVinylMat(0x28301c, null, { roughness: 0.4 }));
  handle.position.y = 0.19;
  bucket.add(handle);
  addEmblemDecal(bucket, bag, 'jack-o-lantern', [0, 0.0, 0.245], 0.3, [0, 0, 0]);
  group.add(bucket);

  // Little orange-sleeved arms hugging bucket
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 10, 14), orangeMat);
    arm.position.set(side * 0.34, 0.46, 0.46);
    arm.rotation.set(0.7, 0, side * 0.62);
    group.add(arm);
    const hand = new THREE.Mesh(makeSoftPuffGeo(0.085, 0.075, 0.08, 0.72), faceMat);
    hand.position.set(side * 0.22, 0.38, 0.64);
    group.add(hand);
  });

  // Sweet face features
  const nose = new THREE.Mesh(makeSoftPuffGeo(0.068, 0.048, 0.052, 0.68), noseMat);
  nose.position.set(0, 1.07, 0.63);
  group.add(nose);
  addSmileMouth(group, [0, 0.99, 0.6], 0.12, 0x3b2418, true, 0.013);
  addKawaiiEyes(group, bag, { y: 1.18, z: 0.59, spread: 0.22, radius: 0.08, blushColor: '#F3948B', blushSpread: 0.34, blushYOffset: -0.12 });
  addSittingPaws(group, 0x8a5634, plush, { y: 0.1, x: 0.26, z: 0.36, rx: 0.14, ry: 0.11, rz: 0.15 });
}

/** 12. YUZU SHIBA — Clean plush golden shiba puppy, draped paw bandana, curled cream-tip tail, balanced yuzu citrus! */
function buildYuzuShiba(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const goldMat = makePlushMat(0xe7a24f, plush, { roughness: 0.88, sheen: 0.78, sheenColor: 0xffeacc });
  const creamMat = makePlushMat(0xfff4e1, plush, { roughness: 0.9, sheen: 0.72 });
  const noseMat = makeVinylMat(0x281b15, null, { roughness: 0.12, clearcoat: 1 });
  const tongueMat = makeVinylMat(0xe87b88, null, { roughness: 0.36, clearcoat: 0.35 });

  // Clean chunky sitting Shiba body + soft cream chest puff
  const body = new THREE.Mesh(makePearBodyGeo(0.58, 0.96, 0.35), goldMat);
  body.position.set(0, 0.04, -0.02);
  group.add(body);
  const chest = new THREE.Mesh(makeSoftPuffGeo(0.36, 0.34, 0.22, 0.78), creamMat);
  chest.position.set(0, 0.42, 0.3);
  group.add(chest);

  // Soft tucked haunches + grounded cream sitting paws resting flush on plinth (zero sunken tubes!)
  [-1, 1].forEach((side) => {
    const haunch = new THREE.Mesh(makeSoftPuffGeo(0.19, 0.2, 0.24, 0.76), goldMat);
    haunch.position.set(side * 0.34, 0.22, 0.14);
    group.add(haunch);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 10, 14), goldMat);
    arm.position.set(side * 0.42, 0.56, 0.2);
    arm.rotation.set(0.36, 0, side * 0.26);
    group.add(arm);
  });
  addSittingPaws(group, 0xfff4e1, plush, { y: 0.13, x: 0.28, z: 0.36, rx: 0.18, ry: 0.13, rz: 0.2, yaw: 0.22 });

  // Soft chubby Shiba head with clean nested cream muzzle
  const head = new THREE.Mesh(makeChibiHeadGeo(0.55, 0.46, 0.5, 0.2), goldMat);
  head.position.set(0, 1.3, 0.04);
  group.add(head);
  const muzzle = new THREE.Mesh(makeSoftPuffGeo(0.34, 0.18, 0.22, 0.78), creamMat);
  muzzle.position.set(0, 1.15, 0.36);
  group.add(muzzle);

  // Pointy rounded Shiba ears with soft cream inner fur
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(makeBeveledEarGeo(0.28, 0.38, 0.095), goldMat);
    ear.position.set(side * 0.36, 1.7, 0.02);
    ear.rotation.z = side * -0.32;
    group.add(ear);
    const earIn = new THREE.Mesh(makeBeveledEarGeo(0.15, 0.22, 0.04), creamMat);
    earIn.position.set(side * 0.355, 1.68, 0.075);
    earIn.rotation.z = side * -0.32;
    group.add(earIn);
    // Iconic cream dot eyebrows
    const brow = new THREE.Mesh(makeSoftPuffGeo(0.06, 0.038, 0.03, 0.72), creamMat);
    brow.position.set(side * 0.19, 1.49, 0.47);
    brow.rotation.z = side * -0.22;
    group.add(brow);
  });

  // Sculpted draped sage-green fabric bandana wrapping smoothly below chin & around chest
  const bandanaClothMat = makePlushMat(0x5b8241, plush, {
    roughness: 0.92,
    sheen: 0.78,
    sheenColor: 0xd9e8c8,
    side: THREE.DoubleSide,
  });
  const trimMat = makePlushMat(0xf4ead2, plush, { roughness: 0.88, sheen: 0.6 });

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.064, 16, 44), bandanaClothMat);
  collar.position.set(0, 0.87, 0.02);
  collar.rotation.x = Math.PI / 2 + 0.08;
  group.add(collar);

  // Cute tied knot & two small trailing cloth ends at the back of the neck
  const knot = new THREE.Mesh(makeSoftPuffGeo(0.08, 0.068, 0.065, 0.75), bandanaClothMat);
  knot.position.set(0, 0.89, -0.39);
  group.add(knot);
  [-1, 1].forEach((side) => {
    const tieTail = new THREE.Mesh(makeSoftPuffGeo(0.052, 0.125, 0.028, 0.6), bandanaClothMat);
    tieTail.position.set(side * 0.08, 0.79, -0.45);
    tieTail.rotation.set(0.38, side * 0.2, side * -0.42);
    group.add(tieTail);
  });

  const bandanaPoint = (u: number, v: number, target = new THREE.Vector3()): THREE.Vector3 => {
    const halfPhi = 0.84 * Math.pow(Math.max(0, 1 - v), 0.78);
    const phi = u * halfPhi;
    const y = 0.86 - v * 0.4 + u * u * 0.026 * (1 - v);
    const frontR = 0.45 + Math.sin(v * Math.PI * 0.66) * 0.115;
    const sidePull = 0.02 * Math.sin(phi) * Math.sin(phi);
    const r = frontR - sidePull;
    return target.set(r * Math.sin(phi), y, r * Math.cos(phi) + 0.01);
  };

  const rows = 14;
  const cols = 22;
  const bPos: number[] = [];
  const bUvs: number[] = [];
  const bIdx: number[] = [];
  const tmpPt = new THREE.Vector3();
  for (let i = 0; i <= rows; i++) {
    const v = i / rows;
    for (let j = 0; j <= cols; j++) {
      const u = (j / cols) * 2 - 1;
      bandanaPoint(u, v, tmpPt);
      bPos.push(tmpPt.x, tmpPt.y, tmpPt.z);
      bUvs.push(j / cols, v);
    }
  }
  const stride = cols + 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      bIdx.push(a, c, b);
      bIdx.push(b, c, d);
    }
  }
  const bandanaGeo = new THREE.BufferGeometry();
  bandanaGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
  bandanaGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUvs, 2));
  bandanaGeo.setIndex(bIdx);
  bandanaGeo.computeVertexNormals();
  group.add(new THREE.Mesh(bandanaGeo, bandanaClothMat));

  // Cream stitched border trim + rounded tip bead
  [-1, 1].forEach((edgeU) => {
    const edgePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) edgePts.push(bandanaPoint(edgeU, i / 12));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edgePts), 20, 0.016, 8, false), trimMat));
  });
  const tipBead = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), trimMat);
  tipBead.position.copy(bandanaPoint(0, 1));
  group.add(tipBead);

  // Flush white paw emblem aligned directly to the curved cloth slope
  const pTop = bandanaPoint(0, 0.25);
  const pBot = bandanaPoint(0, 0.55);
  const pMid = bandanaPoint(0, 0.4);
  const slopeAngle = Math.atan2(pBot.z - pTop.z, pTop.y - pBot.y);
  addEmblemDecal(group, bag, 'paw-white', [0, pMid.y, pMid.z + 0.008], 0.17, [-slopeAngle, 0, 0]);

  // Iconic curled fluffy Shiba tail ending cleanly in a soft cream tip puff at the true end!
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.24, -0.44),
    new THREE.Vector3(-0.08, 0.52, -0.78),
    new THREE.Vector3(-0.14, 0.86, -0.68),
    new THREE.Vector3(-0.05, 0.94, -0.44),
  ]);
  group.add(
    new THREE.Mesh(
      makeTaperedStrandGeo(tailCurve, (t) => 0.155 + Math.sin(t * Math.PI * 0.7) * 0.03 - t * 0.045, 28, 16),
      goldMat
    )
  );
  const shibaTailTip = new THREE.Mesh(makeSoftPuffGeo(0.115, 0.115, 0.115, 0.82), creamMat);
  shibaTailTip.position.set(-0.05, 0.94, -0.44);
  group.add(shibaTailTip);

  // Balanced golden yuzu citrus fruit nestled cleanly on top of head!
  const yuzuGroup = new THREE.Group();
  yuzuGroup.position.set(0, 1.85, 0.06);
  yuzuGroup.rotation.z = -0.08;
  const yuzu = new THREE.Mesh(
    makeSoftPuffGeo(0.175, 0.15, 0.175, 0.86),
    makeVinylMat(0xf5b82e, plush, { roughness: 0.34, clearcoat: 0.48, bumpScale: 0.012 })
  );
  yuzuGroup.add(yuzu);
  const yStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.05, 6, 8), makeVinylMat(0x526b32, null));
  yStem.position.set(0, 0.155, 0);
  yuzuGroup.add(yStem);
  const leaf = new THREE.Mesh(makeLeafGeo(0.18, 0.075), makeVinylMat(0x5a8c3c, null, { roughness: 0.46 }));
  leaf.position.set(0.015, 0.16, 0);
  leaf.rotation.set(0.22, 0.3, 0.52);
  yuzuGroup.add(leaf);
  group.add(yuzuGroup);

  // Clean sweet Shiba nose, `w` smile, peeking pink tongue & joyful happy eyes!
  const nose = new THREE.Mesh(makeSoftPuffGeo(0.062, 0.044, 0.046, 0.68), noseMat);
  nose.position.set(0, 1.21, 0.58);
  group.add(nose);
  addSmileMouth(group, [0, 1.13, 0.56], 0.13, 0x3a2419, true, 0.012);
  const tongue = new THREE.Mesh(makeSoftPuffGeo(0.052, 0.06, 0.032, 0.72), tongueMat);
  tongue.position.set(0, 1.08, 0.55);
  group.add(tongue);
  addKawaiiEyes(group, bag, {
    y: 1.35,
    z: 0.515,
    spread: 0.24,
    radius: 0.08,
    mode: 'happy',
    blushColor: '#F39B8F',
    blushSpread: 0.36,
    blushYOffset: -0.14,
  });
}

/** 13. STARLIGHT CAT — Fluffy silver-white tabby kitten, navy wizard hat & starry cape, glowing yellow star! */
function buildStarlightCat(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const furMat = makePlushMat(0xefeae6, plush, { roughness: 0.9, sheen: 0.82 });
  const tabbyMat = makePlushMat(0x9a9492, plush, { roughness: 0.88, sheen: 0.62 });
  const capeMat = makePlushMat(0x28345c, plush, { roughness: 0.86, sheen: 0.75, sheenColor: 0x9aaeff, side: THREE.DoubleSide });
  const goldMat = makeVinylMat(0xf5cd58, null, {
    roughness: 0.24,
    metalness: 0.72,
    emissive: 0x9b7214,
    emissiveIntensity: 0.35,
  });
  const glowStarMat = makeVinylMat(0xffe670, null, {
    roughness: 0.22,
    clearcoat: 0.6,
    emissive: 0xffc633,
    emissiveIntensity: 0.72,
  });

  // Fluffy seated white kitten body
  const body = new THREE.Mesh(makePearBodyGeo(0.56, 0.96, 0.34), furMat);
  body.position.set(0, 0.04, 0.02);
  group.add(body);

  // Flowing navy starry wizard cape open cleanly in FRONT (+Z), draping over shoulders & back!
  const capePts = [
    new THREE.Vector2(0.84, 0.04),
    new THREE.Vector2(0.76, 0.28),
    new THREE.Vector2(0.62, 0.62),
    new THREE.Vector2(0.45, 0.94),
  ];
  const cape = new THREE.Mesh(new THREE.LatheGeometry(capePts, 44, Math.PI * 0.22, Math.PI * 1.56), capeMat);
  cape.position.set(0, 0.04, -0.02);
  group.add(cape);

  // Soft gold cape hem trim aligned exactly with the front cape opening
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.022, 10, 56, Math.PI * 1.56), goldMat);
  hem.rotation.set(Math.PI / 2, 0, Math.PI * 0.7222);
  hem.position.set(0, 0.1, -0.02);
  group.add(hem);

  // Gold collar rim & star clasp at throat!
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.026, 10, 44, Math.PI * 1.56), goldMat);
  collar.rotation.set(Math.PI / 2, 0, Math.PI * 0.7222);
  collar.position.set(0, 0.96, -0.02);
  group.add(collar);
  const clasp = new THREE.Mesh(makeStarGeo(0.115, 0.056, 0.03), goldMat);
  clasp.position.set(0, 0.89, 0.44);
  group.add(clasp);

  // Graceful curling tabby kitten tail sweeping cleanly outside the back-left cape edge!
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.22, -0.44),
    new THREE.Vector3(-0.56, 0.26, -0.78),
    new THREE.Vector3(-0.88, 0.56, -0.62),
    new THREE.Vector3(-0.84, 0.96, -0.32),
  ]);
  group.add(
    new THREE.Mesh(makeTaperedStrandGeo(tailCurve, (t) => 0.115 * (1 - t * 0.34), 28, 14), tabbyMat)
  );
  const tailTip = new THREE.Mesh(makeSoftPuffGeo(0.088, 0.095, 0.088, 0.82), furMat);
  tailTip.position.set(-0.84, 0.96, -0.32);
  group.add(tailTip);

  // Fluffy round kitten head with soft grey forehead fur crown
  const head = new THREE.Mesh(makeChibiHeadGeo(0.56, 0.45, 0.5, 0.2), furMat);
  head.position.set(0, 1.24, 0.04);
  group.add(head);
  const crownMat = tabbyMat.clone();
  crownMat.side = THREE.DoubleSide;
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.565, 34, 20, 0, Math.PI * 2, 0, Math.PI * 0.44),
    crownMat
  );
  crown.scale.set(1, 0.8, 0.92);
  crown.position.set(0, 1.29, 0.02);
  group.add(crown);

  // Cute kitten ears peeking beneath the tilted wizard hat!
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(makeBeveledEarGeo(0.28, 0.34, 0.09), tabbyMat);
    ear.position.set(side * 0.42, 1.62, 0.06);
    ear.rotation.z = side * -0.45;
    group.add(ear);
    const earIn = new THREE.Mesh(makeBeveledEarGeo(0.16, 0.2, 0.04), makePlushMat(0xf5c8c8, plush));
    earIn.position.set(side * 0.41, 1.6, 0.11);
    earIn.rotation.z = side * -0.45;
    group.add(earIn);
  });

  // Navy blue pointed wizard hat with wavy brim & bent tip!
  const hatGroup = new THREE.Group();
  hatGroup.position.set(-0.04, 1.54, 0.02);
  hatGroup.rotation.z = 0.08;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.06, 40), capeMat);
  brim.scale.set(1.06, 1, 1.0);
  hatGroup.add(brim);
  const hatConeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(-0.06, 0.34, 0),
    new THREE.Vector3(-0.22, 0.64, -0.06),
    new THREE.Vector3(-0.36, 0.78, -0.14),
  ]);
  const hatCone = new THREE.Mesh(
    makeTaperedStrandGeo(hatConeCurve, (t) => 0.42 * (1 - t) + 0.02, 26, 22),
    capeMat
  );
  hatGroup.add(hatCone);

  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.036, 12, 38), goldMat);
  hatBand.rotation.x = Math.PI / 2;
  hatBand.position.set(-0.005, 0.05, 0);
  hatGroup.add(hatBand);

  // Scattered tiny golden stars on the wizard hat & cape!
  [
    [0.14, 0.22, 0.34, 0.055],
    [-0.18, 0.38, 0.24, 0.045],
    [0.24, 0.14, 0.28, 0.042],
    [-0.26, 0.56, 0.12, 0.05],
    [0.02, 0.46, 0.2, 0.038],
  ].forEach(([sx, sy, sz, sr]) => {
    const s = new THREE.Mesh(makeStarGeo(sr, sr * 0.48, 0.014), goldMat);
    s.position.set(sx, sy, sz);
    s.lookAt(sx * 2.5, sy + 0.4, sz * 2.5);
    hatGroup.add(s);
  });
  group.add(hatGroup);

  [
    [-0.728, 0.42, 0.072, 0.05],
    [0.72, 0.44, 0.071, 0.05],
    [-0.607, 0.28, -0.523, 0.055],
    [0.597, 0.32, -0.514, 0.055],
    [0.0, 0.52, -0.713, 0.064],
    [-0.283, 0.68, -0.576, 0.044],
    [0.283, 0.68, -0.576, 0.044],
  ].forEach(([sx, sy, sz, sr]) => {
    const s = new THREE.Mesh(makeStarGeo(sr, sr * 0.48, 0.014), goldMat);
    s.position.set(sx, sy, sz);
    s.lookAt(sx * 2.5, sy + 0.15, (sz + 0.02) * 2.5 - 0.02);
    group.add(s);
  });

  // Glowing plump yellow star held snugly against tummy!
  const heldStar = new THREE.Mesh(makeStarGeo(0.24, 0.12, 0.09), glowStarMat);
  heldStar.position.set(0, 0.44, 0.49);
  heldStar.rotation.z = 0.04;
  group.add(heldStar);

  // Soft white paws hugging the star
  addSittingPaws(group, 0xf2eeea, plush, { y: 0.12, x: 0.24, z: 0.36, rx: 0.16, ry: 0.14, rz: 0.16 });
  addKawaiiEyes(group, bag, { y: 1.24, z: 0.52, spread: 0.22, radius: 0.078, mode: 'happy', blushColor: '#F3A8B2', blushSpread: 0.34, blushYOffset: -0.12 });
  const nose = new THREE.Mesh(makeSoftPuffGeo(0.044, 0.032, 0.035, 0.72), makeVinylMat(0xe599a4, null));
  nose.position.set(0, 1.15, 0.565);
  group.add(nose);
  addSmileMouth(group, [0, 1.09, 0.545], 0.11, 0x5c4648, true, 0.011);
}

/** 15. MATCHA OTTER — Cocoa-brown otter in sage cap & green hoodie holding tall matcha latte! */
function buildMatchaOtter(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const furMat = makePlushMat(0x8c5c3e, plush, { roughness: 0.9, sheen: 0.74, sheenColor: 0xf4dec8 });
  const snoutMat = makePlushMat(0xd9b694, plush, { roughness: 0.88, sheen: 0.65 });
  const hoodieMat = makePlushMat(0x6d874b, plush, { roughness: 0.88, sheen: 0.65, sheenColor: 0xe6f0d0 });
  const capMat = makePlushMat(0x688246, plush, { roughness: 0.86, sheen: 0.62, side: THREE.DoubleSide });
  const noseMat = makeVinylMat(0x281b15, null, { roughness: 0.12, clearcoat: 1 });
  const tongueMat = makeVinylMat(0xe57c84, null, { roughness: 0.38 });

  // Cozy sage-green hoodie torso
  const body = new THREE.Mesh(makePearBodyGeo(0.58, 1.0, 0.36), hoodieMat);
  body.position.set(0, 0.04, 0);
  group.add(body);

  // Hood roll around neck
  const hoodRoll = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.125, 16, 36), hoodieMat);
  hoodRoll.position.set(0, 0.96, -0.02);
  hoodRoll.rotation.x = Math.PI / 2 - 0.1;
  group.add(hoodRoll);

  // Tapered slightly flattened river-otter rudder tail sweeping smoothly from behind!
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.22, -0.36),
    new THREE.Vector3(-0.34, 0.17, -0.68),
    new THREE.Vector3(-0.68, 0.16, -0.54),
    new THREE.Vector3(-0.84, 0.19, -0.26),
  ]);
  const otterTail = new THREE.Mesh(
    makeTaperedStrandGeo(tailCurve, (t) => 0.2 * (1 - t * 0.72), 28, 16),
    furMat
  );
  otterTail.scale.y = 0.72;
  otterTail.position.y = 0.06;
  group.add(otterTail);
  const otterTailTip = new THREE.Mesh(makeSoftPuffGeo(0.064, 0.046, 0.064, 0.8), furMat);
  otterTailTip.position.set(-0.84, 0.19 * 0.72 + 0.06, -0.26);
  group.add(otterTailTip);

  // Round otter head + lighter tan muzzle
  const head = new THREE.Mesh(makeChibiHeadGeo(0.56, 0.45, 0.5, 0.18), furMat);
  head.position.set(0, 1.32, 0.04);
  group.add(head);
  const muzzle = new THREE.Mesh(makeSoftPuffGeo(0.32, 0.2, 0.2, 0.72), snoutMat);
  muzzle.position.set(0, 1.18, 0.42);
  group.add(muzzle);

  // Cute round otter ears sticking out beneath baseball cap
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(makeSoftPuffGeo(0.14, 0.14, 0.08, 0.74), furMat);
    ear.position.set(side * 0.5, 1.48, 0.04);
    group.add(ear);
  });

  // Sage-green baseball cap with cream leaf emblem!
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 34, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
    capMat
  );
  cap.position.set(0, 1.44, 0.04);
  group.add(cap);
  const visor = new THREE.Mesh(makeSoftPuffGeo(0.42, 0.042, 0.28, 0.65), capMat);
  visor.position.set(0, 1.45, 0.45);
  visor.rotation.x = 0.18;
  group.add(visor);
  addEmblemDecal(group, bag, 'leaf-circle', [0, 1.72, 0.515], 0.22, [-0.52, 0, 0]);

  // Delicate dark whiskers
  const whiskMat = new THREE.MeshBasicMaterial({ color: 0x3b261b });
  [-1, 1].forEach((side) => {
    [-0.025, 0.025].forEach((oy, idx) => {
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.24, 1.18 + oy, 0.56),
        new THREE.Vector3(side * 0.52, 1.16 + oy * 1.8 - idx * 0.02, 0.45),
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 8, 0.009, 6, false), whiskMat));
    });
  });

  // Nose + happy smiling mouth with pink tongue (pushed cleanly past muzzle z=0.62)
  const nose = new THREE.Mesh(makeSoftPuffGeo(0.088, 0.055, 0.058, 0.65), noseMat);
  nose.position.set(0, 1.25, 0.635);
  group.add(nose);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), makeVinylMat(0x522520, null));
  mouth.scale.set(1.0, 0.85, 0.55);
  mouth.position.set(0, 1.115, 0.595);
  group.add(mouth);
  const tongue = new THREE.Mesh(makeSoftPuffGeo(0.052, 0.052, 0.032, 0.72), tongueMat);
  tongue.position.set(0, 1.085, 0.62);
  group.add(tongue);
  addSmileMouth(group, [0, 1.17, 0.618], 0.135, 0x3b2318, true, 0.012);
  addKawaiiEyes(group, bag, { y: 1.36, z: 0.52, spread: 0.24, radius: 0.072, blushColor: '#ECA09A', blushSpread: 0.36, blushYOffset: -0.14 });

  // Tall iced matcha latte held snugly in paws!
  addDesignerCup(group, bag, {
    pos: [0, 0.34, 0.52],
    scale: 0.86,
    style: 'iced-flat',
    liquidHex: '#93B266',
    bottomHex: '#E9DFCE',
    sleeveHex: '#C69D73',
    strawHex: 0x6f9446,
    decal: 'leaf-circle',
    decalSize: 0.22,
  });

  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.24, 10, 14), hoodieMat);
    arm.position.set(side * 0.36, 0.56, 0.38);
    arm.rotation.set(0.68, 0, side * 0.58);
    group.add(arm);
    const paw = new THREE.Mesh(makeSoftPuffGeo(0.088, 0.078, 0.08, 0.72), furMat);
    paw.position.set(side * 0.22, 0.52, 0.62);
    group.add(paw);
  });

  addSittingPaws(group, 0x6b4128, plush, { y: 0.12, x: 0.32, z: 0.36, rx: 0.16, ry: 0.14, rz: 0.17 });
}

/** 16. PANCAKE HAMSTER — Plaid blue scarf, blueberry maple pancake stacks on head & in paws! */
function buildPancakeHamster(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const tanMat = makePlushMat(0xdca066, plush, { roughness: 0.9, sheen: 0.78, sheenColor: 0xffeacc });
  const creamMat = makePlushMat(0xfff5e8, plush, { roughness: 0.92, sheen: 0.72 });
  const pancakeMat = makePlushMat(0xebb058, plush, { roughness: 0.76, sheen: 0.5 });
  const syrupMat = makeVinylMat(0xc7741e, null, { roughness: 0.14, clearcoat: 0.95 });
  const berryMat = makeVinylMat(0x3a528c, null, { roughness: 0.32, clearcoat: 0.55 });
  const plaidTex = createPlaidTexture(bag, '#6C8DC0', '#EFE8DC', '#486592', 5, 1.5);
  const scarfMat = makePlushMat(0xffffff, plush, { map: plaidTex, roughness: 0.9, sheen: 0.75 });

  // Chubby pear hamster body with wide cream tummy
  const body = new THREE.Mesh(makePearBodyGeo(0.64, 1.04, 0.36), tanMat);
  body.position.set(0, 0.04, 0);
  group.add(body);
  const belly = new THREE.Mesh(makeSoftPuffGeo(0.46, 0.44, 0.28, 0.74), creamMat);
  belly.position.set(0, 0.44, 0.32);
  group.add(belly);

  // Cute tiny stubby hamster tail
  const tail = new THREE.Mesh(makeSoftPuffGeo(0.11, 0.1, 0.11, 0.82), creamMat);
  tail.position.set(0, 0.26, -0.57);
  group.add(tail);

  // Round hamster head with puffy cream cheeks
  const head = new THREE.Mesh(makeChibiHeadGeo(0.56, 0.46, 0.52, 0.26), tanMat);
  head.position.set(0, 1.24, 0.04);
  group.add(head);
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(makeSoftPuffGeo(0.24, 0.2, 0.22, 0.74), creamMat);
    cheek.position.set(side * 0.28, 1.12, 0.34);
    group.add(cheek);
    const ear = new THREE.Mesh(makeSoftPuffGeo(0.145, 0.15, 0.075, 0.72), tanMat);
    ear.position.set(side * 0.42, 1.62, 0.02);
    group.add(ear);
    const earIn = new THREE.Mesh(makeSoftPuffGeo(0.088, 0.09, 0.04, 0.72), makePlushMat(0xe8a8a8, plush));
    earIn.position.set(side * 0.42, 1.62, 0.068);
    group.add(earIn);
  });

  // Cozy blue & cream plaid scarf
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.1, 18, 42), scarfMat);
  scarfRing.position.y = 0.88;
  scarfRing.rotation.x = Math.PI / 2 + 0.08;
  group.add(scarfRing);
  const scarfTail = new THREE.Mesh(makeSoftPuffGeo(0.14, 0.26, 0.055, 0.55), scarfMat);
  scarfTail.position.set(-0.34, 0.66, 0.42);
  scarfTail.rotation.set(-0.22, 0.38, -0.2);
  group.add(scarfTail);

  // Reusable mini stack of 3 pancakes + glossy syrup drip + plump blueberries!
  const makePancakeStack = (pos: [number, number, number], s: number) => {
    const stack = new THREE.Group();
    stack.position.set(...pos);
    stack.scale.setScalar(s);
    [0, 0.085, 0.17].forEach((py, i) => {
      const cake = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28 - i * 0.012, 0.29 - i * 0.012, 0.075, 28),
        pancakeMat
      );
      cake.position.y = py;
      stack.add(cake);
    });
    const syrupTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.025, 24), syrupMat);
    syrupTop.position.y = 0.215;
    stack.add(syrupTop);
    // Cute syrup drips!
    [-0.18, 0.02, 0.16].forEach((dx, idx) => {
      const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.07 + idx * 0.02, 6, 8), syrupMat);
      drip.position.set(dx, 0.14 - idx * 0.015, 0.26);
      stack.add(drip);
    });
    [
      [-0.08, 0.26, 0.03],
      [0.06, 0.26, -0.02],
      [0.01, 0.27, 0.09],
      [-0.02, 0.32, 0.02],
    ].forEach(([bx, by, bz]) => {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), berryMat);
      berry.position.set(bx, by, bz);
      stack.add(berry);
    });
    return stack;
  };

  group.add(makePancakeStack([0, 1.66, 0.06], 0.92));
  group.add(makePancakeStack([0, 0.56, 0.56], 0.88));

  // Soft paws cradling lower pancake stack
  [-1, 1].forEach((side) => {
    const paw = new THREE.Mesh(makeSoftPuffGeo(0.095, 0.08, 0.085, 0.72), creamMat);
    paw.position.set(side * 0.24, 0.56, 0.62);
    group.add(paw);
  });

  const nose = new THREE.Mesh(makeSoftPuffGeo(0.05, 0.036, 0.038, 0.72), makeVinylMat(0xd6898d, null));
  nose.position.set(0, 1.15, 0.59);
  group.add(nose);
  addSmileMouth(group, [0, 1.08, 0.56], 0.12, 0x5c3636, true, 0.012);
  addKawaiiEyes(group, bag, { y: 1.28, z: 0.54, spread: 0.24, radius: 0.082, blushColor: '#F39E9A', blushSpread: 0.36, blushYOffset: -0.14 });
  addSittingPaws(group, 0x7c4f31, plush, { y: 0.1, x: 0.28, z: 0.36, rx: 0.14, ry: 0.11, rz: 0.15 });
}

/** 17. ACORN SQUIRREL — Huge fluffy curling tail, maple leaf by ear, knit scarf, maple-stamped acorn! */
function buildAcornSquirrel(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const furMat = makePlushMat(0xc86e36, plush, { roughness: 0.9, sheen: 0.78, sheenColor: 0xffd9b3 });
  const cheekMat = makePlushMat(0xf5dbc0, plush, { roughness: 0.92, sheen: 0.7 });
  const leafMat = makeVinylMat(0xd95626, null, { roughness: 0.5, sheen: 0.4 });
  const nutMat = makePlushMat(0x784426, plush, { roughness: 0.82, sheen: 0.45 });
  const capMat = makePlushMat(0x9a643c, plush, { roughness: 0.92, bumpScale: 0.025, side: THREE.DoubleSide });

  // Pear body + warm cream tummy
  const body = new THREE.Mesh(makePearBodyGeo(0.58, 1.02, 0.36), furMat);
  body.position.set(0, 0.04, 0.02);
  group.add(body);
  const belly = new THREE.Mesh(makeSoftPuffGeo(0.36, 0.38, 0.24, 0.74), cheekMat);
  belly.position.set(0, 0.46, 0.34);
  group.add(belly);

  // Huge lush curling squirrel tail rising tall behind body with soft rounded plush tip!
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.26, -0.34),
    new THREE.Vector3(-0.46, 0.56, -0.66),
    new THREE.Vector3(-0.56, 1.18, -0.64),
    new THREE.Vector3(-0.36, 1.62, -0.44),
  ]);
  const tail = new THREE.Mesh(
    makeTaperedStrandGeo(tailCurve, (t) => 0.16 + 0.22 * Math.sin(t * Math.PI * 0.85), 32, 18),
    furMat
  );
  group.add(tail);
  const tailTipPuff = new THREE.Mesh(makeSoftPuffGeo(0.24, 0.24, 0.24, 0.82), furMat);
  tailTipPuff.position.set(-0.36, 1.62, -0.44);
  group.add(tailTipPuff);

  // Round squirrel head + bright cream cheeks
  const head = new THREE.Mesh(makeChibiHeadGeo(0.52, 0.44, 0.48, 0.2), furMat);
  head.position.set(0, 1.28, 0.04);
  group.add(head);
  [-1, 1].forEach((side) => {
    const ch = new THREE.Mesh(makeSoftPuffGeo(0.22, 0.18, 0.2, 0.72), cheekMat);
    ch.position.set(side * 0.24, 1.14, 0.32);
    group.add(ch);
    const ear = new THREE.Mesh(makeBeveledEarGeo(0.22, 0.32, 0.08), furMat);
    ear.position.set(side * 0.34, 1.66, 0.04);
    ear.rotation.z = side * -0.22;
    group.add(ear);
  });

  // Bright autumn maple leaf tucked near ear!
  const earLeaf = new THREE.Mesh(makeLeafGeo(0.26, 0.14), leafMat);
  earLeaf.position.set(-0.14, 1.68, 0.26);
  earLeaf.rotation.set(0.32, 0.18, -0.42);
  group.add(earLeaf);

  // Braided tan-brown knit scarf
  addKnitScarf(group, bag, '#AC835D', '#765336', 0.9, 0.44, 0.095, -1);

  // Big chunky acorn held in front with golden maple leaf emblem!
  const acorn = new THREE.Group();
  acorn.position.set(0.12, 0.46, 0.56);
  acorn.rotation.z = -0.1;
  const nut = new THREE.Mesh(makePearBodyGeo(0.23, 0.42, 0.58), nutMat);
  nut.rotation.x = Math.PI;
  nut.position.y = 0.14;
  acorn.add(nut);
  const aCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48), capMat);
  aCap.position.y = 0.1;
  acorn.add(aCap);
  const aStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.08, 6, 8), nutMat);
  aStem.position.set(0, 0.36, 0);
  aStem.rotation.z = 0.22;
  acorn.add(aStem);
  addEmblemDecal(acorn, bag, 'maple-gold', [0, -0.02, 0.23], 0.24, [0.1, 0, 0]);
  group.add(acorn);

  [-1, 1].forEach((side) => {
    const paw = new THREE.Mesh(makeSoftPuffGeo(0.085, 0.075, 0.08, 0.72), furMat);
    paw.position.set(0.12 + side * 0.21, 0.48, 0.6);
    group.add(paw);
  });

  const nose = new THREE.Mesh(makeSoftPuffGeo(0.055, 0.04, 0.045, 0.7), makeVinylMat(0x2d1b13, null, { roughness: 0.12, clearcoat: 1 }));
  nose.position.set(0, 1.18, 0.55);
  group.add(nose);
  addSmileMouth(group, [0, 1.11, 0.53], 0.12, 0x3b2418, true, 0.012);
  addKawaiiEyes(group, bag, { y: 1.32, z: 0.5, spread: 0.22, radius: 0.086, blushColor: '#F39B8F', blushSpread: 0.34, blushYOffset: -0.14 });
  addSittingPaws(group, 0x9b5428, plush, { y: 0.1, x: 0.26, z: 0.34, rx: 0.14, ry: 0.12, rz: 0.16 });
}

/** 18. ESPRESSO PENGUIN — Ribbed dark-brown beanie w/ golden X-button, knit scarf, to-go coffee cup! */
function buildEspressoPenguin(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const darkMat = makePlushMat(0x363331, plush, { roughness: 0.9, sheen: 0.65, sheenColor: 0x807974 });
  const creamMat = makePlushMat(0xfbf6ec, plush, { roughness: 0.9, sheen: 0.72 });
  const beakMat = makeVinylMat(0xf2a52a, null, { roughness: 0.32, clearcoat: 0.35 });
  const { map: beanieMap, bumpMap: beanieBump } = createKnitTextures(bag, '#5F3B26', '#3A2112', 5, 2.2);
  const beanieMat = makePlushMat(0xffffff, beanieBump, { map: beanieMap, bumpMap: beanieBump, bumpScale: 0.022, roughness: 0.94, sheen: 0.8, side: THREE.DoubleSide });

  // Plump oval penguin body + cream tummy patch
  const body = new THREE.Mesh(makePearBodyGeo(0.58, 1.18, 0.42), darkMat);
  body.position.set(0, 0.04, 0);
  group.add(body);
  // Cute stubby penguin tail tuft in back
  const tail = new THREE.Mesh(makeBeveledEarGeo(0.22, 0.26, 0.08), darkMat);
  tail.position.set(0, 0.28, -0.5);
  tail.rotation.set(Math.PI * 0.62, 0, 0);
  group.add(tail);
  const belly = new THREE.Mesh(makeSoftPuffGeo(0.42, 0.5, 0.24, 0.74), creamMat);
  belly.position.set(0, 0.52, 0.36);
  group.add(belly);

  // Cute round head + white heart-shaped penguin face
  const head = new THREE.Mesh(makeChibiHeadGeo(0.48, 0.44, 0.46, 0.14), darkMat);
  head.position.set(0, 1.24, 0.04);
  group.add(head);
  const face = new THREE.Mesh(makeSoftPuffGeo(0.38, 0.3, 0.24, 0.74), creamMat);
  face.position.set(0, 1.2, 0.32);
  group.add(face);

  // Ribbed dark-brown knit beanie with golden X-button patch!
  const beanie = new THREE.Mesh(
    new THREE.SphereGeometry(0.51, 34, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
    beanieMat
  );
  beanie.position.set(0, 1.36, 0.03);
  group.add(beanie);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.105, 16, 40), beanieMat);
  cuff.position.set(0, 1.44, 0.04);
  cuff.rotation.x = Math.PI / 2 - 0.06;
  group.add(cuff);
  addEmblemDecal(group, bag, 'x-button', [0, 1.49, 0.565], 0.2, [-0.14, 0, 0]);

  // Cozy brown knit scarf
  addKnitScarf(group, bag, '#66402A', '#3C2314', 0.9, 0.46, 0.095, 1);

  // Orange beak + happy `^ ^` eyes + rosy blush
  const beak = new THREE.Mesh(makeSoftPuffGeo(0.095, 0.055, 0.088, 0.62), beakMat);
  beak.position.set(0, 1.18, 0.54);
  group.add(beak);
  addKawaiiEyes(group, bag, { y: 1.24, z: 0.52, spread: 0.2, radius: 0.072, mode: 'happy', blushColor: '#F39FA8', blushSpread: 0.31, blushYOffset: -0.1 });

  // Orange webbed penguin feet
  addSittingPaws(group, 0xf2a52a, plush, { y: 0.09, x: 0.25, z: 0.36, rx: 0.17, ry: 0.095, rz: 0.2 });

  // Holding cream takeout coffee cup with brown sleeve & coffee-bean emblem!
  addDesignerCup(group, bag, {
    pos: [0, 0.36, 0.56],
    scale: 0.84,
    style: 'iced-flat',
    liquidHex: '#4F2F1E',
    cupColor: 0xfff8ee,
    sleeveHex: '#6F4428',
    decal: 'coffee-bean-cream',
    decalSize: 0.22,
  });
  [-1, 1].forEach((side) => {
    const flip = new THREE.Mesh(makeBeveledEarGeo(0.18, 0.38, 0.07), darkMat);
    flip.position.set(side * 0.34, 0.54, 0.42);
    flip.rotation.set(0.65, side * -0.45, side * 0.72);
    group.add(flip);
  });
}

/** 19. STUDY AXOLOTL — Pastel-pink axolotl, feathery coral gills, round glasses, navy hoodie, open book! */
function buildStudyAxolotl(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const pinkMat = makePlushMat(0xf8becb, plush, { roughness: 0.9, sheen: 0.8, sheenColor: 0xffeef2 });
  const gillMat = makePlushMat(0xf07f9b, plush, { roughness: 0.86, sheen: 0.72 });
  const hoodieMat = makePlushMat(0x28324c, plush, { roughness: 0.88, sheen: 0.6, sheenColor: 0x9aa4c2 });
  const wireMat = makeVinylMat(0x3a2c2e, null, { roughness: 0.22, metalness: 0.8 });

  // Cozy navy hoodie body
  const body = new THREE.Mesh(makePearBodyGeo(0.56, 0.96, 0.36), hoodieMat);
  body.position.set(0, 0.04, 0);
  group.add(body);
  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.12, 16, 36), hoodieMat);
  hoodRim.position.set(0, 0.92, -0.02);
  hoodRim.rotation.x = Math.PI / 2 - 0.08;
  group.add(hoodRim);

  // Cute pink tapered axolotl tail curving smoothly behind the hoodie!
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, -0.36),
    new THREE.Vector3(-0.36, 0.18, -0.62),
    new THREE.Vector3(-0.68, 0.19, -0.42),
    new THREE.Vector3(-0.82, 0.22, -0.18),
  ]);
  const axTail = new THREE.Mesh(
    makeTaperedStrandGeo(tailCurve, (t) => 0.135 * (1 - t * 0.68), 24, 14),
    pinkMat
  );
  axTail.scale.y = 0.78;
  axTail.position.y = 0.04;
  group.add(axTail);
  const axTailTip = new THREE.Mesh(makeSoftPuffGeo(0.055, 0.075, 0.085, 0.78), gillMat);
  axTailTip.position.set(-0.82, 0.22 * 0.78 + 0.04, -0.18);
  group.add(axTailTip);

  // Soft round pastel-pink axolotl head
  const head = new THREE.Mesh(makeChibiHeadGeo(0.56, 0.46, 0.48, 0.18), pinkMat);
  head.position.set(0, 1.24, 0.04);
  group.add(head);

  // 3 feathery frilled coral-pink gill fronds on each side!
  [-1, 1].forEach((side) => {
    [0.52, 0.14, -0.22].forEach((ang, idx) => {
      const frond = new THREE.Mesh(makeBeveledEarGeo(0.14, 0.44 - idx * 0.04, 0.055), gillMat);
      frond.position.set(side * (0.58 + (idx === 1 ? 0.05 : 0)), 1.38 + (idx - 1) * -0.18, 0.02);
      frond.rotation.set(0.08, side * 0.22, side * (-Math.PI / 2 + ang));
      group.add(frond);
    });
  });

  // Oversized round dark wire glasses!
  [-1, 1].forEach((side) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.018, 12, 32), wireMat);
    rim.position.set(side * 0.22, 1.26, 0.56);
    group.add(rim);
  });
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8), wireMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 1.26, 0.565);
  group.add(bridge);

  addKawaiiEyes(group, bag, { y: 1.26, z: 0.51, spread: 0.22, radius: 0.084, blushColor: '#F394A6', blushSpread: 0.36, blushYOffset: -0.14 });
  addSmileMouth(group, [0, 1.11, 0.545], 0.13, 0xa85a6c, false, 0.012);

  // Open brown hardcover book with cream pages on reading side & flush golden leaf emblem!
  const book = makeOpenBookGroup(bag, {
    pageWidth: 0.38,
    pageHeight: 0.4,
    coverColor: 0x4b3326,
    openAngle: 0.34,
    decal: 'leaf-gold',
    decalSize: 0.19,
    decalSide: 1,
  });
  book.position.set(0, 0.47, 0.62);
  book.rotation.x = -0.28;
  group.add(book);

  // Pink little feet & hands holding the outer edges of the book cleanly!
  addSittingPaws(group, 0xf8becb, plush, { y: 0.12, x: 0.28, z: 0.36, rx: 0.17, ry: 0.13, rz: 0.18 });
  [-1, 1].forEach((side) => {
    const paw = new THREE.Mesh(makeSoftPuffGeo(0.088, 0.075, 0.08, 0.72), pinkMat);
    paw.position.set(side * 0.37, 0.46, 0.52);
    group.add(paw);
  });
}

/** 20. SNOW YETI — Fluffy white yeti, brown curved horns, blue snowflake scarf, snowflake mug! */
function buildYetiMug(group: THREE.Group, bag: DisposableTextureBag, plush: THREE.Texture) {
  const furMat = makePlushMat(0xf4f2ef, plush, { roughness: 0.94, sheen: 0.85, sheenColor: 0xffffff, bumpScale: 0.02 });
  const hornMat = makeVinylMat(0x7c5c46, plush, { roughness: 0.62, clearcoat: 0.18 });
  const snoutMat = makePlushMat(0x52392b, plush, { roughness: 0.65 });
  const clawMat = makePlushMat(0x634836, plush, { roughness: 0.75 });

  // Chunky fluffy yeti body
  const body = new THREE.Mesh(makePearBodyGeo(0.64, 1.04, 0.36), furMat);
  body.position.set(0, 0.04, 0);
  group.add(body);

  // Cute round fluffy yeti tail
  const tail = new THREE.Mesh(makeSoftPuffGeo(0.16, 0.15, 0.16, 0.84), furMat);
  tail.position.set(0, 0.3, -0.58);
  group.add(tail);
  // Fluffy shoulder tufts
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(makeSoftPuffGeo(0.24, 0.32, 0.24, 0.74), furMat);
    arm.position.set(side * 0.48, 0.54, 0.18);
    arm.rotation.z = side * -0.25;
    group.add(arm);
  });

  // Big fluffy round snow yeti head + tuft on top
  const head = new THREE.Mesh(makeChibiHeadGeo(0.58, 0.48, 0.52, 0.18), furMat);
  head.position.set(0, 1.32, 0.02);
  group.add(head);
  const tuft = new THREE.Mesh(makeSoftPuffGeo(0.18, 0.12, 0.14, 0.68), furMat);
  tuft.position.set(0.02, 1.76, 0.06);
  group.add(tuft);

  // Cute small curved warm-brown horns
  [-1, 1].forEach((side) => {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.34, 1.62, 0.04),
      new THREE.Vector3(side * 0.48, 1.72, 0.02),
      new THREE.Vector3(side * 0.54, 1.64, -0.02),
    ]);
    group.add(new THREE.Mesh(makeTaperedStrandGeo(hCurve, (t) => 0.088 * (1 - t * 0.65), 14, 12), hornMat));
  });

  // Thick slate-blue knit scarf decorated with crisp white snowflake emblems!
  addKnitScarf(group, bag, '#4D739B', '#2E4C6C', 0.9, 0.52, 0.115, 1);
  addEmblemDecal(group, bag, 'snowflake-white', [0, 0.96, 0.615], 0.18, [0.06, 0, 0]);
  addEmblemDecal(group, bag, 'snowflake-white', [0.37, 0.68, 0.46], 0.14, [-0.24, 0.42, -0.18]);

  // White ceramic mug with blue snowflake decal!
  addDesignerCup(group, bag, {
    pos: [0.04, 0.38, 0.58],
    scale: 0.92,
    style: 'ceramic-mug',
    liquidHex: '#7A5438',
    cupColor: 0xfffdf9,
    handleSide: -1,
  });
  addEmblemDecal(group, bag, 'snowflake-blue', [0.04, 0.51, 0.745], 0.16, [0, 0, 0]);

  // Yeti paws holding mug + chunky dark-brown claws on feet
  [-1, 1].forEach((side) => {
    const hand = new THREE.Mesh(makeSoftPuffGeo(0.11, 0.09, 0.095, 0.72), furMat);
    hand.position.set(0.04 + side * 0.22, 0.49, 0.6);
    group.add(hand);
  });
  addSittingPaws(group, 0xf4f2ef, plush, { y: 0.12, x: 0.33, z: 0.36, rx: 0.2, ry: 0.16, rz: 0.2 });
  [-1, 1].forEach((side) => {
    const claw = new THREE.Mesh(makeSoftPuffGeo(0.09, 0.065, 0.045, 0.7), clawMat);
    claw.position.set(side * 0.33, 0.11, 0.55);
    group.add(claw);
  });

  // Big cozy brown snout nose + happy `^ ^` closed smile eyes + rosy blush!
  const nose = new THREE.Mesh(makeSoftPuffGeo(0.12, 0.068, 0.075, 0.68), snoutMat);
  nose.position.set(0, 1.32, 0.55);
  group.add(nose);
  addKawaiiEyes(group, bag, { y: 1.4, z: 0.51, spread: 0.26, radius: 0.088, mode: 'happy', blushColor: '#F3B0B6', blushSpread: 0.38, blushYOffset: -0.14 });
}

// ============================================================
// MAIN ENTRYPOINT
// ============================================================

export interface BuiltAvatar3D {
  root: THREE.Group;
  characterGroup: THREE.Group;
  dispose: () => void;
}

export function buildKawaiiAvatar3D(key: CharacterKey): BuiltAvatar3D {
  const palette = getCharacter3DPalette(key);
  const bag = createTextureBag();
  const plushBump = createPlushBumpTexture(bag);
  const velvetBump = createVelvetBumpTexture(bag);
  const root = new THREE.Group();

  // Warm speckled ceramic display plinth with chamfered brass rim
  const plinthTex = createPedestalTexture(bag, palette.pedestalTop, palette.rim);
  const shadowTex = createSoftShadowTexture(bag);

  const plinthGroup = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(1.18, 1.3, 0.24, 56);
  const topMat = makeVinylMat(0xffffff, null, { map: plinthTex, roughness: 0.34, clearcoat: 0.65 });
  const sideMat = makeVinylMat(palette.pedestalSide, velvetBump, { roughness: 0.6, clearcoat: 0.18, bumpScale: 0.005 });
  const baseMesh = new THREE.Mesh(baseGeo, [sideMat, topMat, sideMat]);
  baseMesh.position.y = -0.12;
  baseMesh.receiveShadow = true;
  plinthGroup.add(baseMesh);

  const rimGeo = new THREE.TorusGeometry(1.185, 0.03, 18, 64);
  const rimMat = makeVinylMat(palette.rim, null, { roughness: 0.22, metalness: 0.85, clearcoat: 0.72 });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = -0.008;
  plinthGroup.add(rimMesh);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 1.92),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.012;
  plinthGroup.add(shadowPlane);
  root.add(plinthGroup);

  const characterGroup = new THREE.Group();
  switch (key) {
    case 'capy':
      buildCapy(characterGroup, bag, plushBump);
      break;
    case 'miku':
      buildMiku(characterGroup, bag, plushBump);
      break;
    case 'baby-capy':
      buildBabyCapy(characterGroup, bag, plushBump);
      break;
    case 'latte-duck':
      buildLatteDuck(characterGroup, bag, plushBump);
      break;
    case 'espresso-frog':
      buildEspressoFrog(characterGroup, bag, plushBump);
      break;
    case 'fox':
      buildFox(characterGroup, bag, plushBump);
      break;
    case 'owl':
      buildOwl(characterGroup, bag, plushBump);
      break;
    case 'boba-bear':
      buildBobaBear(characterGroup, bag, plushBump);
      break;
    case 'chai-panda':
      buildChaiPanda(characterGroup, bag, plushBump);
      break;
    case 'bunny':
      buildBunny(characterGroup, bag, plushBump);
      break;
    case 'pumpkin-hedgehog':
      buildPumpkinHedgehog(characterGroup, bag, plushBump);
      break;
    case 'yuzu-shiba':
      buildYuzuShiba(characterGroup, bag, plushBump);
      break;
    case 'cat':
      buildStarlightCat(characterGroup, bag, plushBump);
      break;
    case 'matcha-otter':
      buildMatchaOtter(characterGroup, bag, plushBump);
      break;
    case 'pancake-hamster':
      buildPancakeHamster(characterGroup, bag, plushBump);
      break;
    case 'acorn-squirrel':
      buildAcornSquirrel(characterGroup, bag, plushBump);
      break;
    case 'espresso-penguin':
      buildEspressoPenguin(characterGroup, bag, plushBump);
      break;
    case 'study-axolotl':
      buildStudyAxolotl(characterGroup, bag, plushBump);
      break;
    case 'yeti-mug':
      buildYetiMug(characterGroup, bag, plushBump);
      break;
  }

  characterGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  root.add(characterGroup);

  const dispose = () => {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => materials.add(m));
        } else if (mesh.material) {
          materials.add(mesh.material);
        }
      }
    });

    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    bag.textures.forEach((t) => t.dispose());
  };

  return { root, characterGroup, dispose };
}
