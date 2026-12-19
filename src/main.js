import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { STYLES, STYLE_MAP, ROOMS, detectRoom } from './styles.js?v=20261219d';
import { createTextures } from './textures.js?v=20261219d';
import { createApartment } from './apartment.js?v=20261219d';

// ============================================================================
// RENDERER, SCENE, CAMERA & LIGHTING SETUP
// ============================================================================
const container = document.getElementById('canvas-wrap');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1a1f2c');

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

RectAreaLightUniformsLib.init();

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.08, 160);

// Lights
const hemiLight = new THREE.HemisphereLight('#ffe7c8', '#4a5568', 0.65);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#ffb870', 2.2);
sunLight.position.set(-14, 11, 20);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 48;
sunLight.shadow.camera.left = -14;
sunLight.shadow.camera.right = 14;
sunLight.shadow.camera.top = 14;
sunLight.shadow.camera.bottom = -14;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// RectAreaLight window bounces (Living Balcony, Kitchen East, Master North/West Corner)
const balconyBounce = new THREE.RectAreaLight('#ffd8a8', 3.4, 4.4, 2.2);
balconyBounce.position.set(2.4, 1.55, 4.85);
balconyBounce.lookAt(2.4, 1.55, 2.0);
scene.add(balconyBounce);

const kitchenBounce = new THREE.RectAreaLight('#ffd8a8', 2.4, 2.2, 1.8);
kitchenBounce.position.set(4.65, 1.55, -2.35);
kitchenBounce.lookAt(2.0, 1.55, -2.35);
scene.add(kitchenBounce);

const masterBounce = new THREE.RectAreaLight('#ffd2a0', 2.8, 2.4, 1.8);
masterBounce.position.set(11.2, 1.55, 7.0);
masterBounce.lookAt(11.2, 1.55, 4.0);
scene.add(masterBounce);

// ============================================================================
// STATE: PER-ROOM STYLES, CAMERA, MOOD, DOLLHOUSE, AUTO-TOUR, RECORDING
// ============================================================================
const roomStyles = {};
ROOMS.forEach((r) => (roomStyles[r.id] = 'minimalist'));

const getStyle = (roomId) => STYLE_MAP[roomStyles[roomId] || 'minimalist'] || STYLES[0];

const TEX = createTextures(renderer);
const apartment = createApartment(scene, TEX, getStyle);
apartment.rebuild();

let currentRoom = 'living';
let viewMode = 'walk'; // 'walk' | 'dollhouse'
let lightingMood = 'sunset'; // 'sunset' | 'day' | 'evening'
let wireframeOn = false;
let teleportTween = null;

// First-person walk state (Living Room looking toward Balcony & Living Room)
const EYE_HEIGHT = 1.58;
const playerPos = new THREE.Vector3(2.4, 1.58, 0.85);
let yaw = Math.PI;
let pitch = -0.02;
let bobPhase = 0;

// Dollhouse orbit state
const dollhouseTarget = new THREE.Vector3(6.2, 0.4, 1.2);
let orbitYaw = 0.65;
let orbitPitch = 0.88;
let orbitDist = 19.5;

// ============================================================================
// CONTINUOUS TIME-OF-DAY & THREE-POINT ARCHITECTURAL LIGHTING
// ============================================================================
const sunMorningCol = new THREE.Color('#fff1d8');
const sunGoldenCol = new THREE.Color('#ffdfb8');
const sunDuskCol = new THREE.Color('#5e77a8');

const hemiSkyDay = new THREE.Color('#b8d4ff');
const hemiSkyNight = new THREE.Color('#384d78');
const hemiGroundDay = new THREE.Color('#8c7a6b');
const hemiGroundNight = new THREE.Color('#1e222b');

const bounceDayCol = new THREE.Color('#e8f2ff');
const bounceGoldenCol = new THREE.Color('#ffd4a0');
const bounceNightCol = new THREE.Color('#4c689c');

const timeSlider = document.getElementById('time-slider');
const timeLabel = document.getElementById('time-label');

function applyTimeOfDay(val0to100) {
  const v = THREE.MathUtils.clamp(Number(val0to100) || 0, 0, 100);
  const state = apartment.setTimeOfDay(v);

  // Sun position from physical sky direction
  sunLight.position.copy(state.sunDir).multiplyScalar(24);

  // Sun color & intensity: morning (0) -> golden hour (58) -> night (100)
  if (v <= 58) {
    const t = v / 58;
    sunLight.color.copy(sunMorningCol).lerp(sunGoldenCol, t);
    sunLight.intensity = THREE.MathUtils.lerp(2.6, 3.2, t);
  } else {
    const t = (v - 58) / 42;
    sunLight.color.copy(sunGoldenCol).lerp(sunDuskCol, Math.min(1, t * 1.25));
    sunLight.intensity = THREE.MathUtils.lerp(3.2, 0.0, Math.pow(t, 1.35));
  }
  sunLight.castShadow = sunLight.intensity > 0.05;

  // Hemisphere fill: crisp sky/ground bounce cooling & dimming at night
  const nightMix = state.nightFactor;
  hemiLight.color.copy(hemiSkyDay).lerp(hemiSkyNight, nightMix);
  hemiLight.groundColor.copy(hemiGroundDay).lerp(hemiGroundNight, nightMix);
  hemiLight.intensity =
    v <= 58
      ? THREE.MathUtils.lerp(0.82, 0.6, v / 58)
      : THREE.MathUtils.lerp(0.6, 0.28, (v - 58) / 42);

  // Window RectAreaLights: crisp daylight -> warm sunset bounce -> soft cool fill at night
  if (v <= 58) {
    const t = v / 58;
    balconyBounce.color.copy(bounceDayCol).lerp(bounceGoldenCol, t);
    kitchenBounce.color.copy(bounceDayCol).lerp(bounceGoldenCol, t);
    masterBounce.color.copy(bounceDayCol).lerp(bounceGoldenCol, t);
    balconyBounce.intensity = THREE.MathUtils.lerp(3.8, 3.4, t);
    kitchenBounce.intensity = THREE.MathUtils.lerp(2.7, 2.4, t);
    masterBounce.intensity = THREE.MathUtils.lerp(3.1, 2.8, t);
  } else {
    const t = (v - 58) / 42;
    balconyBounce.color.copy(bounceGoldenCol).lerp(bounceNightCol, t);
    kitchenBounce.color.copy(bounceGoldenCol).lerp(bounceNightCol, t);
    masterBounce.color.copy(bounceGoldenCol).lerp(bounceNightCol, t);
    balconyBounce.intensity = THREE.MathUtils.lerp(3.4, 0.7, t);
    kitchenBounce.intensity = THREE.MathUtils.lerp(2.4, 0.45, t);
    masterBounce.intensity = THREE.MathUtils.lerp(2.8, 0.55, t);
  }

  // Tone mapping exposure: 1.12 morning -> 1.05 golden hour -> 0.80 night
  renderer.toneMappingExposure =
    v <= 58
      ? THREE.MathUtils.lerp(1.12, 1.05, v / 58)
      : THREE.MathUtils.lerp(1.05, 0.80, (v - 58) / 42);

  // Sync slider & live label
  if (timeSlider && Number(timeSlider.value) !== Math.round(v)) {
    timeSlider.value = String(Math.round(v));
  }
  if (timeLabel) {
    if (v < 35) timeLabel.textContent = 'Morning';
    else if (v < 70) timeLabel.textContent = 'Golden Hour';
    else if (v < 86) timeLabel.textContent = 'Blue Hour';
    else timeLabel.textContent = 'Night';
  }

  // Sync quick mood buttons
  lightingMood = v < 38 ? 'day' : v < 78 ? 'sunset' : 'evening';
  document.querySelectorAll('[data-mood]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mood === lightingMood);
  });
}

function setLightingMood(mood) {
  const presets = { day: 18, sunset: 58, evening: 92 };
  applyTimeOfDay(presets[mood] ?? 58);
}

timeSlider?.addEventListener('input', (e) => {
  applyTimeOfDay(e.target.value);
});

// ============================================================================
// WIREFRAME / BLUEPRINT MODE
// ============================================================================
function applyWireframeState(on) {
  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.isSky || obj.constructor?.name === 'Sky' || obj.material?.uniforms?.sunPosition) return;
    if (Array.isArray(obj.material)) {
      obj.material.forEach((m) => {
        if (m && 'wireframe' in m) m.wireframe = on;
      });
    } else if (obj.material && 'wireframe' in obj.material) {
      obj.material.wireframe = on;
    }
  });
}

function toggleWireframe() {
  wireframeOn = !wireframeOn;
  applyWireframeState(wireframeOn);
  document.getElementById('btn-wireframe')?.classList.toggle('active', wireframeOn);
}

function rebuildApartment() {
  apartment.rebuild();
  if (wireframeOn) applyWireframeState(true);
}

document.getElementById('btn-wireframe')?.addEventListener('click', toggleWireframe);

// ============================================================================
// VIEW MODES (WALK / DOLLHOUSE) & TELEPORT
// ============================================================================
function setViewMode(mode) {
  viewMode = mode;
  const ceilGroup = apartment.getCeilingGroup();
  if (ceilGroup) ceilGroup.visible = mode === 'walk';

  if (mode === 'dollhouse' && document.pointerLockElement) {
    document.exitPointerLock();
  }
  document.getElementById('btn-mode-walk')?.classList.toggle('active', mode === 'walk');
  document.getElementById('btn-mode-dollhouse')?.classList.toggle('active', mode === 'dollhouse');
  document.getElementById('touch-pad')?.classList.toggle('hidden', mode !== 'walk');
}

function startTeleportTween(targetX, targetZ, targetYaw, targetPitch = -0.04) {
  let endYaw = targetYaw;
  let diff = endYaw - yaw;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  endYaw = yaw + diff;

  teleportTween = {
    startPos: playerPos.clone(),
    endPos: new THREE.Vector3(targetX, EYE_HEIGHT, targetZ),
    startYaw: yaw,
    endYaw,
    startPitch: pitch,
    endPitch: targetPitch,
    elapsed: 0,
    duration: 0.65,
  };
}

function teleportToRoom(roomId) {
  const room = ROOMS.find((r) => r.id === roomId);
  if (!room) return;
  stopTour();
  setViewMode('walk');
  startTeleportTween(room.spawn[0], room.spawn[2], room.yaw, -0.04);
}

// ============================================================================
// INPUT: WASD + ARROWS, CLICK-DRAG LOOK, FPS POINTER LOCK, DOLLHOUSE ORBIT
// ============================================================================
const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  keys.add(e.code);

  // Cancel teleport tween immediately if user presses movement keys
  if (
    e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' ||
    e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight'
  ) {
    teleportTween = null;
  }

  // Wireframe / Blueprint toggle shortcut 'T'
  if (e.code === 'KeyT') {
    toggleWireframe();
  }

  // Global Hide / Show UI shortcut 'H'
  if (e.code === 'KeyH') {
    toggleHudHidden();
  }

  // Number shortcuts 1-5 for per-room design style
  if (e.key >= '1' && e.key <= '5') {
    const idx = parseInt(e.key, 10) - 1;
    if (STYLES[idx]) {
      applyStyleToRoom(currentRoom, STYLES[idx].id);
    }
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  teleportTween = null;
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('mouseup', () => {
  isDragging = false;
});

window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === renderer.domElement) {
    if (viewMode === 'walk') {
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-1.15, Math.min(1.15, pitch - e.movementY * 0.0022));
    }
    return;
  }
  if (!isDragging) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;

  if (viewMode === 'walk') {
    yaw -= dx * 0.0042;
    pitch = Math.max(-1.15, Math.min(1.15, pitch - dy * 0.0042));
  } else {
    orbitYaw -= dx * 0.006;
    orbitPitch = Math.max(0.28, Math.min(1.48, orbitPitch + dy * 0.006));
  }
});

renderer.domElement.addEventListener('wheel', (e) => {
  if (viewMode !== 'dollhouse') return;
  e.preventDefault();
  orbitDist = Math.max(7.5, Math.min(30, orbitDist + e.deltaY * 0.012));
}, { passive: false });

// Single-finger touch drag look (Walk) / orbit (Dollhouse)
let activeTouchId = null;
let lastTouchX = 0;
let lastTouchY = 0;

renderer.domElement.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1) {
    activeTouchId = null;
    return;
  }
  e.preventDefault();
  teleportTween = null;
  const t = e.touches[0];
  activeTouchId = t.identifier;
  lastTouchX = t.clientX;
  lastTouchY = t.clientY;
}, { passive: false });

renderer.domElement.addEventListener('touchmove', (e) => {
  if (activeTouchId === null || e.touches.length !== 1) return;
  e.preventDefault();
  const t = e.touches[0];
  const dx = t.clientX - lastTouchX;
  const dy = t.clientY - lastTouchY;
  lastTouchX = t.clientX;
  lastTouchY = t.clientY;

  if (viewMode === 'walk') {
    yaw -= dx * 0.0052;
    pitch = Math.max(-1.15, Math.min(1.15, pitch - dy * 0.0052));
  } else {
    orbitYaw -= dx * 0.0068;
    orbitPitch = Math.max(0.28, Math.min(1.48, orbitPitch + dy * 0.0068));
  }
}, { passive: false });

renderer.domElement.addEventListener('touchend', () => {
  activeTouchId = null;
});
renderer.domElement.addEventListener('touchcancel', () => {
  activeTouchId = null;
});

// Global Hide / Show UI toggle (works on phone & desktop, shortcut 'H')
const hideUiBtn = document.getElementById('btn-hide-ui');
function toggleHudHidden() {
  const hidden = document.body.classList.toggle('hud-hidden');
  if (hideUiBtn) hideUiBtn.textContent = hidden ? 'Show UI' : 'Hide UI';
}
hideUiBtn?.addEventListener('click', toggleHudHidden);

// Collapsible Design panel & Bottom Dock (both default collapsed on mobile <= 900px)
const designPanel = document.querySelector('.design-panel');
const minimapCard = document.querySelector('.minimap-card');
const bottomDock = document.querySelector('.bottom-dock');
const panelToggleBtn = document.getElementById('btn-panel-toggle');
const panelCloseBtn = document.getElementById('btn-panel-close');
const dockToggleBtn = document.getElementById('btn-dock-toggle');

let panelCollapsed = window.innerWidth <= 900;
let dockCollapsed = window.innerWidth <= 900;

function syncPanelAndDock() {
  const isMobile = window.innerWidth <= 900;
  designPanel?.classList.toggle('collapsed', panelCollapsed);
  minimapCard?.classList.toggle('collapsed', panelCollapsed);
  bottomDock?.classList.toggle('collapsed', dockCollapsed);
  panelToggleBtn?.classList.toggle('active', !panelCollapsed);
  dockToggleBtn?.classList.toggle('active', !dockCollapsed);
  document.body.classList.toggle('mobile-panel-open', isMobile && !panelCollapsed);
  document.body.classList.toggle('mobile-dock-open', isMobile && !dockCollapsed);
}

panelToggleBtn?.addEventListener('click', () => {
  panelCollapsed = !panelCollapsed;
  if (!panelCollapsed && window.innerWidth <= 900) {
    dockCollapsed = true;
  }
  syncPanelAndDock();
});

panelCloseBtn?.addEventListener('click', () => {
  panelCollapsed = true;
  syncPanelAndDock();
});

dockToggleBtn?.addEventListener('click', () => {
  dockCollapsed = !dockCollapsed;
  if (!dockCollapsed && window.innerWidth <= 900) {
    panelCollapsed = true;
  }
  syncPanelAndDock();
});

syncPanelAndDock();

// Touch Walk Pad (coarse pointer / touch screens <= 900px in Walk mode)
document.querySelectorAll('.touch-btn[data-key]').forEach((btn) => {
  const code = btn.dataset.key;
  const press = (e) => {
    e.preventDefault();
    teleportTween = null;
    keys.add(code);
    btn.classList.add('pressed');
  };
  const release = () => {
    keys.delete(code);
    btn.classList.remove('pressed');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
});

const fpsBtn = document.getElementById('btn-fps-lock');
fpsBtn?.addEventListener('click', () => {
  if (viewMode !== 'walk') setViewMode('walk');
  if (document.pointerLockElement === renderer.domElement) {
    document.exitPointerLock();
  } else {
    renderer.domElement.requestPointerLock?.();
  }
});

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  fpsBtn?.classList.toggle('active', locked);
  if (fpsBtn) fpsBtn.textContent = locked ? 'FPS Locked (Esc)' : 'FPS Lock';
});

// ============================================================================
// COLLISION DETECTION (SMOOTH WALL-SLIDING)
// ============================================================================
const PLAYER_RADIUS = 0.28;

function collides(x, z) {
  // Global outer apartment safety bounds (X: [-0.05, 13.15], Z: [-5.4, 7.55])
  if (x < -0.05 || x > 13.15 || z < -5.4 || z > 7.55) return true;
  const cols = apartment.getColliders();
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (
      x + PLAYER_RADIUS > c.minX &&
      x - PLAYER_RADIUS < c.maxX &&
      z + PLAYER_RADIUS > c.minZ &&
      z - PLAYER_RADIUS < c.maxZ
    ) {
      return true;
    }
  }
  return false;
}

// ============================================================================
// PER-ROOM DESIGN SWITCHER UI
// ============================================================================
function applyStyleToRoom(roomId, styleId) {
  roomStyles[roomId] = styleId;
  rebuildApartment();
  renderStylePanel();
}

function renderStylePanel() {
  const room = ROOMS.find((r) => r.id === currentRoom) || ROOMS[0];
  const activeStyleId = roomStyles[currentRoom] || 'minimalist';
  const activeStyle = STYLE_MAP[activeStyleId] || STYLES[0];

  const badgeName = document.getElementById('room-badge-name');
  const badgeStyle = document.getElementById('room-badge-style');
  if (badgeName) badgeName.textContent = room.name;
  if (badgeStyle) badgeStyle.textContent = activeStyle.name;

  const list = document.getElementById('style-list');
  if (!list) return;
  list.innerHTML = '';

  STYLES.forEach((st, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `style-card${st.id === activeStyleId ? ' active' : ''}`;
    const note = (st.roomNotes && st.roomNotes[currentRoom]) || st.desc;
    const swatches = st.swatches.map((c) => `<span class="swatch" style="background:${c}"></span>`).join('');
    card.innerHTML = `
      <div class="style-card-top">
        <span class="style-key">${idx + 1}</span>
        <span class="style-name">${st.name}</span>
        <span class="style-swatches">${swatches}</span>
      </div>
      <div class="style-note">${note}</div>
    `;
    card.addEventListener('click', () => applyStyleToRoom(currentRoom, st.id));
    list.appendChild(card);
  });

  document.querySelectorAll('.room-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.room === currentRoom);
  });
}

function updateCurrentRoom(force = false) {
  const detected = detectRoom(playerPos.x, playerPos.z);
  if (force || detected !== currentRoom) {
    currentRoom = detected;
    renderStylePanel();
  }
}

// Build Room Teleport Chips
const chipsWrap = document.getElementById('room-chips');
if (chipsWrap) {
  ROOMS.forEach((r) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'room-chip';
    btn.dataset.room = r.id;
    btn.textContent = r.short;
    btn.addEventListener('click', () => teleportToRoom(r.id));
    chipsWrap.appendChild(btn);
  });
}

document.getElementById('btn-apply-all')?.addEventListener('click', () => {
  const activeId = roomStyles[currentRoom] || 'minimalist';
  ROOMS.forEach((r) => (roomStyles[r.id] = activeId));
  rebuildApartment();
  renderStylePanel();
});

document.getElementById('btn-mix-designs')?.addEventListener('click', () => {
  ROOMS.forEach((r, idx) => {
    roomStyles[r.id] = STYLES[idx % STYLES.length].id;
  });
  rebuildApartment();
  renderStylePanel();
});

document.getElementById('btn-mode-walk')?.addEventListener('click', () => setViewMode('walk'));
document.getElementById('btn-mode-dollhouse')?.addEventListener('click', () => setViewMode('dollhouse'));
document.getElementById('btn-mood-sunset')?.addEventListener('click', () => setLightingMood('sunset'));
document.getElementById('btn-mood-day')?.addEventListener('click', () => setLightingMood('day'));
document.getElementById('btn-mood-evening')?.addEventListener('click', () => setLightingMood('evening'));

// ============================================================================
// INTERACTIVE CLICKABLE FLOORPLAN MINIMAP
// ============================================================================
const minimap = document.getElementById('minimap-canvas');
const mmCtx = minimap ? minimap.getContext('2d') : null;

const MM_MIN_X = -0.4;
const MM_MAX_X = 13.6;
const MM_MIN_Z = -5.8;
const MM_MAX_Z = 8.0;

function worldToMini(x, z) {
  const w = minimap.width;
  const h = minimap.height;
  const px = ((x - MM_MIN_X) / (MM_MAX_X - MM_MIN_X)) * w;
  const py = h - ((z - MM_MIN_Z) / (MM_MAX_Z - MM_MIN_Z)) * h;
  return [px, py];
}

function miniToWorld(px, py) {
  const w = minimap.width;
  const h = minimap.height;
  const x = MM_MIN_X + (px / w) * (MM_MAX_X - MM_MIN_X);
  const z = MM_MIN_Z + ((h - py) / h) * (MM_MAX_Z - MM_MIN_Z);
  return [x, z];
}

function drawMinimap() {
  if (!mmCtx || !minimap) return;
  const w = minimap.width;
  const h = minimap.height;
  mmCtx.clearRect(0, 0, w, h);

  ROOMS.forEach((r) => {
    const [x0, y0] = worldToMini(r.x0, r.z1);
    const [x1, y1] = worldToMini(r.x1, r.z0);
    const st = getStyle(r.id);
    mmCtx.fillStyle = r.id === currentRoom ? 'rgba(255, 210, 130, 0.34)' : 'rgba(255, 255, 255, 0.08)';
    mmCtx.strokeStyle = r.id === currentRoom ? '#ffd282' : 'rgba(255, 255, 255, 0.25)';
    mmCtx.lineWidth = r.id === currentRoom ? 1.8 : 1;

    if (r.id === 'hallway') {
      // L-shaped Hallway: East-West leg (x: 4.8..9.6, z: -1.25..0.05) + North leg (x: 8.4..9.6, z: 0.05..3.6)
      const poly = [
        worldToMini(4.8, -1.25),
        worldToMini(9.6, -1.25),
        worldToMini(9.6, 3.6),
        worldToMini(8.4, 3.6),
        worldToMini(8.4, 0.05),
        worldToMini(4.8, 0.05),
      ];
      mmCtx.beginPath();
      mmCtx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) {
        mmCtx.lineTo(poly[i][0], poly[i][1]);
      }
      mmCtx.closePath();
      mmCtx.fill();
      mmCtx.stroke();
    } else {
      mmCtx.fillRect(x0, y0, x1 - x0, y1 - y0);
      mmCtx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    }

    // Style swatch dot
    mmCtx.fillStyle = st.swatches[1] || '#d8c3a5';
    mmCtx.beginPath();
    mmCtx.arc(x0 + 6, y0 + 6, 2.6, 0, Math.PI * 2);
    mmCtx.fill();

    // Label
    mmCtx.fillStyle = 'rgba(255,255,255,0.78)';
    mmCtx.font = '9px Inter, system-ui, sans-serif';
    mmCtx.textAlign = 'center';
    mmCtx.fillText(r.short, (x0 + x1) / 2, (y0 + y1) / 2 + 3);
  });

  // Player dot & facing cone
  const [px, py] = worldToMini(playerPos.x, playerPos.z);
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const angle = Math.atan2(-fz, fx);

  mmCtx.save();
  mmCtx.translate(px, py);
  mmCtx.fillStyle = 'rgba(255, 210, 130, 0.28)';
  mmCtx.beginPath();
  mmCtx.moveTo(0, 0);
  mmCtx.arc(0, 0, 16, angle - 0.42, angle + 0.42);
  mmCtx.closePath();
  mmCtx.fill();

  mmCtx.fillStyle = '#ffd282';
  mmCtx.beginPath();
  mmCtx.arc(0, 0, 3.8, 0, Math.PI * 2);
  mmCtx.fill();
  mmCtx.restore();
}

minimap?.addEventListener('click', (e) => {
  const rect = minimap.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width) * minimap.width;
  const py = ((e.clientY - rect.top) / rect.height) * minimap.height;
  const [wx, wz] = miniToWorld(px, py);
  if (!collides(wx, wz)) {
    stopTour();
    setViewMode('walk');
    startTeleportTween(wx, wz, yaw, -0.04);
  }
});

// ============================================================================
// GUIDED AUTO-TOUR SPLINE WALKTHROUGH
// ============================================================================
const tourPoints = [
  new THREE.Vector3(2.4, EYE_HEIGHT, 1.2),     // Start Living Room
  new THREE.Vector3(2.4, EYE_HEIGHT, 6.0),     // Balcony
  new THREE.Vector3(2.4, EYE_HEIGHT, 1.8),     // Back into Living Room
  new THREE.Vector3(0.75, EYE_HEIGHT, 0.45),   // Approach Recessed Entrance Alcove
  new THREE.Vector3(0.75, EYE_HEIGHT, -0.35),  // Entrance Alcove view
  new THREE.Vector3(0.95, EYE_HEIGHT, 0.45),   // Clear Deer-Sconce Pillar
  new THREE.Vector3(2.25, EYE_HEIGHT, 0.25),   // Toward Kitchen & Dining
  new THREE.Vector3(2.25, EYE_HEIGHT, -1.25),  // Kitchen & Dining
  new THREE.Vector3(3.45, EYE_HEIGHT, -0.60),  // Right of Dining Table toward Hallway
  new THREE.Vector3(5.4, EYE_HEIGHT, -0.60),   // Enter Gallery Hallway
  new THREE.Vector3(7.4, EYE_HEIGHT, -0.60),   // Hallway at Main Bath
  new THREE.Vector3(7.4, EYE_HEIGHT, -1.95),   // Peek Main Bath
  new THREE.Vector3(7.4, EYE_HEIGHT, -0.60),   // Back to Hallway
  new THREE.Vector3(8.8, EYE_HEIGHT, -0.60),   // Hallway toward Playroom
  new THREE.Vector3(9.15, EYE_HEIGHT, -1.20),  // Playroom Doorway
  new THREE.Vector3(9.6, EYE_HEIGHT, -1.95),   // Peek Playroom
  new THREE.Vector3(9.0, EYE_HEIGHT, -0.60),   // Hallway Junction
  new THREE.Vector3(9.0, EYE_HEIGHT, 1.65),    // Hallway North Leg
  new THREE.Vector3(7.5, EYE_HEIGHT, 1.65),    // Peek Home Office
  new THREE.Vector3(9.0, EYE_HEIGHT, 1.85),    // Cross Hallway North Leg
  new THREE.Vector3(10.6, EYE_HEIGHT, 1.85),   // Kids' Bedroom
  new THREE.Vector3(9.0, EYE_HEIGHT, 1.85),    // Back to Hallway North Leg
  new THREE.Vector3(9.1, EYE_HEIGHT, 3.3),     // Hallway North End
  new THREE.Vector3(10.4, EYE_HEIGHT, 4.6),    // Master Suite
  new THREE.Vector3(7.9, EYE_HEIGHT, 4.65),    // Master Ensuite
  new THREE.Vector3(9.6, EYE_HEIGHT, 4.35),    // Return through Master
  new THREE.Vector3(9.1, EYE_HEIGHT, 3.3),     // Hallway North End (Return)
  new THREE.Vector3(9.0, EYE_HEIGHT, -0.60),   // Hallway Junction (Return)
  new THREE.Vector3(5.4, EYE_HEIGHT, -0.60),   // Gallery Hallway (Return)
  new THREE.Vector3(3.45, EYE_HEIGHT, -0.35),  // Past Dining Table (Return)
  new THREE.Vector3(2.4, EYE_HEIGHT, 1.2),     // Back to Living Room
];

const tourCurve = new THREE.CatmullRomCurve3(tourPoints, false, 'catmullrom', 0.35);
const tourSpeeds = [1.0, 1.6, 2.4];
let tourSpeedIdx = 0;
let tourPlaying = false;
let tourT = 0;
const TOUR_BASE_DURATION = 60; // seconds at 1x

const btnTourPlay = document.getElementById('btn-tour-play');
const btnTourSpeed = document.getElementById('btn-tour-speed');
const tourScrubber = document.getElementById('tour-scrubber');
const tourFill = document.getElementById('tour-progress-fill');

function stopTour() {
  tourPlaying = false;
  if (btnTourPlay) btnTourPlay.textContent = 'Play Tour';
}

btnTourPlay?.addEventListener('click', () => {
  teleportTween = null;
  if (!tourPlaying && viewMode !== 'walk') setViewMode('walk');
  tourPlaying = !tourPlaying;
  if (tourPlaying && tourT >= 0.995) tourT = 0;
  btnTourPlay.textContent = tourPlaying ? 'Pause Tour' : 'Play Tour';
});

btnTourSpeed?.addEventListener('click', () => {
  tourSpeedIdx = (tourSpeedIdx + 1) % tourSpeeds.length;
  btnTourSpeed.textContent = `${tourSpeeds[tourSpeedIdx]}x`;
});

tourScrubber?.addEventListener('click', (e) => {
  teleportTween = null;
  const rect = tourScrubber.getBoundingClientRect();
  tourT = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  if (tourFill) tourFill.style.width = `${(tourT * 100).toFixed(1)}%`;
  const pos = tourCurve.getPointAt(tourT);
  const ahead = tourCurve.getPointAt(Math.min(1, tourT + 0.015));
  playerPos.copy(pos);
  yaw = Math.atan2(-(ahead.x - pos.x), -(ahead.z - pos.z));
  updateCurrentRoom();
});

// ============================================================================
// WEBM VIDEO RECORDER (canvas.captureStream(30) + MediaRecorder)
// ============================================================================
let mediaRecorder = null;
let recordedChunks = [];
const btnRecord = document.getElementById('btn-record-video');

btnRecord?.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    btnRecord.classList.remove('recording');
    btnRecord.textContent = 'Record WebM';
    return;
  }

  try {
    const stream = renderer.domElement.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    mediaRecorder = new MediaRecorder(stream, { mimeType });
    recordedChunks = [];

    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tel-aviv-apartment-tour-${Date.now()}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    };

    mediaRecorder.start();
    btnRecord.classList.add('recording');
    btnRecord.textContent = 'Stop Rec';
  } catch (err) {
    console.error('Video recording failed:', err);
  }
});

// ============================================================================
// RESIZE & ANIMATION LOOP
// ============================================================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
renderStylePanel();
setLightingMood('sunset');

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (viewMode === 'walk') {
    if (teleportTween) {
      teleportTween.elapsed += dt;
      const rawT = Math.min(1, teleportTween.elapsed / teleportTween.duration);
      // Smooth cubic ease-in-out
      const ease = rawT < 0.5
        ? 4 * rawT * rawT * rawT
        : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
      playerPos.lerpVectors(teleportTween.startPos, teleportTween.endPos, ease);
      yaw = THREE.MathUtils.lerp(teleportTween.startYaw, teleportTween.endYaw, ease);
      pitch = THREE.MathUtils.lerp(teleportTween.startPitch, teleportTween.endPitch, ease);
      bobPhase = 0;
      if (rawT >= 1) {
        teleportTween = null;
        updateCurrentRoom(true);
      }
    } else if (tourPlaying) {
      tourT += (dt / TOUR_BASE_DURATION) * tourSpeeds[tourSpeedIdx];
      if (tourT >= 1) {
        tourT = 1;
        stopTour();
      }
      if (tourFill) tourFill.style.width = `${(tourT * 100).toFixed(1)}%`;

      const pos = tourCurve.getPointAt(tourT);
      const ahead = tourCurve.getPointAt(Math.min(1, tourT + 0.018));
      playerPos.copy(pos);
      const targetYaw = Math.atan2(-(ahead.x - pos.x), -(ahead.z - pos.z));
      let diff = targetYaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * Math.min(1, dt * 3.5);
      pitch += (-0.05 - pitch) * Math.min(1, dt * 3.0);
      bobPhase += dt * 7.5;
    } else {
      // Manual WASD + Arrow walking
      const forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

      if (forward !== 0 || strafe !== 0) {
        const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 4.4 : 2.55;
        const fx = -Math.sin(yaw);
        const fz = -Math.cos(yaw);
        const rx = Math.cos(yaw);
        const rz = -Math.sin(yaw);

        let mx = fx * forward + rx * strafe;
        let mz = fz * forward + rz * strafe;
        const len = Math.hypot(mx, mz) || 1;
        mx = (mx / len) * speed * dt;
        mz = (mz / len) * speed * dt;

        // Smooth wall-sliding (check X and Z independently)
        if (!collides(playerPos.x + mx, playerPos.z)) playerPos.x += mx;
        if (!collides(playerPos.x, playerPos.z + mz)) playerPos.z += mz;
        bobPhase += dt * (speed > 3 ? 11.5 : 8.2);
      } else {
        bobPhase = 0;
      }
    }

    const bobY = bobPhase > 0 ? Math.sin(bobPhase) * 0.022 : 0;
    camera.position.set(playerPos.x, EYE_HEIGHT + bobY, playerPos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.rotation.z = 0;

    updateCurrentRoom();
  } else {
    // 3D Dollhouse orbit camera
    const cx = dollhouseTarget.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitDist;
    const cy = dollhouseTarget.y + Math.sin(orbitPitch) * orbitDist;
    const cz = dollhouseTarget.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitDist;
    camera.position.set(cx, cy, cz);
    camera.lookAt(dollhouseTarget);
  }

  drawMinimap();
  renderer.render(scene, camera);
}

animate();
