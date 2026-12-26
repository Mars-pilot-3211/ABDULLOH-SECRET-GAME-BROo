import * as THREE from 'three';

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createAsphaltTexture(horizontal = false) {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');

  // Base dark asphalt
  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle grain
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 32 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Edge solid white lines
  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  if (horizontal) {
    ctx.fillRect(0, 10, 256, 4);
    ctx.fillRect(0, 242, 256, 4);
    // Double yellow center line
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 122, 256, 4);
    ctx.fillRect(0, 130, 256, 4);
    // Subtle lane dashes
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let x = 0; x < 256; x += 64) {
      ctx.fillRect(x + 8, 66, 24, 2);
      ctx.fillRect(x + 8, 188, 24, 2);
    }
  } else {
    ctx.fillRect(10, 0, 4, 256);
    ctx.fillRect(242, 0, 4, 256);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(122, 0, 4, 256);
    ctx.fillRect(130, 0, 4, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let y = 0; y < 256; y += 64) {
      ctx.fillRect(66, y + 8, 2, 24);
      ctx.fillRect(188, y + 8, 2, 24);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createIntersectionTexture() {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 34 + Math.floor(Math.random() * 22);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Zebra crosswalks on all four sides
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  for (let i = 28; i < 228; i += 24) {
    ctx.fillRect(i, 6, 13, 24);      // top
    ctx.fillRect(i, 226, 13, 24);    // bottom
    ctx.fillRect(6, i, 24, 13);      // left
    ctx.fillRect(226, i, 24, 13);    // right
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSidewalkTexture() {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9aa3af';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle tile grid
  ctx.strokeStyle = 'rgba(60, 68, 80, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 138 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.45)`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture() {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3f7c46';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 100 + Math.floor(Math.random() * 58);
    const r = 45 + Math.floor(Math.random() * 32);
    const b = 45 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, y, 2, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingFacadeTextures(palette, cols = 6, rows = 10) {
  const w = 256;
  const h = 512;
  const colorCanvas = createCanvas(w, h);
  const emissiveCanvas = createCanvas(w, h);
  const ctx = colorCanvas.getContext('2d');
  const ectx = emissiveCanvas.getContext('2d');

  // Wall base
  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, w, h);

  // Emissive base black
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // Horizontal subtle facade bands
  const cellW = w / cols;
  const cellH = h / rows;

  ctx.fillStyle = palette.accent;
  for (let r = 0; r < rows; r++) {
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, r * cellH, w, 4);
  }
  ctx.globalAlpha = 1;

  // Windows
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const padX = cellW * 0.2;
      const padY = cellH * 0.22;
      const wx = c * cellW + padX;
      const wy = r * cellH + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 2;

      // Ground floor lobby looks taller/brighter
      const isGround = r === rows - 1;
      const litChance = isGround ? 0.85 : 0.42;
      const lit = Math.random() < litChance;

      // Window reflection gradient in daytime
      const grad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      grad.addColorStop(0, '#1e3a5f');
      grad.addColorStop(0.5, '#3b6a9a');
      grad.addColorStop(1, '#111827');
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy, ww, wh);

      // Subtle frame
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, wy, ww, wh);

      // Night emissive glow
      if (lit) {
        const warmth = Math.random();
        const glowColor = warmth > 0.45 ? palette.window : '#fef9c3';
        ectx.fillStyle = glowColor;
        ectx.globalAlpha = 0.65 + Math.random() * 0.35;
        ectx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
        ectx.globalAlpha = 1;
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}
