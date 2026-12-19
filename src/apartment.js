import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { createLivingModels } from './models-living.js?v=20261219c';
import { createLivingCoreModels } from './models-balcony-living.js?v=20261219c';
import { createKitchenModels } from './models-kitchen.js?v=20261219c';
import { createBedroomModels } from './models-bedrooms.js?v=20261219c';
import { createBathOfficeModels } from './models-bath-office.js?v=20261219c';

export function createApartment(scene, TEX, getStyle) {
  const H = 2.80;
  const WALL_T = 0.14;

  // --- 1. SHARED MATERIALS & CTX ---
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#e8f6f8',
    metalness: 0,
    roughness: 0.05,
    transmission: 0.9,
    thickness: 0.1,
    ior: 1.5,
    reflectivity: 0.55,
    clearcoat: 0.2,
    clearcoatRoughness: 0.08,
    attenuationColor: new THREE.Color('#c8ebe5'),
    attenuationDistance: 2.5,
    transparent: true,
    side: THREE.DoubleSide,
  });

  const frostedGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#edf5f7',
    metalness: 0,
    roughness: 0.44,
    transmission: 0.62,
    thickness: 0.06,
    ior: 1.48,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });

  const mirrorMat = new THREE.MeshStandardMaterial({
    color: '#e8f0f2',
    metalness: 0.96,
    roughness: 0.04,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e6e9ee',
    metalness: 0.92,
    roughness: 0.12,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#b8bec6',
    metalness: 0.82,
    roughness: 0.25,
  });

  const curtainMat = new THREE.MeshPhysicalMaterial({
    color: '#fbfaf7',
    roughness: 0.88,
    metalness: 0,
    transmission: 0.28,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
  });

  const aoMat = new THREE.MeshBasicMaterial({
    map: TEX?.ao_shadow || null,
    color: TEX?.ao_shadow ? '#ffffff' : '#1a1a1a',
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const sharedMats = new Set([glassMat, frostedGlassMat, mirrorMat, chromeMat, steelMat, curtainMat, aoMat]);

  const matStd = (color, roughness = 0.72, metalness = 0.04, extra = {}) =>
    color && typeof color === 'object' && !color.isColor
      ? new THREE.MeshStandardMaterial(color)
      : new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const ctx = {
    H,
    aptGroup: null,
    ceilingGroup: null,
    glassMat,
    frostedGlassMat,
    mirrorMat,
    chromeMat,
    steelMat,
    curtainMat,
    aoMat,
    matStd,
    addBox: null,
    addRBox: null,
    addCyl: null,
    addTube: null,
    addAO: null,
    place: null,
  };

  ctx.addBox = (w, h, d, mat, x = 0, y = 0, z = 0, parent = ctx.aptGroup, cast = true, recv = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  ctx.addRBox = (w, h, d, r, seg, mat, x = 0, y = 0, z = 0, parent = ctx.aptGroup, cast = true, recv = true) => {
    const cr = Math.min(r || 0.02, w * 0.45, h * 0.45, d * 0.45);
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg || 3, cr), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  ctx.addCyl = (rt, rb, h, seg, mat, x = 0, y = 0, z = 0, parent = ctx.aptGroup, cast = true, recv = true) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  ctx.addTube = (pts, r, mat, parent = ctx.aptGroup, cast = true, recv = true) => {
    const vecs = pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2])));
    const curve = new THREE.CatmullRomCurve3(vecs);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, vecs.length * 8), r, 10, false), mat);
    m.castShadow = cast;
    m.receiveShadow = recv;
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  ctx.addAO = (w, d, x, z, parent = ctx.aptGroup, op = 0.45) => {
    const mat = op === aoMat.opacity ? aoMat : Object.assign(aoMat.clone(), { opacity: op });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.004, z);
    m.renderOrder = 1;
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  ctx.place = (obj, x = 0, y = 0, z = 0, ry = 0, parent = ctx.aptGroup) => {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    (parent || ctx.aptGroup).add(obj);
    return obj;
  };

  let shared = null;

  // --- 2. PERMANENT EXTERIOR (SKY, PARK, TREES, SKYLINE) ---
  const exteriorGroup = new THREE.Group();
  scene.add(exteriorGroup);

  const sky = new Sky();
  sky.scale.setScalar(450);
  exteriorGroup.add(sky);

  const skylineWindowMats = [
    new THREE.MeshStandardMaterial({ color: '#2b3948', roughness: 0.22, metalness: 0.55, emissive: '#ffd28a', emissiveIntensity: 0.15 }),
    new THREE.MeshStandardMaterial({ color: '#314152', roughness: 0.25, metalness: 0.5, emissive: '#ffe6b8', emissiveIntensity: 0.12 }),
    new THREE.MeshStandardMaterial({ color: '#273545', roughness: 0.2, metalness: 0.6, emissive: '#cde2ff', emissiveIntensity: 0.1 }),
  ];

  const buildExterior = () => {
    const groundY = -12;
    const parkMat = matStd('#4b7a3f', 0.96, 0);
    const lawnMat = matStd('#598b49', 0.94, 0);
    const pathMat = matStd('#c9c3b6', 0.9, 0);
    const roadMat = matStd('#3a3e44', 0.88, 0.04);
    const lineMat = matStd('#e4e4dc', 0.7, 0);

    // Park terrain & walkways
    const terrain = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), parkMat);
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = groundY;
    terrain.receiveShadow = true;
    exteriorGroup.add(terrain);

    ctx.addBox(90, 0.08, 42, lawnMat, 10, groundY + 0.03, 24, exteriorGroup, false, true);
    ctx.addBox(46, 0.08, 70, lawnMat, 28, groundY + 0.03, 8, exteriorGroup, false, true);
    ctx.addBox(120, 0.1, 3.2, pathMat, 6, groundY + 0.05, 19, exteriorGroup, false, true);

    // Road strips outside +Z and +X
    ctx.addBox(240, 0.1, 8.8, roadMat, 0, groundY + 0.05, 34, exteriorGroup, false, true);
    ctx.addBox(8.2, 0.1, 220, roadMat, 36, groundY + 0.05, 10, exteriorGroup, false, true);
    for (let i = -90; i <= 90; i += 10) {
      ctx.addBox(4.2, 0.12, 0.24, lineMat, i, groundY + 0.06, 34, exteriorGroup, false, false);
      ctx.addBox(0.24, 0.12, 4.2, lineMat, 36, groundY + 0.06, i, exteriorGroup, false, false);
    }

    // Stylized park tree canopy clusters
    const trunkMat = matStd('#5c4433', 0.92, 0);
    const leafMats = [matStd('#396934', 0.88, 0), matStd('#4b8240', 0.86, 0), matStd('#2f592c', 0.9, 0)];
    const treeClusters = [
      [20, 14, 1.2], [12, 16, 1.35], [4, 15, 1.15], [-5, 17, 1.3], [-14, 15, 1.2], [-23, 18, 1.1],
      [26, 25, 1.4], [16, 26, 1.25], [6, 25, 1.4], [-6, 26, 1.2], [-18, 25, 1.35],
      [15, 4, 1.2], [22, 0, 1.3], [16, -8, 1.15], [24, -14, 1.35], [14, -18, 1.1],
      [-18, 4, 1.25], [-22, -6, 1.2], [-17, 12, 1.1], [28, 12, 1.3], [-28, 22, 1.25],
    ];
    const crownGeo = new THREE.IcosahedronGeometry(1.9, 1);
    treeClusters.forEach(([tx, tz, s], idx) => {
      const th = 4.5 * s;
      ctx.addCyl(0.18 * s, 0.28 * s, th, 7, trunkMat, tx, groundY + th / 2, tz, exteriorGroup, false, false);
      const offsets = [[0, th + 1.4 * s, 0, 1.15], [1.1 * s, th + 0.8 * s, 0.7 * s, 0.88], [-1.05 * s, th + 0.9 * s, -0.6 * s, 0.84]];
      offsets.forEach(([ox, oy, oz, cs], j) => {
        const crown = new THREE.Mesh(crownGeo, leafMats[(idx + j) % leafMats.length]);
        crown.scale.setScalar(s * cs);
        crown.position.set(tx + ox, groundY + oy, tz + oz);
        exteriorGroup.add(crown);
      });
    });

    // Tel Aviv / Ramat Gan white high-rise skyline towers (+Z and +X)
    const towerMats = [matStd('#efede8', 0.72, 0.04), matStd('#e5e7eb', 0.68, 0.06), matStd('#f4f2ec', 0.75, 0.03)];
    const roofMat = matStd('#c5c8ce', 0.78, 0.1);
    const towers = [
      // North (+Z) Ramat Gan / Tel Aviv skyline
      [48, 62, 12, 42, 11], [32, 72, 14, 58, 13], [15, 66, 11, 46, 11], [-2, 76, 15, 68, 14],
      [-20, 68, 12, 50, 12], [-38, 74, 14, 60, 13], [-56, 66, 11, 40, 11], [6, 92, 16, 78, 15], [-30, 90, 14, 72, 14],
      // East (+X) skyline
      [58, 42, 12, 52, 13], [64, 22, 13, 62, 14], [56, 2, 11, 44, 12], [66, -18, 14, 56, 13],
      [54, -36, 11, 38, 11], [78, 12, 15, 70, 15],
      // Distant West (-X) accents
      [-58, 20, 12, 44, 12], [-62, -10, 13, 50, 12],
    ];
    towers.forEach(([x, z, w, h, d], idx) => {
      const cy = groundY + h / 2;
      ctx.addBox(w, h, d, towerMats[idx % towerMats.length], x, cy, z, exteriorGroup, false, false);
      ctx.addBox(w * 0.55, 2.8, d * 0.55, roofMat, x, groundY + h + 1.4, z, exteriorGroup, false, false);
      const floors = Math.floor((h - 4) / 3.4);
      for (let f = 0; f < floors; f++) {
        const wy = groundY + 4.5 + f * 3.4;
        const wMat = skylineWindowMats[(idx + f) % skylineWindowMats.length];
        if (Math.abs(z) >= Math.abs(x) * 0.6) {
          const faceZ = z > 0 ? z - d / 2 - 0.06 : z + d / 2 + 0.06;
          ctx.addBox(w * 0.82, 1.35, 0.08, wMat, x, wy, faceZ, exteriorGroup, false, false);
        }
        if (x < -30 || x > 30) {
          const faceX = x < 0 ? x + w / 2 + 0.06 : x - w / 2 - 0.06;
          ctx.addBox(0.08, 1.35, d * 0.82, wMat, faceX, wy, z, exteriorGroup, false, false);
        }
      }
    });
  };
  buildExterior();

  // --- 3. TIME OF DAY & MOOD ---
  let timeOfDayValue = 58;
  let interiorLights = [];
  let interiorGlowMats = [];
  const sunDir = new THREE.Vector3();

  const setTimeOfDay = (val0to100) => {
    const v = THREE.MathUtils.clamp(Number.isFinite(Number(val0to100)) ? Number(val0to100) : 58, 0, 100);
    timeOfDayValue = v;

    const elevation = v <= 58
      ? THREE.MathUtils.lerp(45, 12, v / 58)
      : THREE.MathUtils.lerp(12, -6, (v - 58) / 42);
    const azimuth = v <= 58
      ? THREE.MathUtils.lerp(115, -32, v / 58)
      : THREE.MathUtils.lerp(-32, -58, (v - 58) / 42);

    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    sunDir.setFromSphericalCoords(1, phi, theta).normalize();

    const nightFactor = THREE.MathUtils.clamp((10 - elevation) / 15, 0, 1);
    const duskGlow = THREE.MathUtils.clamp((18 - elevation) / 22, 0, 1);
    const goldenPeak = Math.exp(-Math.pow((elevation - 11) / 11, 2));

    const u = sky.material.uniforms;
    u.turbidity.value = THREE.MathUtils.lerp(3.2, 2.0, nightFactor) + goldenPeak * 6.5;
    u.rayleigh.value = THREE.MathUtils.lerp(1.4, 0.35, nightFactor) + goldenPeak * 1.6;
    u.mieCoefficient.value = THREE.MathUtils.lerp(0.005, 0.002, nightFactor) + goldenPeak * 0.007;
    u.mieDirectionalG.value = 0.84;
    u.sunPosition.value.copy(sunDir);

    skylineWindowMats.forEach((m, i) => {
      m.emissiveIntensity = 0.08 + duskGlow * (1.45 + (i % 2) * 0.35);
    });
    interiorLights.forEach(({ light, base }) => {
      light.intensity = base * (0.36 + duskGlow * 0.94);
    });
    interiorGlowMats.forEach((m) => {
      m.emissiveIntensity = 0.55 + duskGlow * 1.35;
    });

    return { sunDir: sunDir.clone(), nightFactor, elevation, v };
  };

  const setSkyMood = (mood) => setTimeOfDay(mood === 'day' ? 18 : mood === 'night' ? 92 : 58);

  // --- 4. APARTMENT STATE, DISPOSAL & COLLIDERS ---
  let aptGroup = null;
  let ceilingGroup = null;
  let ceilingVisible = true;
  let colliders = [];

  const disposeGroup = (group) => {
    if (!group) return;
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      mats.forEach((m) => { if (m && !sharedMats.has(m)) m.dispose(); });
    });
    scene.remove(group);
  };

  const addCollider = (x0, x1, z0, z1, y0 = 0, y1 = H) => {
    colliders.push(new THREE.Box3(
      new THREE.Vector3(Math.min(x0, x1), y0, Math.min(z0, z1)),
      new THREE.Vector3(Math.max(x0, x1), y1, Math.max(z0, z1))
    ));
  };

  const tileTex = (tex, w, d, scale = 1.2) => {
    if (!tex) return null;
    const t = tex.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, w / scale), Math.max(1, d / scale));
    t.needsUpdate = true;
    return t;
  };

  const placeSharedHelper = (fn, vals) => {
    if (typeof fn !== 'function') return null;
    const m = fn.toString().match(/\(([^)]*)\)/);
    const raw = m ? m[1].trim() : '';
    let res = null;
    if (raw.startsWith('{')) {
      res = fn(vals);
    } else {
      const params = raw.split(',').map((s) => s.split('=')[0].trim().replace(/^\.\.\./, '')).filter(Boolean);
      const args = params.map((p) => {
        if (p in vals) return vals[p];
        if (p === 'width') return vals.w;
        if (p === 'height') return vals.h;
        if (p === 'rotY' || p === 'rot' || p === 'angle') return vals.ry;
        return undefined;
      });
      res = fn(...args);
    }
    if (res && res.isObject3D && !res.parent) {
      ctx.place(res, vals.x || 0, vals.y || 0, vals.z || 0, vals.ry || 0);
    }
    return res;
  };

  // --- 5. WALL BUILDER & ARCHITECTURAL HELPERS ---
  const buildWall = (axis, fixed, a0, a1, style, openings = [], tileOverride = null) => {
    const wallMat = tileOverride || matStd(style?.wall || '#f4f2ee', 0.86, 0.02);
    const trimMat = matStd(style?.trim || '#f8f7f4', 0.48, 0.04);
    const frameMat = matStd('#f4f4f2', 0.42, 0.08);
    const aluMat = matStd('#d5d8dc', 0.34, 0.72);
    const isZ = axis === 'z'; // wall runs along X at fixed Z

    const addSeg = (s0, s1, y0, y1, mat = wallMat, thick = WALL_T, cast = true) => {
      const len = s1 - s0;
      const ht = y1 - y0;
      if (len <= 0.005 || ht <= 0.005) return null;
      const mid = (s0 + s1) / 2;
      const cy = (y0 + y1) / 2;
      return isZ
        ? ctx.addBox(len, ht, thick, mat, mid, cy, fixed, ctx.aptGroup, cast, true)
        : ctx.addBox(thick, ht, len, mat, fixed, cy, mid, ctx.aptGroup, cast, true);
    };

    const addWallCol = (s0, s1) => {
      if (s1 - s0 <= 0.01) return;
      if (isZ) addCollider(s0, s1, fixed - WALL_T / 2, fixed + WALL_T / 2);
      else addCollider(fixed - WALL_T / 2, fixed + WALL_T / 2, s0, s1);
    };

    const sorted = [...openings].sort((a, b) => (a.pos - a.w / 2) - (b.pos - b.w / 2));
    let cur = a0;

    for (const op of sorted) {
      const o0 = Math.max(cur, op.pos - op.w / 2);
      const o1 = Math.min(a1, op.pos + op.w / 2);
      if (o0 > cur + 0.01) {
        addSeg(cur, o0, 0, H);
        addSeg(cur, o0, 0, 0.08, trimMat, WALL_T + 0.016, false);
        addWallCol(cur, o0);
      }

      if (op.type === 'door') {
        const dh = op.h || 2.15;
        addSeg(o0, o1, dh, H);
        // Frame jambs & header
        const fMat = op.frameMat || frameMat;
        addSeg(o0, o0 + 0.045, 0, dh, fMat, WALL_T + 0.03, false);
        addSeg(o1 - 0.045, o1, 0, dh, fMat, WALL_T + 0.03, false);
        addSeg(o0, o1, dh - 0.045, dh + 0.02, fMat, WALL_T + 0.03, false);

        if (op.solid) {
          addSeg(o0 + 0.045, o1 - 0.045, 0.01, dh - 0.045, op.doorMat || frameMat, 0.06, true);
          const hx = op.pos - (op.w / 2 - 0.14);
          if (isZ) {
            ctx.addBox(0.11, 0.025, 0.12, chromeMat, hx, 1.02, fixed + 0.05);
            ctx.addCyl(0.014, 0.014, 0.08, 12, chromeMat, op.pos, 1.56, fixed + 0.03);
          } else {
            ctx.addBox(0.12, 0.025, 0.11, chromeMat, fixed + 0.05, 1.02, hx);
          }
          addWallCol(o0, o1);
        }
      } else if (op.type === 'window') {
        const sill = op.sill ?? 0.90;
        const top = op.top ?? 2.25;
        addSeg(o0, o1, 0, sill);
        addSeg(o0, o1, 0, 0.08, trimMat, WALL_T + 0.016, false);
        addSeg(o0, o1, top, H);
        // Sill ledge & aluminum window frame
        addSeg(o0 - 0.03, o1 + 0.03, sill - 0.02, sill + 0.02, trimMat, WALL_T + 0.06, false);
        addSeg(o0, o0 + 0.045, sill, top, aluMat, 0.07, false);
        addSeg(o1 - 0.045, o1, sill, top, aluMat, 0.07, false);
        addSeg(o0, o1, top - 0.045, top, aluMat, 0.07, false);
        addSeg(op.pos - 0.02, op.pos + 0.02, sill, top, aluMat, 0.05, false);
        addSeg(o0 + 0.04, o1 - 0.04, sill + 0.02, top - 0.04, op.frosted ? frostedGlassMat : glassMat, 0.018, false);

        if (op.blind === 'zebra') {
          const bMat = matStd('#f5f3ee', 0.82, 0, TEX?.zebra_blind ? { map: TEX.zebra_blind } : {});
          addSeg(o0 + 0.03, o1 - 0.03, top - 0.09, top - 0.01, frameMat, WALL_T + 0.04, false);
          addSeg(o0 + 0.04, o1 - 0.04, sill + (top - sill) * 0.45, top - 0.08, bMat, 0.015, false);
        } else if (op.blind === 'roman') {
          const rMat = matStd('#faf8f3', 0.9, 0);
          addSeg(o0 + 0.02, o1 - 0.02, top - 0.36, top - 0.02, rMat, WALL_T + 0.05, false);
          addSeg(o0 + 0.02, o1 - 0.02, top - 0.25, top - 0.235, trimMat, WALL_T + 0.06, false);
          addSeg(o0 + 0.02, o1 - 0.02, top - 0.14, top - 0.125, trimMat, WALL_T + 0.06, false);
        }
        addWallCol(o0, o1);
      }
      cur = o1;
    }

    if (cur < a1 - 0.01) {
      addSeg(cur, a1, 0, H);
      addSeg(cur, a1, 0, 0.08, trimMat, WALL_T + 0.016, false);
      addWallCol(cur, a1);
    }
  };

  // --- 6. REBUILD APARTMENT ---
  const rebuild = () => {
    if (ceilingGroup) ceilingVisible = ceilingGroup.visible;
    disposeGroup(aptGroup);
    disposeGroup(ceilingGroup);

    aptGroup = new THREE.Group();
    ceilingGroup = new THREE.Group();
    ceilingGroup.visible = ceilingVisible;
    ctx.aptGroup = aptGroup;
    ctx.ceilingGroup = ceilingGroup;
    scene.add(aptGroup);
    scene.add(ceilingGroup);

    colliders = [];
    interiorLights = [];
    interiorGlowMats = [];
    shared = createLivingModels(TEX, ctx);

    const style = typeof getStyle === 'function' ? (getStyle('living') || getStyle()) : (getStyle || {});
    const wallMat = matStd(style?.wall || '#f4f2ee', 0.86, 0.02);
    const ceilMat = matStd(style?.ceiling || '#fafafa', 0.9, 0);
    const trimMat = matStd(style?.trim || '#f8f7f4', 0.48, 0.04);
    const aluMat = matStd('#d3d7dc', 0.32, 0.74);
    const darkStoneMat = matStd('#595c60', 0.85, 0.05, TEX?.dark_stone_facade ? { map: tileTex(TEX.dark_stone_facade, 1.4, H, 1.4) } : {});
    const bathTileMat = matStd('#f7f9fa', 0.14, 0.06, TEX?.bath_tile ? { map: tileTex(TEX.bath_tile, 2.6, H, 0.9) } : {});

    // Floor & ceiling builders
    const addFloor = (x0, x1, z0, z1, tex, color, rough = 0.32, scale = 1.4, yTop = 0) => {
      const w = x1 - x0;
      const d = z1 - z0;
      const mat = matStd(color, rough, 0.04, tex ? { map: tileTex(tex, w, d, scale) } : {});
      ctx.addBox(w, 0.08, d, mat, (x0 + x1) / 2, yTop - 0.04, (z0 + z1) / 2, aptGroup, false, true);
    };

    const addCeil = (x0, x1, z0, z1) => {
      ctx.addBox(x1 - x0, 0.10, z1 - z0, ceilMat, (x0 + x1) / 2, H + 0.05, (z0 + z1) / 2, ceilingGroup, false, true);
    };

    const addRoomLight = (x, z, radius = 0.22, intensity = 1.65, dist = 8.5, color = '#fff2dc', flush = false) => {
      const glow = new THREE.MeshStandardMaterial({ color: '#fffbf2', emissive: '#ffe9c4', emissiveIntensity: 1.0, roughness: 0.3 });
      interiorGlowMats.push(glow);
      if (flush) {
        ctx.addCyl(radius + 0.03, radius + 0.03, 0.035, 28, trimMat, x, H - 0.02, z, ceilingGroup, false, false);
        ctx.addCyl(radius, radius, 0.04, 28, glow, x, H - 0.04, z, ceilingGroup, false, false);
      } else {
        ctx.addCyl(radius, radius, 0.022, 20, glow, x, H - 0.012, z, ceilingGroup, false, false);
      }
      const light = new THREE.PointLight(color, intensity, dist, 2);
      light.position.set(x, H - 0.22, z);
      aptGroup.add(light);
      interiorLights.push({ light, base: intensity });
    };

    const addOpenDoorLeaf = (x, z, w, ry, frosted = false, customTex = null) => {
      const h = 2.10;
      const g = new THREE.Group();
      const slabMat = frosted
        ? frostedGlassMat
        : matStd(customTex ? '#ffffff' : '#f4f3ef', 0.45, 0.08, customTex ? { map: customTex } : {});
      if (frosted) {
        ctx.addBox(w, 0.06, 0.045, trimMat, w / 2, 0.03, 0, g, true, true);
        ctx.addBox(w, 0.06, 0.045, trimMat, w / 2, h - 0.03, 0, g, true, true);
        ctx.addBox(0.055, h, 0.045, trimMat, 0.028, h / 2, 0, g, true, true);
        ctx.addBox(0.055, h, 0.045, trimMat, w - 0.028, h / 2, 0, g, true, true);
        ctx.addBox(w - 0.11, h - 0.12, 0.018, frostedGlassMat, w / 2, h / 2, 0, g, false, false);
      } else {
        ctx.addBox(w, h, customTex ? 0.065 : 0.042, slabMat, w / 2, h / 2, 0, g, true, true);
      }
      ctx.addBox(0.11, 0.022, 0.09, chromeMat, w - 0.11, 1.0, 0, g, false, false);
      ctx.place(g, x, 0, z, ry);
    };

    // --- FLOORS ---
    const porcelainTex = TEX?.porcelain_tile || TEX?.floor_tile || null;
    addFloor(0.0, 4.8, -4.6, 5.0, porcelainTex, '#ede7dd', 0.28, 1.6);             // Living + Kitchen & Dining
    addFloor(0.0, 4.8, 5.0, 7.6, TEX?.balcony_wood_plank, '#c8b295', 0.55, 1.4, -0.008); // Sunset Balcony
    addFloor(-4.8, 0.0, -0.4, 1.0, porcelainTex, '#ede7dd', 0.28, 1.6);            // Hallway E-W
    addFloor(-4.8, -3.6, 1.0, 4.4, porcelainTex, '#ede7dd', 0.28, 1.6);            // Hallway N-S
    addFloor(-3.8, -1.4, -3.0, -0.4, TEX?.balcony_wood_plank, '#c4ad8f', 0.48, 1.3); // Main Bathroom
    addFloor(-3.8, -1.4, -4.6, -3.0, porcelainTex, '#e6e2da', 0.36, 1.2);          // Laundry
    addFloor(-8.4, -3.8, -3.2, -0.4, porcelainTex, '#ede7dd', 0.32, 1.6);          // Playroom (Mamad)
    addFloor(-3.6, -0.2, 1.0, 4.4, porcelainTex, '#ece6dc', 0.34, 1.6);            // Home Office
    addFloor(-8.4, -4.8, 1.0, 4.4, porcelainTex, '#ede7dd', 0.34, 1.6);            // Kids' Bedroom
    addFloor(-8.4, -4.0, 4.4, 8.0, porcelainTex, '#ede7dd', 0.32, 1.6);            // Master Bedroom
    addFloor(-4.0, -1.4, 4.4, 7.2, porcelainTex, '#e5e3de', 0.26, 1.2);            // Master Ensuite

    // --- WALLS ---
    // Z-fixed walls (running along X)
    buildWall('z', -4.6, 0.0, 4.8, style);                                         // Kitchen South
    buildWall('z', -4.6, -3.8, -1.4, style, [{ type: 'window', pos: -2.6, w: 0.9, sill: 1.55, top: 2.2 }]); // Laundry South
    buildWall('z', -3.2, -8.4, -3.8, style);                                       // Playroom South
    buildWall('z', -3.0, -3.8, -1.4, style, [{ type: 'door', pos: -2.6, w: 0.80, h: 2.15 }]); // Bath / Laundry
    buildWall('z', -0.4, -8.4, 0.0, style, [
      { type: 'door', pos: -4.35, w: 0.78, h: 2.15, frameMat: steelMat },          // Playroom (Mamad) opening
      { type: 'door', pos: -2.6, w: 0.82, h: 2.15 },                               // Main Bathroom door
      { type: 'door', pos: -0.7, w: 0.92, h: 2.18, solid: true },                  // White front security door
    ]);
    buildWall('z', 1.0, -3.6, 0.0, style);                                         // Hallway North / Office South
    buildWall('z', 1.0, -8.4, -4.8, style);                                        // Kids' Bedroom South
    buildWall('z', 4.4, -8.4, -0.2, style, [
      { type: 'door', pos: -4.4, w: 0.76, h: 2.15 },                               // Master Bedroom door
      { type: 'window', pos: -0.8, w: 0.88, sill: 0.92, top: 2.25 },               // Home Office North window
    ]);
    buildWall('z', 7.2, -4.0, -1.4, style, [{ type: 'window', pos: -2.7, w: 1.1, sill: 1.55, top: 2.25, frosted: true }]); // Ensuite North
    buildWall('z', 8.0, -8.4, -4.0, style, [{ type: 'window', pos: -6.3, w: 2.6, sill: 0.72, top: 2.35 }]); // Master wide North

    // X-fixed walls (running along Z)
    buildWall('x', 4.8, -4.6, 5.0, style, [{ type: 'window', pos: -2.35, w: 1.5, sill: 0.98, top: 2.25, blind: 'zebra' }]); // Kitchen+Living East
    buildWall('x', 0.0, -4.6, -0.4, style);                                        // Kitchen West
    buildWall('x', 0.0, 1.0, 5.0, style);                                          // Living West
    ctx.addBox(WALL_T, H - 2.38, 1.4, wallMat, 0.0, 2.38 + (H - 2.38) / 2, 0.3);   // Living-Hallway open archway lintel
    buildWall('x', -0.2, 1.0, 4.4, style);                                         // Home Office East
    buildWall('x', -1.4, -4.6, -0.4, style);                                       // Laundry + Bath East
    buildWall('x', -1.4, 4.4, 7.2, style);                                         // Master Ensuite East
    buildWall('x', -3.6, 1.0, 4.4, style, [{ type: 'door', pos: 2.4, w: 0.82, h: 2.15 }]); // Office / Hallway N-S
    buildWall('x', -3.8, -4.6, -0.4, style);                                       // Bath+Laundry / Playroom
    buildWall('x', -4.0, 4.4, 8.0, style, [{ type: 'door', pos: 5.4, w: 0.80, h: 2.15 }]); // Ensuite / Master
    buildWall('x', -4.8, -0.4, 4.4, style, [{ type: 'door', pos: 2.7, w: 0.82, h: 2.15 }]); // Hallway / Kids' Bedroom
    buildWall('x', -8.4, -3.2, -0.4, style, [{ type: 'window', pos: -1.8, w: 1.25, sill: 0.95, top: 2.2 }]); // Playroom West
    buildWall('x', -8.4, 1.0, 8.0, style, [
      { type: 'window', pos: 2.7, w: 1.6, sill: 0.85, top: 2.25, blind: 'roman' }, // Kids' West with Roman blind
      { type: 'window', pos: 6.3, w: 1.4, sill: 0.45, top: 2.35 },                 // Master tall West
    ]);

    // Glossy white horizontal wall tile cladding inside Main Bathroom
    ctx.addBox(0.012, H, 2.46, bathTileMat, -1.476, H / 2, -1.7, aptGroup, false, true);
    ctx.addBox(0.012, H, 2.46, bathTileMat, -3.724, H / 2, -1.7, aptGroup, false, true);
    ctx.addBox(0.72, H, 0.012, bathTileMat, -1.83, H / 2, -0.476, aptGroup, false, true);
    ctx.addBox(0.72, H, 0.012, bathTileMat, -3.37, H / 2, -0.476, aptGroup, false, true);
    ctx.addBox(0.73, H, 0.012, bathTileMat, -1.835, H / 2, -2.924, aptGroup, false, true);
    ctx.addBox(0.73, H, 0.012, bathTileMat, -3.365, H / 2, -2.924, aptGroup, false, true);

    // Open interior doors (walkable openings)
    addOpenDoorLeaf(-2.21, -0.48, 0.76, 1.45);                                     // Main Bathroom
    addOpenDoorLeaf(-2.22, -3.08, 0.74, 1.45, true);                               // Frosted Laundry door
    addOpenDoorLeaf(-4.68, -0.48, 0.78, 1.85, false, TEX?.mamad_door || null);     // Heavy Mamad door at X~-4.6
    addOpenDoorLeaf(-3.52, 2.02, 0.76, 0.18);                                      // Home Office
    addOpenDoorLeaf(-4.88, 2.32, 0.76, -2.89);                                     // Kids' Bedroom
    addOpenDoorLeaf(-4.06, 4.48, 0.72, -1.75);                                     // Master Bedroom
    addOpenDoorLeaf(-3.92, 5.02, 0.74, 0.10);                                      // Master Ensuite

    // --- SLIDING BALCONY DOORS (Z = 5.0, CENTER BAY [1.6, 3.2] OPEN) ---
    const doorH = 2.42;
    ctx.addBox(4.8, H - doorH, WALL_T, wallMat, 2.4, doorH + (H - doorH) / 2, 5.0);
    ctx.addBox(4.8, 0.025, 0.14, aluMat, 2.4, 0.008, 5.0, aptGroup, false, true);
    ctx.addBox(4.8, 0.05, 0.14, aluMat, 2.4, doorH - 0.025, 5.0, aptGroup, false, false);
    const buildGlassBay = (x0, x1, zOff = 0) => {
      const w = x1 - x0;
      const cx = (x0 + x1) / 2;
      ctx.addBox(0.05, doorH, 0.055, aluMat, x0 + 0.025, doorH / 2, 5.0 + zOff, aptGroup, false, false);
      ctx.addBox(0.05, doorH, 0.055, aluMat, x1 - 0.025, doorH / 2, 5.0 + zOff, aptGroup, false, false);
      ctx.addBox(w, 0.05, 0.055, aluMat, cx, 0.035, 5.0 + zOff, aptGroup, false, false);
      ctx.addBox(w, 0.05, 0.055, aluMat, cx, doorH - 0.035, 5.0 + zOff, aptGroup, false, false);
      ctx.addBox(w - 0.09, doorH - 0.1, 0.018, glassMat, cx, doorH / 2, 5.0 + zOff, aptGroup, false, false);
    };
    buildGlassBay(0.0, 1.6, 0.02);
    buildGlassBay(3.2, 4.8, 0.02);
    buildGlassBay(0.05, 1.55, -0.04); // Slid-open center leaf parked on West
    addCollider(0.0, 1.6, 4.92, 5.08);
    addCollider(3.2, 4.8, 4.92, 5.08);

    // Sheer pleated white curtains flanking balcony opening
    placeSharedHelper(shared.buildCurtain, { x: 0.65, y: 0, z: 4.86, w: 1.25, h: H - 0.08, ry: 0 });
    placeSharedHelper(shared.buildCurtain, { x: 4.15, y: 0, z: 4.86, w: 1.25, h: H - 0.08, ry: 0 });

    // --- SUNSET BALCONY (X:[0.0,4.8], Z:[5.0,7.6]) ---
    buildWall('x', 4.8, 5.0, 6.08, style, [], darkStoneMat);                       // Dark grey stone East wall
    buildWall('x', 0.0, 5.0, 7.42, style);                                         // White plaster West wall
    ctx.addCyl(0.16, 0.16, H, 24, matStd('#dedcd7', 0.78, 0.04), 0.0, H / 2, 7.52); // Cylindrical concrete column
    addCollider(-0.18, 0.18, 7.34, 7.70);

    // L-shaped glass railing + aluminum top rail + white stone curb (North Z=7.55 & East X=4.75)
    const curbMat = matStd('#f1efe9', 0.65, 0.04);
    ctx.addBox(4.78, 0.15, 0.15, curbMat, 2.40, 0.075, 7.55);                      // North curb
    ctx.addBox(4.65, 0.92, 0.022, glassMat, 2.42, 0.61, 7.55, aptGroup, false, false);
    ctx.addBox(4.72, 0.045, 0.06, aluMat, 2.40, 1.09, 7.55);                       // North aluminum top rail
    [0.18, 1.65, 3.2, 4.72].forEach((px) => ctx.addBox(0.045, 0.96, 0.045, aluMat, px, 0.62, 7.55));
    addCollider(-0.05, 4.82, 7.46, 7.65);

    ctx.addBox(0.15, 0.15, 1.54, curbMat, 4.75, 0.075, 6.80);                      // East curb
    ctx.addBox(0.022, 0.92, 1.48, glassMat, 4.75, 0.61, 6.80, aptGroup, false, false);
    ctx.addBox(0.06, 0.045, 1.52, aluMat, 4.75, 1.09, 6.80);                       // East aluminum top rail
    addCollider(4.65, 4.85, 6.02, 7.62);

    // --- LIVING, KITCHEN & HALLWAY ARCHITECTURAL FEATURES ---
    // Dropped AC soffit along East wall X:4.25..4.8, Y:H-0.30..H, Z:-1.6..5.0 + linear diffuser grille on West face
    ctx.addBox(0.55, 0.30, 6.60, wallMat, 4.525, H - 0.15, 1.70);
    ctx.addBox(0.018, 0.11, 2.80, matStd('#2d3136', 0.45, 0.5), 4.245, H - 0.15, 2.40, aptGroup, false, false);
    for (let s = -1; s <= 1; s++) {
      ctx.addBox(0.024, 0.012, 2.74, aluMat, 4.24, H - 0.15 + s * 0.032, 2.40, aptGroup, false, false);
    }

    // Structural white entry column at (+0.25, -0.35)
    ctx.addBox(0.34, H, 0.34, wallMat, 0.25, H / 2, -0.35);
    ctx.addBox(0.36, 0.08, 0.36, trimMat, 0.25, 0.04, -0.35, aptGroup, false, true);
    addCollider(0.08, 0.42, -0.52, -0.18);

    // Light grey woven rug in Living Room at (2.45, 2.55)
    const rugMat = matStd('#d5d3cf', 0.94, 0, TEX?.rug ? { map: TEX.rug } : {});
    ctx.addRBox(3.0, 0.016, 2.25, 0.008, 2, rugMat, 2.45, 0.008, 2.55, aptGroup, false, true);

    // 2 large framed figurative paintings on Living West wall X=+0.085 at Z=3.35 & 1.95 facing East (+X)
    const frameWood = matStd('#c7a982', 0.55, 0.04);
    const buildWallArt = (tex, x, y, z, w, h, ry) => {
      const g = new THREE.Group();
      ctx.addBox(w + 0.07, h + 0.07, 0.032, frameWood, 0, 0, 0, g, true, true);
      ctx.addBox(w, h, 0.012, matStd('#faf8f4', 0.85, 0), 0, 0, 0.014, g, false, false);
      ctx.addBox(w - 0.06, h - 0.06, 0.008, matStd('#ffffff', 0.72, 0, tex ? { map: tex } : {}), 0, 0, 0.022, g, false, false);
      ctx.place(g, x, y, z, ry);
    };
    buildWallArt(TEX?.art_minimalist, 0.085, 1.56, 3.35, 0.86, 1.14, Math.PI / 2);
    buildWallArt(TEX?.art_minimalist2, 0.085, 1.56, 1.95, 0.86, 1.14, Math.PI / 2);

    // 2x4 B&W family photo gallery wall along North hallway wall Z=0.91, X=-1.8
    const galleryGroup = new THREE.Group();
    const blkFrame = matStd('#1f2124', 0.42, 0.15);
    ctx.addBox(1.56, 0.82, 0.026, blkFrame, 0, 0, 0, galleryGroup, true, true);
    ctx.addBox(1.48, 0.74, 0.012, matStd('#ffffff', 0.6, 0, TEX?.photo_grid ? { map: TEX.photo_grid } : {}), 0, 0, -0.016, galleryGroup, false, false);
    ctx.place(galleryGroup, -1.8, 1.56, 0.91, 0);

    // --- CEILINGS & BALCONY OVERHANG WITH EAST BEAM CUTOUT ---
    addCeil(0.0, 4.8, -4.6, 5.0);                                                  // Living + Kitchen
    addCeil(-4.8, 0.0, -0.4, 1.0);                                                 // Hallway E-W
    addCeil(-4.8, -3.6, 1.0, 4.4);                                                 // Hallway N-S
    addCeil(-3.8, -1.4, -4.6, -0.4);                                               // Bath + Laundry
    addCeil(-8.4, -3.8, -3.2, -0.4);                                               // Playroom
    addCeil(-3.6, -0.2, 1.0, 4.4);                                                 // Home Office
    addCeil(-8.4, -4.8, 1.0, 4.4);                                                 // Kids' Bedroom
    addCeil(-8.4, -4.0, 4.4, 8.0);                                                 // Master Bedroom
    addCeil(-4.0, -1.4, 4.4, 7.2);                                                 // Master Ensuite

    // Balcony overhang with architectural East (+X = 3.55..4.85) beam cutout
    addCeil(-0.05, 3.55, 5.0, 7.65);                                               // Main West overhang slab
    addCeil(3.55, 4.85, 5.0, 6.08);                                                // South-East slab over stone wall
    ctx.addBox(0.22, 0.24, 1.62, ceilMat, 4.74, H - 0.02, 6.84, ceilingGroup);     // East cutout perimeter beam
    ctx.addBox(1.38, 0.24, 0.22, ceilMat, 4.16, H - 0.02, 7.54, ceilingGroup);     // North cutout perimeter beam

    // --- WARM INTERIOR LIGHTS & CEILING FIXTURES ---
    addRoomLight(2.4, 2.55, 0.30, 2.1, 9.5, '#fff3de', true);                      // Living round flush light
    addRoomLight(2.4, -2.3, 0.24, 1.9, 8.5, '#fff4e2', true);                      // Kitchen & Dining
    addRoomLight(2.0, 6.25, 0.22, 1.15, 7.0, '#ffe8c2', true);                     // Balcony overhang round flush
    addRoomLight(-1.9, 0.3, 0.14, 1.2, 6.5, '#fff0d6');                            // Hallway E-W
    addRoomLight(-4.2, 2.7, 0.14, 1.15, 6.5, '#fff0d6');                           // Hallway N-S
    addRoomLight(-2.6, -1.7, 0.16, 1.35, 6.0, '#fff7eb');                          // Main Bathroom
    addRoomLight(-2.6, -3.8, 0.13, 0.95, 5.0, '#fff7eb');                          // Laundry
    addRoomLight(-6.1, -1.8, 0.22, 1.75, 8.0, '#fff3dc', true);                    // Playroom (Mamad)
    addRoomLight(-1.9, 2.7, 0.20, 1.55, 7.5, '#fff5e4', true);                     // Home Office
    addRoomLight(-6.6, 2.7, 0.22, 1.65, 7.5, '#fff2db', true);                     // Kids' Bedroom
    addRoomLight(-6.2, 6.2, 0.26, 1.85, 8.5, '#ffefd4', true);                     // Master Bedroom
    addRoomLight(-2.7, 5.8, 0.16, 1.3, 6.0, '#fff6ea');                            // Master Ensuite

    // --- CALL ALL ROOM BUILDERS (bound to fresh aptGroup/ceilingGroup + per-room styles) ---
    const sLiving = getStyle('living') || style;
    const sBalcony = getStyle('balcony') || style;
    const sKitchen = getStyle('kitchen') || style;
    const sMaster = getStyle('master') || style;
    const sKids = getStyle('kids') || style;
    const sBath = getStyle('bath') || style;
    const sOffice = getStyle('office') || style;
    const sPlayroom = getStyle('playroom') || style;

    const livingCore = createLivingCoreModels(TEX, ctx, shared);
    const kitchenModels = createKitchenModels(TEX, ctx, shared);
    const bedroomModels = createBedroomModels(TEX, ctx, shared);
    const bathOfficeModels = createBathOfficeModels(TEX, ctx, shared);

    livingCore.buildSectionalSofa(sLiving);
    livingCore.buildCoffeeTable(sLiving);
    livingCore.buildMediaWall(sLiving);
    livingCore.buildBalconyFurniture(sBalcony);
    kitchenModels.buildDiningSet(sKitchen);
    kitchenModels.buildKitchen(sKitchen);
    bedroomModels.buildMasterSuite(sMaster);
    bedroomModels.buildMasterEnsuite(sMaster);
    bedroomModels.buildKidsBedroom(sKids);
    bathOfficeModels.buildMainBathroomAndLaundry(sBath);
    bathOfficeModels.buildHomeOffice(sOffice);
    bathOfficeModels.buildPlayroom(sPlayroom);

    setTimeOfDay(timeOfDayValue);
  };

  const getColliders = () => colliders;
  const getCeilingGroup = () => ceilingGroup;

  return { rebuild, setSkyMood, setTimeOfDay, getColliders, getCeilingGroup };
}
