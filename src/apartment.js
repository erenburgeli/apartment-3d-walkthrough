import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { createLivingModels } from './models-living.js';
import { createRoomModels } from './models-rooms.js';

export function createApartment(scene, TEX, getStyle) {
  const H = 2.75;
  const WALL_T = 0.14;
  const colliders = [];

  // Shared PBR materials
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#e8f6f8',
    metalness: 0.0,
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
    color: '#e8eff2',
    transparent: true,
    opacity: 0.62,
    roughness: 0.52,
    metalness: 0.04,
    depthWrite: false,
  });

  const mirrorMat = new THREE.MeshStandardMaterial({
    color: '#e6eef4',
    roughness: 0.04,
    metalness: 0.98,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e6eaee',
    roughness: 0.14,
    metalness: 0.94,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#adb4bc',
    roughness: 0.28,
    metalness: 0.86,
  });

  const curtainMat = new THREE.MeshStandardMaterial({
    color: '#faf8f4',
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const aoMat = new THREE.MeshBasicMaterial({
    map: TEX.ao_shadow,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  const ctx = {
    H,
    aptGroup: new THREE.Group(),
    ceilingGroup: new THREE.Group(),
    glassMat,
    frostedGlassMat,
    mirrorMat,
    chromeMat,
    steelMat,
    curtainMat,
    aoMat,
  };

  // Shared helper functions on ctx
  ctx.matStd = (color, roughness = 0.72, metalness = 0.05, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  ctx.place = (mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent = null) => {
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
    (parent || ctx.aptGroup).add(mesh);
    return mesh;
  };

  ctx.addBox = (w, h, d, mat, x = 0, y = 0, z = 0, parent = null, cast = true, receive = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return ctx.place(m, x, y, z, 0, 0, 0, parent);
  };

  ctx.addRBox = (w, h, d, r, mat, x = 0, y = 0, z = 0, parent = null, segs = 3) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, segs, r), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return ctx.place(m, x, y, z, 0, 0, 0, parent);
  };

  ctx.addCyl = (rt, rb, h, segs, mat, x = 0, y = 0, z = 0, parent = null) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return ctx.place(m, x, y, z, 0, 0, 0, parent);
  };

  ctx.addTube = (pts, radius, mat, parent = null, tubularSegs = 20, radialSegs = 8) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  ctx.addAO = (w, d, x, z, parent = null) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aoMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.004, z);
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  const livingModels = createLivingModels(TEX, ctx);
  const roomModels = createRoomModels(TEX, ctx, livingModels);

  // =========================================================================
  // PERMANENT EXTERIOR: Physical Sky Shader, Tel Aviv 3D City Skyline
  // =========================================================================
  const exteriorGroup = new THREE.Group();
  scene.add(exteriorGroup);

  const sky = new Sky();
  sky.scale.setScalar(450);
  exteriorGroup.add(sky);

  // Distant Tel Aviv city skyline towers outside North (+Z) and West (-X)
  const skylineGroup = new THREE.Group();
  exteriorGroup.add(skylineGroup);

  const skylineWindowMats = [];
  const interiorLights = [];
  const interiorGlowMats = [];
  const warmNightColor = new THREE.Color('#ffaa55');
  let timeOfDayValue = 58;

  function buildSkyline() {
    const towerBaseCols = ['#2a3140', '#333b4d', '#242b38', '#3c4354', '#2e3442'];
    const placements = [
      // North skyline (+Z: 24..55, X: -32..32)
      [-26, 36, 6, 28, 6], [-18, 42, 7, 36, 7], [-9, 34, 5.5, 22, 5.5],
      [-1, 46, 8, 44, 8], [8, 38, 6.5, 31, 6.5], [16, 44, 7.5, 38, 7.5],
      [25, 35, 6, 25, 6], [-22, 27, 5, 17, 5], [4, 28, 5, 19, 5], [20, 26, 5.5, 16, 5.5],
      // West skyline (-X: -24..-48, Z: -18..32)
      [-32, 18, 6.5, 32, 6.5], [-38, 8, 7.5, 40, 7.5], [-29, -2, 5.5, 24, 5.5],
      [-36, -12, 7, 30, 7], [-26, 25, 5, 20, 5], [-42, 22, 8, 46, 8],
    ];

    placements.forEach(([tx, tz, w, h, d], idx) => {
      const tMat = new THREE.MeshStandardMaterial({
        color: towerBaseCols[idx % towerBaseCols.length],
        roughness: 0.72,
        metalness: 0.25,
      });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), tMat);
      tower.position.set(tx, h / 2 - 14, tz);
      skylineGroup.add(tower);

      // Warm lit horizontal window strips
      const winCol = idx % 3 === 0 ? '#ffd894' : '#ffe6b8';
      const winMat = new THREE.MeshStandardMaterial({
        color: winCol,
        emissive: winCol,
        emissiveIntensity: 1.0,
        roughness: 0.35,
        metalness: 0.1,
        transparent: true,
        opacity: 0.75,
      });
      skylineWindowMats.push(winMat);
      const floors = Math.floor(h / 2.6);
      for (let f = 2; f < floors; f += 2) {
        const wy = f * 2.4 - 14;
        if (wy < -4) continue;
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.45, d + 0.08), winMat);
        strip.position.set(tx, wy, tz);
        skylineGroup.add(strip);
      }
    });

    // Distant horizon ground plane
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ color: '#2b303a', roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -14;
    exteriorGroup.add(ground);
  }
  buildSkyline();

  function setTimeOfDay(val0to100) {
    const v = THREE.MathUtils.clamp(Number(val0to100) || 0, 0, 100);
    timeOfDayValue = v;

    // 0 = Morning (45°), 58 = Golden Hour (12°), 100 = Blue Hour / Night (-6°)
    const elevation =
      v <= 58
        ? THREE.MathUtils.lerp(45, 12, v / 58)
        : THREE.MathUtils.lerp(12, -6, (v - 58) / 42);

    const azimuth = THREE.MathUtils.lerp(-145, -35, v / 100);
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);

    const nightFactor = THREE.MathUtils.smoothstep(v, 45, 95);
    const goldenFactor = Math.exp(-Math.pow((v - 58) / 22, 2));

    const uniforms = sky.material.uniforms;
    uniforms['sunPosition'].value.copy(sunDir);
    uniforms['turbidity'].value = THREE.MathUtils.lerp(3.5, 4.0, nightFactor) + goldenFactor * 6.0;
    uniforms['rayleigh'].value = THREE.MathUtils.lerp(1.4, 0.55, nightFactor) + goldenFactor * 2.0;
    uniforms['mieCoefficient'].value = THREE.MathUtils.lerp(0.004, 0.002, nightFactor) + goldenFactor * 0.005;
    uniforms['mieDirectionalG'].value = THREE.MathUtils.lerp(0.78, 0.74, nightFactor) + goldenFactor * 0.1;

    // Ramp up warm interior PointLights (#ffaa55 / 2700K) from dusk into night
    const lightMult = THREE.MathUtils.lerp(0.65, 2.1, nightFactor);
    for (const item of interiorLights) {
      item.light.intensity = item.baseIntensity * lightMult;
      item.light.color.copy(item.baseColor).lerp(warmNightColor, nightFactor * 0.75);
    }

    // Ramp up recessed ceiling fixture emissives
    const glowIntensity = THREE.MathUtils.lerp(0.9, 2.8, nightFactor);
    for (const mat of interiorGlowMats) {
      mat.emissiveIntensity = glowIntensity;
    }

    // Ramp up Tel Aviv skyline lit windows
    const winEmissive = THREE.MathUtils.lerp(0.15, 2.2, nightFactor);
    const winOpacity = THREE.MathUtils.lerp(0.18, 0.95, nightFactor);
    for (const mat of skylineWindowMats) {
      mat.emissiveIntensity = winEmissive;
      mat.opacity = winOpacity;
    }

    return { sunDir, nightFactor, elevation, v };
  }

  function setSkyMood(mood) {
    return setTimeOfDay(mood === 'day' ? 18 : mood === 'night' || mood === 'evening' ? 92 : 58);
  }

  setTimeOfDay(timeOfDayValue);

  // =========================================================================
  // WALL & FLOOR BUILDERS
  // =========================================================================
  function makeWallMaterial(style, tileOverride = null) {
    if (tileOverride) {
      const t = tileOverride.clone();
      t.needsUpdate = true;
      t.repeat.set(2, 1.5);
      return new THREE.MeshStandardMaterial({
        color: style.bathTile || '#eceae4',
        map: t,
        bumpMap: TEX.tile_bump,
        bumpScale: 0.008,
        roughness: 0.36,
        metalness: 0.04,
      });
    }
    const wallTex = TEX[style.wallType] || TEX.plaster_smooth;
    const isConcrete = style.wallType === 'concrete';
    return new THREE.MeshStandardMaterial({
      color: style.wall || '#f5f3ee',
      map: wallTex,
      bumpMap: isConcrete ? TEX.concrete_bump : null,
      bumpScale: isConcrete ? 0.015 : 0,
      roughness: isConcrete ? 0.88 : 0.84,
      metalness: 0.02,
    });
  }

  function makeFloorMaterial(style, w, d, forceType = null) {
    const fType = forceType || style.floorType || 'tile_light';
    const baseTex = TEX[fType] || TEX.tile_light;
    const tex = baseTex.clone();
    tex.needsUpdate = true;
    const repX = Math.max(1, w / 1.45);
    const repZ = Math.max(1, d / 1.45);
    tex.repeat.set(repX, repZ);

    const isWood = fType.startsWith('wood_');
    const bumpBase = isWood ? TEX.wood_bump : TEX.tile_bump;
    const bump = bumpBase ? bumpBase.clone() : null;
    if (bump) {
      bump.needsUpdate = true;
      bump.repeat.set(repX, repZ);
    }

    return new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: tex,
      bumpMap: bump,
      bumpScale: isWood ? 0.012 : 0.007,
      roughness: isWood ? 0.56 : 0.34,
      metalness: 0.04,
    });
  }

  function addFloorSlab(x0, x1, z0, z1, style, forceType = null) {
    const w = x1 - x0;
    const d = z1 - z0;
    const mat = makeFloorMaterial(style, w, d, forceType);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    m.receiveShadow = true;
    ctx.aptGroup.add(m);
  }

  function addCeilingSlab(x0, x1, z0, z1, style) {
    const w = x1 - x0;
    const d = z1 - z0;
    const mat = ctx.matStd(style.ceiling || '#faf9f6', 0.92, 0.0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = Math.PI / 2;
    m.position.set((x0 + x1) / 2, H, (z0 + z1) / 2);
    m.receiveShadow = true;
    ctx.ceilingGroup.add(m);
  }

  function addCollider(x0, z0, x1, z1) {
    colliders.push({
      minX: Math.min(x0, x1),
      maxX: Math.max(x0, x1),
      minZ: Math.min(z0, z1),
      maxZ: Math.max(z0, z1),
    });
  }

  /**
   * Build a wall segment along 'x' (fixed Z) or 'z' (fixed X) from a0 to a1,
   * with optional openings: [{ start, end, y0, y1, type: 'door'|'window'|'frosted', blind?: boolean }]
   */
  function buildWall(axis, fixed, a0, a1, style, openings = [], tileOverride = null) {
    const wallMat = makeWallMaterial(style, tileOverride);
    const baseMat = ctx.matStd(style.id === 'industrial' ? '#3a3d42' : '#f0eee8', 0.55, 0.05);
    const frameMat = ctx.matStd(style.metal || '#24262a', 0.36, 0.72);
    const sillMat = ctx.matStd('#eceae4', 0.32, 0.04);
    const blindMat = ctx.matStd('#efeae0', 0.88, 0.02);

    const sorted = [...openings].sort((a, b) => a.start - b.start);

    const placeSeg = (s0, s1, y0, y1, isCollider = false) => {
      const len = s1 - s0;
      const h = y1 - y0;
      if (len <= 0.005 || h <= 0.005) return;
      const mid = (s0 + s1) / 2;
      const my = (y0 + y1) / 2;
      if (axis === 'x') {
        ctx.addBox(len, h, WALL_T, wallMat, mid, my, fixed);
        if (y0 === 0 && !tileOverride) {
          ctx.addBox(len, 0.085, WALL_T + 0.016, baseMat, mid, 0.0425, fixed, null, false, true);
        }
        if (isCollider) addCollider(s0, fixed - WALL_T / 2, s1, fixed + WALL_T / 2);
      } else {
        ctx.addBox(WALL_T, h, len, wallMat, fixed, my, mid);
        if (y0 === 0 && !tileOverride) {
          ctx.addBox(WALL_T + 0.016, 0.085, len, baseMat, fixed, 0.0425, mid, null, false, true);
        }
        if (isCollider) addCollider(fixed - WALL_T / 2, s0, fixed + WALL_T / 2, s1);
      }
    };

    let cursor = a0;
    for (const op of sorted) {
      if (op.start > cursor) {
        placeSeg(cursor, op.start, 0, H, true);
      }
      // Header above opening
      if (op.y1 < H) placeSeg(op.start, op.end, op.y1, H, false);
      // Sill below window
      if (op.y0 > 0) placeSeg(op.start, op.end, 0, op.y0, true);

      const opLen = op.end - op.start;
      const opH = op.y1 - op.y0;
      const opMid = (op.start + op.end) / 2;
      const opMy = (op.y0 + op.y1) / 2;

      if (op.type === 'door') {
        const doorFrameMat = ctx.matStd(style.id === 'industrial' ? '#2c2f34' : '#f2f0ea', 0.48, 0.06);
        const ft = 0.045;
        if (axis === 'x') {
          ctx.addBox(ft, opH, WALL_T + 0.025, doorFrameMat, op.start + ft / 2, opMy, fixed);
          ctx.addBox(ft, opH, WALL_T + 0.025, doorFrameMat, op.end - ft / 2, opMy, fixed);
          ctx.addBox(opLen, ft, WALL_T + 0.025, doorFrameMat, opMid, op.y1 - ft / 2, fixed);
        } else {
          ctx.addBox(WALL_T + 0.025, opH, ft, doorFrameMat, fixed, opMy, op.start + ft / 2);
          ctx.addBox(WALL_T + 0.025, opH, ft, doorFrameMat, fixed, opMy, op.end - ft / 2);
          ctx.addBox(WALL_T + 0.025, ft, opLen, doorFrameMat, fixed, op.y1 - ft / 2, opMid);
        }
      } else if (op.type === 'window' || op.type === 'frosted') {
        const gMat = op.type === 'frosted' ? frostedGlassMat : glassMat;
        const ft = 0.042;
        if (axis === 'x') {
          // Outer frame + center mullion + glass + sill
          ctx.addBox(opLen, ft, WALL_T + 0.01, frameMat, opMid, op.y0 + ft / 2, fixed);
          ctx.addBox(opLen, ft, WALL_T + 0.01, frameMat, opMid, op.y1 - ft / 2, fixed);
          ctx.addBox(ft, opH, WALL_T + 0.01, frameMat, op.start + ft / 2, opMy, fixed);
          ctx.addBox(ft, opH, WALL_T + 0.01, frameMat, op.end - ft / 2, opMy, fixed);
          ctx.addBox(0.032, opH, 0.05, frameMat, opMid, opMy, fixed);
          ctx.addBox(opLen - ft * 2, opH - ft * 2, 0.014, gMat, opMid, opMy, fixed, null, false, false);
          ctx.addBox(opLen + 0.06, 0.035, WALL_T + 0.07, sillMat, opMid, op.y0 - 0.01, fixed);
          if (op.blind) {
            ctx.addBox(opLen + 0.04, 0.24, 0.06, blindMat, opMid, op.y1 - 0.12, fixed - 0.06);
          }
        } else {
          ctx.addBox(WALL_T + 0.01, ft, opLen, frameMat, fixed, op.y0 + ft / 2, opMid);
          ctx.addBox(WALL_T + 0.01, ft, opLen, frameMat, fixed, op.y1 - ft / 2, opMid);
          ctx.addBox(WALL_T + 0.01, opH, ft, frameMat, fixed, opMy, op.start + ft / 2);
          ctx.addBox(WALL_T + 0.01, opH, ft, frameMat, fixed, opMy, op.end - ft / 2);
          ctx.addBox(0.05, opH, 0.032, frameMat, fixed, opMy, opMid);
          ctx.addBox(0.014, opH - ft * 2, opLen - ft * 2, gMat, fixed, opMy, opMid, null, false, false);
          ctx.addBox(WALL_T + 0.07, 0.035, opLen + 0.06, sillMat, fixed, op.y0 - 0.01, opMid);
          if (op.blind) {
            ctx.addBox(0.06, 0.24, opLen + 0.04, blindMat, fixed + 0.06, op.y1 - 0.12, opMid);
          }
        }
      }
      cursor = op.end;
    }

    if (cursor < a1) {
      placeSeg(cursor, a1, 0, H, true);
    }
  }

  function addCeilingFixture(x, z, style, intensity = 0.72, distance = 6.5) {
    const baseColor = new THREE.Color(style.lightColor || '#fff2d8');
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#fff8ea',
      emissive: baseColor,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    interiorGlowMats.push(glowMat);
    const trimMat = ctx.matStd('#e8e6e1', 0.4, 0.2);
    ctx.addCyl(0.085, 0.085, 0.018, 18, trimMat, x, H - 0.01, z, ctx.ceilingGroup);
    ctx.addCyl(0.068, 0.068, 0.01, 16, glowMat, x, H - 0.02, z, ctx.ceilingGroup);

    const pt = new THREE.PointLight(baseColor, intensity, distance, 1.8);
    pt.position.set(x, H - 0.22, z);
    ctx.aptGroup.add(pt);
    interiorLights.push({ light: pt, baseIntensity: intensity, baseColor });
  }

  function disposeGroup(group) {
    group.traverse((obj) => {
      if (obj.isMesh) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (
              m !== glassMat && m !== frostedGlassMat && m !== mirrorMat &&
              m !== chromeMat && m !== steelMat && m !== curtainMat && m !== aoMat
            ) {
              m.dispose();
            }
          });
        }
      }
    });
  }

  // =========================================================================
  // REBUILD ENTIRE APARTMENT
  // =========================================================================
  function rebuild() {
    const prevCeilVisible = ctx.ceilingGroup ? ctx.ceilingGroup.visible : true;
    if (ctx.aptGroup) {
      scene.remove(ctx.aptGroup);
      disposeGroup(ctx.aptGroup);
    }
    if (ctx.ceilingGroup) {
      scene.remove(ctx.ceilingGroup);
      disposeGroup(ctx.ceilingGroup);
    }

    ctx.aptGroup = new THREE.Group();
    ctx.ceilingGroup = new THREE.Group();
    ctx.ceilingGroup.visible = prevCeilVisible;
    scene.add(ctx.aptGroup);
    scene.add(ctx.ceilingGroup);
    colliders.length = 0;
    interiorLights.length = 0;
    interiorGlowMats.length = 0;

    const sLiving = getStyle('living');
    const sBalcony = getStyle('balcony');
    const sKitchen = getStyle('kitchen');
    const sHall = getStyle('hallway');
    const sBath = getStyle('bath');
    const sPlay = getStyle('playroom');
    const sKids = getStyle('kids');
    const sOffice = getStyle('office');
    const sMaster = getStyle('master');

    // --- 1. FLOORS ---
    addFloorSlab(0, 4.8, 0.2, 5.2, sLiving);
    addFloorSlab(0, 4.8, 5.2, 7.8, sBalcony, 'wood_deck');
    addFloorSlab(0, 4.8, -3.8, 0.2, sKitchen);
    addFloorSlab(-5.2, 0, 0.2, 1.45, sHall);
    addFloorSlab(-5.2, -4.0, 1.45, 4.8, sHall); // North corridor
    addFloorSlab(-4.2, -1.6, -3.8, 0.2, sBath, 'bath_tile');
    addFloorSlab(-8.6, -5.2, -1.8, 1.45, sPlay);
    addFloorSlab(-8.6, -5.2, 1.45, 4.8, sKids);
    addFloorSlab(-4.0, 0, 1.45, 4.8, sOffice);
    addFloorSlab(-8.6, -4.0, 4.8, 8.2, sMaster);
    addFloorSlab(-4.0, -1.8, 4.8, 7.6, sMaster, 'bath_tile');

    // --- 2. CEILINGS & DROPPED AC SOFFIT ---
    addCeilingSlab(0, 4.8, -3.8, 5.2, sLiving);
    addCeilingSlab(0, 4.8, 5.2, 7.8, sBalcony); // Balcony overhang
    addCeilingSlab(-8.6, 0, 0.2, 4.8, sHall);
    addCeilingSlab(-8.6, -5.2, -1.8, 0.2, sPlay);
    addCeilingSlab(-4.2, -1.6, -3.8, 0.2, sBath);
    addCeilingSlab(-8.6, -1.8, 4.8, 8.2, sMaster);

    // Dropped AC soffit along hallway & living room west edge + linear diffuser slot
    const soffitMat = ctx.matStd(sHall.ceiling || '#f8f7f3', 0.88, 0.0);
    const slotMat = ctx.matStd('#1a1c1f', 0.6, 0.4);
    ctx.addBox(5.2, 0.26, 1.25, soffitMat, -2.6, H - 0.13, 0.82, ctx.ceilingGroup, false, true);
    ctx.addBox(0.32, 0.26, 4.8, soffitMat, 0.16, H - 0.13, 2.7, ctx.ceilingGroup, false, true);
    ctx.addBox(0.02, 0.045, 2.6, slotMat, 0.325, H - 0.14, 2.8, ctx.ceilingGroup, false, false);

    // --- 3. WARM ROOM POINT LIGHTS & RECESSED FIXTURES ---
    addCeilingFixture(2.4, 2.8, sLiving, 0.85, 7.5);
    addCeilingFixture(2.4, -1.8, sKitchen, 0.82, 7.0);
    addCeilingFixture(-2.4, 0.82, sHall, 0.55, 5.5);
    addCeilingFixture(-4.6, 3.1, sHall, 0.45, 5.0);
    addCeilingFixture(-2.9, -1.0, sBath, 0.65, 5.0);
    addCeilingFixture(-2.9, -3.0, sBath, 0.45, 4.2);
    addCeilingFixture(-6.9, -0.15, sPlay, 0.68, 5.8);
    addCeilingFixture(-6.9, 3.1, sKids, 0.68, 5.8);
    addCeilingFixture(-2.0, 3.1, sOffice, 0.72, 6.0);
    addCeilingFixture(-6.3, 6.5, sMaster, 0.78, 6.8);
    addCeilingFixture(-2.9, 6.2, sMaster, 0.58, 4.8);

    // Living room architectural drum / track ceiling light
    const drumMat = ctx.matStd(sLiving.id === 'industrial' ? '#25272b' : '#f4efe6', 0.7, 0.1);
    ctx.addCyl(0.32, 0.32, 0.14, 28, drumMat, 2.4, H - 0.12, 2.8, ctx.ceilingGroup);

    // --- 4. WALLS ---
    // East exterior wall (X = 4.8, Z: -3.8 to 5.2)
    buildWall('z', 4.8, -3.8, 5.2, sLiving);
    // South kitchen wall (Z = -3.8, X: 0 to 4.8)
    buildWall('x', -3.8, 0, 4.8, sKitchen);
    // West kitchen wall (X = 0, Z: -3.8 to 0.2)
    buildWall('z', 0, -3.8, 0.2, sKitchen);
    // West living room / East office wall (X = 0, Z: 1.45 to 5.2)
    buildWall('z', 0, 1.45, 5.2, sLiving);

    // Living room feature wall overlay on West wall (X = 0.075, Z: 1.55 to 5.05)
    if (sLiving.id === 'japandi') {
      const slatMat = ctx.matStd('#ffffff', 0.68, 0.04, {
        map: TEX.slats,
        bumpMap: TEX.slats_bump,
        bumpScale: 0.025,
      });
      ctx.addBox(0.025, H, 3.45, slatMat, 0.082, H / 2, 3.30, null, false, true);
    } else if (sLiving.accentWall && sLiving.accentWall !== sLiving.wall) {
      ctx.addBox(0.02, H, 3.45, ctx.matStd(sLiving.accentWall, 0.85, 0.02), 0.08, H / 2, 3.30, null, false, true);
    }

    // Hallway South wall (Z = 0.2, X: -5.2 to 0) with Main Bath door at X: [-3.4, -2.5]
    buildWall('x', 0.2, -5.2, 0, sHall, [{ start: -3.4, end: -2.5, y0: 0, y1: 2.15, type: 'door' }]);
    // Hallway North wall (Z = 1.45, X: -4.0 to 0)
    buildWall('x', 1.45, -4.0, 0, sHall);

    // Main Bathroom & Laundry walls
    buildWall('z', -1.6, -3.8, 0.2, sBath, [], TEX.bath_tile);
    buildWall('z', -4.2, -3.8, 0.2, sBath, [], TEX.bath_tile);
    buildWall('x', -3.8, -4.2, -1.6, sBath, [{ start: -3.4, end: -2.4, y0: 1.25, y1: 2.15, type: 'frosted' }], TEX.bath_tile);
    // Bath / Laundry partition (Z = -2.2) with doorway X: [-3.3, -2.4]
    buildWall('x', -2.2, -4.2, -1.6, sBath, [{ start: -3.3, end: -2.4, y0: 0, y1: 2.15, type: 'door' }], TEX.bath_tile);

    // Playroom walls (X: [-8.6, -5.2], Z: [-1.8, 1.45])
    buildWall('z', -5.2, -1.8, 1.45, sPlay, [{ start: 0.35, end: 1.25, y0: 0, y1: 2.15, type: 'door' }]);
    buildWall('x', -1.8, -8.6, -5.2, sPlay);
    buildWall('z', -8.6, -1.8, 1.45, sPlay, [{ start: -0.95, end: 0.65, y0: 0.95, y1: 2.25, type: 'window', blind: true }]);
    buildWall('x', 1.45, -8.6, -5.2, sPlay);

    // Kids Bedroom walls (X: [-8.6, -5.2], Z: [1.45, 4.8])
    buildWall('z', -5.2, 1.45, 4.8, sKids, [{ start: 2.6, end: 3.5, y0: 0, y1: 2.15, type: 'door' }]);
    buildWall('z', -8.6, 1.45, 4.8, sKids, [{ start: 2.25, end: 3.95, y0: 0.95, y1: 2.25, type: 'window', blind: true }]);
    buildWall('x', 4.8, -8.6, -5.2, sKids);

    // Home Office (Mamad) walls (X: [-4.0, 0], Z: [1.45, 4.8])
    buildWall('z', -4.0, 1.45, 4.8, sOffice, [{ start: 2.5, end: 3.4, y0: 0, y1: 2.15, type: 'door' }]);
    buildWall('x', 4.8, -4.0, 0, sOffice, [{ start: -2.45, end: -0.95, y0: 1.0, y1: 2.25, type: 'window', blind: true }]);

    // Master Suite walls (X: [-8.6, -4.0], Z: [4.8, 8.2])
    buildWall('x', 4.8, -5.2, -4.0, sMaster, [{ start: -5.1, end: -4.2, y0: 0, y1: 2.15, type: 'door' }]);
    buildWall('z', -8.6, 4.8, 8.2, sMaster, [{ start: 6.35, end: 7.95, y0: 0.55, y1: 2.35, type: 'window' }]);
    buildWall('x', 8.2, -8.6, -4.0, sMaster, [{ start: -8.35, end: -7.55, y0: 0.55, y1: 2.35, type: 'window' }]);

    // Master Ensuite walls (X: [-4.0, -1.8], Z: [4.8, 7.6])
    buildWall('z', -4.0, 4.8, 8.2, sMaster, [{ start: 5.45, end: 6.35, y0: 0, y1: 2.15, type: 'door' }]);
    buildWall('z', -1.8, 4.8, 7.6, sMaster, [], TEX.bath_tile);
    buildWall('x', 7.6, -4.0, -1.8, sMaster, [{ start: -3.4, end: -2.4, y0: 1.35, y1: 2.20, type: 'frosted' }], TEX.bath_tile);

    // --- 5. BALCONY 3-PANEL SLIDING GLASS DOORS, BALUSTRADE & CURVED CORNER PILLAR ---
    const frameMat = ctx.matStd(sLiving.metal || '#232529', 0.35, 0.78);
    // Grey shutter box above balcony doors
    ctx.addBox(4.8, 0.36, 0.24, ctx.matStd('#c8c6c0', 0.6, 0.15), 2.4, H - 0.18, 5.2);
    // Top & bottom tracks
    ctx.addBox(4.8, 0.04, 0.14, frameMat, 2.4, 0.02, 5.2);
    ctx.addBox(4.8, 0.04, 0.14, frameMat, 2.4, H - 0.38, 5.2);
    // Left fixed glass panel X:[0, 1.6] + Right sliding panel X:[3.2, 4.8] (Center X:[1.6, 3.2] is OPEN!)
    [0.8, 4.0].forEach((px) => {
      ctx.addBox(1.56, H - 0.44, 0.018, glassMat, px, (H - 0.38) / 2, 5.2, null, false, false);
      ctx.addBox(0.05, H - 0.40, 0.06, frameMat, px - 0.78, (H - 0.38) / 2, 5.2);
      ctx.addBox(0.05, H - 0.40, 0.06, frameMat, px + 0.78, (H - 0.38) / 2, 5.2);
    });
    addCollider(0, 5.12, 1.58, 5.28);
    addCollider(3.22, 5.12, 4.8, 5.28);

    // Pleated curtains flanking balcony doors
    livingModels.buildCurtain(0.55, 5.04, 0.95, 0);
    livingModels.buildCurtain(4.25, 5.04, 0.95, 0);

    // Glass balcony balustrade (North Z=7.78, West X=0.04, East X=4.76) + curved plaster corner pillar
    const railH = 1.08;
    ctx.addBox(4.76, railH, 0.024, glassMat, 2.4, railH / 2, 7.78, null, false, false);
    ctx.addBox(4.8, 0.045, 0.065, frameMat, 2.4, railH, 7.78);
    ctx.addBox(0.024, railH, 2.58, glassMat, 0.04, railH / 2, 6.5, null, false, false);
    ctx.addBox(0.065, 0.045, 2.6, frameMat, 0.04, railH, 6.5);
    ctx.addBox(0.024, railH, 2.58, glassMat, 4.76, railH / 2, 6.5, null, false, false);
    ctx.addBox(0.065, 0.045, 2.6, frameMat, 4.76, railH, 6.5);
    // Curved plaster corner pillar at (4.72, 7.72)
    ctx.addCyl(0.22, 0.22, H, 20, ctx.matStd('#ece9e2', 0.82, 0.02), 4.72, H / 2, 7.72);

    // Balcony perimeter colliders
    addCollider(0, 7.70, 4.8, 7.88);
    addCollider(-0.08, 5.2, 0.12, 7.8);
    addCollider(4.68, 5.2, 4.88, 7.8);

    // --- 6. HINGED OPEN DOORS ---
    const whiteDoorMat = ctx.matStd('#f3f1ec', 0.48, 0.05);
    const mamadDoorMat = ctx.matStd('#ffffff', 0.42, 0.25, { map: TEX.mamad_door });
    livingModels.buildOpenDoor(-3.4, 0.2, -1.25, whiteDoorMat, 0.84); // Main Bath
    livingModels.buildOpenDoor(-3.3, -2.2, -1.30, frostedGlassMat, 0.84); // Laundry frosted glass door
    livingModels.buildOpenDoor(-5.2, 0.35, 2.85, mamadDoorMat, 0.86); // Playroom (Mamad steel door)
    livingModels.buildOpenDoor(-5.2, 2.6, 2.90, whiteDoorMat, 0.86); // Kids Bedroom
    livingModels.buildOpenDoor(-4.0, 2.5, 0.25, whiteDoorMat, 0.86); // Home Office
    livingModels.buildOpenDoor(-5.1, 4.8, -1.30, whiteDoorMat, 0.86); // Master Suite
    livingModels.buildOpenDoor(-4.0, 5.45, 0.30, whiteDoorMat, 0.82); // Master Ensuite

    // --- 7. LIVING ROOM RUG, TWIN PAINTINGS, PLANT & HALLWAY PHOTO GALLERY ---
    const livingRugTex = TEX[sLiving.rugType] || TEX.rug_minimal;
    ctx.addBox(2.9, 0.014, 2.4, ctx.matStd('#ffffff', 0.94, 0.0, { map: livingRugTex }), 2.85, 0.007, 2.95, null, false, true);

    const art1 = TEX[sLiving.artType] || TEX.art_minimal;
    const art2 = sLiving.id === 'minimalist' ? TEX.art_minimal_2 : art1;
    livingModels.buildFramedArt(4.71, 1.56, 2.45, 0.68, 0.92, -Math.PI / 2, art1, sLiving.metal || '#1e1f22');
    livingModels.buildFramedArt(4.71, 1.56, 3.45, 0.68, 0.92, -Math.PI / 2, art2, sLiving.metal || '#1e1f22');
    livingModels.buildPlant(0.45, 4.65, sLiving, 1.1);

    // Hallway 2x4 B&W family photo gallery wall (TEX.photo_grid) on North hallway wall (Z=1.37)
    livingModels.buildFramedArt(-2.05, 1.56, 1.37, 1.65, 0.95, Math.PI, TEX.photo_grid, '#1e1f22');

    // --- 8. CALL ALL FURNITURE & ROOM BUILDERS ---
    livingModels.buildSectionalSofa(sLiving);
    livingModels.buildCoffeeTable(sLiving);
    livingModels.buildMediaWall(sLiving);
    livingModels.buildDiningSet(sKitchen);
    livingModels.buildKitchen(sKitchen);
    livingModels.buildBalconyFurniture(sBalcony);

    roomModels.buildMasterSuite(sMaster);
    roomModels.buildMasterEnsuite(sMaster);
    roomModels.buildKidsBedroom(sKids);
    roomModels.buildHomeOffice(sOffice);
    roomModels.buildPlayroom(sPlay);
    roomModels.buildMainBathroomAndLaundry(sBath);

    // Re-apply current time of day so style switches preserve lighting & mood
    setTimeOfDay(timeOfDayValue);
  }

  return {
    rebuild,
    setSkyMood,
    setTimeOfDay,
    getColliders: () => colliders,
    getCeilingGroup: () => ctx.ceilingGroup,
  };
}
