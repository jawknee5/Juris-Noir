import * as THREE from 'three';
import { Jurisdiction, PracticeArea } from '../types/legal';

function applyTextureQuality(texture: THREE.CanvasTexture, maxAnisotropy: number, isColor = true) {
  if (isColor) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  texture.anisotropy = Math.min(maxAnisotropy, 8);
  texture.needsUpdate = true;
  return texture;
}

export function createWetAsphaltTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, size, size);

  // Subtle asphalt aggregate speckles & damp puddles
  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 16 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 7})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Puddle patches
  for (let p = 0; p < 10; p++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const pr = 28 + Math.random() * 64;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, pr);
    grad.addColorStop(0, 'rgba(10, 14, 24, 0.72)');
    grad.addColorStop(1, 'rgba(20, 23, 31, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Roughness map: puddles smooth (dark), dry asphalt rough (bright)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, size, size);
  for (let p = 0; p < 10; p++) {
    const px = (p * 73) % size;
    const py = (p * 137) % size;
    const pr = 40 + (p % 4) * 16;
    const grad = rctx.createRadialGradient(px, py, 4, px, py, pr);
    grad.addColorStop(0, '#181818');
    grad.addColorStop(1, '#c8c8c8');
    rctx.fillStyle = grad;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  const map = applyTextureQuality(new THREE.CanvasTexture(colorCanvas), maxAnisotropy, true);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);

  const roughnessMap = applyTextureQuality(new THREE.CanvasTexture(roughCanvas), maxAnisotropy, false);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 8);

  return { map, roughnessMap };
}

export function createBrickFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b1619';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const cols = 8;
  const bh = 512 / rows;
  const bw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : bw / 2;
    for (let c = -1; c <= cols; c++) {
      const shade = 26 + Math.floor(Math.random() * 18);
      ctx.fillStyle = `rgb(${shade + 18}, ${shade + 4}, ${shade + 5})`;
      ctx.fillRect(c * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }

  const tex = applyTextureQuality(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export function createMarbleFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#252932';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tile grid & veins
  const tile = 128;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const alt = ((x / tile + y / tile) % 2) === 0;
      ctx.fillStyle = alt ? '#232833' : '#2c3240';
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);

      ctx.strokeStyle = 'rgba(212, 175, 110, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + Math.random() * tile);
      ctx.bezierCurveTo(x + 48, y + 30, x + 80, y + 90, x + tile - 10, y + Math.random() * tile);
      ctx.stroke();
    }
  }

  const tex = applyTextureQuality(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export function createMahoganyWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3b2116';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 3) {
    const tone = 42 + Math.floor(Math.sin(y * 0.08) * 10 + Math.random() * 8);
    ctx.fillStyle = `rgb(${tone + 26}, ${Math.floor(tone * 0.6)}, ${Math.floor(tone * 0.42)})`;
    ctx.fillRect(0, y, 512, 2);
  }

  const tex = applyTextureQuality(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createNeonSignTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff8eb';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 86);

  ctx.shadowBlur = 8;
  ctx.fillStyle = accentHex;
  ctx.font = '600 22px monospace';
  ctx.fillText(subtitle, 256, 138);

  return applyTextureQuality(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

export function createStateCourtSealTexture(
  jurisdiction: Jurisdiction,
  practiceArea: PracticeArea,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  // Outer brass ring
  ctx.fillStyle = practiceArea === 'criminal' ? '#24161b' : '#1b202c';
  ctx.beginPath();
  ctx.arc(256, 256, 236, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#8b6a35';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 174, 0, Math.PI * 2);
  ctx.stroke();

  // Scales of justice emblem
  ctx.strokeStyle = '#e8c47a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(256, 148);
  ctx.lineTo(256, 315);
  ctx.moveTo(205, 315);
  ctx.lineTo(307, 315);
  ctx.moveTo(165, 195);
  ctx.lineTo(347, 195);
  ctx.stroke();

  // Scale pans
  ctx.beginPath();
  ctx.arc(165, 255, 26, 0, Math.PI, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(347, 255, 26, 0, Math.PI, false);
  ctx.stroke();

  const topTitle =
    jurisdiction === 'CA'
      ? practiceArea === 'criminal'
        ? 'SUPERIOR · CRIMINAL'
        : 'SUPERIOR COURT'
      : practiceArea === 'criminal'
      ? 'DISTRICT & JUSTICE CT'
      : 'JUSTICE COURT';

  ctx.fillStyle = '#f3e3bd';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(topTitle, 256, 108);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(
    jurisdiction === 'CA' ? 'STATE OF CALIFORNIA' : 'STATE OF NEVADA',
    256,
    385
  );
  ctx.font = '600 17px monospace';
  ctx.fillStyle = '#d4a359';
  ctx.fillText(
    practiceArea === 'criminal' ? 'DEPT 402 · PRETRIAL / BENCH / JURY' : 'DEPARTMENT 402 · PRO SE',
    256,
    422
  );

  return applyTextureQuality(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

export function createDocumentTexture(
  header: string,
  uvMark: string,
  isUvMode: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isUvMode ? '#14112c' : '#efe7d6';
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = isUvMode ? '#6d28d9' : '#8b7355';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 300);

  ctx.fillStyle = isUvMode ? '#a78bfa' : '#1f2937';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(header.slice(0, 22), 20, 42);

  ctx.fillStyle = isUvMode ? '#4c1d95' : '#6b7280';
  for (let y = 70; y < 220; y += 22) {
    ctx.fillRect(20, y, 180 + ((y * 13) % 36), 6);
  }

  if (isUvMode) {
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('UV FORENSIC STAMP:', 20, 248);
    ctx.fillStyle = '#f472b6';
    ctx.fillText(uvMark.slice(0, 24), 20, 274);
  } else {
    ctx.fillStyle = '#991b1b';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('EXHIBIT RECORD', 20, 278);
  }

  return applyTextureQuality(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function rgbStr(col: THREE.Color, dr = 0, dg = 0, db = 0, a = 1): string {
  const r = THREE.MathUtils.clamp(Math.round(col.r * 255) + dr, 0, 255);
  const g = THREE.MathUtils.clamp(Math.round(col.g * 255) + dg, 0, 255);
  const b = THREE.MathUtils.clamp(Math.round(col.b * 255) + db, 0, 255);
  return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
}

/**
 * Generates authentic PS2-era (2000-2006) hand-painted 256x256 facial diffuse texture
 * mapped to a sphere with phiStart = -PI/2 (so u=0.5, cx=128 is dead-center front +Z),
 * plus 3 swap mouth-expression textures (closed, mid, open) and a matching eyelid blink texture.
 */
export function createPs2FaceTextures(options: {
  skinHex: number;
  hairHex: number;
  irisHex: number;
  isFemale: boolean;
  mood?: 'stern' | 'calm' | 'warm';
}): {
  faceMap: THREE.CanvasTexture;
  eyelidMap: THREE.CanvasTexture;
  mouthTextures: [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture];
} {
  const skin = new THREE.Color(options.skinHex);
  const hair = new THREE.Color(options.hairHex);
  const iris = new THREE.Color(options.irisHex);
  const mood = options.mood ?? 'calm';

  // 1. Main 256x256 Painted PS2 Face Texture
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = rgbStr(skin);
  ctx.fillRect(0, 0, 256, 256);

  // Subtle PS2 baked ambient occlusion along jawline, temples, and neck transition
  const lowerShadow = ctx.createLinearGradient(0, 150, 0, 245);
  lowerShadow.addColorStop(0, 'rgba(32, 16, 12, 0)');
  lowerShadow.addColorStop(0.55, rgbStr(skin, -24, -28, -28, 0.45));
  lowerShadow.addColorStop(1, rgbStr(skin, -42, -44, -42, 0.72));
  ctx.fillStyle = lowerShadow;
  ctx.fillRect(0, 150, 256, 106);

  // Forehead / brow-ridge baked soft AO band
  const browAo = ctx.createRadialGradient(128, 102, 10, 128, 102, 58);
  browAo.addColorStop(0, rgbStr(skin, -18, -22, -22, 0.34));
  browAo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = browAo;
  ctx.fillRect(65, 65, 126, 70);

  // Warm cheek blush / sub-surface scatter (characteristic of MGS2/Silent Hill 3 faces)
  const cheekAlpha = options.isFemale ? 0.24 : 0.14;
  [-1, 1].forEach((side) => {
    const cx = 128 + side * 22;
    const cy = 139;
    const cheek = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    cheek.addColorStop(0, `rgba(210, 102, 92, ${cheekAlpha})`);
    cheek.addColorStop(1, 'rgba(210, 102, 92, 0)');
    ctx.fillStyle = cheek;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
  });

  // Eye socket soft shadows & painted almond eyes (u ~ 0.5 ± 0.056 -> x = 113.5, 142.5; y = 117)
  const leftEyeX = 113.5;
  const rightEyeX = 142.5;
  const eyeY = 117;

  [leftEyeX, rightEyeX].forEach((ex, idx) => {
    const side = idx === 0 ? -1 : 1;

    // Soft orbital ambient occlusion around eye
    const socketGrad = ctx.createRadialGradient(ex, eyeY, 3, ex, eyeY, 14);
    socketGrad.addColorStop(0, rgbStr(skin, -36, -40, -38, 0.52));
    socketGrad.addColorStop(0.65, rgbStr(skin, -18, -22, -20, 0.22));
    socketGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = socketGrad;
    ctx.beginPath();
    ctx.arc(ex, eyeY, 14, 0, Math.PI * 2);
    ctx.fill();

    // Almond eye aperture (natural warm off-white sclera, NEVER harsh glowing white)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex - 8.2, eyeY + 0.5);
    ctx.quadraticCurveTo(ex, eyeY - 6.2, ex + 8.2, eyeY + 0.5);
    ctx.quadraticCurveTo(ex, eyeY + 5.2, ex - 8.2, eyeY + 0.5);
    ctx.closePath();

    const scleraGrad = ctx.createLinearGradient(ex, eyeY - 5, ex, eyeY + 4);
    scleraGrad.addColorStop(0, '#c8c4be');
    scleraGrad.addColorStop(0.45, '#e8e4dc');
    scleraGrad.addColorStop(1, '#d7d2ca');
    ctx.fillStyle = scleraGrad;
    ctx.fill();
    ctx.clip();

    // Iris + dark limbal ring
    const irisGrad = ctx.createRadialGradient(ex, eyeY + 0.4, 0.8, ex, eyeY + 0.2, 4.3);
    irisGrad.addColorStop(0, rgbStr(iris, 28, 28, 28));
    irisGrad.addColorStop(0.62, rgbStr(iris));
    irisGrad.addColorStop(1, rgbStr(iris, -48, -48, -48));
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ex, eyeY + 0.2, 4.3, 0, Math.PI * 2);
    ctx.fill();

    // Dark pupil
    ctx.fillStyle = '#0d0e12';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 0.2, 2.0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle upper-lid shadow across top of sclera/iris
    ctx.fillStyle = 'rgba(18, 14, 18, 0.24)';
    ctx.fillRect(ex - 9, eyeY - 6, 18, 3.2);

    // Tiny crisp PS2 catchlight dot (gives eyes life without uncanny bulge)
    ctx.fillStyle = 'rgba(255, 252, 245, 0.88)';
    ctx.beginPath();
    ctx.arc(ex - 1.3, eyeY - 1.2, 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Upper & lower lash framing lines
    ctx.strokeStyle = options.isFemale ? '#1c1518' : '#2a2020';
    ctx.lineWidth = options.isFemale ? 1.85 : 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 8.5, eyeY + 0.5);
    ctx.quadraticCurveTo(ex, eyeY - 6.3, ex + 8.5, eyeY + 0.5);
    ctx.stroke();

    ctx.strokeStyle = rgbStr(skin, -42, -45, -42, 0.6);
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(ex - 6.5, eyeY + 1.4);
    ctx.quadraticCurveTo(ex, eyeY + 4.8, ex + 6.5, eyeY + 1.4);
    ctx.stroke();

    // Painted sculpted eyebrow (replaces floating rectangular eyebrow boxes)
    const innerDrop = mood === 'stern' ? 2.4 : 0.6;
    const outerLift = mood === 'stern' ? -1.4 : 0.4;
    ctx.strokeStyle = rgbStr(hair, -14, -14, -14);
    ctx.lineWidth = options.isFemale ? 2.1 : 2.7;
    ctx.beginPath();
    if (side < 0) {
      ctx.moveTo(ex - 8.5, eyeY - 9.5 + outerLift);
      ctx.quadraticCurveTo(ex, eyeY - 12.2, ex + 7.5, eyeY - 9.8 + innerDrop);
    } else {
      ctx.moveTo(ex - 7.5, eyeY - 9.8 + innerDrop);
      ctx.quadraticCurveTo(ex, eyeY - 12.2, ex + 8.5, eyeY - 9.5 + outerLift);
    }
    ctx.stroke();
  });

  // Soft shaded nose bridge, subtle highlight & soft nostrils
  const noseBridge = ctx.createLinearGradient(123, 114, 133, 114);
  noseBridge.addColorStop(0, rgbStr(skin, -24, -26, -24, 0.38));
  noseBridge.addColorStop(0.5, rgbStr(skin, 18, 15, 12, 0.38));
  noseBridge.addColorStop(1, rgbStr(skin, -24, -26, -24, 0.38));
  ctx.fillStyle = noseBridge;
  ctx.fillRect(123, 113, 10, 31);

  ctx.fillStyle = rgbStr(skin, -36, -40, -38, 0.46);
  ctx.beginPath();
  ctx.ellipse(128, 146, 7.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgbStr(skin, -58, -62, -60, 0.68);
  ctx.beginPath();
  ctx.ellipse(125.2, 146.5, 1.8, 1.1, 0.25, 0, Math.PI * 2);
  ctx.ellipse(130.8, 146.5, 1.8, 1.1, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Philtrum dip & soft nasolabial creases
  ctx.strokeStyle = rgbStr(skin, -28, -32, -30, 0.34);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(126.5, 149);
  ctx.lineTo(127.2, 158);
  ctx.moveTo(129.5, 149);
  ctx.lineTo(128.8, 158);
  ctx.stroke();

  if (mood === 'stern') {
    ctx.strokeStyle = rgbStr(skin, -28, -32, -30, 0.3);
    ctx.lineWidth = 1.1;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(128 + side * 8.5, 145);
      ctx.quadraticCurveTo(128 + side * 14, 156, 128 + side * 12, 168);
      ctx.stroke();
    });
  }

  // Natural painted base mouth (closed resting state baked cleanly on face)
  const mouthY = 163;
  const lipColor = options.isFemale ? rgbStr(skin, -34, -64, -56) : rgbStr(skin, -28, -48, -46);
  const lipShade = rgbStr(skin, -52, -76, -72);

  // Upper lip Cupid's bow
  ctx.fillStyle = lipColor;
  ctx.beginPath();
  ctx.moveTo(118, mouthY);
  ctx.quadraticCurveTo(123, mouthY - 3.6, 128, mouthY - 2.0);
  ctx.quadraticCurveTo(133, mouthY - 3.6, 138, mouthY);
  ctx.quadraticCurveTo(128, mouthY + 1.5, 118, mouthY);
  ctx.fill();

  // Lower lip soft volume
  ctx.fillStyle = rgbStr(skin, -22, -48, -44);
  ctx.beginPath();
  ctx.moveTo(119.5, mouthY + 0.6);
  ctx.quadraticCurveTo(128, mouthY + 5.2, 136.5, mouthY + 0.6);
  ctx.quadraticCurveTo(128, mouthY + 1.2, 119.5, mouthY + 0.6);
  ctx.fill();

  // Soft mouth crease
  ctx.strokeStyle = lipShade;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(117.5, mouthY + 0.3);
  ctx.quadraticCurveTo(128, mouthY + 1.4, 138.5, mouthY + 0.3);
  ctx.stroke();

  // Chin cleft / soft under-lip AO
  const chinAo = ctx.createRadialGradient(128, mouthY + 6.5, 1, 128, mouthY + 6.5, 7);
  chinAo.addColorStop(0, rgbStr(skin, -30, -34, -32, 0.38));
  chinAo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = chinAo;
  ctx.beginPath();
  ctx.arc(128, mouthY + 6.5, 7, 0, Math.PI * 2);
  ctx.fill();

  // Subtle PS2 256x256 pixel warmth / dithering feel + cheekbone & brow specular
  const browHighlight = ctx.createLinearGradient(96, 98, 160, 112);
  browHighlight.addColorStop(0, 'rgba(255,244,230,0)');
  browHighlight.addColorStop(0.5, rgbStr(skin, 18, 14, 12, 0.28));
  browHighlight.addColorStop(1, 'rgba(255,244,230,0)');
  ctx.fillStyle = browHighlight;
  ctx.fillRect(96, 98, 64, 14);

  [-1, 1].forEach((side) => {
    const hcx = 128 + side * 23;
    const hcy = 132;
    const malar = ctx.createRadialGradient(hcx, hcy, 1, hcx, hcy, 13);
    malar.addColorStop(0, rgbStr(skin, 20, 16, 14, 0.24));
    malar.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = malar;
    ctx.beginPath();
    ctx.arc(hcx, hcy, 13, 0, Math.PI * 2);
    ctx.fill();
  });

  for (let i = 0; i < 280; i++) {
    const px = 72 + Math.random() * 112;
    const py = 72 + Math.random() * 124;
    const d = Math.random() > 0.5 ? 5 : -5;
    ctx.fillStyle = rgbStr(skin, d, d, d, 0.14);
    ctx.fillRect(px, py, 2, 2);
  }

  const faceMap = new THREE.CanvasTexture(canvas);
  faceMap.colorSpace = THREE.SRGBColorSpace;
  faceMap.needsUpdate = true;

  // 2. Eyelid Blink Patch Texture (matches exact skin & upper lash line)
  const lidCanvas = document.createElement('canvas');
  lidCanvas.width = 64;
  lidCanvas.height = 64;
  const lctx = lidCanvas.getContext('2d')!;
  lctx.fillStyle = rgbStr(skin, -12, -14, -14);
  lctx.fillRect(0, 0, 64, 64);
  lctx.strokeStyle = '#1b1416';
  lctx.lineWidth = 6;
  lctx.beginPath();
  lctx.moveTo(4, 52);
  lctx.quadraticCurveTo(32, 60, 60, 52);
  lctx.stroke();
  const eyelidMap = new THREE.CanvasTexture(lidCanvas);
  eyelidMap.colorSpace = THREE.SRGBColorSpace;
  eyelidMap.needsUpdate = true;

  // 3. Three PS2 Animated Mouth Overlay Cards (closed, mid, open)
  const buildMouthCard = (openAmt: 0 | 1 | 2): THREE.CanvasTexture => {
    const mc = document.createElement('canvas');
    mc.width = 64;
    mc.height = 48;
    const mctx = mc.getContext('2d')!;
    mctx.clearRect(0, 0, 64, 48);

    if (openAmt === 0) {
      // Transparent when resting so painted face lip renders seamlessly
      const tex = new THREE.CanvasTexture(mc);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    }

    const halfH = openAmt === 1 ? 5.5 : 10.5;
    const halfW = openAmt === 1 ? 15 : 17;

    // Soft skin collar around card edge for seamless blend
    const halo = mctx.createRadialGradient(32, 24, 6, 32, 24, 26);
    halo.addColorStop(0, rgbStr(skin, -14, -18, -18, 0.92));
    halo.addColorStop(0.75, rgbStr(skin, -14, -18, -18, 0.65));
    halo.addColorStop(1, rgbStr(skin, -14, -18, -18, 0));
    mctx.fillStyle = halo;
    mctx.fillRect(0, 0, 64, 48);

    // Lip border
    mctx.fillStyle = lipColor;
    mctx.beginPath();
    mctx.ellipse(32, 24, halfW + 2.5, halfH + 3.2, 0, 0, Math.PI * 2);
    mctx.fill();

    // Mouth interior
    mctx.save();
    mctx.beginPath();
    mctx.ellipse(32, 24, halfW, halfH, 0, 0, Math.PI * 2);
    mctx.fillStyle = '#240f12';
    mctx.fill();
    mctx.clip();

    // Subtle upper teeth hint (natural, NOT scary)
    mctx.fillStyle = '#ddd7ce';
    mctx.fillRect(32 - halfW * 0.7, 24 - halfH, halfW * 1.4, openAmt === 1 ? 2.6 : 3.8);
    mctx.restore();

    const tex = new THREE.CanvasTexture(mc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    faceMap,
    eyelidMap,
    mouthTextures: [buildMouthCard(0), buildMouthCard(1), buildMouthCard(2)]
  };
}

/**
 * Brushed PS2-era hair strand texture with anisotropic crown sheen.
 */
export function createPs2HairTexture(hairHex: number): THREE.CanvasTexture {
  const col = new THREE.Color(hairHex);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = rgbStr(col);
  ctx.fillRect(0, 0, 128, 128);

  for (let x = 0; x < 128; x += 3) {
    const delta = ((x * 17) % 24) - 12;
    ctx.fillStyle = rgbStr(col, delta, delta, delta, 0.55);
    ctx.fillRect(x, 0, 2, 128);
  }

  // Soft PS2 specular sheen band near top crown
  const sheen = ctx.createLinearGradient(0, 18, 0, 52);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, rgbStr(col, 42, 42, 46, 0.34));
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 18, 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Hand-painted 256x256 PS2-era coat/robe texture with woven wool grain & vertical folds.
 */
export function createPs2OutfitTexture(coatHex: number, isJudge = false): THREE.CanvasTexture {
  const col = new THREE.Color(coatHex);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = rgbStr(col);
  ctx.fillRect(0, 0, 256, 256);

  // Tailored vertical cloth shading folds
  const folds = isJudge ? [36, 78, 128, 178, 220] : [52, 128, 204];
  folds.forEach((fx) => {
    const g = ctx.createRadialGradient(fx, 140, 4, fx, 140, 34);
    g.addColorStop(0, rgbStr(col, -20, -20, -20, 0.42));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(fx - 34, 40, 68, 210);
  });

  // Top shoulder illumination gradient -> bottom hem shadow
  const drape = ctx.createLinearGradient(0, 0, 0, 256);
  drape.addColorStop(0, rgbStr(col, 14, 14, 16, 0.25));
  drape.addColorStop(0.6, 'rgba(0,0,0,0)');
  drape.addColorStop(1, rgbStr(col, -24, -24, -24, 0.45));
  ctx.fillStyle = drape;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle wool fabric cross-weave & late-2000s tailored seam lines
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, y, 256, 2);
  }

  if (!isJudge) {
    ctx.strokeStyle = rgbStr(col, -28, -28, -28, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 18);
    ctx.lineTo(64, 244);
    ctx.moveTo(192, 18);
    ctx.lineTo(192, 244);
    ctx.stroke();

    // Subtle specular seam highlight
    ctx.strokeStyle = rgbStr(col, 26, 26, 30, 0.25);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(66, 20);
    ctx.lineTo(66, 242);
    ctx.moveTo(194, 20);
    ctx.lineTo(194, 242);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createClueGlyphTexture(
  title: string,
  codeFragment: string,
  uvMode: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = uvMode ? '#140e29' : '#1b202a';
  ctx.fillRect(0, 0, 256, 192);

  ctx.strokeStyle = uvMode ? '#a855f7' : '#d4a359';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 240, 176);

  ctx.fillStyle = uvMode ? '#c4b5fd' : '#e2e8f0';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title.slice(0, 22).toUpperCase(), 128, 42);

  ctx.strokeStyle = uvMode ? 'rgba(168,85,247,0.4)' : 'rgba(212,163,89,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, 58);
  ctx.lineTo(230, 58);
  ctx.stroke();

  if (uvMode) {
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('UV CIPHER FRAGMENT', 128, 88);
    ctx.fillStyle = '#f472b6';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(codeFragment, 128, 138);
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px monospace';
    ctx.fillText('CLUE TERMINAL [E]', 128, 102);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('USE UV [V] FOR CIPHER', 128, 136);
  }

  return applyTextureQuality(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

export function createMetalPlateTexture(
  label: string,
  sublabel: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#151923';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 116);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, 128, 52);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 14px monospace';
  ctx.fillText(sublabel, 128, 88);

  return applyTextureQuality(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}
