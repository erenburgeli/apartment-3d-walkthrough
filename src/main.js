import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { STYLES, STYLE_MAP, ROOMS, detectRoom } from './styles.js';
import { createTextures } from './textures.js';
import { createApartment } from './apartment.js';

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

// RectAreaLight window bounces (Balcony & Master Corner Window)
const balconyBounce = new THREE.RectAreaLight('#ffd8a8', 3.4, 4.4, 2.2);
balconyBounce.position.set(2.4, 1.35, 5.35);
balconyBounce.lookAt(2.4, 1.2, 2.2);
scene.add(balconyBounce);

const masterBounce = new THREE.RectAreaLight('#ffd2a0', 2.8, 2.2, 1.8);
masterBounce.position.set(-8.45, 1.45, 7.1);
masterBounce.lookAt(-6.0, 1.2, 6.8);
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

// First-person walk state
const EYE_HEIGHT = 1.58;
const playerPos = new THREE.Vector3(...ROOMS[0].spawn);
let yaw = ROOMS[0].yaw;
let pitch = -0.04;
let bobPhase = 0;

// Dollhouse orbit state
const dollhouseTarget = new THREE.Vector3(-2.0, 0.5, 2.0);
let orbitYaw = 0.65;
let orbitPitch = 0.88;
let orbitDist = 17.5;

// ============================================================================
// LIGHTING MOOD
// ============================================================================
function setLightingMood(mood) {
  lightingMood = mood;
  apartment.setSkyMood(mood);

  if (mood === 'day') {
    hemiLight.color.set('#e8f4ff');
    hemiLight.groundColor.set('#6b7280');
    hemiLight.intensity = 0.85;
    sunLight.color.set('#fff6e4');
    sunLight.intensity = 2.6;
    sunLight.position.set(-10, 22, 16);
    balconyBounce.color.set('#eaf4ff');
    balconyBounce.intensity = 4.0;
    masterBounce.color.set('#eaf4ff');
    masterBounce.intensity = 3.2;
    renderer.toneMappingExposure = 1.12;
  } else if (mood === 'evening') {
    hemiLight.color.set('#384d78');
    hemiLight.groundColor.set('#1e222b');
    hemiLight.intensity = 0.35;
    sunLight.color.set('#7a9ad6');
    sunLight.intensity = 0.35;
    balconyBounce.color.set('#4c689c');
    balconyBounce.intensity = 0.8;
    masterBounce.color.set('#4c689c');
    masterBounce.intensity = 0.6;
    renderer.toneMappingExposure = 0.96;
  } else {
    hemiLight.color.set('#ffe7c8');
    hemiLight.groundColor.set('#4a5568');
    hemiLight.intensity = 0.65;
    sunLight.color.set('#ffb870');
    sunLight.intensity = 2.2;
    sunLight.position.set(-14, 11, 20);
    balconyBounce.color.set('#ffd8a8');
    balconyBounce.intensity = 3.4;
    masterBounce.color.set('#ffd2a0');
    masterBounce.intensity = 2.8;
    renderer.toneMappingExposure = 1.08;
  }

  document.querySelectorAll('[data-mood]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mood === mood);
  });
}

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
}

function teleportToRoom(roomId) {
  const room = ROOMS.find((r) => r.id === roomId);
  if (!room) return;
  stopTour();
  setViewMode('walk');
  playerPos.set(room.spawn[0], EYE_HEIGHT, room.spawn[2]);
  yaw = room.yaw;
  pitch = -0.04;
  updateCurrentRoom(true);
}

// ============================================================================
// INPUT: WASD + ARROWS, CLICK-DRAG LOOK, FPS POINTER LOCK, DOLLHOUSE ORBIT
// ============================================================================
const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  keys.add(e.code);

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
  // Global outer apartment safety bounds
  if (x < -8.45 || x > 4.65 || z < -3.65 || z > 8.05) return true;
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
  apartment.rebuild();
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
  apartment.rebuild();
  renderStylePanel();
});

document.getElementById('btn-mix-designs')?.addEventListener('click', () => {
  ROOMS.forEach((r, idx) => {
    roomStyles[r.id] = STYLES[idx % STYLES.length].id;
  });
  apartment.rebuild();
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

const MM_MIN_X = -9.2;
const MM_MAX_X = 5.4;
const MM_MIN_Z = -4.4;
const MM_MAX_Z = 8.8;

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
    mmCtx.fillRect(x0, y0, x1 - x0, y1 - y0);
    mmCtx.strokeRect(x0, y0, x1 - x0, y1 - y0);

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
    playerPos.set(wx, EYE_HEIGHT, wz);
    updateCurrentRoom(true);
  }
});

// ============================================================================
// GUIDED AUTO-TOUR SPLINE WALKTHROUGH
// ============================================================================
const tourPoints = [
  new THREE.Vector3(2.15, EYE_HEIGHT, 1.35),   // Living Room
  new THREE.Vector3(2.40, EYE_HEIGHT, 4.20),   // Toward Balcony
  new THREE.Vector3(2.40, EYE_HEIGHT, 6.20),   // Sun Balcony
  new THREE.Vector3(2.40, EYE_HEIGHT, 3.00),   // Back through Living
  new THREE.Vector3(1.85, EYE_HEIGHT, -0.45),  // Kitchen & Dining
  new THREE.Vector3(0.45, EYE_HEIGHT, 0.82),   // Enter Hallway
  new THREE.Vector3(-2.95, EYE_HEIGHT, 0.82),  // Hallway Gallery
  new THREE.Vector3(-2.95, EYE_HEIGHT, -0.65), // Main Bathroom
  new THREE.Vector3(-2.95, EYE_HEIGHT, 0.82),  // Back to Hallway
  new THREE.Vector3(-4.60, EYE_HEIGHT, 0.82),  // West Hallway
  new THREE.Vector3(-5.95, EYE_HEIGHT, 0.55),  // Playroom
  new THREE.Vector3(-4.60, EYE_HEIGHT, 0.82),  // North Corridor
  new THREE.Vector3(-4.60, EYE_HEIGHT, 3.05),  // Corridor Mid
  new THREE.Vector3(-5.95, EYE_HEIGHT, 3.05),  // Kids Bedroom
  new THREE.Vector3(-4.60, EYE_HEIGHT, 3.05),  // Corridor
  new THREE.Vector3(-3.00, EYE_HEIGHT, 2.95),  // Home Office
  new THREE.Vector3(-4.60, EYE_HEIGHT, 3.20),  // Toward Master
  new THREE.Vector3(-4.65, EYE_HEIGHT, 5.40),  // Master Entry
  new THREE.Vector3(-5.30, EYE_HEIGHT, 6.10),  // Master Suite
  new THREE.Vector3(-3.30, EYE_HEIGHT, 5.90),  // Master Ensuite
];

const tourCurve = new THREE.CatmullRomCurve3(tourPoints, false, 'catmullrom', 0.35);
const tourSpeeds = [1.0, 1.6, 2.4];
let tourSpeedIdx = 0;
let tourPlaying = false;
let tourT = 0;
const TOUR_BASE_DURATION = 52; // seconds at 1x

const btnTourPlay = document.getElementById('btn-tour-play');
const btnTourSpeed = document.getElementById('btn-tour-speed');
const tourScrubber = document.getElementById('tour-scrubber');
const tourFill = document.getElementById('tour-progress-fill');

function stopTour() {
  tourPlaying = false;
  if (btnTourPlay) btnTourPlay.textContent = 'Play Tour';
}

btnTourPlay?.addEventListener('click', () => {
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
    if (tourPlaying) {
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
