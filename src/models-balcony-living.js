import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createLivingCoreModels(TEX, ctx, shared) {
  const H = ctx.H ?? 2.8;
  const aptGroup = ctx.aptGroup;
  const ceilingGroup = ctx.ceilingGroup || aptGroup;

  // ---- Local geometry & material helpers (signature-safe wrappers over ctx) ----
  const mat = (color, roughness = 0.72, metalness = 0.05, extra = {}) =>
    ctx.matStd(color, roughness, metalness, extra);

  const fabricMat = (color, roughness = 0.9) =>
    mat(color, roughness, 0, TEX?.fabric_weave ? { bumpMap: TEX.fabric_weave, bumpScale: 0.004 } : {});

  const woodMat = (color, tex, roughness = 0.54) =>
    mat(color, roughness, 0.04, tex ? { map: tex } : {});

  const place = (mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent = null) => {
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    (parent || aptGroup).add(mesh);
    return mesh;
  };

  const addBox = (w, h, d, m, x = 0, y = 0, z = 0, parent = null, cast = true, recv = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    return place(mesh, x, y, z, 0, 0, 0, parent);
  };

  const addRBox = (w, h, d, r, seg, m, x = 0, y = 0, z = 0, parent = null, cast = true, recv = true) => {
    const safeR = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, safeR), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    return place(mesh, x, y, z, 0, 0, 0, parent);
  };

  const addCyl = (rt, rb, h, seg, m, x = 0, y = 0, z = 0, parent = null, cast = true, recv = true) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    return place(mesh, x, y, z, 0, 0, 0, parent);
  };

  const addTube = (pts, r, m, parent = null, cast = true, recv = true, tSegs = 24, rSegs = 8) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, tSegs, r, rSegs, false), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    (parent || aptGroup).add(mesh);
    return mesh;
  };

  const addAO = (w, d, x, z, parent = null, op = 0.28) => {
    if (typeof ctx.addAO === 'function') {
      return ctx.addAO(w, d, x, z, parent || aptGroup, op);
    }
    const m = ctx.aoMat || new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: op,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.003, z);
    (parent || aptGroup).add(mesh);
    return mesh;
  };

  const addLathe = (pts2d, segs, m, x = 0, y = 0, z = 0, parent = null, cast = true, recv = true) => {
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts2d, segs), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    return place(mesh, x, y, z, 0, 0, 0, parent);
  };

  const addBook = (w, h, d, coverColor, x, y, z, ry, parent) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);
    const coverMat = mat(coverColor, 0.72, 0.04);
    const pageMat = mat('#ece6d8', 0.88, 0.0);
    // Top & bottom covers + spine
    addBox(w, 0.004, d, coverMat, 0, h * 0.5 - 0.002, 0, g, true, true);
    addBox(w, 0.004, d, coverMat, 0, -h * 0.5 + 0.002, 0, g, true, true);
    addBox(0.006, h, d, coverMat, -w * 0.5 + 0.003, 0, 0, g, true, true);
    for (const s of [-1, 1]) addBox(0.001, h * 0.64, 0.003, pageMat, -w / 2, 0, s * d * 0.32, g, false);
    // Recessed cream page block
    addBox(w - 0.012, h - 0.009, d - 0.012, pageMat, 0.003, 0, 0, g, false, true);
    return g;
  };

  const addCeramicVessel = (radius, height, color, x, y, z, parent, styleType = 'jar') => {
    const m = mat(color, styleType === 'gloss' ? 0.28 : 0.78, 0.04);
    const pts = styleType === 'amphora'
      ? [
          new THREE.Vector2(0.0, 0),
          new THREE.Vector2(radius * 0.55, 0),
          new THREE.Vector2(radius * 0.95, height * 0.35),
          new THREE.Vector2(radius * 1.0, height * 0.58),
          new THREE.Vector2(radius * 0.55, height * 0.78),
          new THREE.Vector2(radius * 0.36, height * 0.88),
          new THREE.Vector2(radius * 0.48, height * 1.0),
          new THREE.Vector2(radius * 0.38, height * 1.0),
        ]
      : styleType === 'vase'
        ? [
            new THREE.Vector2(0.0, 0),
            new THREE.Vector2(radius * 0.65, 0),
            new THREE.Vector2(radius * 1.0, height * 0.32),
            new THREE.Vector2(radius * 0.9, height * 0.64),
            new THREE.Vector2(radius * 0.42, height * 0.88),
            new THREE.Vector2(radius * 0.5, height * 1.0),
            new THREE.Vector2(radius * 0.4, height * 1.0),
          ]
        : [
            new THREE.Vector2(0.0, 0),
            new THREE.Vector2(radius * 0.8, 0),
            new THREE.Vector2(radius * 1.0, height * 0.42),
            new THREE.Vector2(radius * 0.94, height * 0.84),
            new THREE.Vector2(radius * 0.74, height * 0.95),
            new THREE.Vector2(radius * 0.78, height * 1.0),
            new THREE.Vector2(radius * 0.66, height * 1.0),
          ];
    return addLathe(pts, 20, m, x, y, z, parent, true, true);
  };

  // ============================================================================
  // 1. SECTIONAL SOFA + SIDE TABLE + SLING ROCKER + WALL MASKS + TRACK LIGHT
  //    Living Room West wall (X = 0.0), facing East (+X) toward Media Wall
  // ============================================================================
  function buildSectionalSofa(style) {
    const isMin = style.id === 'minimalist';
    const isJap = style.id === 'japandi';
    const isMed = style.id === 'mediterranean';
    const isInd = style.id === 'industrial';
    const isMid = style.id === 'midcentury';

    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(0.68, 0, 2.65);
    aptGroup.add(sofaGroup);
    ctx.addCollider(0.09, 1.14, 1.25, 4.44);
    ctx.addCollider(1.14, 1.85, 3.40, 4.44);

    // AO shadows beneath main sofa span & north chaise
    addAO(1.12, 3.15, 0.58, 2.75, aptGroup, 0.32);
    addAO(0.95, 1.15, 1.42, 3.95, aptGroup, 0.28);

    // Materials
    const frameColor = style.sofa || '#d8d5ce';
    const frameMat = fabricMat(frameColor, isInd ? 0.56 : 0.9);
    const legMat = isMin
      ? mat('#1a1c20', 0.36, 0.86)
      : isJap
        ? woodMat(style.woodLight || '#d4b892', TEX.oak_light, 0.52)
        : isMid
          ? woodMat(style.woodDark || '#6b442a', TEX.walnut_dark, 0.46)
          : isMed
            ? woodMat(style.woodLight || '#cbb08a', TEX.oak_warm, 0.6)
            : mat(style.metal || '#23262b', style.metalRough ?? 0.38, style.metalness ?? 0.82);

    const throwColor = isMin ? '#2c3d4f' : (style.accent || '#4b6175');
    const throwMat = fabricMat(throwColor, 0.95);
    const bolsterColor = isMin ? '#8ea2b5' : (style.cushion || '#d8cfc2');
    const bolsterMat = fabricMat(bolsterColor, 0.9);
    const cushionMat1 = fabricMat(isMin ? '#3a4e64' : (style.cushion || '#d8cfc2'), 0.92);
    const cushionMat2 = fabricMat(isMin ? '#d9d0c3' : (style.accent || '#8c6d54'), 0.92);
    const cushionMat3 = fabricMat(isMin ? '#9fb0bf' : (style.sofa || '#c5b8a5'), 0.92);
    const brassMat = mat('#c8a258', 0.26, 0.88);

    // Local coordinates relative to (+0.68, 0, 2.65):
    // West back edge near x = -0.58 (world X = +0.10, 10cm clear of West wall X=0)
    // Main seat front edge at x = +0.38 (world X = +1.06)
    // Main span Z: local z = -1.40 .. +1.76 (world Z = 1.25 .. 4.41)
    // Deep chaise on NORTH end centered at local z = +1.30 (world Z = 3.95),
    // extending EAST to local x = +1.12 (world X = +1.80)

    const legH = isMed ? 0.10 : 0.14;

    // --- Legs / Base ---
    if (isMin || isInd) {
      // Slim matte-black steel sled legs (U-runners front-to-back)
      const sledZPositions = [-1.28, -0.22, 0.84, 1.66];
      sledZPositions.forEach((sz, idx) => {
        const frontX = idx >= 2 ? 1.04 : 0.32;
        const backX = -0.50;
        const pts = [
          new THREE.Vector3(frontX, legH + 0.02, sz),
          new THREE.Vector3(frontX, 0.015, sz),
          new THREE.Vector3(backX, 0.015, sz),
          new THREE.Vector3(backX, legH + 0.02, sz),
        ];
        // Straight runs prevent spline overshoot below the floor.
        for (let j = 1; j < pts.length; j++) addTube([pts[j - 1], pts[j]], 0.011, legMat, sofaGroup, true, true, 3, 8);
        for (const x of [frontX, backX]) addCyl(0.016, 0.017, 0.009, 12, legMat, x, 0.0045, sz, sofaGroup);
      });
    } else if (isJap) {
      // Floating oak plinth base + low square wood feet
      addRBox(0.94, 0.055, 3.12, 0.015, 2, legMat, -0.10, legH - 0.01, 0.18, sofaGroup);
      addRBox(0.76, 0.055, 0.96, 0.015, 2, legMat, 0.74, legH - 0.01, 1.30, sofaGroup);
      const feet = [
        [0.30, -1.28], [-0.48, -1.28], [0.30, 0.72], [-0.48, 0.72],
        [1.04, 0.88], [1.04, 1.70], [-0.48, 1.70],
      ];
      feet.forEach(([fx, fz]) => addBox(0.05, legH - 0.03, 0.05, legMat, fx, (legH - 0.03) * 0.5, fz, sofaGroup));
    } else if (isMid) {
      // Walnut trim rail + splayed tapered legs with brass ferrules
      addRBox(0.96, 0.05, 3.14, 0.012, 2, legMat, -0.10, legH + 0.01, 0.18, sofaGroup);
      addRBox(0.76, 0.05, 0.96, 0.012, 2, legMat, 0.74, legH + 0.01, 1.30, sofaGroup);
      const midFeet = [
        [0.32, -1.30, 0.12, -0.10], [-0.50, -1.30, -0.10, -0.10],
        [0.32, 0.78, 0.10, 0.0], [-0.50, 0.78, -0.10, 0.0],
        [1.04, 0.88, 0.12, -0.06], [1.04, 1.70, 0.12, 0.10], [-0.50, 1.70, -0.10, 0.10],
      ];
      midFeet.forEach(([fx, fz, rz, rx]) => {
        const lg = new THREE.Group();
        lg.position.set(fx, legH, fz);
        lg.rotation.set(rx, 0, rz);
        sofaGroup.add(lg);
        addCyl(0.022, 0.013, legH, 10, legMat, 0, -legH * 0.5, 0, lg);
        addCyl(0.015, 0.013, 0.035, 10, brassMat, 0, -legH + 0.018, 0, lg);
      });
    } else {
      // Mediterranean: low linen-skirted base with subtle recessed wood feet
      for (const x of [-0.48, 0.32]) for (const z of [-1.28, 1.66]) addCyl(0.024, 0.024, 0.036, 10, legMat, x, 0.018, z, sofaGroup);
      addRBox(0.98, 0.16, 3.16, 0.03, 2, frameMat, -0.10, 0.11, 0.18, sofaGroup);
      addRBox(0.78, 0.16, 0.98, 0.03, 2, frameMat, 0.74, 0.11, 1.30, sofaGroup);
    }

    // --- Upholstered Chassis / Platform ---
    const baseY = legH + 0.09;
    // Main body platform
    addRBox(0.96, 0.17, 3.16, 0.035, 3, frameMat, -0.10, baseY, 0.18, sofaGroup);
    // Deep North Chaise platform (world Z center = 3.95 -> local z = +1.30)
    addRBox(0.76, 0.17, 0.98, 0.035, 3, frameMat, 0.74, baseY, 1.30, sofaGroup);

    // --- Backrest & Armrests ---
    // West backrest running full length along -X
    addRBox(0.22, 0.56, 3.16, 0.05, 3, frameMat, -0.47, baseY + 0.30, 0.18, sofaGroup);
    // South padded armrest
    addRBox(0.94, 0.38, 0.18, 0.055, 3, frameMat, -0.09, baseY + 0.21, -1.31, sofaGroup);
    // North slim chaise armrest (adjacent to balcony sheer curtain)
    addRBox(1.18, 0.34, 0.15, 0.05, 3, frameMat, 0.02, baseY + 0.19, 1.71, sofaGroup);

    // --- Seat Cushions (3 plush sections: South, Middle, North Chaise) ---
    const seatY = baseY + 0.16;
    const seatH = 0.17;
    const seatMat = isMin ? frameMat : frameMat;
    // South seat cushion
    addRBox(0.84, seatH, 0.98, 0.055, 3, seatMat, -0.01, seatY, -0.72, sofaGroup);
    // Middle seat cushion
    addRBox(0.84, seatH, 0.98, 0.055, 3, seatMat, -0.01, seatY, 0.28, sofaGroup);
    // Deep North chaise cushion extending East to local x = +1.12
    addRBox(1.56, seatH, 0.92, 0.058, 3, seatMat, 0.35, seatY, 1.24, sofaGroup);

    // --- Draped Throw / Knit Cover ---
    if (isMin) {
      // Continuous knit panels with a rolled edge and gravity-weighted folds.
      throwMat.side = THREE.DoubleSide;
      for (const [front, start, length] of [[0.41, -1.20, 1.97], [1.13, 0.77, 0.86]]) {
        const cloth = new THREE.PlaneGeometry(1, 1, 36, 88);
        const pos = cloth.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const u = pos.getX(i) + 0.5, z = start + length * (pos.getY(i) + 0.5);
          const fold = Math.sin(z * 31 + u * 4) + 0.54 * Math.sin(z * 57 - u);
          const bend = Math.min(Math.PI / 2, Math.max(0, (u - 0.64) * Math.PI * 5));
          const drop = Math.max(0, (u - 0.74) / 0.26);
          const radius = 0.061 + fold * (0.004 + drop * 0.009);
          const x = THREE.MathUtils.lerp(-0.29, front - 0.038, Math.min(1, u / 0.64)) + radius * Math.sin(bend);
          const y = seatY + 0.036 + radius * Math.cos(bend) - drop * (0.207 + 0.02 * Math.sin(z * 8));
          pos.setXYZ(i, x, y, z);
        }
        cloth.computeVertexNormals();
        const panel = new THREE.Mesh(cloth, throwMat);
        panel.castShadow = panel.receiveShadow = true;
        sofaGroup.add(panel);
      }
    } else {
      // Tasteful folded accent blanket casually draped over the chaise foot
      addRBox(0.56, 0.032, 0.95, 0.014, 3, throwMat, 0.74, seatY + seatH * 0.5 + 0.012, 1.24, sofaGroup);
      addRBox(0.036, 0.26, 0.94, 0.015, 2, throwMat, 1.03, seatY - 0.02, 1.24, sofaGroup);
      addRBox(0.54, 0.20, 0.032, 0.014, 2, throwMat, 0.74, seatY - 0.01, 0.77, sofaGroup);
    }

    // --- Plush Back Cushions (tilted gently against backrest) ---
    const backZs = [-0.72, 0.28, 1.24];
    backZs.forEach((bz) => {
      const bc = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.44, 0.92, 3, 0.065), frameMat);
      bc.castShadow = true;
      bc.receiveShadow = true;
      place(bc, -0.28, seatY + 0.27, bz, 0, 0, 0.14, sofaGroup);

      // Mid-century button tufting accents
      if (isMid) {
        [-0.24, 0.24].forEach((dz) => {
          addCyl(0.014, 0.014, 0.02, 8, legMat, -0.18, seatY + 0.28, bz + dz, sofaGroup);
        });
      }
    });

    // --- Light Blue-Grey Bolster Pillow + Accent Throw Pillows ---
    // Cylindrical bolster pillow resting on chaise / north corner
    const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.62, 18), bolsterMat);
    bolster.castShadow = true;
    bolster.receiveShadow = true;
    place(bolster, 0.075, seatY + 0.19, 1.24, Math.PI / 2, 0, 0, sofaGroup);
    // Rounded bolster end caps
    [-0.31, 0.31].forEach((dz) => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), bolsterMat);
      cap.scale.set(1, 1, 0.42);
      place(cap, 0.075, seatY + 0.19, 1.24 + dz, 0, 0, 0, sofaGroup);
    });

    // Accent square throw pillows casually propped
    const addThrowPillow = (px, py, pz, rx, ry, rz, pMat, sx = 0.13, sy = 0.38, sz = 0.38) => {
      const p = new THREE.Mesh(new RoundedBoxGeometry(sx, sy, sz, 3, 0.055), pMat);
      p.castShadow = true;
      p.receiveShadow = true;
      place(p, px, py, pz, rx, ry, rz, sofaGroup);
    };
    addThrowPillow(-0.11, seatY + 0.26, -1.04, 0.08, -0.34, 0.22, cushionMat1);
    addThrowPillow(-0.14, seatY + 0.25, -0.78, -0.05, -0.12, 0.18, cushionMat2, 0.12, 0.34, 0.34);
    addThrowPillow(-0.13, seatY + 0.26, 0.36, 0.04, 0.18, 0.20, cushionMat3, 0.12, 0.36, 0.36);
    addThrowPillow(-0.10, seatY + 0.26, 1.48, -0.10, 0.32, 0.22, cushionMat1, 0.12, 0.35, 0.35);

    // Side table beside the south arm, leaving the entry route clear.
    const sideTable = new THREE.Group();
    sideTable.position.set(1.46, 0.016, 1.78);
    aptGroup.add(sideTable);
    addAO(0.65, 0.65, 0, 0, sideTable, 0.41);

    const clothMat = fabricMat('#f3f1eb', 0.92);
    // Gently flared draped white tablecloth skirt (LatheGeometry)
    const clothPts = [
      new THREE.Vector2(0.0, 0.555),
      new THREE.Vector2(0.225, 0.555),
      new THREE.Vector2(0.238, 0.542),
      new THREE.Vector2(0.242, 0.46),
      new THREE.Vector2(0.252, 0.28),
      new THREE.Vector2(0.278, 0.04),
      new THREE.Vector2(0.292, 0.008),
    ];
    addLathe(clothPts.reverse(), 32, clothMat, 0, 0, 0, sideTable, true, true);
    addCyl(0.18, 0.18, 0.54, 16, clothMat, 0, 0.27, 0, sideTable);
    ctx.block(sideTable);

    // Soft vertical drape pleat ribs around the skirt
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pleatPts = [
        new THREE.Vector3(Math.cos(a) * 0.236, 0.53, Math.sin(a) * 0.236),
        new THREE.Vector3(Math.cos(a) * 0.254, 0.27, Math.sin(a) * 0.254),
        new THREE.Vector3(Math.cos(a) * 0.288, 0.015, Math.sin(a) * 0.288),
      ];
      addTube(pleatPts, 0.011, clothMat, sideTable, false, true, 10, 6);
    }
    // Small tabletop book & ceramic cup
    addBook(0.16, 0.022, 0.21, isMin ? '#3a4f63' : (style.accent || '#7c5d46'), -0.02, 0.568, -0.02, -0.28, sideTable);
    addCeramicVessel(0.042, 0.085, '#e8e2d8', 0.14, 0.556, 0.07, sideTable, 'gloss');

    // Leather sling chair tucked against the west wall below the masks
    if (shared && typeof shared.buildSlingRocker === 'function') {
      const rockerSeat = isMin ? '#2a4361' : (style.accent || '#3a5470');
      const rockerMetal = isMin ? '#1b1d21' : (style.metal || '#1e2024');
      const rocker = shared.buildSlingRocker(0.49, 0.91, 1.53, rockerSeat, rockerMetal);
      rocker.scale.setScalar(0.80);
      rocker.traverse(mesh => {
        if (mesh.material?.roughness === 0.58) {
          mesh.material.bumpMap = TEX.leather_bump;
          mesh.material.bumpScale = 0.003;
        }
      });
      ctx.block(rocker);
    }

    // --- 3 Colorful Geometric Wall Masks on West Wall at X = +0.08 ---
    // Z = 0.15, 0.42, 0.68, Y = 1.48, facing East (+X)
    const maskSpecs = [
      { z: 0.15, y: 1.48, base: '#d65a3a', brow: '#265394', nose: '#e5ae32', mouth: '#258780', eye: '#f4efe6', shape: 'shield' },
      { z: 0.42, y: 1.51, base: '#1e6e78', brow: '#e8b644', nose: '#d85244', mouth: '#242022', eye: '#f6f2ea', shape: 'hex' },
      { z: 0.68, y: 1.46, base: '#2c4c8c', brow: '#f0bf38', nose: '#c95134', mouth: '#2e855c', eye: '#f5f0e6', shape: 'oval' },
    ];
    const darkMaskMat = mat('#1d1b1c', 0.68, 0.06);

    maskSpecs.forEach((ms) => {
      const mg = new THREE.Group();
      mg.position.set(0.093, ms.y, ms.z);
      aptGroup.add(mg);

      const baseMat = mat(ms.base, 0.58, 0.05);
      const browMat = mat(ms.brow, 0.52, 0.05);
      const noseMat = mat(ms.nose, 0.55, 0.05);
      const mouthMat = mat(ms.mouth, 0.55, 0.05);
      const eyeMat = mat(ms.eye, 0.45, 0.02);

      // Wall standoff mount peg touching West wall (X = 0.0)
      addCyl(0.018, 0.018, 0.016, 10, darkMaskMat, -0.015, 0, 0, mg, false, false).rotation.z = Math.PI / 2;

      // Sculpted geometric mask base plate
      if (ms.shape === 'shield') {
        addRBox(0.022, 0.24, 0.145, 0.012, 2, baseMat, 0, 0, 0, mg);
        // Crown geometric triangle crest
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.055, 3), browMat);
        place(crest, 0.008, 0.135, 0, 0, -Math.PI / 2, 0, mg);
        // Forehead chevron bar
        addBox(0.016, 0.028, 0.125, browMat, 0.016, 0.072, 0, mg);
      } else if (ms.shape === 'hex') {
        const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.022, 6), baseMat);
        hex.scale.set(1, 1, 1.32);
        hex.castShadow = true;
        place(hex, 0, 0, 0, 0, 0, Math.PI / 2, mg);
        // Geometric cheek color blocks
        addBox(0.014, 0.058, 0.038, noseMat, 0.015, -0.015, -0.048, mg);
        addBox(0.014, 0.058, 0.038, noseMat, 0.015, -0.015, 0.048, mg);
        addBox(0.016, 0.026, 0.11, browMat, 0.016, 0.068, 0, mg);
      } else {
        const oval = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.022, 18), baseMat);
        oval.scale.set(1.38, 1, 0.92);
        oval.castShadow = true;
        place(oval, 0, 0, 0, 0, 0, Math.PI / 2, mg);
        // Split-face modernist color overlay
        addRBox(0.012, 0.19, 0.068, 0.006, 2, browMat, 0.013, 0, 0.034, mg);
        addBox(0.016, 0.032, 0.088, mouthMat, 0.015, 0.105, 0, mg);
      }

      // 3D Eyes with dark pupils (protruding toward +X)
      [-0.036, 0.036].forEach((ez) => {
        const eye = addCyl(0.018, 0.018, 0.012, 12, eyeMat, 0.016, 0.024, ez, mg, false, true);
        eye.rotation.z = Math.PI / 2;
        const pupil = addCyl(0.008, 0.008, 0.014, 10, darkMaskMat, 0.019, 0.024, ez, mg, false, false);
        pupil.rotation.z = Math.PI / 2;
      });

      // Raised geometric nose ridge
      addRBox(0.024, 0.072, 0.024, 0.005, 2, noseMat, 0.022, -0.012, 0, mg);

      // Bold geometric mouth bar + chin accent
      addRBox(0.016, 0.022, 0.072, 0.005, 2, mouthMat, 0.018, -0.068, 0, mg);
      addBox(0.012, 0.010, 0.044, darkMaskMat, 0.022, -0.096, 0, mg);
    });

    // --- Black 4-Spotlight Ceiling Track Light Parallel to West Sofa Wall ---
    // X = +0.58, Y = H - 0.04, Z = 1.2..4.4 (center Z = 2.80, length = 3.20)
    const trackGroup = new THREE.Group();
    trackGroup.position.set(0.58, H - 0.04, 2.80);
    ceilingGroup.add(trackGroup);

    const trackBlackMat = mat('#17191d', 0.34, 0.84);
    const lensMat = mat('#fff6e5', 0.15, 0.05, {
      emissive: style.lightColor || '#ffe8c2',
      emissiveIntensity: 1.8,
    });

    // Main extruded track rail
    addBox(0.036, 0.028, 3.20, trackBlackMat, 0, 0, 0, trackGroup, false, false);
    // Ceiling canopy power feed box & 3 flush mounts to Y = H
    addBox(0.075, 0.026, 0.14, trackBlackMat, 0, 0.026, 0, trackGroup, false, false);
    [-1.45, 0, 1.45].forEach((mz) => {
      addCyl(0.012, 0.012, 0.032, 10, trackBlackMat, 0, 0.024, mz, trackGroup, false, false);
    });

    // 4 adjustable spotlight heads evenly spaced along Z = 1.2..4.4
    const spotOffsets = [
      { z: -1.30, rx: 0.18, rz: 0.45 },   // aims toward masks / south sofa
      { z: -0.44, rx: 0.05, rz: 0.35 },   // aims toward sofa middle
      { z: 0.44, rx: -0.08, rz: -0.32 },  // aims toward coffee table
      { z: 1.30, rx: -0.15, rz: 0.38 },   // aims toward chaise / sheer curtain
    ];

    spotOffsets.forEach(({ z, rx, rz }) => {
      const headMount = new THREE.Group();
      headMount.position.set(0, -0.018, z);
      trackGroup.add(headMount);

      // Track adapter & swivel stem
      addBox(0.038, 0.022, 0.058, trackBlackMat, 0, 0, 0, headMount, false, false);
      addCyl(0.007, 0.007, 0.045, 8, trackBlackMat, 0, -0.028, 0, headMount, false, false);

      // Swiveling cylindrical lamp canister
      const can = new THREE.Group();
      can.position.set(0, -0.062, 0);
      can.rotation.set(rx, 0, rz);
      headMount.add(can);

      addCyl(0.034, 0.032, 0.105, 16, trackBlackMat, 0, 0, 0, can, false, false);
      // Rear heat-sink collar
      addCyl(0.028, 0.030, 0.018, 16, trackBlackMat, 0, 0.056, 0, can, false, false);
      // Warm glowing LED lens recessed slightly inside rim
      addCyl(0.026, 0.026, 0.006, 14, lensMat, 0, -0.051, 0, can, false, false);
    });

    return sofaGroup;
  }

  // ============================================================================
  // 2. COFFEE TABLE (5 Style Variants)
  //    Centered in living room at (+2.45, 2.55) with AO contact shadow
  // ============================================================================
  function buildCoffeeTable(style) {
    const g = new THREE.Group();
    g.position.set(2.45, 0.016, 2.55);
    aptGroup.add(g);

    const id = style.id || 'minimalist';

    if (id === 'minimalist') {
      // Exact photo match: slim chamfered pale-oak tabletop on delicate matte-black wireframe sled legs
      addAO(0.92, 1.38, 2.45, 2.55, aptGroup, 0.25);

      const paleOakMat = mat('#fff8ed', 0.45, 0, { map: TEX.oak_light, bumpMap: TEX.wood_bump, bumpScale: 0.001 });
      const wireMat = mat('#1a1c20', 0.36, 0.86);

      // Slim chamfered pale-oak top (top plate + recessed chamfered underside bevel)
      addRBox(0.68, 0.022, 1.18, 0.008, 3, paleOakMat, 0, 0.39, 0, g);
      addRBox(0.63, 0.012, 1.13, 0.005, 2, paleOakMat, 0, 0.375, 0, g);

      // Delicate matte-black wireframe sled legs (two geometric trapezoid frames + under-bars)
      const r = 0.0075;
      [-0.46, 0.46].forEach((sz) => {
        // Outer open sled loop
        const sledPts = [
          new THREE.Vector3(-0.27, 0.372, sz),
          new THREE.Vector3(-0.31, 0.012, sz),
          new THREE.Vector3(0.31, 0.012, sz),
          new THREE.Vector3(0.27, 0.372, sz),
        ];
        for (let i = 1; i < sledPts.length; i++) addTube([sledPts[i - 1], sledPts[i]], r, wireMat, g, true, true, 3, 8);
        for (const x of [-0.31, 0.31]) addCyl(0.013, 0.013, 0.01, 12, wireMat, x, 0.005, sz, g);
        // Delicate diagonal wireframe brace inside each end
        addTube([
          new THREE.Vector3(-0.28, 0.372, sz),
          new THREE.Vector3(0.0, 0.014, sz),
          new THREE.Vector3(0.28, 0.372, sz),
        ], r * 0.85, wireMat, g, false, true, 14, 6);
      });

      // Longitudinal low floor sled rails + under-top support rails
      [-0.31, 0.31].forEach((sx) => {
        addTube([
          new THREE.Vector3(sx, 0.012, -0.46),
          new THREE.Vector3(sx, 0.012, 0.46),
        ], r, wireMat, g, false, true, 8, 6);
      });
      [-0.27, 0.27].forEach((sx) => {
        addTube([
          new THREE.Vector3(sx, 0.372, -0.46),
          new THREE.Vector3(sx, 0.372, 0.46),
        ], r * 0.9, wireMat, g, false, true, 8, 6);
      });

      // Subtle minimalist tabletop accents
      addBook(0.24, 0.024, 0.31, '#e8e2d7', 0.05, 0.414, 0.22, -0.14, g);
      addBook(0.20, 0.018, 0.26, '#2d4152', 0.04, 0.435, 0.22, -0.26, g);
      // Small shallow matte ceramic catch-all bowl
      addLathe([
        new THREE.Vector2(0.0, 0),
        new THREE.Vector2(0.055, 0),
        new THREE.Vector2(0.095, 0.032),
        new THREE.Vector2(0.088, 0.036),
        new THREE.Vector2(0.05, 0.008),
      ], 20, mat('#dcd6cb', 0.72, 0.02), -0.10, 0.402, -0.24, g);

    } else if (id === 'japandi') {
      // Fluted round travertine pedestal table + ceramic vase
      addAO(1.12, 1.12, 2.45, 2.55, aptGroup, 0.28);

      const travMat = mat('#dfd4c2', 0.76, 0.04, TEX.marble_veined ? { map: TEX.marble_veined } : {});
      // Thick round honed travertine top + bullnose rim
      addCyl(0.49, 0.49, 0.044, 36, travMat, 0, 0.365, 0, g);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.022, 10, 36), travMat);
      rim.rotation.x = Math.PI / 2;
      place(rim, 0, 0.365, 0, Math.PI / 2, 0, 0, g);

      // Core cylindrical pedestal + 20 vertical fluted ribs
      addCyl(0.21, 0.22, 0.345, 28, travMat, 0, 0.172, 0, g);
      const fluteCount = 20;
      for (let i = 0; i < fluteCount; i++) {
        const a = (i / fluteCount) * Math.PI * 2;
        addCyl(0.021, 0.022, 0.34, 10, travMat, Math.cos(a) * 0.218, 0.17, Math.sin(a) * 0.218, g);
      }

      // Sculptural stoneware ceramic vase + curved ikebana dried branches
      addCeramicVessel(0.085, 0.24, '#e7dfd2', -0.06, 0.387, -0.06, g, 'vase');
      const twigMat = mat('#5c4634', 0.82, 0.02);
      addTube([
        new THREE.Vector3(-0.06, 0.56, -0.06),
        new THREE.Vector3(-0.09, 0.70, -0.03),
        new THREE.Vector3(-0.16, 0.80, 0.03),
      ], 0.0045, twigMat, g, false, false, 12, 5);
      addTube([
        new THREE.Vector3(-0.06, 0.56, -0.06),
        new THREE.Vector3(-0.01, 0.68, -0.10),
        new THREE.Vector3(0.06, 0.76, -0.14),
      ], 0.004, twigMat, g, false, false, 12, 5);
      addBook(0.22, 0.022, 0.28, '#cfc5b4', 0.14, 0.398, 0.16, 0.35, g);

    } else if (id === 'mediterranean') {
      // Travertine plinth block + terracotta amphora
      addAO(1.02, 1.32, 2.45, 2.55, aptGroup, 0.32);

      const travMat = mat('#dfd1bc', 0.80, 0.03, TEX.marble_veined ? { map: TEX.marble_veined } : {});
      const shadowRecessMat = mat('#bfb09a', 0.85, 0.02);
      // Recessed shadow plinth base
      addBox(0.68, 0.055, 1.02, shadowRecessMat, 0, 0.028, 0, g);
      // Monolithic travertine block with soft chamfered edges
      addRBox(0.78, 0.31, 1.12, 0.025, 3, travMat, 0, 0.21, 0, g);
      // Subtle architectural reveal groove around the waist
      addBox(0.784, 0.012, 1.124, shadowRecessMat, 0, 0.19, 0, g, false, true);

      // Handcrafted terracotta amphora with twin loop handles
      const terraMat = mat('#b96240', 0.82, 0.04);
      addCeramicVessel(0.105, 0.29, '#b96240', -0.04, 0.365, -0.16, g, 'amphora');
      [-1, 1].forEach((side) => {
        addTube([
          new THREE.Vector3(-0.04 + side * 0.045, 0.61, -0.16),
          new THREE.Vector3(-0.04 + side * 0.115, 0.59, -0.16),
          new THREE.Vector3(-0.04 + side * 0.095, 0.51, -0.16),
        ], 0.009, terraMat, g, true, true, 12, 6);
      });
      // Olive-wood tray + white ceramic bowl
      const oliveMat = woodMat('#8f6842', TEX.oak_warm, 0.62);
      addRBox(0.28, 0.018, 0.34, 0.008, 2, oliveMat, 0.06, 0.374, 0.24, g);
      addCeramicVessel(0.07, 0.065, '#f0ebe1', 0.06, 0.383, 0.24, g, 'jar');

    } else if (id === 'industrial') {
      // Thick dark walnut slab on blackened-steel frame + metal tray
      addAO(0.96, 1.44, 2.45, 2.55, aptGroup, 0.3);

      const walnutMat = woodMat('#4e3626', TEX.walnut_dark, 0.52);
      const steelFrameMat = mat('#202226', 0.40, 0.86);

      // Thick dark walnut slab top
      addRBox(0.72, 0.056, 1.24, 0.014, 3, walnutMat, 0, 0.39, 0, g);

      // Heavy blackened-steel welded box legs + perimeter rails
      const lx = 0.32;
      const lz = 0.57;
      [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
        addBox(0.036, 0.365, 0.036, steelFrameMat, x, 0.182, z, g);
      });
      // Top & lower perimeter steel angle rails
      [0.352, 0.12].forEach((ry) => {
        addBox(lx * 2, 0.028, 0.028, steelFrameMat, 0, ry, -lz, g);
        addBox(lx * 2, 0.028, 0.028, steelFrameMat, 0, ry, lz, g);
        addBox(0.028, 0.028, lz * 2, steelFrameMat, -lx, ry, 0, g);
        addBox(0.028, 0.028, lz * 2, steelFrameMat, lx, ry, 0, g);
      });
      // Lower slatted steel shelf
      for (let i = -3; i <= 3; i++) {
        addBox(0.04, 0.01, lz * 2 - 0.04, steelFrameMat, i * 0.085, 0.128, 0, g, false, true);
      }

      // Blackened-metal rectangular tray + smoked tumbler & architecture book
      const trayMat = mat('#2c2f34', 0.32, 0.88);
      addBox(0.32, 0.008, 0.42, trayMat, -0.05, 0.422, -0.14, g);
      addBox(0.32, 0.028, 0.01, trayMat, -0.05, 0.432, -0.35, g);
      addBox(0.32, 0.028, 0.01, trayMat, -0.05, 0.432, 0.07, g);
      addBox(0.01, 0.028, 0.42, trayMat, 0.11, 0.432, -0.14, g);
      addBox(0.01, 0.028, 0.42, trayMat, -0.21, 0.432, -0.14, g);
      addCyl(0.036, 0.032, 0.085, 16, ctx.glassMat || mat('#2a3036', 0.12, 0.15, { transparent: true, opacity: 0.65 }), -0.09, 0.468, -0.22, g);
      addCeramicVessel(0.052, 0.12, '#3a3d42', -0.02, 0.426, -0.04, g, 'jar');
      addBook(0.24, 0.028, 0.30, '#2e3136', 0.08, 0.432, 0.34, 0.18, g);

    } else {
      // Mid-century: rounded oval teak tabletop on tapered brass-tipped legs + vintage bowl
      addAO(0.92, 1.38, 2.45, 2.55, aptGroup, 0.26);

      const teakMat = woodMat('#9e6034', TEX.oak_warm, 0.44);
      const brassMat = mat('#cda659', 0.26, 0.9);

      // Oval/elliptical teak tabletop (scaled cylinder for smooth oval silhouette)
      const topMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.33, 0.032, 40), teakMat);
      topMesh.scale.set(1.0, 1.0, 1.78);
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      place(topMesh, 0, 0.40, 0, 0, 0, 0, g);

      // Under-table apron frame
      addRBox(0.36, 0.036, 0.78, 0.012, 2, teakMat, 0, 0.368, 0, g);

      // 4 splayed tapered wooden legs with brushed brass ferrules
      const legConfigs = [
        [-0.19, -0.37, -0.15, -0.14],
        [0.19, -0.37, 0.15, -0.14],
        [-0.19, 0.37, -0.15, 0.14],
        [0.19, 0.37, 0.15, 0.14],
      ];
      legConfigs.forEach(([lx, lz, rz, rx]) => {
        const lg = new THREE.Group();
        lg.position.set(lx, 0.375, lz);
        lg.rotation.set(rx, 0, rz);
        g.add(lg);
        addCyl(0.023, 0.012, 0.385, 12, teakMat, 0, -0.192, 0, lg);
        addCyl(0.0145, 0.012, 0.068, 12, brassMat, 0, -0.352, 0, lg);
      });

      // Vintage flared mid-century ceramic bowl + wooden decorative spheres
      const bowlMat = mat('#2f6e6d', 0.32, 0.06);
      addLathe([
        new THREE.Vector2(0.0, 0),
        new THREE.Vector2(0.06, 0),
        new THREE.Vector2(0.14, 0.065),
        new THREE.Vector2(0.15, 0.088),
        new THREE.Vector2(0.14, 0.092),
        new THREE.Vector2(0.055, 0.012),
      ], 24, bowlMat, -0.02, 0.416, -0.12, g);
      const sphMat1 = mat('#d9a43c', 0.38, 0.05);
      const sphMat2 = mat('#c85a38', 0.45, 0.04);
      place(new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), sphMat1), -0.04, 0.46, -0.15, 0, 0, 0, g);
      place(new THREE.Mesh(new THREE.SphereGeometry(0.030, 14, 12), sphMat2), 0.02, 0.455, -0.09, 0, 0, 0, g);
      addBook(0.21, 0.022, 0.27, '#e2b858', 0.02, 0.427, 0.28, -0.22, g);
    }

    addAO(1.04, 1.46, 0, 0, g, 0.44);
    ctx.block(g);
    return g;
  }

  // ============================================================================
  // 3. MEDIA WALL: FLOATING CREDENZA + 75" 4K TV + DREAMCATCHERS + PLANT
  //    East wall (X = +4.8), facing West (-X) toward the sofa
  // ============================================================================
  function buildMediaWall(style) {
    const id = style.id || 'minimalist';
    const isMin = id === 'minimalist';
    const isJap = id === 'japandi';
    const isMed = id === 'mediterranean';
    const isInd = id === 'industrial';
    const isMid = id === 'midcentury';

    const mediaGroup = new THREE.Group();
    aptGroup.add(mediaGroup);

    // --- Long Floating Credenza centered at (+4.52, 0, 2.65), length 3.35m along Z ---
    const credGroup = new THREE.Group();
    credGroup.position.set(4.51, 0, 2.65);
    mediaGroup.add(credGroup);

    addAO(0.58, 3.45, 4.50, 2.65, aptGroup, 0.26);

    const credLen = 3.35;
    const credDepth = 0.44; // local X: +0.22 (wall) to -0.22 (front facing -X)
    const credH = 0.42;
    const floatY = 0.22;    // bottom at Y = 0.22, top at Y = 0.64
    const midY = floatY + credH * 0.5;
    const topY = floatY + credH;
    const cubbyLen = 0.58;  // open warm-oak cubbies at BOTH ends (South & North)
    const centerLen = credLen - cubbyLen * 2; // 2.19m center cabinet doors

    const warmOakMat = woodMat(isInd ? '#d8b698' : '#fff2df', TEX.oak_light, 0.48);
    const lightOakMat = woodMat(style.woodLight || '#d8be98', TEX.oak_light, 0.54);
    const darkWalnutMat = woodMat(style.woodDark || '#523827', TEX.walnut_dark, 0.48);
    const carcassMat = isInd ? darkWalnutMat : isMid ? darkWalnutMat : warmOakMat;

    // Continuous top slab, bottom slab, and back panel spanning full 3.35m
    const plankT = 0.026;
    addRBox(credDepth, plankT, credLen, 0.006, 2, carcassMat, 0, topY - plankT * 0.5, 0, credGroup);
    addRBox(credDepth, plankT, credLen, 0.006, 2, carcassMat, 0, floatY + plankT * 0.5, 0, credGroup);
    addBox(0.022, credH - plankT * 2, credLen - 0.01, warmOakMat, credDepth * 0.5 - 0.011, midY, 0, credGroup);

    // Recessed wall mounting cleat underneath
    addBox(0.10, 0.05, credLen - 0.24, mat('#202226', 0.7, 0.2), credDepth * 0.5 - 0.06, floatY - 0.025, 0, credGroup, false, false);

    // Outer end walls & inner dividers separating the open cubbies from center cabinets
    const innerH = credH - plankT * 2;
    const halfLen = credLen * 0.5;
    const cubbyDividerZ = halfLen - cubbyLen;
    [-halfLen + 0.013, -cubbyDividerZ, cubbyDividerZ, halfLen - 0.013].forEach((dz) => {
      addBox(credDepth - 0.01, innerH, 0.024, warmOakMat, 0, midY, dz, credGroup);
    });

    // Horizontal middle shelf inside BOTH warm-oak end cubbies
    [-halfLen + cubbyLen * 0.5, halfLen - cubbyLen * 0.5].forEach((cz) => {
      addBox(credDepth - 0.03, 0.02, cubbyLen - 0.026, warmOakMat, -0.005, midY, cz, credGroup);
    });

    // --- Stock BOTH Open Warm-Oak End Cubbies with Real 3D Books & Ceramic Jars ---
    const lowerShelfY = floatY + plankT;
    const upperShelfY = midY + 0.01;
    const southCubbyZ = -halfLen + cubbyLen * 0.5;
    const northCubbyZ = halfLen - cubbyLen * 0.5;

    // South cubby — Lower shelf: horizontal stack of hardcover books + ceramic jar
    addBook(0.24, 0.028, 0.19, '#233b4d', -0.02, lowerShelfY + 0.014, southCubbyZ - 0.10, -0.04, credGroup);
    addBook(0.22, 0.024, 0.18, '#dcd4c6', -0.02, lowerShelfY + 0.040, southCubbyZ - 0.10, 0.05, credGroup);
    addBook(0.20, 0.022, 0.16, '#b85b3f', -0.02, lowerShelfY + 0.063, southCubbyZ - 0.09, -0.08, credGroup);
    addCeramicVessel(0.062, 0.125, '#e8e2d6', -0.03, lowerShelfY, southCubbyZ + 0.13, credGroup, 'jar');

    // South cubby — Upper shelf: upright row of colorful hardcover books + lidded ceramic pot
    const sBookColors = ['#2d4859', '#d9a441', '#c75c42', '#e5dfd2', '#3d5e54'];
    sBookColors.forEach((col, i) => {
      const bh = 0.125 + (i % 3) * 0.012;
      const bt = 0.022 + (i % 2) * 0.005;
      addBook(0.18, bt, bh, col, -0.02, upperShelfY + bh * 0.5, southCubbyZ - 0.18 + i * 0.032, 0, credGroup)
        .rotation.x = Math.PI / 2;
    });
    addCeramicVessel(0.054, 0.11, '#3b5868', -0.03, upperShelfY, southCubbyZ + 0.12, credGroup, 'vase');

    // North cubby — Lower shelf: ceramic jars + small horizontal art books
    addCeramicVessel(0.065, 0.13, '#c8714e', -0.03, lowerShelfY, northCubbyZ - 0.14, credGroup, 'jar');
    addBook(0.24, 0.026, 0.19, '#31363c', -0.02, lowerShelfY + 0.013, northCubbyZ + 0.09, 0.04, credGroup);
    addBook(0.22, 0.024, 0.17, '#c7b89e', -0.02, lowerShelfY + 0.038, northCubbyZ + 0.09, -0.06, credGroup);
    addBook(0.19, 0.020, 0.15, '#2b5060', -0.02, lowerShelfY + 0.060, northCubbyZ + 0.10, 0.02, credGroup);

    // North cubby — Upper shelf: ceramic jar + vertical books leaning
    addCeramicVessel(0.055, 0.12, '#e6e0d4', -0.03, upperShelfY, northCubbyZ - 0.12, credGroup, 'jar');
    addCeramicVessel(0.042, 0.088, '#8fa399', -0.06, upperShelfY, northCubbyZ - 0.01, credGroup, 'gloss');
    ['#364958', '#d27c54', '#e4dccb', '#283642'].forEach((col, i) => {
      const bh = 0.13 + (i % 2) * 0.014;
      addBook(0.18, 0.024, bh, col, -0.02, upperShelfY + bh * 0.5, northCubbyZ + 0.09 + i * 0.030, 0, credGroup)
        .rotation.x = Math.PI / 2;
    });

    // --- Center Handleless Cabinet Doors (4 doors spanning centerLen = 2.19m) ---
    const doorCount = 4;
    const gap = 0.006;
    const doorW = (centerLen - gap * (doorCount + 1)) / doorCount;
    const doorH = innerH - 0.008;
    const doorX = -credDepth * 0.5 + 0.012;

    // Dark recessed interior box behind center doors so gaps read as crisp shadows
    addBox(credDepth - 0.05, innerH, centerLen - 0.01, mat('#15171a', 0.85, 0.05), 0.01, midY, 0, credGroup, false, true);

    const tealDoorMat = mat('#214252', 0.40, 0.03);
    const blackDoorMat = mat('#1d2024', 0.46, 0.03);
    const brassTabMat = mat('#cda557', 0.28, 0.88);
    const medCreamMat = mat(style.cabinet || '#e7dfd0', 0.78, 0.03);
    const indMetalDoorMat = mat('#272a30', 0.44, 0.78);

    for (let i = 0; i < doorCount; i++) {
      const dz = -centerLen * 0.5 + gap + doorW * 0.5 + i * (doorW + gap);

      if (isMin) {
        // Minimalist exact photo match: matte dark-teal-blue + matte-black handleless doors
        const dMat = (i === 0 || i === 3) ? tealDoorMat : blackDoorMat;
        addRBox(0.022, doorH, doorW, 0.004, 2, dMat, doorX, midY, dz, credGroup);
      } else if (isJap) {
        // Vertical fluted light-oak slatted doors
        addBox(0.014, doorH, doorW, lightOakMat, doorX + 0.005, midY, dz, credGroup);
        const slatCount = 12;
        for (let s = 0; s < slatCount; s++) {
          const sz = dz - doorW * 0.46 + (s / (slatCount - 1)) * doorW * 0.92;
          addBox(0.012, doorH - 0.006, 0.016, lightOakMat, doorX - 0.006, midY, sz, credGroup);
        }
      } else if (isMed) {
        // Warm cream framed doors with woven rattan inset
        addRBox(0.022, doorH, doorW, 0.005, 2, medCreamMat, doorX, midY, dz, credGroup);
        addBox(0.008, doorH - 0.07, doorW - 0.07, fabricMat('#c9b28e', 0.88), doorX - 0.01, midY, dz, credGroup);
      } else if (isInd) {
        // Ribbed blackened steel doors + industrial pulls
        addRBox(0.022, doorH, doorW, 0.003, 2, indMetalDoorMat, doorX, midY, dz, credGroup);
        addBox(0.016, 0.09, 0.012, mat('#15171a', 0.35, 0.9), doorX - 0.016, midY, dz + (i % 2 === 0 ? doorW * 0.38 : -doorW * 0.38), credGroup);
      } else {
        // Mid-century rich walnut doors with brass tab pulls
        addRBox(0.022, doorH, doorW, 0.004, 2, darkWalnutMat, doorX, midY, dz, credGroup);
        addBox(0.012, 0.014, 0.055, brassTabMat, doorX - 0.014, midY + doorH * 0.44, dz, credGroup);
      }
    }

    // Sleek matte-black soundbar centered on credenza top beneath TV
    addRBox(0.09, 0.058, 0.96, 0.012, 2, mat('#181a1e', 0.42, 0.45), -0.04, topY + 0.029, 0, credGroup);

    // --- Ultra-Thin 75-Inch Black 4K TV at (+4.72, 1.54, 2.65) ---
    const tvGroup = new THREE.Group();
    tvGroup.position.set(4.653, 1.54, 2.65);
    ctx.block(credGroup);
    mediaGroup.add(tvGroup);

    const tvW = 1.67; // 75" diagonal 16:9 width along Z
    const tvH = 0.95; // 75" diagonal 16:9 height along Y
    const tvChassisMat = mat('#111316', 0.34, 0.65);

    // Recessed wall-mount bracket anchoring TV to East wall (X = +4.80)
    addBox(0.065, 0.38, 0.56, mat('#1a1c20', 0.5, 0.8), 0.044, 0, 0, tvGroup, false, false);

    // Ultra-thin TV body & razor bezel
    addRBox(0.024, tvH, tvW, 0.005, 2, tvChassisMat, 0, 0, 0, tvGroup, true, true);

    // 4K Ambient Display Screen facing WEST (-X)
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: TEX?.tv_screen || null,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: TEX?.tv_screen || null,
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.12,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(tvW - 0.024, tvH - 0.024), screenMat);
    place(screen, -0.013, 0, 0, 0, -Math.PI / 2, 0, tvGroup);

    // Subtle Warm LED Rear Glow Strip + Soft Ambient Wall Halo
    const ledColor = style.lightColor || '#ffe1ad';
    const ledStripMat = new THREE.MeshStandardMaterial({
      color: ledColor,
      emissive: new THREE.Color(ledColor),
      emissiveIntensity: 1.9,
      roughness: 0.3,
    });
    // Perimeter LED strips behind TV panel
    addBox(0.008, 0.014, tvW - 0.14, ledStripMat, 0.016, tvH * 0.5 - 0.05, 0, tvGroup, false, false);
    addBox(0.008, 0.014, tvW - 0.14, ledStripMat, 0.016, -tvH * 0.5 + 0.05, 0, tvGroup, false, false);
    addBox(0.008, tvH - 0.12, 0.014, ledStripMat, 0.016, 0, tvW * 0.5 - 0.06, tvGroup, false, false);
    addBox(0.008, tvH - 0.12, 0.014, ledStripMat, 0.016, 0, -tvW * 0.5 + 0.06, tvGroup, false, false);

    // Soft warm backlight halo wash on the East wall behind TV
    const haloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(ledColor),
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(tvW + 0.22, tvH + 0.20), haloMat);
    place(halo, 0.074, 0, 0, 0, -Math.PI / 2, 0, tvGroup);

    // --- Black Geometric Metal Dreamcatcher-Style Wall Sculptures at (+4.72, 1.72, 0.72) ---
    const dcGroup = new THREE.Group();
    dcGroup.position.set(4.72, 1.72, 0.72);
    mediaGroup.add(dcGroup);

    const dcMat = mat('#17191d', 0.30, 0.88);
    const buildDreamcatcher = (cy, cz, radius, hasOuterRing, tasselCount) => {
      const sub = new THREE.Group();
      sub.position.set(0, cy, cz);
      dcGroup.add(sub);

      // Outer hoop in YZ plane (facing -X)
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.0055, 8, 36), dcMat);
      place(hoop, 0, 0, 0, 0, -Math.PI / 2, 0, sub);

      if (hasOuterRing) {
        const innerHoop = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.54, 0.0038, 8, 28), dcMat);
        place(innerHoop, -0.004, 0, 0, 0, -Math.PI / 2, 0, sub);
      }

      // Inscribed geometric web (hexagram / diamond wires)
      const spokes = hasOuterRing ? 6 : 4;
      for (let i = 0; i < spokes; i++) {
        const a1 = (i / spokes) * Math.PI * 2;
        const a2 = ((i + 2) / spokes) * Math.PI * 2;
        const p1 = new THREE.Vector3(-0.002, Math.sin(a1) * radius, Math.cos(a1) * radius);
        const p2 = new THREE.Vector3(-0.002, Math.sin(a2) * radius, Math.cos(a2) * radius);
        addTube([p1, p2], 0.0026, dcMat, sub, false, false, 4, 5);
      }
      // Small geometric diamond center medallion
      const centerDia = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.14, 0), dcMat);
      centerDia.scale.set(0.35, 1.0, 1.0);
      place(centerDia, -0.006, 0, 0, 0, 0, 0, sub);

      // Hanging geometric wire tassels & diamond feather drops below the hoop
      for (let t = 0; t < tasselCount; t++) {
        const frac = tasselCount === 1 ? 0 : (t / (tasselCount - 1)) * 2 - 1;
        const tz = frac * radius * 0.62;
        const attachY = -Math.sqrt(Math.max(0.0001, radius * radius - tz * tz));
        const dropLen = (t === Math.floor(tasselCount / 2) ? 0.34 : 0.23) * (radius / 0.24);
        addTube([
          new THREE.Vector3(-0.002, attachY, tz),
          new THREE.Vector3(-0.002, attachY - dropLen, tz),
        ], 0.0022, dcMat, sub, false, false, 4, 5);

        // Stylized geometric metal feather/diamond tip
        const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), dcMat);
        drop.scale.set(0.28, 1.85, 0.72);
        place(drop, -0.003, attachY - dropLen - 0.026, tz, 0, 0, 0, sub);
      }
    };

    // Main geometric dreamcatcher + companion smaller interlocking sculpture
    buildDreamcatcher(0.04, 0.0, 0.24, true, 3);
    buildDreamcatcher(-0.18, 0.26, 0.15, false, 2);
    buildDreamcatcher(0.20, -0.24, 0.12, false, 1);

    // --- Lush Potted Indoor Plant on North End of Credenza at (+4.48, 4.42) ---
    if (shared && typeof shared.buildPlant === 'function') {
      const plant = shared.buildPlant(3.90, 4.40, style, 0.98);
      ctx.block(plant);
    }

    return mediaGroup;
  }

  // ============================================================================
  // 4. BALCONY FURNITURE
  //    Balcony bounds: X: [0.0, 4.8], Z: [5.0, 7.6]
  // ============================================================================
  function buildBalconyFurniture(style) {
    const balcGroup = new THREE.Group();
    aptGroup.add(balcGroup);

    const blackMetalMat = mat('#1c1e22', 0.36, 0.82);
    const wovenBlackMat = fabricMat('#202226', 0.88);
    const cushionPadMat = fabricMat('#32363d', 0.90);

    // Bistro set offset slightly west to leave the slider approach open.
    const tableG = new THREE.Group();
    tableG.position.set(2.04, 0, 6.34);
    balcGroup.add(tableG);
    addAO(1.22, 1.22, 0, 0, tableG, 0.35);

    const tableH = 0.73;
    const tableR = 0.48;

    const smokedGlassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#96afb4'),
      roughness: 0.08,
      metalness: 0,
      transmission: 0.76,
      thickness: 0.012,
      ior: 1.51,
      transparent: true,
      opacity: 0.93,
      reflectivity: 0.9,
      clearcoat: 0.8,
    });
    // Smoked glass tabletop disc
    addCyl(tableR - 0.008, tableR - 0.008, 0.012, 36, smokedGlassMat, 0, tableH, 0, tableG, false, true);
    // Matte-black powder-coated perimeter rim ring
    const tableRim = new THREE.Mesh(new THREE.TorusGeometry(tableR, 0.013, 10, 40), blackMetalMat);
    place(tableRim, 0, tableH, 0, Math.PI / 2, 0, 0, tableG);

    // Under-table support rings (upper & mid stabilizer)
    const upperRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.01, 8, 24), blackMetalMat);
    place(upperRing, 0, tableH - 0.063, 0, Math.PI / 2, 0, 0, tableG);
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.009, 8, 24), blackMetalMat);
    place(midRing, 0, 0.32, 0, Math.PI / 2, 0, 0, tableG);

    // 4 curved matte-black tubular legs
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const legPts = [
        new THREE.Vector3(c * 0.36, tableH - 0.01, s * 0.36),
        new THREE.Vector3(c * 0.19, tableH - 0.06, s * 0.19),
        new THREE.Vector3(c * 0.15, 0.32, s * 0.15),
        new THREE.Vector3(c * 0.28, 0.14, s * 0.28),
        new THREE.Vector3(c * 0.41, 0.01, s * 0.41),
      ];
      addTube(legPts, 0.012, blackMetalMat, tableG, true, true, 22, 8);
      // Rubber foot cap
      addCyl(0.015, 0.016, 0.016, 10, mat('#141517', 0.85, 0.05), c * 0.41, 0.008, s * 0.41, tableG, false, true);
    }

    // Small outdoor frosted-glass candle lantern on bistro table
    addCyl(0.055, 0.048, 0.14, 16, ctx.frostedGlassMat || mat('#eef2f4', 0.35, 0.05, { transparent: true, opacity: 0.65 }), -0.05, tableH + 0.076, -0.04, tableG);
    addCyl(0.022, 0.022, 0.06, 10, mat('#fff4dd', 0.6, 0.0, { emissive: '#ffdfaa', emissiveIntensity: 0.6 }), -0.05, tableH + 0.04, -0.04, tableG, false, false);

    ctx.block(tableG);
    const buildWovenChair = (cx, cz) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = Math.atan2(tableG.position.x - cx, tableG.position.z - cz);
      balcGroup.add(cg);
      addAO(0.66, 0.66, cx, cz, aptGroup, 0.22);

      const seatY = 0.43;
      const seatR = 0.24;

      // 4 slender splayed black steel legs
      const legPos = [
        [-0.20, -0.19, -0.24, -0.23],
        [0.20, -0.19, 0.24, -0.23],
        [-0.20, 0.19, -0.24, 0.23],
        [0.20, 0.19, 0.24, 0.23],
      ];
      legPos.forEach(([tx, tz, bx, bz]) => {
        addTube([
          new THREE.Vector3(tx * 0.78, seatY - 0.012, tz * 0.78),
          new THREE.Vector3(bx, 0.008, bz),
        ], 0.010, blackMetalMat, cg, true, true, 6, 8);
      });
      // Under-seat X-brace
      addTube([new THREE.Vector3(-0.20, 0.24, -0.19), new THREE.Vector3(0.20, 0.24, 0.19)], 0.008, blackMetalMat, cg, false, false, 4, 6);
      addTube([new THREE.Vector3(0.20, 0.24, -0.19), new THREE.Vector3(-0.20, 0.24, 0.19)], 0.008, blackMetalMat, cg, false, false, 4, 6);

      // Woven seat shell + soft dark seat cushion
      addCyl(seatR, seatR * 0.92, 0.04, 20, wovenBlackMat, 0, seatY, 0, cg);
      addCyl(seatR * 0.88, seatR * 0.88, 0.036, 20, cushionPadMat, 0, seatY + 0.032, 0, cg);

      // Curved wrap-around tubular armrest & backrest top rail (facing +Z, back at -Z)
      const backArcPts = [];
      const arcSteps = 14;
      for (let i = 0; i <= arcSteps; i++) {
        // Angle from left-front (+X, slightly +Z) around back (-Z) to right-front (-X, slightly +Z)
        const t = i / arcSteps;
        const ang = -Math.PI * 0.12 + t * Math.PI * 1.24; // sweeps behind chair
        const ax = Math.cos(ang) * 0.285;
        const az = -Math.sin(ang) * 0.275;
        const ay = seatY + 0.18 + Math.sin(t * Math.PI) * 0.20;
        backArcPts.push(new THREE.Vector3(ax, ay, az));
      }
      addTube(backArcPts, 0.012, blackMetalMat, cg, true, true, 24, 8);

      // Front armrest drop posts connecting hoop ends down to seat frame
      [-1, 1].forEach((side) => {
        const endPt = side < 0 ? backArcPts[backArcPts.length - 1] : backArcPts[0];
        addTube([
          endPt,
          new THREE.Vector3(endPt.x * 0.86, seatY, endPt.z * 0.8),
        ], 0.010, blackMetalMat, cg, true, true, 8, 6);
      });

      // Open-weave vertical cord/rattan ribs wrapping the backrest bowl
      const ribCount = 18;
      for (let r = 1; r < ribCount; r++) {
        const t = r / ribCount;
        const ang = -Math.PI * 0.12 + t * Math.PI * 1.24;
        const topX = Math.cos(ang) * 0.28;
        const topZ = -Math.sin(ang) * 0.27;
        const topY = seatY + 0.18 + Math.sin(t * Math.PI) * 0.20;
        const botX = Math.cos(ang) * 0.22;
        const botZ = -Math.sin(ang) * 0.21;
        addTube([
          new THREE.Vector3(botX, seatY + 0.01, botZ),
          new THREE.Vector3((botX + topX) * 0.52, (seatY + topY) * 0.5, (botZ + topZ) * 0.52),
          new THREE.Vector3(topX, topY, topZ),
        ], 0.0065, wovenBlackMat, cg, true, true, 8, 5);
      }

      // Horizontal woven cross-bands along the curved backrest
      [0.26, 0.48, 0.70].forEach((hFrac) => {
        const bandPts = [];
        for (let i = 1; i < arcSteps; i++) {
          const t = i / arcSteps;
          const ang = -Math.PI * 0.08 + t * Math.PI * 1.16;
          const rad = 0.22 + hFrac * 0.06;
          const by = seatY + 0.02 + hFrac * (0.16 + Math.sin(t * Math.PI) * 0.19);
          bandPts.push(new THREE.Vector3(Math.cos(ang) * rad, by, -Math.sin(ang) * rad * 0.96));
        }
        addTube(bandPts, 0.005, wovenBlackMat, cg, false, true, 16, 5);
      });
      ctx.block(cg);
    };

    buildWovenChair(2.14, 7.12);
    buildWovenChair(1.37, 6.65);
    buildWovenChair(1.62, 5.63);

    // White storage cabinet and planters along the west wall
    const cabG = new THREE.Group();
    cabG.position.set(0.28, 0, 6.97);
    balcGroup.add(cabG);
    addAO(0.46, 0.96, 0, 0, cabG, 0.25);

    const whiteCabMat = mat('#f2f1ed', 0.48, 0.05);
    const warmWoodTopMat = woodMat('#bd8c58', TEX.oak_warm, 0.52);
    const cabW = 0.36;
    const cabD = 0.86;
    const cabH = 0.74;

    // 4 short tapered feet
    [[-0.14, -0.38], [0.14, -0.38], [-0.14, 0.38], [0.14, 0.38]].forEach(([fx, fz]) => {
      addCyl(0.018, 0.014, 0.06, 10, warmWoodTopMat, fx, 0.03, fz, cabG);
    });
    // White cabinet body
    addRBox(cabW, cabH, cabD, 0.012, 2, whiteCabMat, 0, 0.06 + cabH * 0.5, 0, cabG);
    // Double doors facing East (+X) with subtle shadow reveal & slim matte-black bar handles
    [-0.21, 0.21].forEach((dz) => {
      addRBox(0.018, cabH - 0.04, 0.405, 0.006, 2, whiteCabMat, cabW * 0.5 + 0.006, 0.06 + cabH * 0.5, dz, cabG);
      const handleZ = dz < 0 ? dz + 0.16 : dz - 0.16;
        addCyl(0.0055, 0.0055, 0.12, 8, blackMetalMat, cabW * 0.5 + 0.025, 0.52, handleZ, cabG);
        for (const y of [0.47, 0.57]) addBox(0.02, 0.01, 0.01, blackMetalMat, 0.198, y, handleZ, cabG);
    });
    // Warm wood overhanging countertop at Y = 0.816
    addRBox(cabW + 0.03, 0.032, cabD + 0.04, 0.008, 2, warmWoodTopMat, 0, 0.06 + cabH + 0.016, 0, cabG);

    // 2 Round Ceramic Planters with Lush Greenery on top of cabinet
    const buildMiniPlanter = (pz, potR, potH, potColor, leafColor) => {
      const pg = new THREE.Group();
      pg.position.set(0, 0.06 + cabH + 0.032, pz);
      cabG.add(pg);

      const potMat = mat(potColor, 0.72, 0.04);
      const soilMat = mat('#3a2b20', 0.95, 0.0);
      const foliageMat = mat(leafColor, 0.78, 0.02);
      addCyl(0.014, 0.018, 0.14, 8, foliageMat, 0, potH + 0.06, 0, pg);

      addCyl(potR, potR * 0.80, potH, 22, potMat, 0, potH * 0.5, 0, pg);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(potR, 0.01, 8, 22), potMat);
      place(lip, 0, potH - 0.006, 0, Math.PI / 2, 0, 0, pg);
      addCyl(potR * 0.92, potR * 0.92, 0.015, 18, soilMat, 0, potH - 0.012, 0, pg, false, true);

      // Lush organic foliage cluster
      const leafCount = 9;
      for (let i = 0; i < leafCount; i++) {
        const a = (i / leafCount) * Math.PI * 2 + pz * 3;
        const rOff = (i % 3 === 0 ? 0.02 : potR * 0.58);
        const lh = potH + 0.07 + (i % 3) * 0.045;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055 + (i % 2) * 0.018, 10, 8), foliageMat);
        leaf.scale.set(1.15, 0.85, 0.95);
        leaf.castShadow = true;
        place(leaf, Math.cos(a) * rOff, lh, Math.sin(a) * rOff, 0.2, a, 0.15, pg);
      }
    };
    buildMiniPlanter(-0.22, 0.105, 0.16, '#ebe5da', '#4c7548');
    buildMiniPlanter(0.22, 0.12, 0.20, '#c46c4a', '#3c6340');

    ctx.block(cabG);
    // Parked bicycles on the plaster side, clear of the cabinet and slider.
    const buildBicycle = (bx, bz, ry, leanZ, frameHex, saddleHex) => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      bg.rotation.set(0, ry, leanZ);
      balcGroup.add(bg);
      addAO(0.34, 1.48, bx, bz, aptGroup, 0.18);

      const frameM = mat(frameHex, 0.34, 0.72);
      const tireM = mat('#1a1c1f', 0.86, 0.04);
      const rimM = ctx.chromeMat || mat('#c8cfd6', 0.24, 0.9);
      const saddleM = mat(saddleHex, 0.64, 0.05);

      const wheelR = 0.295;
      const wheelY = wheelR + 0.022;
      const rearZ = -0.46;
      const frontZ = 0.46;

      // Helper for each wheel (tire torus, alloy rim, hub, 8 thin spokes)
      [rearZ, frontZ].forEach((wz) => {
        const wg = new THREE.Group();
        wg.position.set(0, wheelY, wz);
        bg.add(wg);

        const tire = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.023, 10, 28), tireM);
        tire.castShadow = true;
        place(tire, 0, 0, 0, 0, Math.PI / 2, 0, wg);

        const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelR - 0.024, 0.008, 8, 28), rimM);
        place(rim, 0, 0, 0, 0, Math.PI / 2, 0, wg);

        const hub = addCyl(0.018, 0.018, 0.06, 10, rimM, 0, 0, 0, wg, false, false);
        hub.rotation.z = Math.PI / 2;

        // 8 thin radial spokes
        for (let s = 0; s < 8; s++) {
          const sa = (s / 8) * Math.PI;
          const sp = addCyl(0.0022, 0.0022, (wheelR - 0.028) * 2, 5, rimM, 0, 0, 0, wg, false, false);
          sp.rotation.x = sa;
        }
      });

      // Key frame joint coordinates (bike aligned along Z, front wheel at +Z)
      const pRear = new THREE.Vector3(0, wheelY, rearZ);
      const pBB = new THREE.Vector3(0, wheelY - 0.04, -0.05);
      const pSeat = new THREE.Vector3(0, 0.76, -0.17);
      const pHeadTop = new THREE.Vector3(0, 0.80, 0.30);
      const pHeadBot = new THREE.Vector3(0, 0.65, 0.34);
      const pFront = new THREE.Vector3(0, wheelY, frontZ);

      // Tubular diamond frame
      addTube([pBB, pSeat], 0.014, frameM, bg, true, false, 6, 8);
      addTube([pSeat, pHeadTop], 0.013, frameM, bg, true, false, 6, 8);
      addTube([pBB, pHeadBot], 0.015, frameM, bg, true, false, 6, 8);
      addTube([pHeadBot, pHeadTop], 0.016, frameM, bg, true, false, 4, 8);

      // Twin chainstays, seatstays & front fork blades
      [-0.03, 0.03].forEach((ox) => {
        const rearHubSide = new THREE.Vector3(ox, wheelY, rearZ);
        const frontHubSide = new THREE.Vector3(ox, wheelY, frontZ);
        addTube([new THREE.Vector3(ox * 0.4, pBB.y, pBB.z), rearHubSide], 0.0085, frameM, bg, false, false, 5, 6);
        addTube([new THREE.Vector3(ox * 0.35, pSeat.y - 0.03, pSeat.z), rearHubSide], 0.0075, frameM, bg, false, false, 5, 6);
        addTube([new THREE.Vector3(ox * 0.35, pHeadBot.y, pHeadBot.z), frontHubSide], 0.010, frameM, bg, true, false, 6, 6);
      });

      // Seatpost + sculpted bicycle saddle
      addTube([pSeat, new THREE.Vector3(0, 0.89, -0.20)], 0.010, rimM, bg, false, false, 4, 6);
      addRBox(0.11, 0.038, 0.22, 0.016, 2, saddleM, 0, 0.905, -0.20, bg);

      // Stem + swept urban handlebars + grips
      addTube([pHeadTop, new THREE.Vector3(0, 0.93, 0.27), new THREE.Vector3(0, 0.94, 0.31)], 0.011, rimM, bg, false, false, 8, 6);
      addTube([
        new THREE.Vector3(-0.20, 0.945, 0.24),
        new THREE.Vector3(-0.11, 0.945, 0.31),
        new THREE.Vector3(0.0, 0.94, 0.31),
        new THREE.Vector3(0.11, 0.945, 0.31),
        new THREE.Vector3(0.20, 0.945, 0.24),
      ], 0.010, rimM, bg, true, false, 14, 6);
      // Grips
      [-1, 1].forEach((side) => {
        const grip = addCyl(0.014, 0.014, 0.09, 8, saddleM, side * 0.17, 0.945, 0.265, bg, false, false);
        grip.rotation.set(0, side * 0.58, Math.PI / 2);
      });

      // Crankset chainring & pedals
      const chainring = addCyl(0.072, 0.072, 0.008, 16, blackMetalMat, 0.035, pBB.y, pBB.z, bg, false, false);
      chainring.rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) {
        addTube([new THREE.Vector3(side * 0.052, pBB.y, pBB.z), new THREE.Vector3(side * 0.06, pBB.y - side * 0.11, pBB.z + side * 0.02)], 0.009, rimM, bg);
        addTube([new THREE.Vector3(0.035, pBB.y + side * 0.071, pBB.z), new THREE.Vector3(0.035, wheelY + side * 0.023, rearZ)], 0.003, blackMetalMat, bg);
      }
      addCyl(0.013, 0.013, 0.12, 12, rimM, 0, pBB.y, pBB.z, bg).rotation.z = Math.PI / 2;
      addTube([new THREE.Vector3(0.14, 0.95, 0.29), new THREE.Vector3(0.08, 0.83, 0.45), pHeadBot], 0.003, tireM, bg);
      addBox(0.07, 0.016, 0.06, blackMetalMat, 0.09, pBB.y - 0.11, pBB.z + 0.02, bg, false, false);
      addBox(0.07, 0.016, 0.06, blackMetalMat, -0.09, pBB.y + 0.11, pBB.z - 0.02, bg, false, false);

      // Slim kickstand
      addTube([
        new THREE.Vector3(-0.02, pBB.y, pBB.z - 0.04),
        new THREE.Vector3(-0.13, 0.01, pBB.z - 0.10),
      ], 0.006, blackMetalMat, bg, false, false, 4, 5);
      ctx.block(bg);
    };

    // Two parked bicycles neatly staggered near (+0.58, 5.95) along West wall, clearing cabinet & bistro chairs
    buildBicycle(0.55, 5.89, -0.01, 0.04, '#274f5f', '#6b422a');
    buildBicycle(0.82, 6.13, Math.PI + 0.01, 0.035, '#2b2e34', '#222428');

    // --- 5. Waving Israeli Flag on Angled Brushed-Aluminum Pole at (+4.25, 1.55, 6.95) ---
    const flagGroup = new THREE.Group();
    flagGroup.position.set(4.25, 1.55, 6.95);
    balcGroup.add(flagGroup);

    const aluMat = mat('#ced4dc', 0.26, 0.88);
    const clampMat = mat('#2a2d33', 0.42, 0.80);

    // Attach the clamp to the actual east top rail.
    const poleStart = new THREE.Vector3(0.50, -0.46, 0.42);
    const poleEnd = new THREE.Vector3(0.13, 0.65, -0.04);
    const poleVec = new THREE.Vector3().subVectors(poleEnd, poleStart);
    const poleLen = poleVec.length();
    const poleMid = new THREE.Vector3().addVectors(poleStart, poleEnd).multiplyScalar(0.5);

    // Railing corner mounting bracket clamp
    addRBox(0.06, 0.085, 0.06, 0.01, 2, clampMat, poleStart.x, poleStart.y, poleStart.z, flagGroup);

    // Brushed-aluminum angled flagpole
    const poleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, poleLen, 14), aluMat);
    poleMesh.position.copy(poleMid);
    poleMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), poleVec.clone().normalize());
    poleMesh.castShadow = true;
    flagGroup.add(poleMesh);

    // Rounded silver finial ball at pole tip
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), aluMat);
    finial.position.copy(poleEnd);
    flagGroup.add(finial);

    // Waving Israeli Flag cloth (subdivided PlaneGeometry with wind ripple & gravity drape)
    const flagW = 0.88;
    const flagH = 0.58;
    const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 24, 14);
    const posAttr = flagGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i); // -flagW/2 .. +flagW/2
      const y = posAttr.getY(i); // -flagH/2 .. +flagH/2
      const u = (x + flagW * 0.5) / flagW; // 0 at pole hoist, 1 at flying edge
      const v = (y + flagH * 0.5) / flagH;
      // Smooth wind waves increasing toward flying edge + gentle breeze droop
      const waveZ =
        Math.sin(u * Math.PI * 3.2) * 0.048 * u +
        Math.sin(u * Math.PI * 1.9 + v * 2.4) * 0.024 * u;
      const droopY = -0.055 * u * u + Math.cos(u * Math.PI * 2.6) * 0.012 * u;
      posAttr.setXYZ(i, x + flagW * 0.5, y + droopY, waveZ);
    }
    flagGeo.computeVertexNormals();

    const flagMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: TEX?.israeli_flag || null,
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.castShadow = true;
    flagMesh.receiveShadow = true;

    // Anchor hoist edge along the upper segment of the angled pole, flying inward/west into the breeze
    const hoistCenter = new THREE.Vector3().lerpVectors(poleStart, poleEnd, 0.72);
    flagMesh.position.copy(hoistCenter);
    // Slight angle so the waving Israeli flag reads prominently from both the living room & balcony
    const up = poleVec.clone().normalize();
    const across = new THREE.Vector3(-1, 0, -0.22).projectOnPlane(up).normalize();
    flagMesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, up, across.clone().cross(up)));
    flagGroup.add(flagMesh);

    // 2 small white tie-rings securing hoist edge to the brushed-aluminum pole
    [0.52, 0.92].forEach((frac) => {
      const rp = new THREE.Vector3().lerpVectors(poleStart, poleEnd, frac);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.004, 6, 14), mat('#f2f2ef', 0.6, 0.05));
      ring.position.copy(rp);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up);
      flagGroup.add(ring);
    });

    ctx.block(flagGroup);
    return balcGroup;
  }

  return {
    buildSectionalSofa,
    buildCoffeeTable,
    buildMediaWall,
    buildBalconyFurniture,
  };
}
