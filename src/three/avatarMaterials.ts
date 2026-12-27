import * as THREE from 'three';

export interface DisposableTextureBag {
  textures: Set<THREE.Texture>;
  track: <T extends THREE.Texture>(tex: T) => T;
}

export function createTextureBag(): DisposableTextureBag {
  const textures = new Set<THREE.Texture>();
  return {
    textures,
    track<T extends THREE.Texture>(tex: T): T {
      textures.add(tex);
      return tex;
    },
  };
}

/**
 * Soft matte designer-vinyl / plush velvet micro-grain bump texture.
 * Breaks up flat CG shading so curves read like tactile collectible figurines.
 */
export function createVelvetBumpTexture(bag: DisposableTextureBag): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    // Deterministic pseudo-random grain so renders are crisp and repeatable
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(114 + rand() * 34);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return bag.track(tex);
}

/**
 * Ribbed knit wool texture for scarves, beanies, and Miku's cozy cardigan.
 */
export function createKnitTextures(
  bag: DisposableTextureBag,
  baseHex: string,
  darkHex: string,
  repeatX = 4,
  repeatY = 2
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  if (cctx && bctx) {
    cctx.fillStyle = baseHex;
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#585858';
    bctx.fillRect(0, 0, size, size);

    const cols = 8;
    const rows = 12;
    const cw = size / cols;
    const rh = size / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + 0.5) * cw;
        const cy = (r + 0.5) * rh;
        const isCable = c % 2 === 0;

        // V-shaped knit stitch loops
        cctx.strokeStyle = isCable ? 'rgba(255,255,255,0.22)' : darkHex;
        cctx.globalAlpha = isCable ? 0.55 : 0.28;
        cctx.lineWidth = 4.2;
        cctx.lineCap = 'round';
        cctx.beginPath();
        cctx.moveTo(cx - cw * 0.28, cy - rh * 0.34);
        cctx.lineTo(cx, cy + rh * 0.3);
        cctx.lineTo(cx + cw * 0.28, cy - rh * 0.34);
        cctx.stroke();

        bctx.strokeStyle = isCable ? '#e8e8e8' : '#a8a8a8';
        bctx.lineWidth = 5;
        bctx.lineCap = 'round';
        bctx.beginPath();
        bctx.moveTo(cx - cw * 0.28, cy - rh * 0.34);
        bctx.lineTo(cx, cy + rh * 0.3);
        bctx.lineTo(cx + cw * 0.28, cy - rh * 0.34);
        bctx.stroke();
      }
    }
    cctx.globalAlpha = 1;
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  return { map: bag.track(map), bumpMap: bag.track(bumpMap) };
}

/**
 * Airbrushed radial cheek blush decal (never clips awkwardly like thick spheres).
 */
export function createBlushTexture(bag: DisposableTextureBag, hexColor: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const col = new THREE.Color(hexColor);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.04,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, `rgba(${r},${g},${b},0.82)`);
    grad.addColorStop(0.55, `rgba(${r},${g},${b},0.42)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle kawaii blush hash lines
    ctx.strokeStyle = `rgba(${Math.max(0, r - 35)},${Math.max(0, g - 45)},${Math.max(0, b - 40)},0.48)`;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    [-18, 0, 18].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(size / 2 + ox - 5, size / 2 + 12);
      ctx.lineTo(size / 2 + ox + 5, size / 2 - 12);
      ctx.stroke();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return bag.track(tex);
}

/**
 * Painted glossy anime / kawaii eye disc texture with rich iris gradient,
 * crescent lower highlight, eyelashes, and dual crisp catchlights.
 */
export function createAnimeEyeTexture(
  bag: DisposableTextureBag,
  options: {
    topColor: string;
    bottomColor: string;
    pupilColor?: string;
    lashColor?: string;
    sparkle?: boolean;
  }
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size * 0.53;

    // Soft white sclera base
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 88, 96, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris gradient
    const irisGrad = ctx.createLinearGradient(cx, cy - 80, cx, cy + 84);
    irisGrad.addColorStop(0, options.topColor);
    irisGrad.addColorStop(0.58, options.bottomColor);
    irisGrad.addColorStop(1, '#E6FFF8');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 72, 82, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep dark pupil
    ctx.fillStyle = options.pupilColor ?? '#132B2C';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 34, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower luminous crescent
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 44, 44, 18, 0, 0, Math.PI);
    ctx.fill();

    // Crisp, gentle rounded upper eyelash arch (soft & happy!)
    ctx.strokeStyle = options.lashColor ?? '#4A3336';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 10, 82, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();

    // Soft cheerful outer lash flick
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx + 72, cy - 16);
    ctx.quadraticCurveTo(cx + 88, cy - 22, cx + 94, cy - 30);
    ctx.stroke();

    // Big sparkling primary catchlight
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx - 24, cy - 24, 24, 25, -0.18, 0, Math.PI * 2);
    ctx.fill();

    // Secondary joyful catchlight
    ctx.beginPath();
    ctx.arc(cx + 28, cy + 20, 12, 0, Math.PI * 2);
    ctx.fill();

    // Tiny starlight sparkle inside iris
    if (options.sparkle) {
      ctx.fillStyle = '#FFFCE8';
      ctx.beginPath();
      const sx = cx + 24;
      const sy = cy - 18;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? 15 : 5;
        const x = sx + Math.cos(ang) * rad;
        const y = sy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return bag.track(tex);
}

/**
 * Latte / matcha poured heart art foam surface texture for mugs.
 */
export function createFoamArtTexture(
  bag: DisposableTextureBag,
  drinkHex: string,
  foamHex = '#FFFDF7'
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = drinkHex;
    ctx.fillRect(0, 0, size, size);

    // Subtle darker edge ring
    const edgeGrad = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
    edgeGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
    edgeGrad.addColorStop(1, 'rgba(30,20,10,0.22)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, size, size);

    // Poured heart latte art in center
    ctx.fillStyle = foamHex;
    ctx.save();
    ctx.translate(128, 134);
    ctx.scale(1.08, 1.08);
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.bezierCurveTo(-56, 10, -56, -42, -24, -46);
    ctx.bezierCurveTo(-8, -48, 0, -32, 0, -24);
    ctx.bezierCurveTo(0, -32, 8, -48, 24, -46);
    ctx.bezierCurveTo(56, -42, 56, 10, 0, 42);
    ctx.fill();

    // Soft tulip accent inside
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = drinkHex;
    ctx.beginPath();
    ctx.arc(0, -2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return bag.track(tex);
}

/**
 * Radial contact shadow plane directly beneath the figurine.
 */
export function createSoftShadowTexture(bag: DisposableTextureBag): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(38, 28, 20, 0.36)');
    grad.addColorStop(0.55, 'rgba(38, 28, 20, 0.14)');
    grad.addColorStop(1, 'rgba(38, 28, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return bag.track(tex);
}

/**
 * Warm speckled ceramic coaster / display plinth texture.
 */
export function createPedestalTexture(
  bag: DisposableTextureBag,
  topHex: string,
  rimHex: string
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = topHex;
    ctx.fillRect(0, 0, size, size);

    // Subtle soft radial glaze highlight
    const glaze = ctx.createRadialGradient(size * 0.42, size * 0.38, 20, size / 2, size / 2, size * 0.5);
    glaze.addColorStop(0, 'rgba(255,255,255,0.45)');
    glaze.addColorStop(1, 'rgba(130,110,90,0.06)');
    ctx.fillStyle = glaze;
    ctx.fillRect(0, 0, size, size);

    // Fine ceramic stoneware speckles
    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 820; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = rand() * 1.45 + 0.3;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 74, 58, 0.065)' : 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Double brass hairline ring
    ctx.strokeStyle = rimHex;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.43, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.32;
    ctx.setLineDash([14, 10]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return bag.track(tex);
}

/**
 * Vinyl/plush designer figurine material with soft sheen & micro-grain bump.
 */
export function makeVinylMat(
  color: string | number,
  velvetBump: THREE.Texture | null,
  options: {
    roughness?: number;
    metalness?: number;
    sheen?: number;
    sheenColor?: string | number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    bumpScale?: number;
    map?: THREE.Texture | null;
    bumpMap?: THREE.Texture | null;
    transparent?: boolean;
    opacity?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    side?: THREE.Side;
  } = {}
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: options.roughness ?? 0.62,
    metalness: options.metalness ?? 0.0,
    sheen: options.sheen ?? 0.45,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(options.sheenColor ?? 0xfff8ef),
    clearcoat: options.clearcoat ?? 0.14,
    clearcoatRoughness: options.clearcoatRoughness ?? 0.48,
    bumpMap: options.bumpMap !== undefined ? options.bumpMap : velvetBump,
    bumpScale: options.bumpScale ?? 0.008,
    map: options.map ?? null,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    side: options.side ?? THREE.FrontSide,
  });
}

/**
 * Softer wool/felt plush micro-fiber bump texture for cozy sculpted clay-plush figurines.
 */
export function createPlushBumpTexture(bag: DisposableTextureBag): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    let seed = 9001;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    // Soft overlapping fiber tufts
    for (let i = 0; i < 2400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 3 + rand() * 5.5;
      const ang = rand() * Math.PI * 2;
      const v = Math.floor(86 + rand() * 98);
      ctx.strokeStyle = `rgba(${v},${v},${v},0.48)`;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.5);
  return bag.track(tex);
}

export type EmblemKind =
  | 'leaf-circle'
  | 'leaf-white'
  | 'leaf-brown'
  | 'leaf-gold'
  | 'steaming-cup'
  | 'coffee-bean'
  | 'coffee-bean-cream'
  | 'bear-face'
  | 'paw-white'
  | 'maple-gold'
  | 'snowflake-white'
  | 'snowflake-blue'
  | 'jack-o-lantern'
  | 'x-button';

/**
 * Crisp painted emblem decals for aprons, cups, hoodies, bandanas, scarves, and books.
 */
export function createEmblemDecalTexture(
  bag: DisposableTextureBag,
  kind: EmblemKind
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;

    if (
      kind === 'leaf-circle' ||
      kind === 'leaf-white' ||
      kind === 'leaf-brown' ||
      kind === 'leaf-gold'
    ) {
      if (kind === 'leaf-circle') {
        ctx.fillStyle = '#FCF9F2';
        ctx.beginPath();
        ctx.arc(cx, cy, 88, 0, Math.PI * 2);
        ctx.fill();
      }
      const leafColor =
        kind === 'leaf-circle'
          ? '#587F43'
          : kind === 'leaf-white'
            ? '#EBF4DE'
            : kind === 'leaf-gold'
              ? '#D9AF56'
              : '#6A442C';
      const veinColor =
        kind === 'leaf-circle'
          ? '#FCF9F2'
          : kind === 'leaf-white'
            ? '#5B7647'
            : kind === 'leaf-gold'
              ? '#5C3A21'
              : '#F4E5D2';
      ctx.save();
      ctx.translate(cx, cy + 4);
      ctx.rotate(0.28);
      ctx.fillStyle = leafColor;
      ctx.beginPath();
      ctx.moveTo(0, -60);
      ctx.bezierCurveTo(54, -22, 52, 42, 0, 58);
      ctx.bezierCurveTo(-52, 42, -54, -22, 0, -60);
      ctx.fill();
      ctx.strokeStyle = veinColor;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 48);
      ctx.quadraticCurveTo(6, 0, -4, -36);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'steaming-cup') {
      ctx.strokeStyle = '#FFF9EE';
      ctx.fillStyle = '#FFF9EE';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 56, cy - 12);
      ctx.lineTo(cx + 42, cy - 12);
      ctx.lineTo(cx + 30, cy + 52);
      ctx.quadraticCurveTo(cx - 7, cy + 68, cx - 44, cy + 52);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 42, cy + 16, 22, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 58, cy + 72);
      ctx.lineTo(cx + 46, cy + 72);
      ctx.stroke();
      ctx.lineWidth = 10;
      [-26, 2, 28].forEach((ox, idx) => {
        ctx.beginPath();
        ctx.moveTo(cx + ox - 8, cy - 34);
        ctx.quadraticCurveTo(cx + ox + 12, cy - 52, cx + ox - 6, cy - 72 - idx * 4);
        ctx.stroke();
      });
    } else if (kind === 'coffee-bean' || kind === 'coffee-bean-cream') {
      if (kind === 'coffee-bean-cream') {
        ctx.fillStyle = '#FFF6E8';
        ctx.beginPath();
        ctx.arc(cx, cy, 88, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = kind === 'coffee-bean-cream' ? '#4F2D1B' : '#754C30';
      ctx.beginPath();
      ctx.ellipse(cx, cy, kind === 'coffee-bean-cream' ? 46 : 62, kind === 'coffee-bean-cream' ? 62 : 86, 0.35, 0, Math.PI * 2);
      ctx.fill();
      if (kind === 'coffee-bean') {
        ctx.strokeStyle = '#A87952';
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      ctx.strokeStyle = kind === 'coffee-bean-cream' ? '#FFF6E8' : '#2B180F';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy - 48);
      ctx.bezierCurveTo(cx + 22, cy - 12, cx - 22, cy + 12, cx + 18, cy + 48);
      ctx.stroke();
    } else if (kind === 'bear-face') {
      ctx.fillStyle = '#4B2F22';
      ctx.beginPath();
      ctx.arc(cx - 48, cy - 42, 26, 0, Math.PI * 2);
      ctx.arc(cx + 48, cy - 42, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 68, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E8CCB0';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 20, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E130D';
      ctx.beginPath();
      ctx.arc(cx - 26, cy - 4, 9, 0, Math.PI * 2);
      ctx.arc(cx + 26, cy - 4, 9, 0, Math.PI * 2);
      ctx.arc(cx, cy + 14, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D98E8A';
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(cx - 42, cy + 16, 10, 0, Math.PI * 2);
      ctx.arc(cx + 42, cy + 16, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (kind === 'paw-white') {
      ctx.fillStyle = '#FBF9F2';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 26, 44, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      [
        [-48, -18, 17, 22, -0.35],
        [-18, -42, 16, 22, -0.1],
        [18, -42, 16, 22, 0.1],
        [48, -18, 17, 22, 0.35],
      ].forEach(([ox, oy, rx, ry, rot]) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (kind === 'maple-gold') {
      ctx.fillStyle = '#E6A845';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 78);
      ctx.lineTo(cx + 20, cy - 30);
      ctx.lineTo(cx + 68, cy - 38);
      ctx.lineTo(cx + 42, cy + 2);
      ctx.lineTo(cx + 76, cy + 22);
      ctx.lineTo(cx + 24, cy + 36);
      ctx.lineTo(cx + 12, cy + 68);
      ctx.lineTo(cx, cy + 46);
      ctx.lineTo(cx - 12, cy + 68);
      ctx.lineTo(cx - 24, cy + 36);
      ctx.lineTo(cx - 76, cy + 22);
      ctx.lineTo(cx - 42, cy + 2);
      ctx.lineTo(cx - 68, cy - 38);
      ctx.lineTo(cx - 20, cy - 30);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6B3E1E';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 78);
      ctx.lineTo(cx, cy - 36);
      ctx.stroke();
    } else if (kind === 'snowflake-white' || kind === 'snowflake-blue') {
      ctx.strokeStyle = kind === 'snowflake-white' ? '#F5F9FF' : '#73A6D4';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -78);
        ctx.moveTo(0, -48);
        ctx.lineTo(-22, -64);
        ctx.moveTo(0, -48);
        ctx.lineTo(22, -64);
        ctx.stroke();
        ctx.restore();
      }
    } else if (kind === 'jack-o-lantern') {
      ctx.fillStyle = '#1D120C';
      // Triangle eyes
      ctx.beginPath();
      ctx.moveTo(cx - 62, cy - 12);
      ctx.lineTo(cx - 38, cy - 52);
      ctx.lineTo(cx - 14, cy - 12);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 14, cy - 12);
      ctx.lineTo(cx + 38, cy - 52);
      ctx.lineTo(cx + 62, cy - 12);
      ctx.closePath();
      ctx.fill();
      // Tiny triangle nose
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 8);
      ctx.lineTo(cx, cy - 12);
      ctx.lineTo(cx + 12, cy + 8);
      ctx.closePath();
      ctx.fill();
      // Grinning jack-o'-lantern smile
      ctx.beginPath();
      ctx.moveTo(cx - 68, cy + 20);
      ctx.quadraticCurveTo(cx, cy + 78, cx + 68, cy + 20);
      ctx.lineTo(cx + 42, cy + 36);
      ctx.lineTo(cx + 28, cy + 24);
      ctx.lineTo(cx + 14, cy + 40);
      ctx.lineTo(cx - 14, cy + 40);
      ctx.lineTo(cx - 28, cy + 24);
      ctx.lineTo(cx - 42, cy + 36);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'x-button') {
      ctx.fillStyle = '#E8BE5E';
      ctx.beginPath();
      ctx.arc(cx, cy, 88, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9C7222';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = '#52341A';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 32, cy - 32);
      ctx.lineTo(cx + 32, cy + 32);
      ctx.moveTo(cx + 32, cy - 32);
      ctx.lineTo(cx - 32, cy + 32);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return bag.track(tex);
}

/**
 * Cozy blue & cream woven plaid scarf texture (Pancake Hamster).
 */
export function createPlaidTexture(
  bag: DisposableTextureBag,
  baseHex = '#6C8DC0',
  stripeHex = '#EFE8DC',
  darkHex = '#486592',
  repeatX = 5,
  repeatY = 1.6
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = 0.52;
    ctx.fillStyle = stripeHex;
    [32, 160].forEach((pos) => {
      ctx.fillRect(pos, 0, 26, size);
      ctx.fillRect(0, pos, size, 26);
    });
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = darkHex;
    [96, 220].forEach((pos) => {
      ctx.fillRect(pos, 0, 22, size);
      ctx.fillRect(0, pos, size, 22);
    });
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return bag.track(tex);
}
