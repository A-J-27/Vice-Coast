import * as THREE from 'three';

export interface ProceduralTexturePack {
  asphaltNSMap: THREE.CanvasTexture;
  asphaltEWMap: THREE.CanvasTexture;
  asphaltNSBump: THREE.CanvasTexture;
  asphaltEWBump: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  artDecoFacadeMap: THREE.CanvasTexture;
  towerFacadeMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  // 1. Sun-baked Asphalt Road Texture + Subtle Aggregate Bump (properly tiled so zero stretching!)
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 256;
  asphaltCanvas.height = 256;
  const actx = asphaltCanvas.getContext('2d')!;
  actx.fillStyle = '#252933';
  actx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6500; i++) {
    const x = (i * 73 + Math.floor(i / 64) * 17) % 256;
    const y = (i * 137 + Math.floor(i / 256) * 29) % 256;
    const v = 30 + ((i * 19) % 28);
    actx.fillStyle = `rgb(${v + 2}, ${v + 4}, ${v + 9})`;
    actx.fillRect(x, y, 2, 2);
  }
  // Subtle road lane wear tracks
  actx.fillStyle = 'rgba(12, 14, 20, 0.24)';
  actx.fillRect(42, 0, 44, 256);
  actx.fillRect(170, 0, 44, 256);

  const asphaltNSMap = configureTexture(new THREE.CanvasTexture(asphaltCanvas), maxAnisotropy, true, 1, 18);
  const asphaltEWMap = configureTexture(new THREE.CanvasTexture(asphaltCanvas), maxAnisotropy, true, 16, 1);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = (i * 97) % 256;
    const y = (i * 53) % 256;
    const lum = 88 + ((i * 31) % 88);
    bctx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bctx.fillRect(x, y, 2, 2);
  }
  const asphaltNSBump = configureTexture(new THREE.CanvasTexture(bumpCanvas), maxAnisotropy, false, 1, 18);
  const asphaltEWBump = configureTexture(new THREE.CanvasTexture(bumpCanvas), maxAnisotropy, false, 16, 1);

  // 2. Warm Golden Vice Beach Sand (calibrated luminance so sunlight never washes it out)
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 256;
  sandCanvas.height = 256;
  const sctx = sandCanvas.getContext('2d')!;
  sctx.fillStyle = '#d9b583';
  sctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    sctx.fillStyle = y % 16 === 0 ? 'rgba(196, 155, 106, 0.36)' : 'rgba(235, 206, 165, 0.24)';
    sctx.fillRect(0, y, 256, 4);
  }
  for (let i = 0; i < 2800; i++) {
    const x = (i * 89) % 256;
    const y = (i * 151) % 256;
    sctx.fillStyle = i % 2 === 0 ? 'rgba(245,224,190,0.34)' : 'rgba(170,132,88,0.34)';
    sctx.fillRect(x, y, 2, 2);
  }
  const sandMap = configureTexture(new THREE.CanvasTexture(sandCanvas), maxAnisotropy, true, 12, 22);

  // 3. Sunlit Limestone Sidewalk & Plaza Pavers
  const walkCanvas = document.createElement('canvas');
  walkCanvas.width = 256;
  walkCanvas.height = 256;
  const wctx = walkCanvas.getContext('2d')!;
  wctx.fillStyle = '#bfb8ac';
  wctx.fillRect(0, 0, 256, 256);
  wctx.strokeStyle = 'rgba(92, 86, 78, 0.42)';
  wctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    wctx.beginPath();
    wctx.moveTo(i, 0);
    wctx.lineTo(i, 256);
    wctx.stroke();
    wctx.beginPath();
    wctx.moveTo(0, i);
    wctx.lineTo(256, i);
    wctx.stroke();
  }
  for (let i = 0; i < 1400; i++) {
    const x = (i * 61) % 256;
    const y = (i * 107) % 256;
    wctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(96,92,84,0.15)';
    wctx.fillRect(x, y, 3, 3);
  }
  const sidewalkMap = configureTexture(new THREE.CanvasTexture(walkCanvas), maxAnisotropy, true, 26, 26);

  // 4. Art Deco Hotel Facade (warm sunlit window bands + coral/gold reflection tint)
  const decoCanvas = document.createElement('canvas');
  decoCanvas.width = 256;
  decoCanvas.height = 256;
  const dctx = decoCanvas.getContext('2d')!;
  dctx.fillStyle = '#ffffff';
  dctx.fillRect(0, 0, 256, 256);

  // Horizontal Art Deco architectural bands
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    dctx.fillStyle = 'rgba(240, 232, 224, 0.9)';
    dctx.fillRect(0, y, 256, 10);
    for (let col = 0; col < 4; col++) {
      const x = col * 64 + 10;
      const lit = (row * 7 + col * 3) % 5 === 0;
      const grad = dctx.createLinearGradient(x, y + 16, x, y + 54);
      if (lit) {
        grad.addColorStop(0, '#ffd89b');
        grad.addColorStop(1, '#f4a261');
      } else {
        grad.addColorStop(0, '#3a4f6b');
        grad.addColorStop(1, '#6883a3');
      }
      dctx.fillStyle = grad;
      dctx.fillRect(x, y + 16, 44, 38);
      // Window mullion frame
      dctx.strokeStyle = '#efe8df';
      dctx.lineWidth = 3;
      dctx.strokeRect(x, y + 16, 44, 38);
      // Warm sunset glint diagonal
      dctx.fillStyle = 'rgba(255, 226, 185, 0.25)';
      dctx.fillRect(x + 4, y + 20, 14, 14);
    }
  }
  const artDecoFacadeMap = configureTexture(new THREE.CanvasTexture(decoCanvas), maxAnisotropy, true, 2, 3);

  // 5. Sleek Downtown Glass Skyscraper Curtain Wall
  const towerCanvas = document.createElement('canvas');
  towerCanvas.width = 256;
  towerCanvas.height = 256;
  const tctx = towerCanvas.getContext('2d')!;
  tctx.fillStyle = '#243447';
  tctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    for (let col = 0; col < 6; col++) {
      const x = col * 42 + 4;
      const warm = (row * 5 + col * 11) % 7 === 0;
      const g = tctx.createLinearGradient(x, y + 4, x, y + 28);
      if (warm) {
        g.addColorStop(0, '#ffe3b3');
        g.addColorStop(1, '#f59e0b');
      } else {
        g.addColorStop(0, '#4f7396');
        g.addColorStop(0.5, '#7fa6c7');
        g.addColorStop(1, '#e8a88a');
      }
      tctx.fillStyle = g;
      tctx.fillRect(x, y + 4, 34, 22);
    }
    tctx.fillStyle = '#1b2636';
    tctx.fillRect(0, y, 256, 4);
  }
  const towerFacadeMap = configureTexture(new THREE.CanvasTexture(towerCanvas), maxAnisotropy, true, 2, 5);

  // 6. Soft Radial Contact Shadow Disc (for grounded vehicles & characters)
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shctx = shadowCanvas.getContext('2d')!;
  const rad = shctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  rad.addColorStop(0, 'rgba(6, 10, 18, 0.72)');
  rad.addColorStop(0.65, 'rgba(6, 10, 18, 0.36)');
  rad.addColorStop(1, 'rgba(6, 10, 18, 0.0)');
  shctx.fillStyle = rad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.needsUpdate = true;

  return {
    asphaltNSMap,
    asphaltEWMap,
    asphaltNSBump,
    asphaltEWBump,
    sandMap,
    sidewalkMap,
    artDecoFacadeMap,
    towerFacadeMap,
    contactShadowMap,
    dispose: () => {
      asphaltNSMap.dispose();
      asphaltEWMap.dispose();
      asphaltNSBump.dispose();
      asphaltEWBump.dispose();
      sandMap.dispose();
      sidewalkMap.dispose();
      artDecoFacadeMap.dispose();
      towerFacadeMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
