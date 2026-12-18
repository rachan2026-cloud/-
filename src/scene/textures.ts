import * as THREE from 'three';

function finalizeColorTexture(canvas: HTMLCanvasElement, maxAnisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp procedural Thai school sign texture for the entrance wall */
export function createSchoolSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Rich emerald-green background with warm gold border
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#14532d');
  grad.addColorStop(0.5, '#166534');
  grad.addColorStop(1, '#14532d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Decorative gold frame
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 968, 200);

  // Emblem medallion on left
  ctx.save();
  ctx.translate(115, 128);
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fillStyle = '#fef3c7';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();

  // Inner emblem star/lotus motif
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 36 : 16;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.restore();

  // Thai School Name
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 62px "Prompt", "Sarabun", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.fillText('โรงเรียนห้วยสักวิทยาคม', 565, 106);

  // English subtitle
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fde68a';
  ctx.font = '600 28px "Prompt", sans-serif';
  ctx.fillText('HUAI SAK WITTAYAKHOM SCHOOL · CHIANG RAI', 565, 174);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

/** Small colorful sign plaque texture for restrooms or gates */
export function createPlaqueTexture(
  text: string,
  bgColor: string,
  textColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = textColor;
  ctx.font = '700 54px "Prompt", "Sarabun", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 82);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

/** Thai national flag texture (5 horizontal bands: Red 1, White 1, Blue 2, White 1, Red 1) */
export function createThaiFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;

  const unit = 240 / 6;
  ctx.fillStyle = '#a51931';
  ctx.fillRect(0, 0, 360, unit);
  ctx.fillStyle = '#f4f5f8';
  ctx.fillRect(0, unit, 360, unit);
  ctx.fillStyle = '#2d2a4a';
  ctx.fillRect(0, unit * 2, 360, unit * 2);
  ctx.fillStyle = '#f4f5f8';
  ctx.fillRect(0, unit * 4, 360, unit);
  ctx.fillStyle = '#a51931';
  ctx.fillRect(0, unit * 5, 360, unit);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

/** Football pitch with mowing stripes and white field lines */
export function createFootballPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Lush mowed grass stripes
  const stripeCount = 12;
  const stripeW = canvas.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#4ea843' : '#45993b';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
  }

  // Crisp white lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 6;
  const pad = 28;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;

  ctx.strokeRect(pad, pad, w, h);

  // Center line & circle
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, pad);
  ctx.lineTo(canvas.width / 2, canvas.height - pad);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 68, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 7, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right penalty boxes
  const penW = 140;
  const penH = 260;
  const goalW = 52;
  const goalH = 124;

  // Left
  ctx.strokeRect(pad, (canvas.height - penH) / 2, penW, penH);
  ctx.strokeRect(pad, (canvas.height - goalH) / 2, goalW, goalH);
  ctx.beginPath();
  ctx.arc(pad + 100, canvas.height / 2, 54, -0.7, 0.7);
  ctx.stroke();

  // Right
  ctx.strokeRect(canvas.width - pad - penW, (canvas.height - penH) / 2, penW, penH);
  ctx.strokeRect(canvas.width - pad - goalW, (canvas.height - goalH) / 2, goalW, goalH);
  ctx.beginPath();
  ctx.arc(canvas.width - pad - 100, canvas.height / 2, 54, Math.PI - 0.7, Math.PI + 0.7);
  ctx.stroke();

  return finalizeColorTexture(canvas, maxAnisotropy);
}

/** Basketball court texture */
export function createBasketballCourtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b5e3c';
  ctx.fillRect(0, 0, 512, 768);

  // Inner court
  ctx.fillStyle = '#1f6f47';
  ctx.fillRect(26, 26, 460, 716);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, 460, 716);

  // Half court line & circle
  ctx.beginPath();
  ctx.moveTo(26, 384);
  ctx.lineTo(486, 384);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 384, 58, 0, Math.PI * 2);
  ctx.stroke();

  // Top & Bottom 3-pt arcs & keys
  const drawEnd = (isTop: boolean) => {
    const yEdge = isTop ? 26 : 742;
    const dir = isTop ? 1 : -1;
    // Key box
    ctx.fillStyle = '#15803d';
    ctx.fillRect(192, isTop ? 26 : 742 - 140, 128, 140);
    ctx.strokeRect(192, isTop ? 26 : 742 - 140, 128, 140);

    // Free-throw circle
    ctx.beginPath();
    ctx.arc(256, yEdge + dir * 140, 48, 0, Math.PI * 2);
    ctx.stroke();

    // 3pt arc
    ctx.beginPath();
    ctx.arc(256, yEdge + dir * 48, 165, isTop ? 0.15 : Math.PI + 0.15, isTop ? Math.PI - 0.15 : Math.PI * 2 - 0.15);
    ctx.stroke();
  };

  drawEnd(true);
  drawEnd(false);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

/** Generic sports court texture (Futsal, Sepak Takraw, Volleyball) */
export function createCourtTexture(
  type: 'futsal' | 'takraw-teal' | 'takraw-blue' | 'volleyball',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (type === 'futsal') {
    ctx.fillStyle = '#7c2d23';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#8f3429';
    ctx.fillRect(28, 28, 456, 456);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 456, 456);
    ctx.beginPath();
    ctx.moveTo(28, 256);
    ctx.lineTo(484, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 256, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 28, 92, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 484, 92, Math.PI, Math.PI * 2);
    ctx.stroke();
  } else if (type === 'takraw-teal' || type === 'takraw-blue') {
    const outer = type === 'takraw-teal' ? '#0f766e' : '#1d4ed8';
    const inner = type === 'takraw-teal' ? '#14b8a6' : '#2563eb';
    ctx.fillStyle = outer;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = inner;
    ctx.fillRect(36, 36, 440, 440);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, 440, 440);
    ctx.beginPath();
    ctx.moveTo(36, 256);
    ctx.lineTo(476, 256);
    ctx.stroke();
    // Service circles
    ctx.beginPath();
    ctx.arc(256, 146, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 366, 28, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Dual Volleyball Courts (orange apron + sky blue inner court)
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 512, 512);
    const drawCourt = (x0: number, w: number) => {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x0, 40, w, 432);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.strokeRect(x0, 40, w, 432);
      // Center line & attack lines
      ctx.beginPath();
      ctx.moveTo(x0, 256);
      ctx.lineTo(x0 + w, 256);
      ctx.moveTo(x0, 184);
      ctx.lineTo(x0 + w, 184);
      ctx.moveTo(x0, 328);
      ctx.lineTo(x0 + w, 328);
      ctx.stroke();
    };
    drawCourt(36, 200);
    drawCourt(276, 200);
  }

  return finalizeColorTexture(canvas, maxAnisotropy);
}

/** Radial warm light pool decal for street lamps & building accents at night */
export function createLightPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 232, 145, 0.92)');
  grad.addColorStop(0.35, 'rgba(255, 204, 85, 0.45)');
  grad.addColorStop(0.7, 'rgba(250, 175, 45, 0.14)');
  grad.addColorStop(1, 'rgba(250, 175, 45, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft asphalt highway texture with crisp dashed white road markings */
export function createHighwayTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Edge solid white lines
  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.fillRect(0, 16, 512, 5);
  ctx.fillRect(0, 235, 512, 5);

  // Center dashed white markings
  ctx.fillStyle = '#f8fafc';
  for (let x = 24; x < 512; x += 128) {
    ctx.fillRect(x, 124, 68, 8);
  }

  const tex = finalizeColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(14, 1);
  return tex;
}

/** Standard circular No Parking traffic sign (เครื่องหมายห้ามจอด) */
export function createNoParkingSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);

  // White outer ring
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Vivid red outer border ring
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();

  // Blue inner disc (Thai / international No Parking standard)
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.fillStyle = '#1d4ed8';
  ctx.fill();

  // Bold red diagonal prohibition bar
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-100, -14, 200, 28);
  ctx.restore();

  return finalizeColorTexture(canvas, maxAnisotropy);
}

/** High-visibility Thai road strip banner texture (e.g. ห้ามจอดตลอดแนว / ที่จอดรถผู้อำนวยการ) */
export function createRoadStripTextTexture(
  text: string,
  bgColor: string,
  textColor: string,
  borderColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 1024, 192);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 1008, 176);

  ctx.fillStyle = textColor;
  ctx.font = '800 84px "Prompt", "Sarabun", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, 98);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

/** Upright parking sign board with prominent P icon and Thai zone label */
export function createParkingSignBoardTexture(
  label: string,
  bgColor: string,
  textColor: string,
  badgeBg: string,
  badgeColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;

  // Background & crisp white border
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 640, 240);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 620, 220);

  // Left circular P badge
  ctx.beginPath();
  ctx.arc(98, 120, 62, 0, Math.PI * 2);
  ctx.fillStyle = badgeBg;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  ctx.fillStyle = badgeColor;
  ctx.font = '800 78px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', 98, 124);

  // Thai text label on the right
  ctx.fillStyle = textColor;
  ctx.font = '700 44px "Prompt", "Sarabun", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ที่จอดรถ', 392, 86);
  ctx.font = '800 50px "Prompt", "Sarabun", sans-serif';
  ctx.fillText(label, 392, 154);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

