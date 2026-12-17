import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMPUS_LOCATIONS, CampusLocation, OVERVIEW_CAMERA } from '../data/campusData';
import { buildSchoolCampus, CampusDynamicHandles } from './builders';

export interface ProjectedLabel {
  id: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface SchoolSceneCallbacks {
  onSelectLocation: (id: string) => void;
  onProjectLabels: (projected: ProjectedLabel[]) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

// Reusable scratch vectors outside animation loop (Zero GC)
const _projVec = new THREE.Vector3();
const _skyColor = new THREE.Color();
const _fogColor = new THREE.Color();
const _sunColor = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _daySky = new THREE.Color(0x7dd3fc);
const _dawnSky = new THREE.Color(0xfdba74);
const _sunsetSky = new THREE.Color(0xfb7185);
const _nightSky = new THREE.Color(0x0b1530);

const _daySun = new THREE.Color(0xfffbeb);
const _warmSun = new THREE.Color(0xff9e5e);
const _moonLight = new THREE.Color(0x93c5fd);

const _dayHemiSky = new THREE.Color(0xbae6fd);
const _nightHemiSky = new THREE.Color(0x1e3a8a);
const _dayHemiGround = new THREE.Color(0x3f6212);
const _nightHemiGround = new THREE.Color(0x0f172a);

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SchoolScene {
  private container: HTMLElement;
  private callbacks: SchoolSceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private handles: CampusDynamicHandles;

  // Lighting & sky elements
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;
  private sunMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private stars: THREE.Points;
  private clouds: THREE.Group[] = [];

  // Camera flight state
  private flyActive = false;
  private flyTargetPos = new THREE.Vector3(...OVERVIEW_CAMERA.position);
  private flyTargetLook = new THREE.Vector3(...OVERVIEW_CAMERA.target);

  // Time of day state (0..24 hours)
  private timeOfDay = 10.5;
  private autoCycle = false;

  // Interaction
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;

  // Loop & lifecycle
  private frameId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private disposed = false;
  private projectedBuffer: ProjectedLabel[];

  constructor(container: HTMLElement, callbacks: SchoolSceneCallbacks, initialTime = 10.5) {
    this.container = container;
    this.callbacks = callbacks;
    this.timeOfDay = initialTime;
    this.isSoftwareGl = detectSoftwareGl();

    this.projectedBuffer = CAMPUS_LOCATIONS.map((loc) => ({
      id: loc.id,
      x: 0,
      y: 0,
      visible: false,
    }));

    // 1. Renderer setup (Three.js Skill r160+ standards)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    // 2. Scene & Procedural Studio Environment
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dd3fc);
    this.fog = new THREE.FogExp2(0x7dd3fc, 0.0022);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // 3. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 560);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 11;
    this.controls.maxDistance = 195;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.455;
    this.controls.update();

    // Cancel camera flight immediately whenever the user starts orbiting/panning/zooming
    this.controls.addEventListener('start', () => {
      this.flyActive = false;
    });

    // 4. Lighting Rig (Key Sun/Moon + Hemisphere Fill + Subtle Rim)
    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x3f6212, 0.85);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    this.dirLight.position.set(42, 75, 40);
    this.dirLight.target.position.set(-10, 0, 4);
    this.scene.add(this.dirLight.target);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 260;
    const d = 105;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.03;
    this.scene.add(this.dirLight);

    this.fillLight = new THREE.DirectionalLight(0xc7d2fe, 0.35);
    this.fillLight.position.set(-45, 28, -38);
    this.scene.add(this.fillLight);

    // 5. Celestial Props (Sun, Moon, Stars, Puffy Low-Poly Clouds)
    this.sunMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(4.2, 1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    this.scene.add(this.sunMesh);

    this.moonMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.2, 1),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    this.scene.add(this.moonMesh);

    this.stars = this.createStarfield();
    this.scene.add(this.stars);
    this.createLowPolyClouds();

    // 6. Build the 3D Campus
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.handles = buildSchoolCampus(this.scene, maxAnisotropy);

    // Configure raycaster for Layer 1 proxy hitboxes
    this.raycaster.layers.set(1);

    // Apply initial time of day
    this.applyTimeOfDay(this.timeOfDay);

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();

    // Start render loop
    this.lastTime = performance.now();
    this.tick();
  }

  private createStarfield(): THREE.Points {
    const count = 320;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * (Math.PI * 0.42);
      const r = 195 + Math.random() * 45;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) + 18;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfefce8,
      size: 1.5,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    return new THREE.Points(geo, mat);
  }

  private createLowPolyClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      flatShading: true,
      transparent: true,
      opacity: 0.88,
    });

    const cloudSpecs: [number, number, number, number][] = [
      [-48, 36, -34, 1.3],
      [-8, 41, -46, 1.5],
      [38, 38, -30, 1.2],
      [62, 34, 10, 1.1],
      [-58, 35, 16, 1.15],
    ];

    for (const [cx, cy, cz, scale] of cloudSpecs) {
      const g = new THREE.Group();
      const puffs: [number, number, number, number][] = [
        [0, 0, 0, 2.4],
        [-2.1, -0.35, 0.2, 1.75],
        [2.2, -0.3, -0.1, 1.85],
        [0.6, 0.8, 0.3, 1.5],
      ];
      for (const [px, py, pz, r] of puffs) {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), cloudMat);
        m.position.set(px, py, pz);
        g.add(m);
      }
      g.position.set(cx, cy, cz);
      g.scale.setScalar(scale);
      g.userData.speed = 0.65 + Math.random() * 0.55;
      this.scene.add(g);
      this.clouds.push(g);
    }
  }

  public setTimeOfDay(hours: number) {
    this.timeOfDay = ((hours % 24) + 24) % 24;
    this.applyTimeOfDay(this.timeOfDay);
  }

  public setAutoCycle(enabled: boolean) {
    this.autoCycle = enabled;
  }

  public getTimeOfDay(): number {
    return this.timeOfDay;
  }

  public flyToLocation(loc: CampusLocation) {
    this.flyTargetPos.set(...loc.cameraPos);
    this.flyTargetLook.set(...loc.target);
    this.flyActive = true;
  }

  public resetView() {
    this.flyTargetPos.set(...OVERVIEW_CAMERA.position);
    this.flyTargetLook.set(...OVERVIEW_CAMERA.target);
    this.flyActive = true;
  }

  private applyTimeOfDay(hours: number) {
    // Sun elevation: rises at 6:00, peaks at 12:00, sets at 18:00
    const sunAngle = ((hours - 6) / 24) * Math.PI * 2;
    const sunSin = Math.sin(sunAngle); // +1 at noon, 0 at 6 & 18, -1 at midnight
    const sunCos = Math.cos(sunAngle);

    const orbitR = 115;
    const sunX = -sunCos * orbitR;
    const sunY = sunSin * orbitR;
    const sunZ = 34;

    this.sunMesh.position.set(sunX, sunY, sunZ);
    this.sunMesh.visible = sunY > -10;

    // Moon opposite to sun
    const moonX = -sunX;
    const moonY = -sunY;
    const moonZ = -26;
    this.moonMesh.position.set(moonX, moonY, moonZ);
    this.moonMesh.visible = moonY > -10;

    // Normalized factors
    // daylight: 0 at night, 1 at full day
    const daylight = THREE.MathUtils.smoothstep(sunSin, -0.18, 0.25);
    // nightFactor: 1 at night, 0 at full day
    const nightFactor = 1 - daylight;
    // Golden hour warmth peaks around sunrise (6:00) & sunset (18:00)
    const twilight = Math.exp(-Math.pow(sunSin / 0.22, 2));
    const isSunset = hours >= 12;

    // Sky & fog color blending
    _skyColor.copy(_nightSky).lerp(_daySky, daylight);
    if (twilight > 0.02) {
      _skyColor.lerp(isSunset ? _sunsetSky : _dawnSky, twilight * 0.62);
    }
    _fogColor.copy(_skyColor);
    (this.scene.background as THREE.Color).copy(_skyColor);
    this.fog.color.copy(_fogColor);
    this.fog.density = THREE.MathUtils.lerp(0.0022, 0.0034, nightFactor);

    // Directional key light tracks sun during day, soft cool moon at night
    if (sunSin >= -0.05) {
      this.dirLight.position.set(sunX * 0.65, Math.max(14, sunY * 0.72), 34);
      _sunColor.copy(_daySun).lerp(_warmSun, twilight * 0.85);
      this.dirLight.color.copy(_sunColor);
      this.dirLight.intensity = THREE.MathUtils.lerp(0.35, 1.95, daylight);
    } else {
      this.dirLight.position.set(moonX * 0.55, Math.max(26, moonY * 0.65), -24);
      this.dirLight.color.copy(_moonLight);
      this.dirLight.intensity = 0.52;
    }

    // Hemisphere & Environment intensity
    _hemiSky.copy(_nightHemiSky).lerp(_dayHemiSky, daylight);
    _hemiGround.copy(_nightHemiGround).lerp(_dayHemiGround, daylight);
    this.hemiLight.color.copy(_hemiSky);
    this.hemiLight.groundColor.copy(_hemiGround);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.42, 0.92, daylight);
    this.fillLight.intensity = THREE.MathUtils.lerp(0.18, 0.36, daylight);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.18, 0.58, daylight);

    // Stars opacity
    const starMat = this.stars.material as THREE.PointsMaterial;
    starMat.opacity = THREE.MathUtils.smoothstep(nightFactor, 0.35, 0.95) * 0.92;

    // Cloud tint
    const cloudBrightness = THREE.MathUtils.lerp(0.24, 1.0, daylight);
    for (const c of this.clouds) {
      const firstMesh = c.children[0] as THREE.Mesh;
      if (firstMesh) {
        const mat = firstMesh.material as THREE.MeshStandardMaterial;
        mat.color.setRGB(
          cloudBrightness + twilight * 0.18,
          cloudBrightness + twilight * 0.04,
          cloudBrightness
        );
      }
    }

    // === NIGHT BUILDING WINDOWS, STREET LAMPS & CAR LIGHTS ===
    const lampGlow = THREE.MathUtils.smoothstep(nightFactor, 0.2, 0.82);

    for (const wMat of this.handles.windowMaterials) {
      wMat.emissiveIntensity = lampGlow * 2.25;
      // Slightly darken unlit daytime window glass vs glowing warm night windows
      wMat.color.setHex(lampGlow > 0.45 ? 0xfef08a : 0x38bdf8);
    }

    this.handles.lampBulbMaterial.emissiveIntensity = 0.12 + lampGlow * 3.2;
    this.handles.headlightMaterial.emissiveIntensity = 0.15 + lampGlow * 3.0;
    this.handles.taillightMaterial.emissiveIntensity = 0.25 + lampGlow * 2.4;
    this.handles.signLightMaterial.emissiveIntensity = 0.04 + lampGlow * 0.95;

    // Ground radial light pools under every street lamp
    if (this.handles.lightPoolMeshes.length > 0) {
      const poolMat = this.handles.lightPoolMeshes[0].material as THREE.MeshBasicMaterial;
      poolMat.opacity = lampGlow * 0.82;
    }

    // Real warm point light pools illuminating buildings, track, canteen, and roads at night
    for (const pl of this.handles.nightPointLights) {
      pl.intensity = lampGlow * 28;
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    // Only treat as a click if pointer didn't drag to orbit
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(this.handles.interactiveProxies, false);
    if (hits.length > 0) {
      const locId = hits[0].object.userData.locationId as string | undefined;
      if (locId) {
        this.callbacks.onSelectLocation(locId);
      }
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 70) return;
    this.lastHoverCheck = now;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(this.handles.interactiveProxies, false);
    this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.();
  };

  private handleContextRestored = () => {
    this.callbacks.onContextRestored?.();
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    // 1. Auto Day/Night progression if enabled
    if (this.autoCycle) {
      this.timeOfDay = (this.timeOfDay + dt * 0.9) % 24;
      this.applyTimeOfDay(this.timeOfDay);
    }

    // 2. Smooth exponential camera flight
    if (this.flyActive) {
      const lambda = 4.6;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.flyTargetPos.x, lambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.flyTargetPos.y, lambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.flyTargetPos.z, lambda, dt);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.flyTargetLook.x, lambda, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.flyTargetLook.y, lambda, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.flyTargetLook.z, lambda, dt);

      if (
        this.camera.position.distanceTo(this.flyTargetPos) < 0.25 &&
        this.controls.target.distanceTo(this.flyTargetLook) < 0.15
      ) {
        this.flyActive = false;
      }
    }

    this.controls.update();

    // 3. Animate waving Thai flag
    const posAttr = this.handles.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.handles.flagBasePositions;
    for (let i = 0; i < posAttr.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const waveFactor = bx / 3.1; // 0 at pole, 1 at free end
      const wz = Math.sin(bx * 2.4 - this.elapsed * 4.5) * 0.16 * waveFactor;
      const wy = by + Math.cos(bx * 1.8 - this.elapsed * 3.2) * 0.04 * waveFactor;
      posAttr.setXYZ(i, bx, wy, wz);
    }
    posAttr.needsUpdate = true;

    // 4. Animate low-poly cars along ถนน เทิง - เชียงราย
    for (const car of this.handles.cars) {
      car.group.position.x += car.dir * car.speed * dt;
      if (car.dir === 1 && car.group.position.x > car.limitX) {
        car.group.position.x = -car.limitX;
      } else if (car.dir === -1 && car.group.position.x < -car.limitX) {
        car.group.position.x = car.limitX;
      }
    }

    // 5. Gently drift clouds
    for (const c of this.clouds) {
      c.position.x += (c.userData.speed as number) * dt;
      if (c.position.x > 130) c.position.x = -130;
    }

    // 6. Render scene
    this.renderer.render(this.scene, this.camera);

    // 7. Project 3D floating label anchors to 2D screen positions
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    for (let i = 0; i < CAMPUS_LOCATIONS.length; i++) {
      const loc = CAMPUS_LOCATIONS[i];
      _projVec.set(loc.labelPos[0], loc.labelPos[1], loc.labelPos[2]);
      _projVec.project(this.camera);

      const inFront = _projVec.z < 1 && _projVec.z > -1;
      const sx = (_projVec.x * 0.5 + 0.5) * w;
      const sy = (-_projVec.y * 0.5 + 0.5) * h;
      const onScreen = inFront && sx > -120 && sx < w + 120 && sy > -60 && sy < h + 60;

      this.projectedBuffer[i].x = sx;
      this.projectedBuffer[i].y = sy;
      this.projectedBuffer[i].visible = onScreen;
    }
    this.callbacks.onProjectLabels(this.projectedBuffer);

    // Schedule next frame safely
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
