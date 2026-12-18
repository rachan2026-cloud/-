import * as THREE from 'three';
import {
  createBasketballCourtTexture,
  createCourtTexture,
  createFootballPitchTexture,
  createHighwayTexture,
  createLightPoolTexture,
  createNoParkingSignTexture,
  createParkingSignBoardTexture,
  createPlaqueTexture,
  createRoadStripTextTexture,
  createSchoolSignTexture,
  createThaiFlagTexture,
} from './textures';

export interface AnimatedCar {
  group: THREE.Group;
  speed: number;
  dir: 1 | -1;
  laneZ: number;
  limitX: number;
}

export interface CampusDynamicHandles {
  windowMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterial: THREE.MeshStandardMaterial;
  headlightMaterial: THREE.MeshStandardMaterial;
  taillightMaterial: THREE.MeshStandardMaterial;
  signLightMaterial: THREE.MeshStandardMaterial;
  lightPoolMeshes: THREE.Mesh[];
  nightPointLights: THREE.PointLight[];
  flagMesh: THREE.Mesh;
  flagBasePositions: Float32Array;
  cars: AnimatedCar[];
  waterMeshes: THREE.Mesh[];
  interactiveProxies: THREE.Object3D[];
}

function setShadowRecursive(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/** Creates an extruded triangular gabled roof centered on X/Z, resting at y=0 */
function createGabledRoof(
  width: number,
  depth: number,
  ridgeHeight: number,
  material: THREE.Material,
  ridgeColor = 0xfef3c7
): THREE.Group {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  const hw = width / 2;
  shape.moveTo(-hw, 0);
  shape.lineTo(0, ridgeHeight);
  shape.lineTo(hw, 0);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  extrude.translate(0, 0, -depth / 2);
  const roofMesh = new THREE.Mesh(extrude, material);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Decorative roof ridge cap
  const ridgeGeo = new THREE.BoxGeometry(0.28, 0.24, depth + 0.35);
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: ridgeColor,
    roughness: 0.45,
    metalness: 0.08,
  });
  const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridge.position.y = ridgeHeight + 0.04;
  group.add(ridge);

  // Overhanging fascia eaves along both long edges
  const eaveGeo = new THREE.BoxGeometry(0.18, 0.22, depth + 0.2);
  const eaveMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const leftEave = new THREE.Mesh(eaveGeo, eaveMat);
  leftEave.position.set(-hw + 0.02, 0.04, 0);
  const rightEave = new THREE.Mesh(eaveGeo, eaveMat);
  rightEave.position.set(hw - 0.02, 0.04, 0);
  group.add(leftEave, rightEave);

  return group;
}

/** Multi-part 3-story Thai school building */
function createSchoolBuilding(opts: {
  width: number;
  depth: number;
  floors: number;
  wallColor: number;
  bandColor: number;
  roofColor: number;
  windowMat: THREE.MeshStandardMaterial;
  isMainHero?: boolean;
  plaqueText?: string;
  plaqueBg?: string;
  maxAnisotropy?: number;
}): THREE.Group {
  const {
    width,
    depth,
    floors,
    wallColor,
    bandColor,
    roofColor,
    windowMat,
    isMainHero,
    plaqueText,
    plaqueBg,
    maxAnisotropy = 4,
  } = opts;
  const group = new THREE.Group();
  const floorH = isMainHero ? 2.55 : 2.35;
  const bodyH = floors * floorH;

  // 1. Foundation concrete plinth
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.9, 0.45, depth + 0.9), plinthMat);
  plinth.position.y = 0.225;
  group.add(plinth);

  // 2. Main structural body
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.72 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, bodyH, depth), wallMat);
  body.position.y = 0.45 + bodyH / 2;
  group.add(body);

  // 3. Lower decorative accent band
  const bandMat = new THREE.MeshStandardMaterial({ color: bandColor, roughness: 0.68 });
  const baseBand = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 1.05, depth + 0.08), bandMat);
  baseBand.position.y = 0.45 + 0.525;
  group.add(baseBand);

  // 4. Floor corridor ledges, white railings, and exterior columns
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.1 });

  for (let f = 1; f < floors; f++) {
    const y = 0.45 + f * floorH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(width + 0.75, 0.22, depth + 0.4), trimMat);
    slab.position.y = y;
    group.add(slab);

    // Side railings along East & West balconies
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, depth + 0.2), railMat);
    railL.position.set(-(width / 2 + 0.3), y + 0.42, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, depth + 0.2), railMat);
    railR.position.set(width / 2 + 0.3, y + 0.42, 0);
    group.add(railL, railR);
  }

  // Rhythmic structural pillars along both long sides
  const pillarCount = Math.max(4, Math.floor(depth / 3.2));
  const pillarGeo = new THREE.BoxGeometry(0.24, bodyH, 0.24);
  for (let i = 0; i <= pillarCount; i++) {
    const z = -depth / 2 + (i / pillarCount) * depth;
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, trimMat);
      pillar.position.set(side * (width / 2 + 0.3), 0.45 + bodyH / 2, z);
      group.add(pillar);
    }
  }

  // 5. Classroom windows along East & West facades + South/North gable faces
  const winCountZ = Math.max(5, Math.floor(depth / 2.2));
  const winGeoSide = new THREE.BoxGeometry(0.12, 1.05, 1.28);
  const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const frameGeoSide = new THREE.BoxGeometry(0.08, 1.18, 1.42);

  for (let f = 0; f < floors; f++) {
    const wy = 0.45 + f * floorH + floorH * 0.54;
    for (let i = 0; i < winCountZ; i++) {
      const wz = -depth / 2 + 1.3 + (i / Math.max(1, winCountZ - 1)) * (depth - 2.6);
      for (const side of [-1, 1]) {
        const frame = new THREE.Mesh(frameGeoSide, winFrameMat);
        frame.position.set(side * (width / 2 + 0.02), wy, wz);
        const pane = new THREE.Mesh(winGeoSide, windowMat);
        pane.position.set(side * (width / 2 + 0.04), wy, wz);
        group.add(frame, pane);
      }
    }

    // Front (+Z) and Back (-Z) end windows
    const endWinGeo = new THREE.BoxGeometry(1.15, 0.95, 0.12);
    for (const endZ of [-1, 1]) {
      for (const offsetX of [-width * 0.24, width * 0.24]) {
        const endPane = new THREE.Mesh(endWinGeo, windowMat);
        endPane.position.set(offsetX, wy, endZ * (depth / 2 + 0.04));
        group.add(endPane);
      }
    }
  }

  // 6. Front South entrance portico canopy & steps
  const porchRoof = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.58, 0.24, 1.45),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.55 })
  );
  porchRoof.position.set(0, 0.45 + floorH - 0.1, depth / 2 + 0.72);
  group.add(porchRoof);

  for (const sx of [-width * 0.24, width * 0.24]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, floorH - 0.15, 8), trimMat);
    col.position.set(sx, 0.45 + (floorH - 0.15) / 2, depth / 2 + 1.25);
    group.add(col);
  }

  // Front building name plaque on the entrance porch canopy
  if (plaqueText) {
    const plaqueTex = createPlaqueTexture(plaqueText, plaqueBg ?? '#15803d', '#ffffff', maxAnisotropy);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.56, 0.92),
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 })
    );
    plaque.position.set(0, 0.45 + floorH + 0.46, depth / 2 + 1.46);
    group.add(plaque);
  }

  // 7. Gabled pitched roof
  const roofMat = new THREE.MeshStandardMaterial({
    color: roofColor,
    roughness: 0.52,
    metalness: 0.06,
    flatShading: true,
  });
  const roof = createGabledRoof(
    width + 1.45,
    depth + 1.3,
    isMainHero ? 2.55 : 2.1,
    roofMat,
    isMainHero ? 0xfde047 : 0xfef3c7
  );
  roof.position.y = 0.45 + bodyH;
  group.add(roof);

  // Decorative gable front pediment badge on the Hero 3-story green-roof building
  if (isMainHero) {
    const crest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.35 })
    );
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 0.45 + bodyH + 1.15, depth / 2 + 0.68);
    group.add(crest);
  }

  setShadowRecursive(group, true, true);
  return group;
}

/** Wide low-poly Auditorium (หอประชุม เทเบิลเทนนิส) */
function createAuditorium(windowMat: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  const w = 11.2;
  const d = 7.4;
  const h = 4.6;

  // Stepped concrete foundation
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.55, d + 1.4), baseMat);
  base.position.y = 0.275;
  group.add(base);

  // Main hall walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = 0.55 + h / 2;
  group.add(body);

  // Accent terracotta/slate band
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 });
  const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.9, d + 0.12), accentMat);
  band.position.y = 0.55 + 0.45;
  group.add(band);

  // Front portico pillars (+Z)
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  for (let i = -2; i <= 2; i++) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, h, 0.36), pillarMat);
    col.position.set(i * 2.1, 0.55 + h / 2, d / 2 + 0.45);
    group.add(col);
  }

  // Wide illuminated glass bay windows on front & back
  const winGeo = new THREE.BoxGeometry(1.5, 1.5, 0.14);
  for (let i = -2; i <= 2; i++) {
    const frontWin = new THREE.Mesh(winGeo, windowMat);
    frontWin.position.set(i * 2.0, 0.55 + 1.9, d / 2 + 0.05);
    const backWin = new THREE.Mesh(winGeo, windowMat);
    backWin.position.set(i * 2.0, 0.55 + 2.4, -(d / 2 + 0.05));
    group.add(frontWin, backWin);
  }

  // Side tall clerestory windows
  const sideWinGeo = new THREE.BoxGeometry(0.14, 1.25, 1.5);
  for (const sx of [-1, 1]) {
    for (const sz of [-1.8, 0, 1.8]) {
      const sw = new THREE.Mesh(sideWinGeo, windowMat);
      sw.position.set(sx * (w / 2 + 0.05), 0.55 + 2.8, sz);
      group.add(sw);
    }
  }

  // Pitched slate-grey roof oriented along X axis
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.48,
    metalness: 0.15,
    flatShading: true,
  });
  const roof = createGabledRoof(d + 1.8, w + 1.2, 2.05, roofMat, 0xe2e8f0);
  roof.rotation.y = Math.PI / 2;
  roof.position.y = 0.55 + h;
  group.add(roof);

  setShadowRecursive(group, true, true);
  return group;
}

/** Open-air School Canteen (โรงอาหารโรงเรียน) with visible tables, stalls, and night lights */
function createCanteen(
  windowMat: THREE.MeshStandardMaterial,
  lampBulbMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();
  const w = 9.4;
  const d = 13.0;
  const h = 4.0;

  // Tiled floor slab
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.45, d + 0.8), floorMat);
  floor.position.y = 0.225;
  group.add(floor);

  // Back food-stall wall on East side (+X)
  const stallWallMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.72 });
  const stallBlock = new THREE.Mesh(new THREE.BoxGeometry(2.2, h - 0.3, d - 1.2), stallWallMat);
  stallBlock.position.set(w / 2 - 1.3, 0.45 + (h - 0.3) / 2, 0);
  group.add(stallBlock);

  // Glowing serving counter windows facing West (-X)
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.05, d - 1.6), counterMat);
  counter.position.set(w / 2 - 2.45, 0.45 + 0.525, 0);
  group.add(counter);

  for (let i = -2; i <= 2; i++) {
    const stallGlow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.25, 1.75), windowMat);
    stallGlow.position.set(w / 2 - 2.42, 0.45 + 2.05, i * 2.2);
    group.add(stallGlow);
  }

  // Open-air perimeter steel columns
  const colMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.35 });
  for (const sx of [-w / 2 + 0.35, 0.2, w / 2 - 0.35]) {
    for (let iz = -2; iz <= 2; iz++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, h, 8), colMat);
      col.position.set(sx, 0.45 + h / 2, iz * 2.9);
      group.add(col);
    }
  }

  // Cute colorful dining tables & benches inside the open canteen
  const tableTopMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.55 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });

  for (let row = -2; row <= 2; row++) {
    for (const tx of [-2.8, -0.5]) {
      const tz = row * 2.35;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.85), tableTopMat);
      top.position.set(tx, 0.45 + 0.78, tz);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.45), legMat);
      leg.position.set(tx, 0.45 + 0.36, tz);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.28), benchMat);
      b1.position.set(tx, 0.45 + 0.46, tz - 0.65);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.28), benchMat);
      b2.position.set(tx, 0.45 + 0.46, tz + 0.65);
      group.add(top, leg, b1, b2);
    }
  }

  // Interior pendant lamp globes that illuminate at night
  for (const lx of [-2.2, 0.4]) {
    for (const lz of [-3.6, 0, 3.6]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lampBulbMat);
      bulb.position.set(lx, 0.45 + h - 0.4, lz);
      group.add(bulb);
    }
  }

  // Tiered modern roof (main wide hip/gabled roof + raised ventilation clerestory roof)
  const mainRoofMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.42,
    metalness: 0.22,
    flatShading: true,
  });
  const lowerRoof = createGabledRoof(w + 1.6, d + 1.4, 1.35, mainRoofMat, 0x94a3b8);
  lowerRoof.position.y = 0.45 + h;
  group.add(lowerRoof);

  const upperTrim = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.55, d - 2.4),
    new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.5 })
  );
  upperTrim.position.y = 0.45 + h + 1.25;
  group.add(upperTrim);

  const upperRoof = createGabledRoof(4.1, d - 1.6, 0.85, mainRoofMat, 0x38bdf8);
  upperRoof.position.y = 0.45 + h + 1.48;
  group.add(upperRoof);

  setShadowRecursive(group, true, true);
  return group;
}

/** Cute low-poly Restroom building (ห้องน้ำหญิง / ห้องน้ำชาย) */
function createRestroomBuilding(opts: {
  roofColor: number;
  accentColor: number;
  plaqueText: string;
  plaqueBg: string;
  windowMat: THREE.MeshStandardMaterial;
  maxAnisotropy: number;
}): THREE.Group {
  const { roofColor, accentColor, plaqueText, plaqueBg, windowMat, maxAnisotropy } = opts;
  const group = new THREE.Group();
  const w = 3.8;
  const d = 5.2;
  const h = 2.6;

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.5, 0.32, d + 0.5),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 })
  );
  base.position.y = 0.16;
  group.add(base);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 })
  );
  body.position.y = 0.32 + h / 2;
  group.add(body);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, 0.62, d + 0.08),
    new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.55 })
  );
  stripe.position.y = 0.32 + 0.35;
  group.add(stripe);

  // Small ventilation windows on sides
  for (const sx of [-1, 1]) {
    for (const sz of [-1.2, 0, 1.2]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.72), windowMat);
      win.position.set(sx * (w / 2 + 0.04), 0.32 + 1.85, sz);
      group.add(win);
    }
  }

  // Front sign plaque
  const plaqueTex = createPlaqueTexture(plaqueText, plaqueBg, '#ffffff', maxAnisotropy);
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.72),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.45 })
  );
  plaque.position.set(0, 0.32 + 2.05, d / 2 + 0.06);
  group.add(plaque);

  // Doorway recess
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.55, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
  );
  door.position.set(0, 0.32 + 0.775, d / 2 + 0.02);
  group.add(door);

  // Gabled roof
  const roofMat = new THREE.MeshStandardMaterial({
    color: roofColor,
    roughness: 0.5,
    flatShading: true,
  });
  const roof = createGabledRoof(w + 0.9, d + 0.9, 1.25, roofMat, 0xffffff);
  roof.position.y = 0.32 + h;
  group.add(roof);

  setShadowRecursive(group, true, true);
  return group;
}

/** Octagonal Thai red-roofed Pavilion (ศาลาไทย) */
function createOctagonalPavilion(lampBulbMat: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.75 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.55 });

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.48, 8), baseMat);
  floor.position.y = 0.24;
  group.add(floor);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.25, 6), baseMat);
    col.position.set(Math.cos(a) * 1.68, 0.48 + 1.125, Math.sin(a) * 1.68);
    group.add(col);
  }

  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.35, 8), roofMat);
  lowerRoof.position.y = 0.48 + 2.25 + 0.62;
  group.add(lowerRoof);

  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.95, 8), roofMat);
  upperRoof.position.y = 0.48 + 2.25 + 1.45;
  group.add(upperRoof);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 6), goldMat);
  spire.position.y = 0.48 + 2.25 + 2.2;
  group.add(spire);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), lampBulbMat);
  lamp.position.y = 0.48 + 2.15;
  group.add(lamp);

  setShadowRecursive(group, true, true);
  return group;
}

/** Modern 3-section asymmetric green-roofed Command Pavilion (ศาลากองอำนวยการ) matching reference photo */
function createCommandPavilion(lampBulbMat: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  const totalW = 8.4; // Scaled 24.00m (7.5m + 9.0m + 7.5m)
  const depth = 3.8;
  const baseH = 0.44;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb8a38a, roughness: 0.92, flatShading: true });
  const tileMat = new THREE.MeshStandardMaterial({ color: 0xd98a5b, roughness: 0.52 });
  const greenColMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.48 });
  const greenRoofMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42, metalness: 0.08 });
  const soffitMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const louverMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.65 });
  const bollardBodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 });

  // 1. Stone-masonry raised terrace plinth & warm terracotta tile deck
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(totalW, baseH, depth), stoneMat);
  plinth.position.y = baseH / 2;
  group.add(plinth);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(totalW - 0.16, 0.06, depth - 0.16), tileMat);
  deck.position.y = baseH + 0.03;
  group.add(deck);

  // 2. Signature 3-tier semi-circular curved front steps centered under the 9m bay (+Z)
  for (let s = 0; s < 3; s++) {
    const r = 1.62 - s * 0.22;
    const stepGeo = new THREE.CylinderGeometry(r, r, 0.14, 16, 1, false, -Math.PI / 2, Math.PI);
    const step = new THREE.Mesh(stepGeo, tileMat);
    step.position.set(0, 0.07 + s * 0.14, depth / 2 - 0.08);
    group.add(step);
  }

  // 3. Green structural columns (front & back rows matching 7.5m / 9m / 7.5m bays)
  const frontCols: [number, number][] = [
    [-3.95, 1.92],
    [-1.52, 2.38],
    [1.52, 2.86],
    [3.95, 1.92],
  ];
  for (const [cx, ch] of frontCols) {
    for (const cz of [depth / 2 - 0.24, -(depth / 2 - 0.24)]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, ch, 0.26), greenColMat);
      col.position.set(cx, baseH + ch / 2, cz);
      group.add(col);
    }
    // Glowing vertical architectural wall sconce on each front column
    const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.08), lampBulbMat);
    sconce.position.set(cx, baseH + 1.38, depth / 2 - 0.09);
    group.add(sconce);

    // Low dark-slate bollard lamp pedestal at front of each main column
    const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.24), bollardBodyMat);
    bollard.position.set(cx, 0.31, depth / 2 + 0.16);
    const bollardTop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), lampBulbMat);
    bollardTop.position.set(cx, 0.72, depth / 2 + 0.16);
    group.add(bollard, bollardTop);
  }

  // Mid-wing rear support posts
  for (const mx of [-2.74, 2.74]) {
    const midCol = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.02, 0.2), greenColMat);
    midCol.position.set(mx, baseH + 1.01, -(depth / 2 - 0.24));
    group.add(midCol);
  }

  // 4. Horizontal louver slats (ระแนง) under center asymmetric bay & side wings
  for (let i = 0; i < 6; i++) {
    const sy = baseH + 1.9 + i * 0.16;
    const t = i / 5;
    // Left edge starts at -1.42 for bottom slats and clips cleanly under the rising roof slope
    const leftX = -1.42 + Math.max(0, t - 0.28) * 2.1;
    const rightX = 1.42;
    const slatW = rightX - leftX;
    if (slatW > 0.35) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(slatW, 0.05, 0.08), louverMat);
      slat.position.set((leftX + rightX) / 2, sy, depth / 2 - 0.24);
      group.add(slat);
    }
  }
  // Side wing horizontal louver transoms
  for (const wingSign of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.045, 0.07), louverMat);
      slat.position.set(wingSign * 2.74, baseH + 1.62 + i * 0.13, depth / 2 - 0.24);
      group.add(slat);
    }
  }

  // 5. Helper to build a crisp slanted roof slab (white ceiling + vibrant green metal top & fascia)
  const buildSlopedRoof = (
    xLeft: number,
    yLeft: number,
    xRight: number,
    yRight: number,
    roofDepth: number,
    thickness: number
  ) => {
    const roofGrp = new THREE.Group();
    const dx = xRight - xLeft;
    const dy = yRight - yLeft;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    const soffit = new THREE.Mesh(new THREE.BoxGeometry(len, thickness * 0.55, roofDepth), soffitMat);
    soffit.position.y = -thickness * 0.22;
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.12, thickness * 0.65, roofDepth + 0.12), greenRoofMat);
    topCap.position.y = thickness * 0.28;
    roofGrp.add(soffit, topCap);

    roofGrp.position.set((xLeft + xRight) / 2, (yLeft + yRight) / 2, 0);
    roofGrp.rotation.z = angle;
    return roofGrp;
  };

  // Left Wing Green Slanted Roof (7.50m)
  group.add(buildSlopedRoof(-4.58, baseH + 1.98, -1.38, baseH + 2.34, depth + 0.72, 0.22));
  // Right Wing Green Slanted Roof (7.50m)
  group.add(buildSlopedRoof(1.38, baseH + 2.34, 4.58, baseH + 1.98, depth + 0.72, 0.22));
  // Center Elevated Asymmetric Skillion Green Roof (9.00m, soaring up to the right!)
  group.add(buildSlopedRoof(-2.12, baseH + 2.52, 2.22, baseH + 3.42, depth + 0.96, 0.28));

  // Interior warm ceiling downlight globes under the central pavilion roof
  for (const lx of [-0.85, 0, 0.85]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), lampBulbMat);
    bulb.position.set(lx, baseH + 2.58 + lx * 0.18, 0.2);
    group.add(bulb);
  }

  setShadowRecursive(group, true, true);
  return group;
}

/** Cute multi-part Low-Poly Thai Temple (วัด) across the outer west road */
function createThaiTemple(
  windowMat: THREE.MeshStandardMaterial,
  lampBulbMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();

  const whiteWallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.7 });
  const redRoofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, flatShading: true });
  const orangeTrimMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.65 });
  const courtyardMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });

  // 1. Paved temple courtyard slab
  const yard = new THREE.Mesh(new THREE.BoxGeometry(22, 0.22, 28), courtyardMat);
  yard.position.y = 0.11;
  group.add(yard);

  // 2. White perimeter wall (กำแพงแก้ว) with East entrance archway facing the road (+X)
  const addWall = (x: number, z: number, w: number, d: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, d), whiteWallMat);
    wall.position.set(x, 0.575, z);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.18, d + 0.12), redRoofMat);
    cap.position.set(x, 1.24, z);
    group.add(wall, cap);
  };
  addWall(-10.8, 0, 0.35, 27.6); // West wall
  addWall(0, -13.8, 22, 0.35); // North wall
  addWall(0, 13.8, 22, 0.35); // South wall
  addWall(10.8, -8.5, 0.35, 10.6); // East wall North half
  addWall(10.8, 8.5, 0.35, 10.6); // East wall South half

  // Traditional Thai Temple Gate Archway (ซุ้มประตูวัด) on East wall (+X)
  for (const gz of [-3.2, 3.2]) {
    const gp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.4, 0.9), whiteWallMat);
    gp.position.set(10.8, 1.7, gz);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lampBulbMat);
    gl.position.set(10.8, 3.6, gz);
    group.add(gp, gl);
  }
  const gateRoof = createGabledRoof(2.2, 7.6, 1.35, redRoofMat, 0xfacc15);
  gateRoof.position.set(10.8, 3.45, 0);
  group.add(gateRoof);

  // 3. Main Ordination Hall (อุโบสถ / วิหาร) facing East (+X)
  const ubosot = new THREE.Group();
  ubosot.position.set(-1.5, 0.22, -3.5);

  const base1 = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.45, 7.6), whiteWallMat);
  base1.position.y = 0.225;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.45, 6.4), whiteWallMat);
  base2.position.y = 0.675;
  ubosot.add(base1, base2);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.6, 5.2), creamWallMat);
  hall.position.y = 0.9 + 1.8;
  ubosot.add(hall);

  // Front & back white colonnade pillars
  for (const px of [-4.7, 4.7]) {
    for (const pz of [-2.2, -0.75, 0.75, 2.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.6, 8), whiteWallMat);
      col.position.set(px, 0.9 + 1.8, pz);
      ubosot.add(col);
    }
  }

  // Warm illuminated temple windows along North & South walls
  for (const sz of [-1, 1]) {
    for (const wx of [-2.6, -0.9, 0.9, 2.6]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 0.14), goldMat);
      frame.position.set(wx, 0.9 + 1.9, sz * 2.62);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.18), windowMat);
      pane.position.set(wx, 0.9 + 1.9, sz * 2.63);
      ubosot.add(frame, pane);
    }
  }

  // 2-tier overlapping traditional Thai gabled roof with golden Cho Fa finials
  const lowerRoof = createGabledRoof(7.4, 11.4, 2.1, orangeTrimMat, 0xfacc15);
  lowerRoof.rotation.y = Math.PI / 2;
  lowerRoof.position.y = 0.9 + 3.55;
  const upperRoof = createGabledRoof(5.2, 9.6, 2.25, redRoofMat, 0xfacc15);
  upperRoof.rotation.y = Math.PI / 2;
  upperRoof.position.y = 0.9 + 4.45;
  ubosot.add(lowerRoof, upperRoof);

  // Golden Cho Fa (ช่อฟ้า) spires at both gable peaks
  for (const gx of [-4.85, 4.85]) {
    const chofa = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.25, 5), goldMat);
    chofa.position.set(gx, 0.9 + 6.95, 0);
    chofa.rotation.z = gx > 0 ? -0.25 : 0.25;
    ubosot.add(chofa);
  }
  group.add(ubosot);

  // 4. Golden Thai Chedi / Stupa (พระเจดีย์สีทอง) beside the Ubosot
  const chedi = new THREE.Group();
  chedi.position.set(-2.5, 0.22, 6.8);

  const cBase1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.7, 5.6), whiteWallMat);
  cBase1.position.y = 0.35;
  const cBase2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 4.4), whiteWallMat);
  cBase2.position.y = 1.05;
  const cOct = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.3, 1.2, 8), goldMat);
  cOct.position.y = 2.0;
  const cBell = new THREE.Mesh(new THREE.SphereGeometry(1.75, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), goldMat);
  cBell.position.y = 2.6;
  const cSpire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.8, 8), goldMat);
  cSpire.position.y = 5.65;
  const cOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lampBulbMat);
  cOrb.position.y = 7.7;
  chedi.add(cBase1, cBase2, cOct, cBell, cSpire, cOrb);
  group.add(chedi);

  // 5. Traditional Bell Tower (หอระฆัง)
  const bellTower = new THREE.Group();
  bellTower.position.set(5.2, 0.22, 7.6);
  const btBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 2.4), whiteWallMat);
  btBase.position.y = 1.3;
  for (const bx of [-0.85, 0.85]) {
    for (const bz of [-0.85, 0.85]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.0, 0.18), whiteWallMat);
      p.position.set(bx, 3.6, bz);
      bellTower.add(p);
    }
  }
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.75, 8), goldMat);
  bell.position.y = 3.55;
  const btRoof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.6, 4), redRoofMat);
  btRoof.rotation.y = Math.PI / 4;
  btRoof.position.y = 5.3;
  const btSpire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 5), goldMat);
  btSpire.position.y = 6.35;
  bellTower.add(btBase, bell, btRoof, btSpire);
  group.add(bellTower);

  setShadowRecursive(group, true, true);
  return group;
}

/** Small brown-roofed campus gazebo (ซุ้มพักผ่อน) */
function createSmallGazebo(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6, flatShading: true });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 2.2), floorMat);
  floor.position.y = 0.125;
  group.add(floor);

  for (const px of [-0.85, 0.85]) {
    for (const pz of [-0.85, 0.85]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.14), woodMat);
      post.position.set(px, 0.25 + 0.925, pz);
      group.add(post);
    }
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.15, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.25 + 1.85 + 0.55;
  group.add(roof);

  setShadowRecursive(group, true, true);
  return group;
}

/** Cute single-story Janitor's Office (สำนักงานภารโรง) */
function createJanitorOffice(
  windowMat: THREE.MeshStandardMaterial,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5, flatShading: true });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
  const porchMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.85 });

  // Raised concrete foundation + front porch step
  const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.32, 5.2), porchMat);
  base.position.set(0, 0.16, 0.2);
  group.add(base);

  // Main building body
  const body = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.75, 4.2), wallMat);
  body.position.y = 0.32 + 1.375;
  group.add(body);

  // Fresh green lower accent band
  const band = new THREE.Mesh(new THREE.BoxGeometry(6.68, 0.55, 4.28), trimMat);
  band.position.y = 0.32 + 0.275;
  group.add(band);

  // Green gabled roof
  const roof = createGabledRoof(5.0, 7.5, 1.45, roofMat, 0xfef9c3);
  roof.rotation.y = Math.PI / 2;
  roof.position.y = 0.32 + 2.75;
  group.add(roof);

  // Front wooden door & illuminated windows (south-facing +Z toward back road)
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.95, 0.14), doorMat);
  door.position.set(0, 0.32 + 0.975, 2.12);
  group.add(door);

  for (const wx of [-2.05, 2.05]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.12, 0.14), trimMat);
    frame.position.set(wx, 0.32 + 1.65, 2.12);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.94, 0.18), windowMat);
    pane.position.set(wx, 0.32 + 1.65, 2.14);
    group.add(frame, pane);
  }

  // Front porch overhang posts
  for (const px of [-2.9, 2.9]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 0.18), trimMat);
    post.position.set(px, 0.32 + 1.175, 2.55);
    group.add(post);
  }

  // Prominent 3D Thai sign plaque ("สำนักงานภารโรง") on front fascia
  const plaqueTex = createPlaqueTexture('สำนักงานภารโรง', '#15803d', '#ffffff', maxAnisotropy);
  const plaqueBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.92, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 })
  );
  plaqueBoard.position.set(0, 3.35, 2.35);
  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.08, 0.84),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 })
  );
  plaqueFace.position.set(0, 3.35, 2.43);
  group.add(plaqueBoard, plaqueFace);

  // Cute small green wheelbarrow / maintenance cart parked beside the office
  const cartBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.45, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 })
  );
  cartBody.position.set(4.1, 0.52, 0.6);
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.12, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
  );
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(4.55, 0.22, 0.6);
  group.add(cartBody, wheel);

  setShadowRecursive(group, true, true);
  return group;
}

/** Cute multi-part low-poly car for ถนน เทิง - เชียงราย */
function createLowPolyCar(
  bodyColor: number,
  headlightMat: THREE.MeshStandardMaterial,
  taillightMat: THREE.MeshStandardMaterial
): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.25 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.1 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.4 });

  // Lower chassis (+X is front)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.62, 1.32), bodyMat);
  chassis.position.y = 0.52;
  car.add(chassis);

  // Upper cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 1.14), bodyMat);
  cabin.position.set(-0.12, 1.05, 0);
  car.add(cabin);

  // Glass windshields
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.4, 1.06), cabinMat);
  glass.position.set(-0.12, 1.04, 0);
  car.add(glass);

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 10);
  wheelGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.24, 8);
  hubGeo.rotateX(Math.PI / 2);

  for (const wx of [-0.78, 0.78]) {
    for (const wz of [-0.64, 0.64]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(wx, 0.28, wz);
      const hub = new THREE.Mesh(hubGeo, hubMat);
      hub.position.set(wx, 0.28, wz);
      car.add(wheel, hub);
    }
  }

  // Headlights (+X front) and taillights (-X back)
  for (const lz of [-0.42, 0.42]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.24), headlightMat);
    hl.position.set(1.38, 0.56, lz);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.24), taillightMat);
    tl.position.set(-1.38, 0.56, lz);
    car.add(hl, tl);
  }

  setShadowRecursive(car, true, true);
  return car;
}

/** Builds the entire Huai Sak Wittayakhom 3D Low-Poly Campus */
export function buildSchoolCampus(
  scene: THREE.Scene,
  maxAnisotropy: number
): CampusDynamicHandles {
  const campusRoot = new THREE.Group();
  scene.add(campusRoot);

  // Shared night-emissive materials
  const windowMatWarm = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.22,
    metalness: 0.25,
    emissive: new THREE.Color(0xffd166),
    emissiveIntensity: 0,
  });

  const windowMatGold = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    roughness: 0.25,
    metalness: 0.2,
    emissive: new THREE.Color(0xffbe3d),
    emissiveIntensity: 0,
  });

  const lampBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    roughness: 0.2,
    emissive: new THREE.Color(0xffdf7a),
    emissiveIntensity: 0.1,
  });

  const headlightMaterial = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: new THREE.Color(0xfff3b0),
    emissiveIntensity: 0.15,
  });

  const taillightMaterial = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0xff2a2a),
    emissiveIntensity: 0.25,
  });

  const signLightMaterial = new THREE.MeshStandardMaterial({
    map: createSchoolSignTexture(maxAnisotropy),
    roughness: 0.42,
    emissive: new THREE.Color(0xfffbeb),
    emissiveMap: createSchoolSignTexture(maxAnisotropy),
    emissiveIntensity: 0.05,
  });

  const lightPoolTex = createLightPoolTexture();
  const lightPoolMeshes: THREE.Mesh[] = [];
  const nightPointLights: THREE.PointLight[] = [];
  const waterMeshes: THREE.Mesh[] = [];
  const interactiveProxies: THREE.Object3D[] = [];

  const registerClickable = (id: string, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(sx, sy, sz),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.set(x, y, z);
    proxy.userData.locationId = id;
    proxy.layers.set(1);
    campusRoot.add(proxy);
    interactiveProxies.push(proxy);
  };

  // =========================================================================
  // =========================================================================
  // 1. EXTENDED VALLEY TERRAIN & WIDENED CAMPUS MEADOW
  // =========================================================================
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(680, 680),
    new THREE.MeshStandardMaterial({ color: 0x2f5f29, roughness: 0.96 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.35;
  outerGround.receiveShadow = true;
  campusRoot.add(outerGround);

  // Raised lush green campus + temple plateau (widened for ~20m spacing between buildings)
  const campusBase = new THREE.Mesh(
    new THREE.BoxGeometry(176, 0.7, 108),
    new THREE.MeshStandardMaterial({ color: 0x4ca640, roughness: 0.92 })
  );
  campusBase.position.set(-14, -0.35, 2);
  campusBase.receiveShadow = true;
  campusRoot.add(campusBase);

  // Subtle lighter central school meadow patch for visual depth
  const innerLawn = new THREE.Mesh(
    new THREE.PlaneGeometry(98, 70),
    new THREE.MeshStandardMaterial({ color: 0x5ab84a, roughness: 0.92 })
  );
  innerLawn.rotation.x = -Math.PI / 2;
  innerLawn.position.set(-1, 0.015, 4);
  innerLawn.receiveShadow = true;
  campusRoot.add(innerLawn);

  // =========================================================================
  // 2. ROAD NETWORK (ถนน เทิง - เชียงราย, OUTER WEST ROAD & CAMPUS AVENUES)
  // =========================================================================
  const highwayTex = createHighwayTexture(maxAnisotropy);
  const highway = new THREE.Mesh(
    new THREE.BoxGeometry(340, 0.16, 8.2),
    new THREE.MeshStandardMaterial({ map: highwayTex, roughness: 0.88 })
  );
  highway.position.set(-10, 0.02, 42.5);
  highway.receiveShadow = true;
  campusRoot.add(highway);
  registerClickable('main-road', -4, 0.8, 42.5, 64, 2.2, 8.5);

  // Highway sidewalks/curbs
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.85 });
  const northCurb = new THREE.Mesh(new THREE.BoxGeometry(108, 0.22, 0.65), curbMat);
  northCurb.position.set(-1, 0.08, 38.2);
  campusRoot.add(northCurb);

  // 3D Green Highway Directional Sign (← เทิง | เชียงราย →)
  const dirSignGroup = new THREE.Group();
  dirSignGroup.position.set(-4, 0, 37.8);
  const dirPostMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.5, roughness: 0.4 });
  for (const px of [-2.0, 2.0]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.4, 8), dirPostMat);
    post.position.set(px, 1.2, 0);
    dirSignGroup.add(post);
  }
  const dirTex = createPlaqueTexture('← เทิง  |  เชียงราย →', '#15803d', '#ffffff', maxAnisotropy);
  const dirBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.15, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 })
  );
  dirBoard.position.set(0, 2.35, 0);
  const dirFace = new THREE.Mesh(
    new THREE.PlaneGeometry(5.05, 1.05),
    new THREE.MeshStandardMaterial({ map: dirTex, roughness: 0.4 })
  );
  dirFace.position.set(0, 2.35, 0.09);
  dirSignGroup.add(dirBoard, dirFace);
  setShadowRecursive(dirSignGroup, true, true);
  campusRoot.add(dirSignGroup);

  // Main campus asphalt road material (used for ALL main roads + roads between buildings)
  const campusRoadMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
  const addRoad = (x: number, z: number, w: number, d: number, y = 0.04) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), campusRoadMat);
    r.position.set(x, y, z);
    r.receiveShadow = true;
    campusRoot.add(r);
  };

  // Entrance road (East-Central, running straight north from main gate all the way to the back road)
  addRoad(25.5, 7.25, 4.6, 63.5);
  // Exit road (West side inside fence, running from central avenue south to highway)
  addRoad(-46.5, 21.5, 4.4, 37);
  // Central East-West campus avenue (in front of Flagpole, Command Pavilion & Buildings)
  addRoad(-10.5, 2.5, 76.5, 4.0);
  // Full-width Back Road behind Men's Restrooms & Buildings, running straight through West Gate to Outer West Road!
  addRoad(-4.0, -24.5, 108.5, 3.6);
  // Outer West Road outside the West Fence, running straight from Back Road all the way South to join the Main Highway!
  addRoad(-56.2, 8.1, 4.8, 68.8);

  // Roads between academic buildings (same dark asphalt color as main campus roads!)
  addRoad(-24.2, -11.0, 3.6, 26.8); // Between อาคาร 1 สักทอง and อาคาร 2 สักเงิน
  addRoad(-11.4, -11.0, 3.6, 26.8); // Between อาคาร 2 สักเงิน and อาคาร 3 สักเพชร
  addRoad(2.1, -11.0, 3.6, 26.8);   // Between อาคาร 3 สักเพชร and หอประชุม

  // Paved footpaths into back restrooms
  const walkwayMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const addWalkway = (x: number, z: number, w: number, d: number) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), walkwayMat);
    p.position.set(x, 0.035, z);
    p.receiveShadow = true;
    campusRoot.add(p);
  };
  // Dedicated paved walkway crossing the back road behind Building 1 into the twin Women's Restrooms
  addWalkway(-30.5, -28.6, 2.8, 6.4);
  addWalkway(-30.5, -31.8, 10.2, 2.4);
  // Paved walkway crossing the back road into สำนักงานภารโรง (Janitor's Office)
  addWalkway(-13.5, -28.6, 2.6, 6.2);
  // Paved walkway crossing the back road into the Agriculture Plot & green-roofed Men's Restroom
  addWalkway(34.8, -28.6, 2.4, 6.4);

  // =========================================================================
  // 2B. TRAFFIC MARKINGS: NO PARKING (RED), DIRECTOR PARKING (BLUE), DEPUTY DIRECTOR PARKING (YELLOW)
  // =========================================================================
  const noParkingRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
  const directorBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 });
  const deputyYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  const signPostMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.65 });

  const noParkingDiscTex = createNoParkingSignTexture(maxAnisotropy);
  const noParkingDiscMat = new THREE.MeshStandardMaterial({
    map: noParkingDiscTex,
    transparent: true,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });
  const noParkingLongTex = createRoadStripTextTexture(
    'ห้ามจอดตลอดแนว',
    '#dc2626',
    '#ffffff',
    '#ffffff',
    maxAnisotropy
  );
  const noParkingLongPlaqueTex = createPlaqueTexture('ห้ามจอดตลอดแนว', '#dc2626', '#ffffff', maxAnisotropy);

  const directorStripTex = createRoadStripTextTexture(
    'ที่จอดรถผู้อำนวยการ',
    '#1d4ed8',
    '#ffffff',
    '#bfdbfe',
    maxAnisotropy
  );
  const directorBoardTex = createParkingSignBoardTexture(
    'ผู้อำนวยการ',
    '#1d4ed8',
    '#ffffff',
    '#ffffff',
    '#1d4ed8',
    maxAnisotropy
  );

  const deputyStripTex = createRoadStripTextTexture(
    'ที่จอดรถรองผู้อำนวยการ',
    '#facc15',
    '#0f172a',
    '#ffffff',
    maxAnisotropy
  );
  const deputyBoardTex = createParkingSignBoardTexture(
    'รองผู้อำนวยการ',
    '#facc15',
    '#0f172a',
    '#0f172a',
    '#facc15',
    maxAnisotropy
  );

  /** Places an upright circular No Parking sign (and optional "ห้ามจอดตลอดแนว" plaque below it) */
  const placeNoParkingSign = (x: number, z: number, rotY: number, withLongText: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.55, 8), signPostMat);
    post.position.y = 1.275;
    g.add(post);

    const discGeo = new THREE.CircleGeometry(0.62, 20);
    const discFront = new THREE.Mesh(discGeo, noParkingDiscMat);
    discFront.position.set(0, 2.45, 0.05);
    const discBack = new THREE.Mesh(discGeo, noParkingDiscMat);
    discBack.rotation.y = Math.PI;
    discBack.position.set(0, 2.45, -0.05);
    g.add(discFront, discBack);

    if (withLongText) {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.56, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
      );
      plate.position.set(0, 1.52, 0);
      const faceMat = new THREE.MeshStandardMaterial({ map: noParkingLongPlaqueTex, roughness: 0.4 });
      const f1 = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 0.5), faceMat);
      f1.position.set(0, 1.52, 0.045);
      const f2 = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 0.5), faceMat);
      f2.rotation.y = Math.PI;
      f2.position.set(0, 1.52, -0.045);
      g.add(plate, f1, f2);
    }

    setShadowRecursive(g, true, false);
    campusRoot.add(g);
  };

  /** Draws a vivid red No Parking curb stripe with signs & optional "ห้ามจอดตลอดแนว" ground banner */
  const addNoParkingZone = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    opts: { isLong: boolean; signFacingY: number; textOffsetX?: number; textOffsetZ?: number }
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    const isHorizontal = Math.abs(dx) >= Math.abs(dz);

    // Bold vivid red curb line
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(isHorizontal ? len : 0.48, 0.06, isHorizontal ? 0.48 : len),
      noParkingRedMat
    );
    stripe.position.set(mx, 0.1, mz);
    campusRoot.add(stripe);

    if (opts.isLong) {
      // Place 2 circular No Parking signs with "ห้ามจอดตลอดแนว" sub-plaques along the long stretch
      for (const t of [0.27, 0.73]) {
        const sx = x1 + dx * t;
        const sz = z1 + dz * t;
        placeNoParkingSign(sx, sz, opts.signFacingY, true);
      }

      // Crisp ground-level red text strip "ห้ามจอดตลอดแนว" readable from overhead
      const stripLen = Math.min(len * 0.48, 12.5);
      const groundLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(stripLen, 2.05),
        new THREE.MeshBasicMaterial({ map: noParkingLongTex })
      );
      groundLabel.rotation.x = -Math.PI / 2;
      if (!isHorizontal) {
        groundLabel.rotation.z = Math.PI / 2;
      }
      groundLabel.position.set(mx + (opts.textOffsetX ?? 0), 0.135, mz + (opts.textOffsetZ ?? 0));
      campusRoot.add(groundLabel);
    } else {
      // Single circular No Parking sign at midpoint for shorter red stretches
      placeNoParkingSign(mx, mz, opts.signFacingY, false);
    }
  };

  /** Places an upright blue or yellow P Parking signboard */
  const placeParkingSign = (x: number, z: number, rotY: number, kind: 'director' | 'deputy') => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.35, 8), signPostMat);
    post.position.y = 1.175;
    g.add(post);

    const boardColor = kind === 'director' ? 0x1d4ed8 : 0xfacc15;
    const boardTex = kind === 'director' ? directorBoardTex : deputyBoardTex;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.98, 0.1),
      new THREE.MeshStandardMaterial({ color: boardColor, roughness: 0.4 })
    );
    board.position.y = 2.18;
    const faceMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.35 });
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 0.92), faceMat);
    f1.position.set(0, 2.18, 0.055);
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 0.92), faceMat);
    f2.rotation.y = Math.PI;
    f2.position.set(0, 2.18, -0.055);
    g.add(board, f1, f2);

    setShadowRecursive(g, true, false);
    campusRoot.add(g);
  };

  /** Draws a blue (Director) or yellow (Deputy Director) parking curb line, bay ticks, ground label & upright P sign */
  const addParkingZone = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    kind: 'director' | 'deputy',
    opts: {
      signFacingY: number;
      bayDirX?: number;
      bayDirZ?: number;
      signCount?: number;
      textOffsetX?: number;
      textOffsetZ?: number;
    }
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    const isHorizontal = Math.abs(dx) >= Math.abs(dz);
    const lineMat = kind === 'director' ? directorBlueMat : deputyYellowMat;
    const stripTex = kind === 'director' ? directorStripTex : deputyStripTex;

    // Bold vivid colored curb line
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(isHorizontal ? len : 0.48, 0.06, isHorizontal ? 0.48 : len),
      lineMat
    );
    stripe.position.set(mx, 0.1, mz);
    campusRoot.add(stripe);

    // Painted parking bay dividers extending into the road edge
    const tickCount = Math.max(2, Math.floor(len / 4.2));
    for (let i = 0; i <= tickCount; i++) {
      const t = i / tickCount;
      const tx = x1 + dx * t;
      const tz = z1 + dz * t;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(isHorizontal ? 0.18 : 1.35, 0.05, isHorizontal ? 1.35 : 0.18),
        lineMat
      );
      tick.position.set(
        tx + (opts.bayDirX ?? 0) * 0.65,
        0.095,
        tz + (opts.bayDirZ ?? 0) * 0.65
      );
      campusRoot.add(tick);
    }

    // Upright P sign(s) + ground-painted text strip(s)
    const count = opts.signCount ?? 1;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : (i + 0.5) / count;
      const sx = x1 + dx * t;
      const sz = z1 + dz * t;
      placeParkingSign(sx, sz, opts.signFacingY, kind);

      const stripLen = Math.min((len / count) * 0.65, 10.5);
      const groundStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.max(5.8, stripLen), 1.6),
        new THREE.MeshBasicMaterial({ map: stripTex })
      );
      groundStrip.rotation.x = -Math.PI / 2;
      if (!isHorizontal) {
        groundStrip.rotation.z = Math.PI / 2;
      }
      groundStrip.position.set(
        sx + (opts.textOffsetX ?? 0),
        0.13,
        sz + (opts.textOffsetZ ?? 0)
      );
      campusRoot.add(groundStrip);
    }
  };

  // --- RED NO PARKING ZONES (ตามเส้นสีแดงในภาพ) ---
  // 1. Long Left Exit Road (ห้ามจอดตลอดแนว)
  addNoParkingZone(-44.2, 34.8, -44.2, 4.7, {
    isLong: true,
    signFacingY: Math.PI / 2,
    textOffsetX: -1.45,
  });
  // 2. Long Right Entrance Road (ห้ามจอดตลอดแนว)
  addNoParkingZone(23.1, 34.5, 23.1, 4.8, {
    isLong: true,
    signFacingY: -Math.PI / 2,
    textOffsetX: 1.45,
  });
  // 3. Short Central Avenue corner above front Petanque court
  addNoParkingZone(-44.1, 4.65, -38.6, 4.65, {
    isLong: false,
    signFacingY: 0,
  });
  // 4. Short Central Avenue right in front of Flagpole
  addNoParkingZone(-24.4, 4.65, -20.6, 4.65, {
    isLong: false,
    signFacingY: 0,
  });
  // 5. Short Central Avenue right of the 3 brown gazebos
  addNoParkingZone(-4.4, 4.65, 2.0, 4.65, {
    isLong: false,
    signFacingY: 0,
  });
  registerClickable('no-parking-zone', 23.1, 1.5, 19.5, 4.2, 3.2, 28);
  registerClickable('no-parking-zone', -44.2, 1.5, 19.5, 4.2, 3.2, 28);

  // --- BLUE DIRECTOR PARKING ZONES (สีน้ำเงิน ที่จอดรถผู้อำนวยการ) ---
  // 1. East side of Building 3 (between อาคาร 3 สักเพชร and หอประชุม)
  addParkingZone(0.55, -15.5, 0.55, -4.5, 'director', {
    signFacingY: Math.PI / 2,
    bayDirX: 1,
    textOffsetX: 1.25,
  });
  // 2. Central Avenue in front of Command Pavilion
  addParkingZone(-38.0, 4.65, -25.0, 4.65, 'director', {
    signFacingY: 0,
    bayDirZ: -1,
    textOffsetZ: -1.25,
  });
  // 3. Central Avenue in front of the 3 brown gazebos
  addParkingZone(-19.8, 4.65, -5.0, 4.65, 'director', {
    signFacingY: 0,
    bayDirZ: -1,
    textOffsetZ: -1.25,
  });
  // 4. Central Avenue in front of Green Shelter & Futsal court
  addParkingZone(2.8, 4.65, 22.2, 4.65, 'director', {
    signFacingY: 0,
    bayDirZ: -1,
    textOffsetZ: -1.25,
  });
  registerClickable('parking-director', 12.5, 1.5, 4.0, 19, 3.0, 4.0);
  registerClickable('parking-director', 1.2, 1.5, -10.0, 3.8, 3.0, 11);

  // --- YELLOW DEPUTY DIRECTOR PARKING ZONES (สีเหลือง ที่จอดรถรองผู้อำนวยการ) ---
  // 1. Long Back Road behind Buildings 1, 2, 3 & Basketball court
  addParkingZone(-34.0, -22.85, 23.0, -22.85, 'deputy', {
    signFacingY: 0,
    bayDirZ: -1,
    signCount: 2,
    textOffsetZ: -1.25,
  });
  // 2. Road between Building 1 สักทอง & Building 2 สักเงิน
  addParkingZone(-25.8, -18.5, -25.8, -2.0, 'deputy', {
    signFacingY: Math.PI / 2,
    bayDirX: 1,
    textOffsetX: 1.25,
  });
  // 3. Entrance Road right in front of โรงอาหารโรงเรียน
  addParkingZone(28.0, 9.0, 28.0, 22.5, 'deputy', {
    signFacingY: -Math.PI / 2,
    bayDirX: -1,
    textOffsetX: -1.25,
  });
  registerClickable('parking-deputy', -6.0, 1.5, -23.5, 52, 3.0, 4.0);
  registerClickable('parking-deputy', 27.6, 1.5, 15.8, 3.6, 3.0, 13.5);

  // =========================================================================
  // 3. SCHOOL FENCE, ENTRANCE ARCHWAY, SIGN WALL, GATES & TEMPLE ACROSS ROAD
  // =========================================================================
  const fencePostMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const fenceRailMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.45 });

  const buildFenceSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const group = new THREE.Group();
    group.position.set(x1, 0, z1);
    group.rotation.y = angle;

    // Low white masonry wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, len), fencePostMat);
    wall.position.set(0, 0.325, len / 2);
    group.add(wall);

    // Top dark iron rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, len), fenceRailMat);
    rail.position.set(0, 0.92, len / 2);
    group.add(rail);

    // Pillars every ~4.5 units
    const steps = Math.max(2, Math.round(len / 4.5));
    for (let i = 0; i <= steps; i++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.42), fencePostMat);
      post.position.set(0, 0.675, (i / steps) * len);
      group.add(post);
    }
    setShadowRecursive(group, true, true);
    campusRoot.add(group);
  };

  // Front South fence segments (leaving gaps for West Exit & East Entrance)
  buildFenceSegment(-52.0, 35.5, -49.3, 35.5);
  buildFenceSegment(-43.7, 35.5, 22.5, 35.5);
  buildFenceSegment(35.0, 35.5, 49.5, 35.5);
  // West perimeter fence (with gate opening at z = -24.5 for the Back Road!)
  buildFenceSegment(-52.0, 35.5, -52.0, -21.5);
  buildFenceSegment(-52.0, -27.5, -52.0, -39.0);
  // East perimeter fence
  buildFenceSegment(49.5, 35.5, 49.5, -39.0);

  // Shared gate pillar materials
  const pillarCream = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.55 });
  const greenTrim = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.4 });

  // New West Back Gate (ประตูรั้วด้านหลังห้องน้ำชาย เชื่อมออกถนนข้างรั้วด้านนอก)
  const westBackGate = new THREE.Group();
  for (const gz of [-21.5, -27.5]) {
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.0, 0.95), pillarCream);
    pBase.position.set(-52.0, 1.5, gz);
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 1.15), greenTrim);
    pCap.position.set(-52.0, 3.1, gz);
    const pOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lampBulbMaterial);
    pOrb.position.set(-52.0, 3.42, gz);
    westBackGate.add(pBase, pCap, pOrb);
  }
  // Open metal gate wings swung inward
  const gateWingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });
  for (const gz of [-21.8, -27.2]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.65, 0.12), gateWingMat);
    wing.position.set(-50.8, 1.0, gz);
    westBackGate.add(wing);
  }
  setShadowRecursive(westBackGate, true, true);
  campusRoot.add(westBackGate);
  registerClickable('west-back-gate', -52.0, 2.0, -24.5, 4.5, 4.2, 7.5);

  // Main School Entrance Pillars ONLY (ซุ้มด้านบนถูกถอดออก เหลือเฉพาะเสาคู่) + Large Thai Sign Wall + Guard Booth behind sign
  const entranceGroup = new THREE.Group();
  for (const px of [22.7, 28.3]) {
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 1.1), pillarCream);
    pBase.position.set(px, 1.8, 35.5);
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.35, 1.35), greenTrim);
    pCap.position.set(px, 3.7, 35.5);
    const pGoldRing = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 1.22), goldTrim);
    pGoldRing.position.set(px, 3.48, 35.5);
    const pOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), lampBulbMaterial);
    pOrb.position.set(px, 4.1, 35.5);
    entranceGroup.add(pBase, pCap, pGoldRing, pOrb);
  }

  // Prominent School Sign Wall right beside the entrance (x: 28.8 -> 35.0)
  const signWallBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.5, 0.65), pillarCream);
  signWallBase.position.set(31.9, 1.25, 35.5);
  const signCap = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.25, 0.85), greenTrim);
  signCap.position.set(31.9, 2.58, 35.5);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.48), signLightMaterial);
  signFace.position.set(31.9, 1.42, 35.85);
  const signFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.48), signLightMaterial);
  signFaceBack.rotation.y = Math.PI;
  signFaceBack.position.set(31.9, 1.42, 35.15);
  entranceGroup.add(signWallBase, signCap, signFace, signFaceBack);

  // ป้อมยาม (Guard Booth) positioned directly behind the school sign wall!
  const mainGuardBooth = new THREE.Group();
  mainGuardBooth.position.set(31.9, 0, 32.8);
  const gbPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.22, 2.5), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 }));
  gbPlinth.position.y = 0.11;
  const gbBody = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.35, 2.1), pillarCream);
  gbBody.position.y = 0.22 + 1.175;
  const gbBand = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.52, 2.18), greenTrim);
  gbBand.position.y = 0.22 + 0.26;
  const gbWinWrap = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.85, 1.55), windowMatWarm);
  gbWinWrap.position.y = 1.72;
  const gbWinFront = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.85, 2.16), windowMatWarm);
  gbWinFront.position.y = 1.72;
  const gbRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.35, 1.05, 4),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5, flatShading: true })
  );
  gbRoof.rotation.y = Math.PI / 4;
  gbRoof.position.y = 3.08;
  const gbPlaqueTex = createPlaqueTexture('ป้อมยาม', '#15803d', '#ffffff', maxAnisotropy);
  const gbPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.45),
    new THREE.MeshStandardMaterial({ map: gbPlaqueTex, roughness: 0.4 })
  );
  gbPlaque.position.set(-1.3, 2.42, 0);
  gbPlaque.rotation.y = -Math.PI / 2;
  mainGuardBooth.add(gbPlinth, gbBody, gbBand, gbWinWrap, gbWinFront, gbRoof, gbPlaque);
  entranceGroup.add(mainGuardBooth);

  setShadowRecursive(entranceGroup, true, true);
  campusRoot.add(entranceGroup);
  registerClickable('school-entrance', 26.8, 2.2, 35.5, 11.5, 4.5, 3.2);
  registerClickable('guard-booth', 31.9, 1.8, 32.8, 3.6, 3.8, 3.2);

  // South-West Exit Gate (ทางออก) + Guard Booth
  const exitSouthGroup = new THREE.Group();
  for (const px of [-49.1, -43.9]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.8, 0.85), pillarCream);
    post.position.set(px, 1.4, 35.5);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.25, 1.05), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
    cap.position.set(px, 2.9, 35.5);
    exitSouthGroup.add(post, cap);
  }
  const booth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 1.7), pillarCream);
  booth.position.set(-50.3, 1.1, 34.0);
  const boothRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 0.85, 4),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, flatShading: true })
  );
  boothRoof.rotation.y = Math.PI / 4;
  boothRoof.position.set(-50.3, 2.6, 34.0);
  const boothWin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 1.76), windowMatWarm);
  boothWin.position.set(-50.3, 1.45, 34.0);
  exitSouthGroup.add(booth, boothRoof, boothWin);
  setShadowRecursive(exitSouthGroup, true, true);
  campusRoot.add(exitSouthGroup);
  registerClickable('exit-south', -46.5, 1.8, 35.5, 7.5, 3.8, 4.5);

  // Thai Temple (วัด) on the opposite left side of the Outer West Road!
  const thaiTemple = createThaiTemple(windowMatWarm, lampBulbMaterial);
  thaiTemple.position.set(-72.0, 0, 5.5);
  campusRoot.add(thaiTemple);
  registerClickable('temple', -72.0, 4.0, 5.5, 23, 9.5, 29);



  // =========================================================================
  // 4. CENTER ACADEMIC BUILDINGS (อาคาร 1, อาคาร 2, อาคาร 3 หลังคาสีเขียว, หอประชุม, ห้องน้ำ)
  // =========================================================================
  // อาคาร 1 สักทอง (Warm brown/terracotta roof, olive-green lower band)
  const bldg1 = createSchoolBuilding({
    width: 5.2,
    depth: 15.6,
    floors: 3,
    wallColor: 0xecfccb,
    bandColor: 0x4d7c0f,
    roofColor: 0x9a3412,
    windowMat: windowMatWarm,
    plaqueText: 'อาคาร 1 สักทอง',
    plaqueBg: '#b45309',
    maxAnisotropy,
  });
  bldg1.position.set(-30.5, 0, -11);
  campusRoot.add(bldg1);
  registerClickable('building-1', -30.5, 5, -11, 6.8, 10.5, 16.5);

  // อาคาร 2 สักเงิน (ห่างจากอาคาร 1 ~20 เมตร)
  const bldg2 = createSchoolBuilding({
    width: 5.2,
    depth: 15.6,
    floors: 3,
    wallColor: 0xf0fdf4,
    bandColor: 0x3f6212,
    roofColor: 0xa16207,
    windowMat: windowMatGold,
    plaqueText: 'อาคาร 2 สักเงิน',
    plaqueBg: '#475569',
    maxAnisotropy,
  });
  bldg2.position.set(-18.0, 0, -11);
  campusRoot.add(bldg2);
  registerClickable('building-2', -18.0, 5, -11, 6.8, 10.5, 16.5);

  // อาคาร 3 สักเพชร (ห่างจากอาคาร 2 ~20 เมตร) - HERO BUILDING
  const bldg3 = createSchoolBuilding({
    width: 6.0,
    depth: 20.4,
    floors: 3,
    wallColor: 0xf7fee7,
    bandColor: 0x15803d,
    roofColor: 0x16a34a,
    windowMat: windowMatWarm,
    isMainHero: true,
    plaqueText: 'อาคาร 3 สักเพชร',
    plaqueBg: '#15803d',
    maxAnisotropy,
  });
  bldg3.position.set(-4.8, 0, -13);
  campusRoot.add(bldg3);
  registerClickable('building-3', -4.8, 5.5, -13, 7.6, 11.8, 21.2);

  // ห้องน้ำหญิงคู่ 2 หลัง (อีกฝั่งถนนด้านหลังอาคาร 1 สักทอง ลึกเข้าไปประมาณ 10 เมตร พร้อมทางเดินเท้า)
  for (const fx of [-33.1, -27.9]) {
    const restroomFemale = createRestroomBuilding({
      roofColor: 0x38bdf8,
      accentColor: 0xf472b6,
      plaqueText: 'ห้องน้ำหญิง',
      plaqueBg: '#db2777',
      windowMat: windowMatGold,
      maxAnisotropy,
    });
    restroomFemale.position.set(fx, 0, -34.8);
    campusRoot.add(restroomFemale);
  }
  registerClickable('restroom-female', -30.5, 2, -34.8, 10.4, 4.5, 6.2);

  // สำนักงานภารโรง (Janitor's Office — positioned at the green circle north of the Back Road)
  const janitorOffice = createJanitorOffice(windowMatGold, maxAnisotropy);
  janitorOffice.position.set(-13.5, 0, -33.2);
  campusRoot.add(janitorOffice);
  registerClickable('janitor-office', -13.5, 2.4, -33.2, 7.6, 5.0, 5.4);

  // ห้องน้ำชายคู่ 2 หลังต่อหลังกันด้านหลังสนามเปตอง (เอาด้านซ้ายเป็นหลัง หันหน้าออกทางขวาเข้าสู่สนาม)
  for (const mz of [-14.2, -18.0]) {
    const restroomMaleBack = createRestroomBuilding({
      roofColor: 0x475569,
      accentColor: 0x0284c7,
      plaqueText: 'ห้องน้ำชาย',
      plaqueBg: '#0369a1',
      windowMat: windowMatWarm,
      maxAnisotropy,
    });
    restroomMaleBack.rotation.y = Math.PI / 2;
    restroomMaleBack.position.set(-45.5, 0, mz);
    campusRoot.add(restroomMaleBack);
  }
  registerClickable('restroom-male', -45.5, 2, -16.1, 5.8, 4.5, 8.6);

  // หอประชุม (เทเบิลเทนนิส) ห่างจากอาคาร 3 ~20 เมตร
  const auditorium = createAuditorium(windowMatGold);
  auditorium.position.set(11.6, 0, -5.5);
  campusRoot.add(auditorium);
  registerClickable('auditorium', 11.6, 3.8, -5.5, 12.2, 7.6, 8.6);

  // =========================================================================
  // 5. FLAGPOLE PLAZA, COMMAND PAVILION & CENTRAL LAWN FEATURES
  // =========================================================================
  const flagGroup = new THREE.Group();
  flagGroup.position.set(-22.5, 0, 7.8);

  const pedMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
  const ped1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 3.8), pedMat);
  ped1.position.y = 0.175;
  const ped2 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.4, 2.8), pedMat);
  ped2.position.y = 0.55;
  const ped3 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 1.7), pedMat);
  ped3.position.y = 0.975;
  flagGroup.add(ped1, ped2, ped3);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.14, 9.6, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 })
  );
  pole.position.y = 1.2 + 4.8;
  flagGroup.add(pole);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.75 })
  );
  finial.position.y = 10.9;
  flagGroup.add(finial);

  // Animated waving Thai flag
  const flagGeo = new THREE.PlaneGeometry(3.1, 1.95, 14, 6);
  flagGeo.translate(1.55, 0, 0); // Pivot at left edge attached to pole
  const flagMat = new THREE.MeshStandardMaterial({
    map: createThaiFlagTexture(maxAnisotropy),
    side: THREE.DoubleSide,
    roughness: 0.65,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0.08, 9.7, 0);
  flagMesh.castShadow = true;
  flagGroup.add(flagMesh);
  const flagBasePositions = new Float32Array(flagGeo.attributes.position.array);

  setShadowRecursive(flagGroup, true, true);
  campusRoot.add(flagGroup);
  registerClickable('flagpole', -22.5, 4.5, 7.8, 5, 10, 5);

  // ศาลากองอำนวยการ หลังคาสีเขียว 3 ระดับ ข้างเสาธงชาติ (อ้างอิงภาพจริง)
  const commandPavilion = createCommandPavilion(lampBulbMaterial);
  commandPavilion.position.set(-31.8, 0, 8.0);
  campusRoot.add(commandPavilion);
  registerClickable('command-pavilion', -31.8, 2.2, 8.0, 9.0, 4.4, 4.6);

  // 3 small brown-roofed garden gazebos
  for (const gx of [-14.5, -10.5, -6.5]) {
    const gz = createSmallGazebo();
    gz.position.set(gx, 0, 7.6);
    campusRoot.add(gz);
  }

  // ศาลาสีเขียว (Moved right next to สนามฟุตซอล as requested!)
  const shelter = new THREE.Group();
  shelter.position.set(7.5, 0, 8.2);
  const shBase = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.24, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 })
  );
  shBase.position.y = 0.12;
  const shRoof = new THREE.Mesh(
    new THREE.BoxGeometry(4.9, 0.28, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 })
  );
  shRoof.position.y = 2.25;
  const shBench = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.42, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
  );
  shBench.position.set(0, 0.45, 0);
  shelter.add(shBase, shRoof, shBench);
  for (const px of [-2.0, 2.0]) {
    for (const pz of [-1.0, 1.0]) {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 2.15, 6),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9 })
      );
      p.position.set(px, 0.24 + 1.05, pz);
      shelter.add(p);
    }
  }
  setShadowRecursive(shelter, true, true);
  campusRoot.add(shelter);

  // =========================================================================
  // 6. FOOTBALL FIELD & ORANGE RUNNING TRACK (สนามฟุตบอล)
  // =========================================================================
  const footballGroup = new THREE.Group();
  footballGroup.position.set(-20.5, 0, 20.5);

  // Rounded stadium oval running track (outer radius 9.2, straight length 16)
  const trackShape = new THREE.Shape();
  const sHalf = 8.4;
  const rOut = 9.0;
  trackShape.absarc(-sHalf, 0, rOut, Math.PI / 2, (Math.PI * 3) / 2, false);
  trackShape.absarc(sHalf, 0, rOut, -Math.PI / 2, Math.PI / 2, false);
  trackShape.closePath();

  const trackGeo = new THREE.ExtrudeGeometry(trackShape, { depth: 0.09, bevelEnabled: false });
  trackGeo.rotateX(-Math.PI / 2);
  const trackMesh = new THREE.Mesh(
    trackGeo,
    new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.88 })
  );
  trackMesh.position.y = 0.02;
  trackMesh.receiveShadow = true;
  footballGroup.add(trackMesh);

  // Inner oval green apron inside running track
  const innerOval = new THREE.Shape();
  const rIn = 6.5;
  innerOval.absarc(-sHalf, 0, rIn, Math.PI / 2, (Math.PI * 3) / 2, false);
  innerOval.absarc(sHalf, 0, rIn, -Math.PI / 2, Math.PI / 2, false);
  innerOval.closePath();
  const innerOvalGeo = new THREE.ExtrudeGeometry(innerOval, { depth: 0.11, bevelEnabled: false });
  innerOvalGeo.rotateX(-Math.PI / 2);
  const innerOvalMesh = new THREE.Mesh(
    innerOvalGeo,
    new THREE.MeshStandardMaterial({ color: 0x4ea843, roughness: 0.9 })
  );
  innerOvalMesh.position.y = 0.03;
  innerOvalMesh.receiveShadow = true;
  footballGroup.add(innerOvalMesh);

  // Crisp lined football pitch
  const pitchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(21.5, 11.4),
    new THREE.MeshStandardMaterial({
      map: createFootballPitchTexture(maxAnisotropy),
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0.16;
  pitchMesh.receiveShadow = true;
  footballGroup.add(pitchMesh);

  // Twin miniature white football goals
  const goalPostMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const createGoal = (xPos: number) => {
    const g = new THREE.Group();
    const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.15, 6);
    const p1 = new THREE.Mesh(postGeo, goalPostMat);
    p1.position.set(0, 0.575, -1.2);
    const p2 = new THREE.Mesh(postGeo, goalPostMat);
    p2.position.set(0, 0.575, 1.2);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.46, 6), goalPostMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, 1.15, 0);
    g.add(p1, p2, bar);
    g.position.set(xPos, 0.15, 0);
    return g;
  };
  footballGroup.add(createGoal(-10.1), createGoal(10.1));

  // Cute tiny low-poly football players + soccer ball
  const playerCoords: [number, number, number][] = [
    [-4.5, -1.8, 0xef4444],
    [-2.2, 2.1, 0xef4444],
    [-0.6, -0.4, 0xef4444],
    [-6.5, 0.5, 0xef4444],
    [1.2, 0.6, 0x2563eb],
    [3.8, -2.0, 0x2563eb],
    [4.4, 1.8, 0x2563eb],
    [6.8, -0.3, 0x2563eb],
  ];
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.6 });
  for (const [px, pz, jersey] of playerCoords) {
    const pGroup = new THREE.Group();
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 0.45, 6),
      new THREE.MeshStandardMaterial({ color: jersey, roughness: 0.6 })
    );
    torso.position.y = 0.26;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), headMat);
    head.position.y = 0.6;
    pGroup.add(torso, head);
    pGroup.position.set(px, 0.16, pz);
    footballGroup.add(pGroup);
  }
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
  );
  ball.position.set(0.2, 0.3, 0.1);
  footballGroup.add(ball);

  setShadowRecursive(footballGroup, true, true);
  campusRoot.add(footballGroup);
  registerClickable('football', -20.5, 1.2, 20.5, 34, 2.5, 18);

  // =========================================================================
  // 7. LEFT ZONE PETANQUE COURTS (สนามเปตอง)
  // =========================================================================
  const createPetanqueCourt = (x: number, z: number, w: number, d: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const gravelMat = new THREE.MeshStandardMaterial({ color: 0xb8a38a, roughness: 0.95 });

    const border = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.24, d + 0.4), frameMat);
    border.position.y = 0.12;
    const sand = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), gravelMat);
    sand.position.y = 0.14;
    g.add(border, sand);

    // Metallic petanque boules & cochonnet jack
    const bouleMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.8, roughness: 0.2 });
    for (const [bx, bz] of [
      [-1.1, -0.6],
      [-0.7, 0.5],
      [1.2, 0.2],
      [0.8, -0.8],
    ]) {
      const boule = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), bouleMat);
      boule.position.set(bx, 0.36, bz);
      g.add(boule);
    }
    const jack = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    jack.position.set(0.1, 0.33, -0.1);
    g.add(jack);

    // Add subtle lane string dividers for elongated multi-lane court
    if (d > 7) {
      const stringMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      for (const lz of [-d * 0.22, d * 0.22]) {
        const line = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.04, 0.06), stringMat);
        line.position.set(0, 0.29, lz);
        g.add(line);
      }
      // Extra boules along the far north lane
      for (const [bx, bz] of [
        [-1.3, -d * 0.34],
        [0.9, -d * 0.3],
        [-0.6, d * 0.32],
        [1.1, d * 0.35],
      ]) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), bouleMat);
        b.position.set(bx, 0.36, bz);
        g.add(b);
      }
    }

    setShadowRecursive(g, true, true);
    campusRoot.add(g);
  };

  // Front Petanque court right beside Command Pavilion (ข้างศาลากองอำนวยการ)
  createPetanqueCourt(-40.2, 8.6, 5.4, 4.6);
  registerClickable('petanque-front', -40.2, 1, 8.6, 6.0, 2.2, 5.2);
  // Long Petanque court stretching north to the joined back men's restrooms
  createPetanqueCourt(-41.5, -6.2, 6.4, 13.0);
  registerClickable('petanque', -41.5, 1, -6.2, 7.0, 2.2, 13.6);

  // =========================================================================
  // 8. SPORTS COURTS (BASKETBALL, FUTSAL, TAKRAW 1 & 2, VOLLEYBALL)
  // =========================================================================
  // Helper for net + posts
  const addNet = (parent: THREE.Object3D, width: number, height: number, yBase = 0.12) => {
    const postMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 });
    const netMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    for (const sx of [-width / 2, width / 2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, height, 6), postMat);
      post.position.set(sx, yBase + height / 2, 0);
      parent.add(post);
    }
    const net = new THREE.Mesh(new THREE.PlaneGeometry(width, height * 0.42), netMat);
    net.position.set(0, yBase + height * 0.74, 0);
    parent.add(net);
  };

  // สนามบาสเกตบอล (North of Auditorium)
  const bballGroup = new THREE.Group();
  bballGroup.position.set(11.6, 0, -16.8);
  const bballSlab = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.12, 11.0),
    new THREE.MeshStandardMaterial({ map: createBasketballCourtTexture(maxAnisotropy), roughness: 0.75 })
  );
  bballSlab.position.y = 0.06;
  bballSlab.receiveShadow = true;
  bballGroup.add(bballSlab);

  // Twin basketball hoops
  const hoopPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.4 });

  for (const dir of [-1, 1]) {
    const hoop = new THREE.Group();
    const poleB = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.6, 6), hoopPoleMat);
    poleB.position.set(0, 1.3, dir * 5.2);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), boardMat);
    board.position.set(0, 2.35, dir * 4.8);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 2.08, dir * 4.52);
    hoop.add(poleB, board, rim);
    bballGroup.add(hoop);
  }
  setShadowRecursive(bballGroup, true, true);
  campusRoot.add(bballGroup);
  registerClickable('basketball', 11.6, 1.4, -16.8, 7.6, 3, 12);

  // สนามตะกร้อ 1 (East of Auditorium)
  const takraw1 = new THREE.Group();
  takraw1.position.set(20.4, 0, -5.5);
  const t1Slab = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.12, 6.2),
    new THREE.MeshStandardMaterial({ map: createCourtTexture('takraw-teal', maxAnisotropy), roughness: 0.75 })
  );
  t1Slab.position.y = 0.06;
  t1Slab.receiveShadow = true;
  takraw1.add(t1Slab);
  addNet(takraw1, 3.6, 1.15);
  campusRoot.add(takraw1);
  registerClickable('takraw-1', 20.4, 1, -5.5, 4.6, 2.2, 6.8);

  // สนามฟุตซอล (East-Central, south of avenue)
  const futsal = new THREE.Group();
  futsal.position.set(13.5, 0, 10.5);
  const futsalSlab = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.12, 8.2),
    new THREE.MeshStandardMaterial({ map: createCourtTexture('futsal', maxAnisotropy), roughness: 0.78 })
  );
  futsalSlab.position.y = 0.06;
  futsalSlab.receiveShadow = true;
  futsal.add(futsalSlab);
  for (const gz of [-3.7, 3.7]) {
    const gBar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 0.35), goalPostMat);
    gBar.position.set(0, 0.55, gz);
    futsal.add(gBar);
  }
  setShadowRecursive(futsal, true, true);
  campusRoot.add(futsal);
  registerClickable('futsal', 13.5, 1, 10.5, 7, 2.2, 8.8);

  // สนามตะกร้อ 2 (Between Futsal and Volleyball)
  const takraw2 = new THREE.Group();
  takraw2.position.set(14.2, 0, 19.2);
  const t2Slab = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.12, 6.2),
    new THREE.MeshStandardMaterial({ map: createCourtTexture('takraw-blue', maxAnisotropy), roughness: 0.75 })
  );
  t2Slab.position.y = 0.06;
  t2Slab.receiveShadow = true;
  takraw2.add(t2Slab);
  addNet(takraw2, 4.2, 1.15);
  campusRoot.add(takraw2);
  registerClickable('takraw-2', 14.2, 1, 19.2, 5.4, 2.2, 6.8);

  // สนามวอลเลย์บอล (Dual orange-and-blue courts)
  const vball = new THREE.Group();
  vball.position.set(14.2, 0, 27.6);
  const vbSlab = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.12, 7.8),
    new THREE.MeshStandardMaterial({ map: createCourtTexture('volleyball', maxAnisotropy), roughness: 0.75 })
  );
  vbSlab.position.y = 0.06;
  vbSlab.receiveShadow = true;
  vball.add(vbSlab);
  const netLeft = new THREE.Group();
  netLeft.position.x = -1.8;
  addNet(netLeft, 3.2, 1.65);
  const netRight = new THREE.Group();
  netRight.position.x = 1.8;
  addNet(netRight, 3.2, 1.65);
  vball.add(netLeft, netRight);
  campusRoot.add(vball);
  registerClickable('volleyball', 14.2, 1.2, 27.6, 8.2, 2.5, 8.4);

  // =========================================================================
  // 9. RIGHT ZONE: CANTEEN, REFLECTING PONDS, SUPPORT PAVILION & AGRICULTURE PLOT
  // =========================================================================
  const canteen = createCanteen(windowMatWarm, lampBulbMaterial);
  canteen.position.set(34.5, 0, 15.5);
  campusRoot.add(canteen);
  registerClickable('canteen', 34.5, 3.5, 15.5, 10.6, 7.2, 14.2);

  // Cute octagonal pavilion north-west of canteen
  const salaEast = createOctagonalPavilion(lampBulbMaterial);
  salaEast.scale.setScalar(0.82);
  salaEast.position.set(31.2, 0, 4.8);
  campusRoot.add(salaEast);

  // Two turquoise reflecting ponds beside & behind the canteen
  const createPond = (x: number, z: number, w: number, d: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.6, 0.24, d + 0.6),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 })
    );
    rim.position.y = 0.12;
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.14,
        metalness: 0.25,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.26;
    waterMeshes.push(water);
    g.add(rim, water);

    // Little floating lily pads for low-poly charm
    const padMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 });
    for (let i = 0; i < 4; i++) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 7), padMat);
      pad.position.set(
        ((i % 2) - 0.5) * (w * 0.45),
        0.28,
        (Math.floor(i / 2) - 0.5) * (d * 0.45)
      );
      g.add(pad);
    }

    campusRoot.add(g);
  };

  createPond(40.5, 4.8, 3.8, 12.2); // North-East long blue pond
  createPond(42.2, 19.2, 3.2, 7.6); // South-East pond beside canteen

  // Secondary workshop / multipurpose building north of canteen
  const annex = new THREE.Group();
  annex.position.set(33.5, 0, -5.8);
  const annexBody = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 2.8, 4.6),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 })
  );
  annexBody.position.y = 1.4;
  const annexRoof = createGabledRoof(
    5.4,
    8.2,
    1.35,
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, flatShading: true }),
    0xf8fafc
  );
  annexRoof.rotation.y = Math.PI / 2;
  annexRoof.position.y = 2.8;
  for (const wx of [-2.2, -0.7, 0.7, 2.2]) {
    const wPane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.12), windowMatGold);
    wPane.position.set(wx, 1.5, 2.34);
    annex.add(wPane);
  }
  annex.add(annexBody, annexRoof);
  setShadowRecursive(annex, true, true);
  campusRoot.add(annex);

  // แปลงเกษตรพอเพียงและอาคารห้องน้ำชายหลังคาสีเขียว (ย้ายไปไว้หลังถนนด้านหลัง)
  const farmGroup = new THREE.Group();
  farmGroup.position.set(29.0, 0, -33.2);

  const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.96 });
  const cropGreen1 = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.75, flatShading: true });
  const cropGreen2 = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75, flatShading: true });
  const flowerGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65, flatShading: true });
  const woodFenceMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.85 });

  // 6 raised garden beds with lush crops
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const bx = -4.2 + col * 3.2;
      const bz = -2.2 + row * 4.4;
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.34, 3.4), soilMat);
      bed.position.set(bx, 0.17, bz);
      farmGroup.add(bed);

      // Cute crops planted in rows
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const isMarigold = col === 2 && row === 1;
          const isTall = col === 0;
          const crop = isTall
            ? new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 5), cropGreen2)
            : new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.28, 0),
                isMarigold ? flowerGold : (r + c) % 2 === 0 ? cropGreen1 : cropGreen2
              );
          crop.position.set(bx + c * 0.65, isTall ? 0.75 : 0.48, bz + r * 0.95);
          farmGroup.add(crop);
        }
      }
    }
  }

  // อาคารห้องน้ำชายหลังคาสีเขียว ข้างแปลงเกษตร (หลังถนนด้านหลัง)
  const farmRestroomMale = createRestroomBuilding({
    roofColor: 0x16a34a,
    accentColor: 0x15803d,
    plaqueText: 'ห้องน้ำชาย',
    plaqueBg: '#15803d',
    windowMat: windowMatWarm,
    maxAnisotropy,
  });
  farmRestroomMale.scale.set(0.92, 0.95, 0.92);
  farmRestroomMale.position.set(5.8, 0, -0.8);
  farmGroup.add(farmRestroomMale);

  // Small farm irrigation water basin
  const farmPoolRim = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.35, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
  );
  farmPoolRim.position.set(10.6, 0.175, -0.8);
  const farmWater = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.18, metalness: 0.2 })
  );
  farmWater.rotation.x = -Math.PI / 2;
  farmWater.position.set(10.6, 0.37, -0.8);
  waterMeshes.push(farmWater);
  farmGroup.add(farmPoolRim, farmWater);

  // Low wooden fence corners around farm beds
  for (const fx of [-6.0, -2.0, 2.0, 3.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.14), woodFenceMat);
    post.position.set(fx, 0.425, 4.6);
    farmGroup.add(post);
  }
  const fBar = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.1, 0.08), woodFenceMat);
  fBar.position.set(-1.2, 0.65, 4.6);
  farmGroup.add(fBar);

  setShadowRecursive(farmGroup, true, true);
  campusRoot.add(farmGroup);
  registerClickable('agriculture', 27.5, 1.5, -33.2, 11.5, 3.5, 10);
  registerClickable('restroom-male-farm', 34.8, 2, -34.0, 4.6, 4.5, 6);

  // =========================================================================
  // 10. INSTANCED MULTI-PART LOW-POLY TREES AROUND FENCE, CAMPUS & TEMPLE
  // =========================================================================
  const treePositions: [number, number, number][] = [
    // Front fence row (south)
    [-41, 33.2, 1.15],
    [-33, 33.2, 1.05],
    [-25, 33.4, 0.95],
    [-16, 33.0, 1.15],
    [-6, 33.3, 1.25],
    [4, 33.2, 1.0],
    [18, 33.2, 1.15],
    [37.5, 33.2, 1.2],
    [44.5, 32.8, 1.1],
    [47.5, 29.0, 1.1],
    // East perimeter (right zone)
    [47.5, 23, 1.25],
    [47.5, 14, 1.15],
    [47.2, 5, 1.3],
    [47.5, -4, 1.15],
    [47.2, -13, 1.25],
    [46.5, -20, 1.35],
    [45.5, -31, 1.2],
    // North perimeter & farm edges
    [39, -41, 1.3],
    [30, -41.5, 1.15],
    [20, -40.5, 1.2],
    [10, -34, 1.15],
    [-3, -34, 1.25],
    [-21.2, -34.2, 1.15],
    [-24.2, -32.5, 1.1],
    [-37.8, -32.5, 1.2],
    [-44.5, -31, 1.2],
    [-49.5, -18, 1.25],
    // West perimeter inside fence
    [-49.8, -8, 1.15],
    [-49.8, 4, 1.1],
    [-49.8, 14, 1.25],
    [-49.8, 24, 1.05],
    // Temple grounds shade trees (across Outer West Road on far left)
    [-62, -11, 1.35],
    [-70, -11.5, 1.45],
    [-81, -8, 1.35],
    [-82, 4, 1.25],
    [-81, 16, 1.4],
    [-64, 22, 1.3],
    [-74, 24, 1.25],
    // Decorative interior campus shade trees
    [-41.5, 17, 1.0],
    [-42.0, 26, 0.95],
    [21.5, 14, 0.95],
    [29.5, 27, 1.1],
    [38.0, 27, 1.15],
    [36.5, -11.5, 1.55],
    [33.2, -10.8, 1.45],
    [30.5, -12.2, 1.3],
    [-16.5, 5.6, 0.85],
    [6.5, -16.5, 0.95],
  ];

  const treeCount = treePositions.length;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 1.9, 6);
  trunkGeo.translate(0, 0.95, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92, flatShading: true });

  const crown1Geo = new THREE.IcosahedronGeometry(1.45, 0);
  crown1Geo.translate(0, 2.55, 0);
  const crown2Geo = new THREE.DodecahedronGeometry(1.02, 0);
  crown2Geo.translate(0.25, 3.65, -0.15);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, flatShading: true });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crown1Inst = new THREE.InstancedMesh(crown1Geo, crownMat, treeCount);
  const crown2Inst = new THREE.InstancedMesh(crown2Geo, crownMat, treeCount);
  trunkInst.castShadow = true;
  crown1Inst.castShadow = true;
  crown1Inst.receiveShadow = true;
  crown2Inst.castShadow = true;

  const palette = [0x22c55e, 0x16a34a, 0x4ade80, 0x15803d, 0x65a30d, 0x34d399, 0xf472b6];
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    const [tx, tz, baseScale] = treePositions[i];
    const jitter = 0.88 + ((i * 37) % 25) / 100;
    const s = baseScale * jitter;
    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(0, (i * 1.17) % (Math.PI * 2), 0);
    dummy.scale.set(s, s * (0.94 + (i % 4) * 0.05), s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    crown1Inst.setMatrixAt(i, dummy.matrix);
    crown2Inst.setMatrixAt(i, dummy.matrix);

    // Occasional cherry/tabebuia pink blossom tree for cute color pops!
    const hex = i % 11 === 4 ? palette[6] : palette[i % 6];
    colorTmp.setHex(hex);
    crown1Inst.setColorAt(i, colorTmp);
    colorTmp.offsetHSL(0.01, 0.03, 0.06);
    crown2Inst.setColorAt(i, colorTmp);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  crown1Inst.instanceMatrix.needsUpdate = true;
  crown2Inst.instanceMatrix.needsUpdate = true;
  if (crown1Inst.instanceColor) crown1Inst.instanceColor.needsUpdate = true;
  if (crown2Inst.instanceColor) crown2Inst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crown1Inst.computeBoundingSphere();
  crown2Inst.computeBoundingSphere();
  campusRoot.add(trunkInst, crown1Inst, crown2Inst);

  // =========================================================================
  // 11. STREET LAMPS & NIGHT LIGHTING POOLS
  // =========================================================================
  const lampPositions: [number, number][] = [
    // Along front south fence
    [-38, 34.4],
    [-26, 34.4],
    [-14, 34.4],
    [-2, 34.4],
    [10, 34.4],
    [21.5, 34.4],
    [34.5, 34.4],
    // Along West Exit Road inside fence
    [-43.8, 26],
    [-43.8, 16],
    [-43.8, 6],
    // Along Outer West Road beside West Fence & Temple
    [-59.2, 26],
    [-59.2, 12],
    [-59.2, -2],
    [-59.2, -16],
    // Along Central Avenue
    [-32, 4.8],
    [-18, 4.8],
    [-4, 4.8],
    [10, 4.8],
    [20, 4.8],
    // Along East Entrance Road & Canteen
    [22.6, 24],
    [22.6, 14],
    [28.4, 20],
    [28.4, 10],
    // Academic courtyard roads between buildings
    [-24.2, -4],
    [-11.4, -4],
    [2.1, -4],
    [22.5, -2],
    // Walkway behind Building 1 leading to twin Women's Restrooms & Janitor's Office
    [-32.2, -27.5],
    [-32.2, -31.8],
    [-11.2, -27.5],
  ];

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 });
  const lightPoolMat = new THREE.MeshBasicMaterial({
    map: lightPoolTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const [lx, lz] of lampPositions) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 6), poleMat);
    mast.position.y = 1.8;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), poleMat);
    arm.position.set(0.28, 3.55, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lampBulbMaterial);
    bulb.position.set(0.56, 3.45, 0);
    lamp.add(mast, arm, bulb);
    campusRoot.add(lamp);

    // Warm ground glow pool (additive decal visible at dusk/night)
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), lightPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(lx + 0.4, 0.19, lz);
    campusRoot.add(pool);
    lightPoolMeshes.push(pool);
  }

  // Strategic warm PointLights that fade in at night (no shadows -> super fast!)
  const pointLightSpecs: [number, number, number, number][] = [
    [-18, 9.0, -9, 44], // Academic Buildings 1, 2, 3 warm glow
    [12, 8.0, -6, 36], // Auditorium & Basketball
    [34, 7.5, 15, 36], // Canteen warm glow
    [28, 6.5, 35, 34], // Main School Entrance & Sign
    [-20, 7.5, 22, 40], // Football Field & Command Pavilion
    [-70, 8.0, 5, 38], // Thai Temple warm evening glow
  ];
  for (const [px, py, pz, dist] of pointLightSpecs) {
    const pl = new THREE.PointLight(0xffcf6e, 0, dist, 1.5);
    pl.position.set(px, py, pz);
    campusRoot.add(pl);
    nightPointLights.push(pl);
  }

  // =========================================================================
  // 12. ANIMATED LOW-POLY CARS ON ถนน เทิง - เชียงราย
  // =========================================================================
  const carSpecs: { color: number; x: number; dir: 1 | -1; speed: number }[] = [
    { color: 0xf8fafc, x: -34, dir: 1, speed: 7.5 },
    { color: 0xef4444, x: 12, dir: 1, speed: 6.4 },
    { color: 0x3b82f6, x: 46, dir: -1, speed: 8.2 },
    { color: 0xfacc15, x: -66, dir: -1, speed: 6.8 },
    { color: 0x10b981, x: -94, dir: 1, speed: 7.1 },
    { color: 0xf97316, x: 74, dir: -1, speed: 7.6 },
  ];

  const cars: AnimatedCar[] = [];
  for (const spec of carSpecs) {
    const carGroup = createLowPolyCar(spec.color, headlightMaterial, taillightMaterial);
    const laneZ = spec.dir === 1 ? 44.3 : 40.7;
    carGroup.position.set(spec.x, 0.1, laneZ);
    if (spec.dir === -1) carGroup.rotation.y = Math.PI;
    campusRoot.add(carGroup);
    cars.push({
      group: carGroup,
      speed: spec.speed,
      dir: spec.dir,
      laneZ,
      limitX: 118,
    });
  }

  return {
    windowMaterials: [windowMatWarm, windowMatGold],
    lampBulbMaterial,
    headlightMaterial,
    taillightMaterial,
    signLightMaterial,
    lightPoolMeshes,
    nightPointLights,
    flagMesh,
    flagBasePositions,
    cars,
    waterMeshes,
    interactiveProxies,
  };
}
