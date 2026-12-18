import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createLivingModels(TEX, ctx) {
  const mat = (color, roughness = 0.72, metalness = 0.05, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const addMesh = (geo, material, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true, receive = true) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    m.castShadow = cast;
    m.receiveShadow = receive;
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  const addBox = (w, h, d, material, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) =>
    addMesh(new THREE.BoxGeometry(w, h, d), material, parent, x, y, z, rx, ry, rz, cast, true);

  const addRBox = (w, h, d, r, material, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, segs = 3) =>
    addMesh(new RoundedBoxGeometry(w, h, d, segs, r), material, parent, x, y, z, rx, ry, rz, true, true);

  const addCyl = (rt, rb, h, segs, material, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
    addMesh(new THREE.CylinderGeometry(rt, rb, h, segs), material, parent, x, y, z, rx, ry, rz, true, true);

  const addTube = (pts, radius, material, parent, tubularSegs = 20, radialSegs = 8) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
    return addMesh(geo, material, parent, 0, 0, 0, 0, 0, 0, true, true);
  };

  const addAOPlane = (w, d, parent, x = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ctx.aoMat);
    m.rotation.set(-Math.PI / 2, 0, ry);
    m.position.set(x, 0.004, z);
    m.receiveShadow = false;
    m.castShadow = false;
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  const getMetalMat = (style) =>
    mat(style.metal || '#222428', style.metalRough ?? 0.38, style.metalness ?? 0.8);

  const getWoodMat = (style, dark = false) =>
    mat(dark ? (style.woodDark || '#6e5034') : (style.wood || '#c89b6b'), 0.62, 0.04);

  const getChromeMat = () => ctx.chromeMat || mat('#e2e5e9', 0.16, 0.94);
  const getSteelMat = () => ctx.steelMat || mat('#aeb4bc', 0.3, 0.85);
  const getGlassMat = () => ctx.glassMat || new THREE.MeshPhysicalMaterial({ color: '#eef6fa', transparent: true, opacity: 0.32, roughness: 0.08 });

  // ---------------------------------------------------------------------------
  // 1. buildPlant(x, z, style, scale=1)
  // ---------------------------------------------------------------------------
  function buildPlant(x, z, style, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);

    const potColor =
      style?.id === 'mediterranean' ? '#c26d48'
      : style?.id === 'industrial' ? '#36383c'
      : style?.id === 'japandi' ? '#cfc4b2'
      : style?.id === 'midcentury' ? '#efe9dc'
      : '#e4e0d8';

    const potMat = mat(potColor, style?.id === 'mediterranean' ? 0.82 : 0.55, 0.04);
    const potPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.125, 0.0),
      new THREE.Vector2(0.155, 0.06),
      new THREE.Vector2(0.185, 0.22),
      new THREE.Vector2(0.195, 0.34),
      new THREE.Vector2(0.182, 0.38),
      new THREE.Vector2(0.162, 0.38),
      new THREE.Vector2(0.155, 0.32),
    ];
    addMesh(new THREE.LatheGeometry(potPts, 24), potMat, g, 0, 0, 0);

    if (style?.id === 'midcentury') {
      const brassMat = mat('#cfab57', 0.26, 0.9);
      addMesh(new THREE.TorusGeometry(0.186, 0.008, 10, 28), brassMat, g, 0, 0.24, 0, Math.PI / 2, 0, 0);
    }

    // Dark soil
    const soilMat = mat('#2a2018', 0.95, 0.0);
    addCyl(0.158, 0.145, 0.04, 18, soilMat, g, 0, 0.325, 0);

    // Branching woody stems
    const stemMat = mat('#5c4532', 0.86, 0.02);
    const stems = [
      [[0, 0.33, 0], [0.02, 0.58, 0.01], [0.06, 0.86, 0.04], [0.09, 1.12, 0.06]],
      [[0, 0.33, 0], [-0.03, 0.55, -0.02], [-0.08, 0.82, -0.06], [-0.11, 1.04, -0.08]],
      [[0, 0.33, 0], [0.01, 0.52, -0.04], [0.05, 0.76, -0.10], [0.08, 0.96, -0.14]],
      [[0, 0.33, 0], [-0.04, 0.50, 0.05], [-0.10, 0.72, 0.11], [-0.14, 0.90, 0.15]],
      [[0, 0.33, 0], [0.04, 0.48, 0.06], [0.11, 0.68, 0.12]],
    ];
    stems.forEach((pts, idx) => addTube(pts, idx < 2 ? 0.011 : 0.008, stemMat, g, 14, 7));

    // 28 angled glossy leaves
    const leafMats = [
      mat('#2f5e36', 0.34, 0.05),
      mat('#3c7242', 0.32, 0.06),
      mat('#274d2c', 0.36, 0.05),
    ];
    const leafGeo = new THREE.SphereGeometry(0.075, 10, 8);
    leafGeo.scale(0.68, 0.16, 1.45);

    const leafCount = 28;
    for (let i = 0; i < leafCount; i++) {
      const t = i / leafCount;
      const angle = i * 2.39996; // golden angle
      const tierY = 0.50 + t * 0.72;
      const radius = 0.07 + (1 - Math.abs(t - 0.55)) * 0.17;
      const lx = Math.cos(angle) * radius;
      const lz = Math.sin(angle) * radius;
      const lm = new THREE.Mesh(leafGeo, leafMats[i % leafMats.length]);
      lm.position.set(lx, tierY, lz);
      lm.rotation.set(0.32 + (i % 3) * 0.16, -angle + Math.PI / 2, ((i % 5) - 2) * 0.09);
      const s = 0.78 + (1 - t * 0.35) * 0.45;
      lm.scale.setScalar(s);
      lm.castShadow = true;
      lm.receiveShadow = true;
      g.add(lm);
    }

    addAOPlane(0.56, 0.56, g, 0, 0);
    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 2. buildCurtain(x, z, width, ry=0)
  // ---------------------------------------------------------------------------
  function buildCurtain(x, z, width, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;

    const H = ctx.H || 2.85;
    const trackMat = mat('#e8e6e1', 0.4, 0.25);
    addBox(width + 0.08, 0.028, 0.036, trackMat, g, 0, H - 0.02, 0, 0, 0, 0, false);

    const cMat = ctx.curtainMat || new THREE.MeshStandardMaterial({
      color: '#faf8f4',
      roughness: 0.9,
      metalness: 0.0,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });

    const pleats = Math.max(8, Math.round(width * 10));
    const step = width / pleats;
    const h = H - 0.06;
    const foldGeo = new THREE.CylinderGeometry(step * 0.58, step * 0.62, h, 8, 1, true, 0, Math.PI);

    for (let i = 0; i < pleats; i++) {
      const px = -width / 2 + step * (i + 0.5);
      const flip = i % 2 === 0 ? 0 : Math.PI;
      const m = new THREE.Mesh(foldGeo, cMat);
      m.position.set(px, h / 2 + 0.02, flip === 0 ? 0.01 : -0.01);
      m.rotation.y = flip;
      m.castShadow = false;
      m.receiveShadow = true;
      g.add(m);
    }

    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 3. buildFramedArt(x, y, z, w, h, ry, tex, frameCol)
  // ---------------------------------------------------------------------------
  function buildFramedArt(x, y, z, w, h, ry, tex, frameCol = '#1e1f22') {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;

    const frameMat = mat(frameCol, 0.42, 0.2);
    const matBoard = mat('#f7f5f0', 0.88, 0.0);
    const t = 0.028; // frame thickness
    const d = 0.036; // frame depth

    // Frame rails
    addBox(w + t * 2, t, d, frameMat, g, 0, h / 2 + t / 2, d / 2);
    addBox(w + t * 2, t, d, frameMat, g, 0, -h / 2 - t / 2, d / 2);
    addBox(t, h, d, frameMat, g, -w / 2 - t / 2, 0, d / 2);
    addBox(t, h, d, frameMat, g, w / 2 + t / 2, 0, d / 2);

    // Recessed white mat
    addBox(w, h, 0.008, matBoard, g, 0, 0, 0.012, 0, 0, 0, false);

    // Canvas
    const margin = Math.min(w, h) * 0.09;
    const canvasMat = tex
      ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.0 })
      : mat('#dcd6ca', 0.82, 0.0);
    addMesh(new THREE.PlaneGeometry(w - margin * 2, h - margin * 2), canvasMat, g, 0, 0, 0.018, 0, 0, 0, false, true);

    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 4. buildOpenDoor(hx, hz, openYaw, doorMat, width=0.86)
  // ---------------------------------------------------------------------------
  function buildOpenDoor(hx, hz, openYaw, doorMat, width = 0.86) {
    const g = new THREE.Group();
    g.position.set(hx, 0, hz);
    g.rotation.y = openYaw;

    const dh = 2.12;
    const dt = 0.044;
    const dMat = doorMat || mat('#f2efe9', 0.55, 0.04);
    const chrome = getChromeMat();

    // Main door leaf
    addRBox(width, dh, dt, 0.005, dMat, g, width / 2, dh / 2, 0, 0, 0, 0, 2);

    // Recessed molding trim (both sides)
    const trimMat = dMat.clone ? dMat.clone() : dMat;
    if (trimMat.color) trimMat.color.multiplyScalar(0.94);
    const insetW = width - 0.22;
    for (const side of [-1, 1]) {
      const sz = side * (dt / 2 + 0.003);
      // Upper panel border
      addBox(insetW, 0.02, 0.008, trimMat, g, width / 2, 1.88, sz, 0, 0, 0, false);
      addBox(insetW, 0.02, 0.008, trimMat, g, width / 2, 1.12, sz, 0, 0, 0, false);
      addBox(0.02, 0.78, 0.008, trimMat, g, width / 2 - insetW / 2, 1.50, sz, 0, 0, 0, false);
      addBox(0.02, 0.78, 0.008, trimMat, g, width / 2 + insetW / 2, 1.50, sz, 0, 0, 0, false);
      // Lower panel border
      addBox(insetW, 0.02, 0.008, trimMat, g, width / 2, 0.94, sz, 0, 0, 0, false);
      addBox(insetW, 0.02, 0.008, trimMat, g, width / 2, 0.22, sz, 0, 0, 0, false);
      addBox(0.02, 0.74, 0.008, trimMat, g, width / 2 - insetW / 2, 0.58, sz, 0, 0, 0, false);
      addBox(0.02, 0.74, 0.008, trimMat, g, width / 2 + insetW / 2, 0.58, sz, 0, 0, 0, false);

      // Chrome lever handle & escutcheon
      const hxPos = width - 0.085;
      addCyl(0.026, 0.026, 0.01, 14, chrome, g, hxPos, 1.02, side * (dt / 2 + 0.006), Math.PI / 2, 0, 0);
      addCyl(0.009, 0.009, 0.042, 10, chrome, g, hxPos, 1.02, side * (dt / 2 + 0.028), Math.PI / 2, 0, 0);
      addRBox(0.115, 0.016, 0.016, 0.005, chrome, g, hxPos - 0.048, 1.02, side * (dt / 2 + 0.048));
    }

    // Hinges
    for (const hy of [0.28, 1.06, 1.84]) {
      addCyl(0.008, 0.008, 0.075, 10, chrome, g, 0.004, hy, 0);
    }

    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 5. buildSlingRocker(x, z, ry, seatCol, metalCol)
  // ---------------------------------------------------------------------------
  function buildSlingRocker(x, z, ry, seatCol = '#8a5230', metalCol = '#202226') {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;

    const frameMat = mat(metalCol, 0.34, 0.85);
    const leatherMat = mat(seatCol, 0.58, 0.04);

    // Curved tubular steel rockers (left & right)
    for (const sx of [-0.31, 0.31]) {
      addTube(
        [[sx, 0.14, 0.44], [sx, 0.03, 0.18], [sx, 0.016, -0.02], [sx, 0.045, -0.24], [sx, 0.15, -0.44]],
        0.013, frameMat, g, 24, 8
      );
      // Angled front & rear struts
      addTube([[sx, 0.04, 0.22], [sx, 0.38, 0.28]], 0.011, frameMat, g, 8, 8);
      addTube([[sx, 0.06, -0.24], [sx, 0.32, -0.18], [sx, 0.82, -0.34]], 0.011, frameMat, g, 14, 8);
      // Side armrest rail
      addTube([[sx, 0.38, 0.28], [sx, 0.56, 0.22], [sx, 0.54, -0.22]], 0.010, frameMat, g, 12, 8);
    }

    // Cross bars
    addCyl(0.01, 0.01, 0.62, 10, frameMat, g, 0, 0.38, 0.28, 0, 0, Math.PI / 2);
    addCyl(0.01, 0.01, 0.62, 10, frameMat, g, 0, 0.32, -0.18, 0, 0, Math.PI / 2);
    addCyl(0.01, 0.01, 0.62, 10, frameMat, g, 0, 0.82, -0.34, 0, 0, Math.PI / 2);

    // Leather sling seat & back
    addRBox(0.58, 0.055, 0.52, 0.022, leatherMat, g, 0, 0.37, 0.06, -0.14, 0, 0);
    addRBox(0.58, 0.56, 0.055, 0.022, leatherMat, g, 0, 0.60, -0.25, -0.32, 0, 0);

    // Headrest cushion
    addRBox(0.42, 0.14, 0.085, 0.036, leatherMat, g, 0, 0.78, -0.27, -0.28, 0, 0);

    addAOPlane(0.84, 0.96, g, 0, 0);
    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 6. buildChair(x, z, ry, seatCol, legCol, metal=0.65)
  // ---------------------------------------------------------------------------
  function buildChair(x, z, ry, seatCol = '#d8d4cc', legCol = '#2a2826', metal = 0.65) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;

    const seatMat = mat(seatCol, 0.82, 0.03);
    const legMat = mat(legCol, metal > 0.4 ? 0.36 : 0.62, metal);
    const wireMat = mat('#222428', 0.35, 0.85);

    // Cushioned seat
    addRBox(0.45, 0.058, 0.44, 0.022, seatMat, g, 0, 0.46, 0.01);

    // Molded curved backrest shell
    const backGeo = new THREE.CylinderGeometry(0.24, 0.23, 0.34, 18, 1, true, Math.PI * 0.72, Math.PI * 0.56);
    const shellMat = seatMat.clone();
    shellMat.side = THREE.DoubleSide;
    addMesh(backGeo, shellMat, g, 0, 0.66, 0.01, -0.08, 0, 0);

    // Backrest support posts
    for (const sx of [-0.14, 0.14]) {
      addCyl(0.01, 0.012, 0.22, 8, legMat, g, sx, 0.52, -0.19, -0.14, 0, 0);
    }

    // 4 splayed tapered legs
    const legs = [
      [-0.17, 0.17, -0.10, 0.10],
      [0.17, 0.17, -0.10, -0.10],
      [-0.17, -0.17, 0.10, 0.10],
      [0.17, -0.17, 0.10, -0.10],
    ];
    legs.forEach(([lx, lz, rx, rz]) => {
      addCyl(0.014, 0.009, 0.45, 10, legMat, g, lx, 0.225, lz, rx, 0, rz);
    });

    // Wire cross-braces
    addTube([[-0.18, 0.18, 0.18], [0, 0.22, 0], [0.18, 0.18, -0.18]], 0.004, wireMat, g, 8, 6);
    addTube([[0.18, 0.18, 0.18], [0, 0.22, 0], [-0.18, 0.18, -0.18]], 0.004, wireMat, g, 8, 6);

    addAOPlane(0.56, 0.56, g, 0, 0);
    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 7. buildSectionalSofa(style)
  // ---------------------------------------------------------------------------
  function buildSectionalSofa(style) {
    const g = new THREE.Group();
    const sofaMat = mat(style.sofa || '#d8d5ce', style.sofaRough ?? 0.88, 0.02);
    const plinthMat = getWoodMat(style, style.id === 'industrial');
    const legMat = style.id === 'midcentury' ? mat('#cfab57', 0.26, 0.9) : getMetalMat(style);

    // Main section along East wall (X ~ 4.15, Z ~ 2.95, spanning Z: 1.65 to 4.45)
    // Chaise extends West at Z ~ 4.02 (X: 2.75 to 4.60)
    // Recessed plinth
    addRBox(0.92, 0.12, 2.74, 0.015, plinthMat, g, 4.18, 0.14, 2.98);
    addRBox(1.80, 0.12, 0.92, 0.015, plinthMat, g, 3.74, 0.14, 4.02);

    // Style legs
    const legCoords = [
      [3.78, 1.68], [4.56, 1.68], [3.78, 3.50], [4.56, 3.50],
      [2.92, 3.62], [2.92, 4.42], [4.56, 4.42],
    ];
    legCoords.forEach(([lx, lz]) => {
      addCyl(0.018, 0.011, 0.10, 10, legMat, g, lx, 0.05, lz);
    });

    // Backrest frame & armrests
    addRBox(0.18, 0.62, 2.86, 0.04, sofaMat, g, 4.56, 0.48, 3.04);
    addRBox(0.98, 0.44, 0.18, 0.04, sofaMat, g, 4.16, 0.40, 1.62); // South arm
    addRBox(1.88, 0.44, 0.18, 0.04, sofaMat, g, 3.71, 0.40, 4.46); // North chaise arm

    // Beveled individual seat cushions
    addRBox(0.86, 0.18, 0.88, 0.05, sofaMat, g, 4.07, 0.29, 2.15);
    addRBox(0.86, 0.18, 0.88, 0.05, sofaMat, g, 4.07, 0.29, 3.06);
    // Chaise seat cushion
    addRBox(1.76, 0.18, 0.88, 0.05, sofaMat, g, 3.62, 0.29, 3.96);

    // Plump angled back cushions
    for (const cz of [2.15, 3.06, 3.96]) {
      addRBox(0.22, 0.44, 0.84, 0.07, sofaMat, g, 4.38, 0.56, cz, 0, 0, 0.16);
    }

    // 4 tilted throw pillows
    const p1Mat = mat(style.accent || '#2c3b4d', 0.88, 0.02);
    const p2Mat = mat(style.cushion || '#4f6d63', 0.90, 0.02);
    const p3Mat = mat('#ebe6dc', 0.92, 0.02);
    addRBox(0.14, 0.36, 0.36, 0.055, p1Mat, g, 4.18, 0.52, 1.88, 0.14, 0.38, 0.22);
    addRBox(0.13, 0.32, 0.32, 0.05, p3Mat, g, 4.14, 0.50, 2.38, -0.10, -0.22, 0.18);
    addRBox(0.14, 0.36, 0.36, 0.055, p2Mat, g, 4.18, 0.52, 3.32, 0.08, 0.26, 0.20);
    addRBox(0.13, 0.34, 0.34, 0.05, p1Mat, g, 4.12, 0.52, 4.22, -0.16, -0.45, 0.22);

    // Draped knit throw blanket on chaise
    const throwMat = mat(style.bedThrow || style.cushion || '#9ea8a4', 0.94, 0.0);
    addRBox(0.58, 0.035, 0.72, 0.015, throwMat, g, 3.02, 0.39, 3.98, 0, 0.08, 0);
    addRBox(0.04, 0.30, 0.68, 0.015, throwMat, g, 2.74, 0.25, 3.98, 0, 0.08, 0.06);

    addAOPlane(1.15, 3.05, g, 4.15, 3.04);
    addAOPlane(1.98, 1.10, g, 3.66, 4.02);

    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 8. buildCoffeeTable(style)
  // ---------------------------------------------------------------------------
  function buildCoffeeTable(style) {
    const g = new THREE.Group();
    g.position.set(2.55, 0, 2.95);
    const id = style?.id || 'minimalist';
    const woodMat = getWoodMat(style);
    const darkWood = getWoodMat(style, true);
    const metalMat = getMetalMat(style);

    if (id === 'japandi') {
      const travMat = mat('#dfd4c2', 0.78, 0.02);
      // Fluted round travertine pedestal
      addCyl(0.24, 0.26, 0.34, 24, travMat, g, 0, 0.17, 0);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        addCyl(0.022, 0.022, 0.33, 8, travMat, g, Math.cos(a) * 0.24, 0.17, Math.sin(a) * 0.24);
      }
      addCyl(0.52, 0.50, 0.055, 32, travMat, g, 0, 0.365, 0);
      // Ceramic vase
      const vasePts = [
        new THREE.Vector2(0, 0), new THREE.Vector2(0.055, 0),
        new THREE.Vector2(0.085, 0.09), new THREE.Vector2(0.04, 0.19), new THREE.Vector2(0.048, 0.23),
      ];
      addMesh(new THREE.LatheGeometry(vasePts, 18), mat('#ebe5da', 0.65, 0.02), g, 0.12, 0.39, -0.08);
      addAOPlane(1.18, 1.18, g, 0, 0);
    } else if (id === 'mediterranean') {
      const travMat = mat('#e7dcc9', 0.80, 0.02);
      addRBox(0.92, 0.28, 0.56, 0.02, travMat, g, 0, 0.14, 0);
      addRBox(1.14, 0.07, 0.72, 0.025, travMat, g, 0, 0.315, 0);
      // Terracotta vase
      const terraPts = [
        new THREE.Vector2(0, 0), new THREE.Vector2(0.06, 0),
        new THREE.Vector2(0.10, 0.11), new THREE.Vector2(0.045, 0.22), new THREE.Vector2(0.055, 0.25),
      ];
      addMesh(new THREE.LatheGeometry(terraPts, 18), mat('#c56c47', 0.82, 0.02), g, -0.18, 0.35, 0.06);
      addAOPlane(1.26, 0.86, g, 0, 0);
    } else if (id === 'industrial') {
      // Walnut slab on blackened steel
      const steel = mat('#1d1e20', 0.36, 0.88);
      addRBox(1.18, 0.055, 0.68, 0.012, darkWood, g, 0, 0.37, 0);
      for (const sx of [-0.50, 0.50]) {
        addBox(0.032, 0.34, 0.032, steel, g, sx, 0.17, -0.28);
        addBox(0.032, 0.34, 0.032, steel, g, sx, 0.17, 0.28);
        addBox(0.032, 0.028, 0.58, steel, g, sx, 0.04, 0);
      }
      addBox(1.02, 0.025, 0.025, steel, g, 0, 0.04, 0);
      // Books & metal tray
      addRBox(0.26, 0.032, 0.20, 0.004, mat('#2c3035', 0.75, 0.05), g, -0.24, 0.415, 0.05, 0, 0.12, 0);
      addCyl(0.14, 0.13, 0.018, 20, steel, g, 0.24, 0.405, -0.04);
      addAOPlane(1.30, 0.82, g, 0, 0);
    } else if (id === 'midcentury') {
      // Oval teak on tapered brass-tipped legs
      const brass = mat('#cfab57', 0.24, 0.92);
      const topGeo = new THREE.CylinderGeometry(0.56, 0.54, 0.042, 32);
      topGeo.scale(1.12, 1, 0.62);
      addMesh(topGeo, woodMat, g, 0, 0.38, 0);
      for (const [lx, lz, rx, rz] of [[-0.40, -0.18, 0.12, 0.14], [0.40, -0.18, 0.12, -0.14], [-0.40, 0.18, -0.12, 0.14], [0.40, 0.18, -0.12, -0.14]]) {
        addCyl(0.018, 0.010, 0.30, 10, woodMat, g, lx, 0.22, lz, rx, 0, rz);
        addCyl(0.011, 0.009, 0.07, 10, brass, g, lx * 1.07, 0.04, lz * 1.07, rx, 0, rz);
      }
      addCyl(0.06, 0.045, 0.16, 16, mat('#1f5a60', 0.45, 0.05), g, 0.16, 0.48, -0.02);
      addAOPlane(1.32, 0.82, g, 0, 0);
    } else {
      // Minimalist: chamfered oak on black sled legs + books/candle
      addRBox(1.16, 0.052, 0.68, 0.018, woodMat, g, 0, 0.36, 0);
      for (const sx of [-0.46, 0.46]) {
        addBox(0.024, 0.33, 0.024, metalMat, g, sx, 0.17, -0.26);
        addBox(0.024, 0.33, 0.024, metalMat, g, sx, 0.17, 0.26);
        addBox(0.024, 0.020, 0.56, metalMat, g, sx, 0.015, 0);
      }
      // Art books
      addRBox(0.28, 0.032, 0.22, 0.004, mat('#2c3b4d', 0.78, 0.04), g, -0.22, 0.402, 0.04, 0, 0.08, 0);
      addRBox(0.24, 0.026, 0.19, 0.004, mat('#ede8df', 0.82, 0.02), g, -0.21, 0.432, 0.05, 0, -0.05, 0);
      // Candle
      addCyl(0.042, 0.042, 0.095, 16, mat('#f4efe6', 0.5, 0.02), g, 0.24, 0.432, -0.06);
      addCyl(0.006, 0.006, 0.016, 8, mat('#ffcf70', 0.2, 0.0, { emissive: '#ffaa33', emissiveIntensity: 1.4 }), g, 0.24, 0.488, -0.06);
      addAOPlane(1.28, 0.82, g, 0, 0);
    }

    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 9. buildMediaWall(style)
  // ---------------------------------------------------------------------------
  function buildMediaWall(style) {
    const g = new THREE.Group();
    const cabMat = mat(style.cabinet || '#f5f4f0', 0.46, 0.06);
    const woodMat = getWoodMat(style);
    const seamMat = mat('#1a1b1e', 0.8, 0.1);
    const handleMat = getMetalMat(style);

    // Floating media credenza at West wall (X ~ 0.28, Z ~ 3.15, facing +X)
    const cx = 0.28;
    const cz = 3.15;
    const credY = 0.42;
    // Main top & bottom slabs
    addRBox(0.44, 0.032, 2.38, 0.008, woodMat, g, cx, credY + 0.18, cz);
    addRBox(0.44, 0.032, 2.38, 0.008, woodMat, g, cx, credY - 0.18, cz);
    // Back panel
    addBox(0.02, 0.36, 2.34, woodMat, g, cx - 0.20, credY, cz);
    // Vertical dividers
    for (const dz of [-1.17, -0.72, 0.72, 1.17]) {
      addBox(0.42, 0.34, 0.024, woodMat, g, cx, credY, cz + dz);
    }
    // Center doors (3 doors across Z: -0.72 to +0.72)
    for (let i = 0; i < 3; i++) {
      const dz = -0.48 + i * 0.48;
      addRBox(0.026, 0.325, 0.468, 0.005, cabMat, g, cx + 0.205, credY, cz + dz);
      // Seam line
      if (i < 2) addBox(0.008, 0.33, 0.006, seamMat, g, cx + 0.218, credY, cz + dz + 0.24, 0, 0, 0, false);
      // Handle
      addRBox(0.018, 0.012, 0.09, 0.004, handleMat, g, cx + 0.228, credY + 0.11, cz + dz);
    }

    // Open end cubbies with 3D books & decor
    const bookCols = ['#2c3b4d', '#b86b35', '#ebe6dc', '#5f7367', '#8c4b3a'];
    for (let i = 0; i < 5; i++) {
      const bh = 0.18 + (i % 3) * 0.035;
      addRBox(0.18, bh, 0.032, 0.004, mat(bookCols[i], 0.82, 0.02), g, cx + 0.04, credY - 0.16 + bh / 2, cz - 1.06 + i * 0.045);
    }
    // Decor bowl in north cubby
    addCyl(0.09, 0.055, 0.08, 16, mat(style.accent || '#4f6d63', 0.55, 0.05), g, cx + 0.04, credY - 0.12, cz + 0.94);

    // Ultra-thin 75" 4K TV (width 1.66m, height 0.94m)
    const tvY = 1.48;
    const bezelMat = mat('#141518', 0.32, 0.65);
    addRBox(0.032, 0.96, 1.68, 0.008, bezelMat, g, 0.075, tvY, cz);

    const screenMat = TEX?.tv_screen
      ? new THREE.MeshStandardMaterial({
          map: TEX.tv_screen,
          roughness: 0.18,
          metalness: 0.08,
          emissive: new THREE.Color('#ffffff'),
          emissiveMap: TEX.tv_screen,
          emissiveIntensity: 0.38,
        })
      : mat('#161b22', 0.18, 0.12, { emissive: '#1e2c3a', emissiveIntensity: 0.35 });
    addMesh(new THREE.PlaneGeometry(1.62, 0.90), screenMat, g, 0.093, tvY, cz, 0, Math.PI / 2, 0, false, false);

    // Warm rear LED glow strip
    const ledMat = new THREE.MeshStandardMaterial({
      color: '#ffe5b8',
      emissive: '#ffcf86',
      emissiveIntensity: 1.6,
      roughness: 0.4,
    });
    addBox(0.012, 0.82, 1.54, ledMat, g, 0.052, tvY, cz, 0, 0, 0, false);

    addAOPlane(0.60, 2.52, g, cx + 0.04, cz);
    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 10. buildDiningSet(style)
  // ---------------------------------------------------------------------------
  function buildDiningSet(style) {
    const g = new THREE.Group();
    const tx = 1.15;
    const tz = -0.85;
    const woodMat = getWoodMat(style);
    const legMat = style.id === 'industrial' ? getMetalMat(style) : getWoodMat(style, style.id === 'midcentury');

    // Rounded dining table
    addRBox(1.48, 0.048, 0.92, 0.022, woodMat, g, tx, 0.74, tz);
    // Apron
    addRBox(1.22, 0.055, 0.68, 0.012, legMat, g, tx, 0.695, tz);
    // 4 splayed tapered legs
    for (const [dx, dz, rx, rz] of [[-0.58, -0.32, 0.09, 0.09], [0.58, -0.32, 0.09, -0.09], [-0.58, 0.32, -0.09, 0.09], [0.58, 0.32, -0.09, -0.09]]) {
      addCyl(0.026, 0.015, 0.72, 12, legMat, g, tx + dx, 0.36, tz + dz, rx, 0, rz);
    }

    // Centerpiece vase
    const vasePts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.05, 0),
      new THREE.Vector2(0.085, 0.10), new THREE.Vector2(0.04, 0.22), new THREE.Vector2(0.052, 0.26),
    ];
    addMesh(new THREE.LatheGeometry(vasePts, 18), mat(style.accent || '#4f6d63', 0.45, 0.05), g, tx, 0.764, tz);

    addAOPlane(1.66, 1.10, g, tx, tz);
    ctx.aptGroup.add(g);

    // 4 sculpted chairs around table
    const seatCol = style.sofa || '#d8d5ce';
    const legCol = style.id === 'industrial' ? '#1d1e20' : (style.woodDark || '#6e5034');
    const cMetal = style.id === 'industrial' ? 0.8 : 0.15;
    buildChair(tx - 0.38, tz - 0.62, 0, seatCol, legCol, cMetal);
    buildChair(tx + 0.38, tz - 0.62, 0, seatCol, legCol, cMetal);
    buildChair(tx - 0.38, tz + 0.62, Math.PI, seatCol, legCol, cMetal);
    buildChair(tx + 0.38, tz + 0.62, Math.PI, seatCol, legCol, cMetal);

    // Overhead lighting fixture in ctx.ceilingGroup
    const ceilG = ctx.ceilingGroup || ctx.aptGroup;
    const H = ctx.H || 2.85;
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff8ea',
      emissive: style.lightColor || '#ffefc8',
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    if (style.id === 'midcentury') {
      // 8-arm brass Sputnik chandelier
      const brass = mat('#cfab57', 0.22, 0.94);
      const hubY = H - 0.56;
      addCyl(0.06, 0.06, 0.025, 16, brass, ceilG, tx, H - 0.015, tz);
      addCyl(0.012, 0.012, 0.54, 10, brass, ceilG, tx, H - 0.29, tz);
      addMesh(new THREE.SphereGeometry(0.055, 16, 14), brass, ceilG, tx, hubY, tz);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const dy = i % 2 === 0 ? 0.14 : -0.10;
        const ex = tx + Math.cos(a) * 0.42;
        const ey = hubY + dy;
        const ez = tz + Math.sin(a) * 0.42;
        addTube([[tx, hubY, tz], [ex, ey, ez]], 0.006, brass, ceilG, 6, 6);
        addMesh(new THREE.SphereGeometry(0.048, 14, 12), bulbMat, ceilG, ex, ey, ez, 0, 0, 0, false, false);
      }
    } else {
      // 6-arm black geometric spider conduit light routing from X=0.10 wall box
      const black = mat('#1a1b1e', 0.42, 0.78);
      const cy = H - 0.04;
      addRBox(0.05, 0.12, 0.12, 0.008, black, ceilG, 0.10, H - 0.16, tz);
      addTube([[0.10, H - 0.12, tz], [0.10, cy, tz], [tx, cy, tz]], 0.010, black, ceilG, 10, 8);
      addCyl(0.055, 0.055, 0.03, 14, black, ceilG, tx, cy, tz);

      const spots = [
        [tx - 0.55, tz - 0.34], [tx, tz - 0.38], [tx + 0.55, tz - 0.34],
        [tx - 0.55, tz + 0.34], [tx, tz + 0.38], [tx + 0.55, tz + 0.34],
      ];
      spots.forEach(([sx, sz]) => {
        addTube([[tx, cy, tz], [(tx + sx) * 0.5, cy, tz], [sx, cy, sz]], 0.008, black, ceilG, 8, 6);
        addCyl(0.038, 0.038, 0.095, 14, black, ceilG, sx, cy - 0.055, sz);
        addCyl(0.030, 0.030, 0.01, 12, bulbMat, ceilG, sx, cy - 0.102, sz);
      });
    }

    return g;
  }

  // ---------------------------------------------------------------------------
  // 11. buildKitchen(style)
  // ---------------------------------------------------------------------------
  function buildKitchen(style) {
    const g = new THREE.Group();
    const cabMat = mat(style.cabinet || '#f7f6f3', 0.44, 0.05);
    const counterMat = mat(style.counter || '#f4f2ee', 0.28, 0.04);
    const woodMat = getWoodMat(style);
    const darkWood = getWoodMat(style, true);
    const metalMat = getMetalMat(style);
    const steel = getSteelMat();
    const chrome = getChromeMat();
    const seamMat = mat('#222428', 0.8, 0.1);

    // --- Waterfall Island at (2.75, -1.85) ---
    const ix = 2.75;
    const iz = -1.85;
    const iw = 1.92;
    const id = 0.88;
    const ih = 0.90;

    // Toe-kick
    addBox(iw - 0.12, 0.09, id - 0.12, seamMat, g, ix, 0.045, iz);
    // Core island body
    addRBox(iw - 0.08, ih - 0.13, id - 0.06, 0.01, cabMat, g, ix, 0.09 + (ih - 0.13) / 2, iz);
    // Veined quartz top
    addRBox(iw, 0.045, id, 0.008, counterMat, g, ix, ih - 0.022, iz);
    // Mitered waterfall sides
    const sideMat = style.id === 'minimalist' ? woodMat : counterMat;
    addRBox(0.042, ih, id, 0.008, sideMat, g, ix - iw / 2 + 0.021, ih / 2, iz);
    addRBox(0.042, ih, id, 0.008, sideMat, g, ix + iw / 2 - 0.021, ih / 2, iz);

    // Fluted slats for Japandi
    if (style.id === 'japandi') {
      for (let i = -14; i <= 14; i++) {
        addCyl(0.016, 0.016, ih - 0.14, 8, woodMat, g, ix + i * 0.06, ih / 2 + 0.02, iz + id / 2 - 0.025);
      }
    }

    // 3 Barstools along North side of island (Z ~ -1.24)
    for (let i = -1; i <= 1; i++) {
      const bx = ix + i * 0.56;
      const bz = iz + 0.62;
      addRBox(0.36, 0.05, 0.34, 0.02, mat(style.sofa || '#d8d5ce', 0.85, 0.02), g, bx, 0.64, bz);
      addRBox(0.36, 0.22, 0.045, 0.018, mat(style.sofa || '#d8d5ce', 0.85, 0.02), g, bx, 0.78, bz + 0.15, -0.10, 0, 0);
      for (const [lx, lz] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]]) {
        addCyl(0.011, 0.009, 0.62, 8, metalMat, g, bx + lx, 0.31, bz + lz);
      }
      // Footrest ring
      addBox(0.28, 0.014, 0.014, metalMat, g, bx, 0.22, bz - 0.13);
      addBox(0.28, 0.014, 0.014, metalMat, g, bx, 0.22, bz + 0.13);
      addAOPlane(0.46, 0.46, g, bx, bz);
    }

    // Fruit bowl with 3D fruit
    const bowlPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.07, 0),
      new THREE.Vector2(0.14, 0.055), new THREE.Vector2(0.155, 0.09), new THREE.Vector2(0.142, 0.09),
      new THREE.Vector2(0.065, 0.018),
    ];
    addMesh(new THREE.LatheGeometry(bowlPts, 20), mat('#ebe6dc', 0.5, 0.04), g, ix - 0.38, ih, iz + 0.06);
    const fruitCols = ['#c93b2b', '#e58a24', '#d8b72e', '#6f9c3d', '#d94832'];
    fruitCols.forEach((fc, idx) => {
      const a = (idx / fruitCols.length) * Math.PI * 2;
      addMesh(new THREE.SphereGeometry(0.036, 12, 10), mat(fc, 0.38, 0.02), g, ix - 0.38 + Math.cos(a) * 0.05, ih + 0.065 + (idx % 2) * 0.02, iz + 0.06 + Math.sin(a) * 0.05);
    });

    // Espresso machine + 2 mugs
    const ex = ix + 0.54;
    const ez = iz - 0.08;
    addRBox(0.24, 0.30, 0.26, 0.015, steel, g, ex, ih + 0.15, ez);
    addBox(0.20, 0.025, 0.14, mat('#1b1c1f', 0.4, 0.6), g, ex, ih + 0.015, ez + 0.14);
    addCyl(0.028, 0.024, 0.04, 12, chrome, g, ex, ih + 0.18, ez + 0.14);
    addCyl(0.008, 0.008, 0.11, 8, mat('#1b1c1f', 0.5, 0.2), g, ex + 0.04, ih + 0.17, ez + 0.19, Math.PI / 2, 0, -0.3);
    for (const mx of [ex - 0.20, ex - 0.30]) {
      addCyl(0.034, 0.030, 0.08, 14, mat('#f3efe6', 0.35, 0.05), g, mx, ih + 0.04, ez + 0.10);
    }

    // 3 Style-specific island pendants in ctx.ceilingGroup
    const ceilG = ctx.ceilingGroup || ctx.aptGroup;
    const H = ctx.H || 2.85;
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#fff6e4',
      emissive: style.lightColor || '#ffebc4',
      emissiveIntensity: 1.45,
      roughness: 0.25,
    });
    for (let i = -1; i <= 1; i++) {
      const px = ix + i * 0.58;
      const py = H - 0.92;
      addCyl(0.04, 0.04, 0.02, 12, metalMat, ceilG, px, H - 0.01, iz);
      addCyl(0.005, 0.005, 0.88, 8, metalMat, ceilG, px, H - 0.46, iz);
      if (style.id === 'japandi') {
        addMesh(new THREE.SphereGeometry(0.15, 18, 14), mat('#f5efe2', 0.9, 0.0, { emissive: '#ffdfb0', emissiveIntensity: 0.55 }), ceilG, px, py, iz);
      } else if (style.id === 'mediterranean') {
        addMesh(new THREE.ConeGeometry(0.17, 0.20, 18, 1, true), mat('#c89c68', 0.88, 0.02, { side: THREE.DoubleSide }), ceilG, px, py + 0.02, iz);
        addMesh(new THREE.SphereGeometry(0.042, 12, 10), glowMat, ceilG, px, py - 0.02, iz, 0, 0, 0, false, false);
      } else if (style.id === 'industrial') {
        const cage = mat('#1d1e20', 0.4, 0.85);
        addMesh(new THREE.TorusGeometry(0.10, 0.006, 8, 18), cage, ceilG, px, py - 0.06, iz, Math.PI / 2, 0, 0);
        addMesh(new THREE.TorusGeometry(0.08, 0.006, 8, 18), cage, ceilG, px, py + 0.05, iz, Math.PI / 2, 0, 0);
        addMesh(new THREE.SphereGeometry(0.036, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffcc77', emissive: '#ff9922', emissiveIntensity: 2.0 }), ceilG, px, py, iz, 0, 0, 0, false, false);
      } else if (style.id === 'midcentury') {
        const brass = mat('#cfab57', 0.22, 0.92);
        addCyl(0.04, 0.02, 0.08, 12, brass, ceilG, px, py + 0.11, iz);
        addMesh(new THREE.SphereGeometry(0.11, 18, 14), glowMat, ceilG, px, py, iz, 0, 0, 0, false, false);
      } else {
        // Minimalist split-sphere white globe
        addMesh(new THREE.SphereGeometry(0.11, 18, 14), glowMat, ceilG, px, py, iz, 0, 0, 0, false, false);
        addMesh(new THREE.TorusGeometry(0.112, 0.008, 8, 20), metalMat, ceilG, px, py, iz, Math.PI / 2, 0, 0);
      }
    }

    // --- East Tall Cabinetry Wall (X = 4.42) ---
    const wx = 4.42;
    // Tall surround
    addBox(0.64, 2.38, 2.52, cabMat, g, wx, 1.19, -2.02);
    // Side-by-side stainless fridges (Z: -1.45 to -0.55)
    addRBox(0.66, 1.88, 0.44, 0.015, steel, g, wx - 0.02, 0.96, -1.24);
    addRBox(0.66, 1.88, 0.44, 0.015, steel, g, wx - 0.02, 0.96, -0.78);
    // Vertical chrome handles
    addCyl(0.01, 0.01, 0.62, 10, chrome, g, wx - 0.37, 1.18, -1.06);
    addCyl(0.01, 0.01, 0.62, 10, chrome, g, wx - 0.37, 1.18, -0.96);
    // Water dispenser recess
    addBox(0.04, 0.24, 0.14, mat('#1b1d20', 0.5, 0.4), g, wx - 0.34, 1.24, -1.24);
    // Magnets
    addCyl(0.018, 0.018, 0.008, 10, mat('#d94b3b', 0.5, 0.1), g, wx - 0.355, 1.56, -0.76, 0, 0, Math.PI / 2);
    addCyl(0.018, 0.018, 0.008, 10, mat('#3b7dd9', 0.5, 0.1), g, wx - 0.355, 1.48, -0.68, 0, 0, Math.PI / 2);

    // Built-in double ovens (Z ~ -2.28)
    const darkGlass = mat('#15171a', 0.12, 0.45);
    for (const oy of [0.84, 1.44]) {
      addRBox(0.05, 0.52, 0.62, 0.01, darkGlass, g, wx - 0.33, oy, -2.28);
      addCyl(0.009, 0.009, 0.48, 10, chrome, g, wx - 0.38, oy + 0.19, -2.28, Math.PI / 2, 0, 0);
    }
    // Oven LED accent strip
    addBox(0.01, 0.014, 0.60, glowMat, g, wx - 0.34, 1.74, -2.28, 0, 0, 0, false);

    // --- South L-Counter (Z = -3.42) ---
    const sz = -3.42;
    addBox(3.84, 0.86, 0.62, cabMat, g, 2.18, 0.43, sz);
    addRBox(3.88, 0.042, 0.66, 0.008, counterMat, g, 2.18, 0.88, sz);
    // Recessed door seams
    for (let i = 0; i < 6; i++) {
      addBox(0.006, 0.74, 0.008, seamMat, g, 0.58 + i * 0.62, 0.46, sz + 0.312, 0, 0, 0, false);
    }

    // Undermount stainless sink (X ~ 1.45)
    addBox(0.64, 0.012, 0.44, steel, g, 1.45, 0.898, sz + 0.02);
    addBox(0.58, 0.012, 0.38, mat('#4e545c', 0.35, 0.8), g, 1.45, 0.902, sz + 0.02);
    // Arched TubeGeometry gooseneck faucet
    addCyl(0.018, 0.022, 0.08, 12, chrome, g, 1.45, 0.94, sz - 0.22);
    addTube(
      [[1.45, 0.96, sz - 0.22], [1.45, 1.24, sz - 0.22], [1.45, 1.29, sz - 0.12], [1.45, 1.20, sz - 0.04]],
      0.010, chrome, g, 18, 8
    );

    // 5-burner gas cooktop (X ~ 2.95)
    const hobMat = mat('#1d1f22', 0.28, 0.55);
    const grateMat = mat('#2a2c30', 0.72, 0.65);
    addRBox(0.78, 0.024, 0.50, 0.006, hobMat, g, 2.95, 0.912, sz + 0.02);
    const burners = [[2.70, sz - 0.10], [3.20, sz - 0.10], [2.95, sz + 0.02], [2.70, sz + 0.14], [3.20, sz + 0.14]];
    burners.forEach(([bx, bz], idx) => {
      const r = idx === 2 ? 0.055 : 0.038;
      addCyl(r, r * 1.1, 0.018, 14, grateMat, g, bx, 0.93, bz);
      addBox(r * 2.6, 0.012, 0.014, grateMat, g, bx, 0.936, bz);
      addBox(0.014, 0.012, r * 2.6, grateMat, g, bx, 0.936, bz);
    });

    // Knife block (X ~ 2.18)
    addRBox(0.11, 0.20, 0.16, 0.01, darkWood, g, 2.18, 0.99, sz - 0.14, 0.35, 0, 0);

    // Floating wood upper shelf with stacked plates
    addRBox(1.80, 0.038, 0.26, 0.008, woodMat, g, 1.85, 1.56, -3.62);
    for (let i = 0; i < 4; i++) {
      addCyl(0.11, 0.09, 0.016, 16, mat('#f4f2ec', 0.3, 0.04), g, 1.35, 1.59 + i * 0.018, -3.60);
      addCyl(0.085, 0.065, 0.016, 16, mat('#ece8df', 0.32, 0.04), g, 1.65, 1.59 + i * 0.018, -3.60);
    }

    // Transparent black-ring wall clock (TEX.clock_face)
    const clkX = 0.65;
    const clkY = 1.92;
    const clkZ = -3.72;
    addMesh(new THREE.TorusGeometry(0.18, 0.014, 10, 28), mat('#18191c', 0.35, 0.7), g, clkX, clkY, clkZ);
    const clkFaceMat = TEX?.clock_face
      ? new THREE.MeshStandardMaterial({ map: TEX.clock_face, transparent: true, roughness: 0.4 })
      : mat('#f7f5f0', 0.5, 0.0);
    addMesh(new THREE.CircleGeometry(0.172, 28), clkFaceMat, g, clkX, clkY, clkZ + 0.004, 0, 0, 0, false, false);

    addAOPlane(iw + 0.22, id + 0.22, g, ix, iz);
    ctx.aptGroup.add(g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 12. buildBalconyFurniture(style)
  // ---------------------------------------------------------------------------
  function buildBalconyFurniture(style) {
    const g = new THREE.Group();
    const woodMat = getWoodMat(style);
    const frameMat = getMetalMat(style);
    const cushMat = mat(style.sofa || '#ede8df', 0.90, 0.02);

    // Round outdoor table at (2.4, 6.45)
    const tx = 2.4;
    const tz = 6.45;
    addCyl(0.46, 0.45, 0.036, 24, woodMat, g, tx, 0.72, tz);
    addCyl(0.028, 0.034, 0.70, 14, frameMat, g, tx, 0.35, tz);
    addCyl(0.24, 0.26, 0.025, 20, frameMat, g, tx, 0.015, tz);
    addAOPlane(1.02, 1.02, g, tx, tz);

    // 3 slatted outdoor chairs around table
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const cx = tx + Math.cos(a) * 0.74;
      const cz = tz + Math.sin(a) * 0.74;
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = Math.atan2(tx - cx, tz - cz);

      // Slatted seat
      for (let s = -2; s <= 2; s++) {
        addRBox(0.40, 0.02, 0.055, 0.005, woodMat, cg, 0, 0.44, s * 0.072);
      }
      // Slatted backrest
      for (let s = 0; s < 3; s++) {
        addRBox(0.40, 0.06, 0.02, 0.005, woodMat, cg, 0, 0.60 + s * 0.09, -0.19, -0.12, 0, 0);
      }
      for (const [lx, lz] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) {
        addCyl(0.012, 0.010, 0.44, 8, frameMat, cg, lx, 0.22, lz);
      }
      for (const sx of [-0.18, 0.18]) {
        addCyl(0.011, 0.011, 0.42, 8, frameMat, cg, sx, 0.64, -0.18, -0.12, 0, 0);
      }
      addAOPlane(0.56, 0.56, cg, 0, 0);
      g.add(cg);
    }

    // Cushioned outdoor wooden bench at (4.15, 6.15)
    const bx = 4.15;
    const bz = 6.15;
    addRBox(0.62, 0.06, 1.46, 0.015, woodMat, g, bx, 0.36, bz);
    for (const [dx, dz] of [[-0.25, -0.64], [0.25, -0.64], [-0.25, 0.64], [0.25, 0.64]]) {
      addBox(0.05, 0.35, 0.05, woodMat, g, bx + dx, 0.175, bz + dz);
    }
    addRBox(0.56, 0.10, 1.38, 0.035, cushMat, g, bx, 0.44, bz);
    // Throw pillows
    addRBox(0.12, 0.30, 0.32, 0.045, mat(style.accent || '#c76f4a', 0.88, 0.02), g, bx + 0.18, 0.62, bz - 0.46, 0.1, 0.25, 0.2);
    addRBox(0.12, 0.30, 0.32, 0.045, mat(style.cushion || '#6f9a94', 0.88, 0.02), g, bx + 0.18, 0.62, bz + 0.44, -0.1, -0.25, 0.2);
    addAOPlane(0.78, 1.62, g, bx, bz);

    ctx.aptGroup.add(g);

    // Sunset planters
    buildPlant(0.45, 7.25, style, 0.95);
    buildPlant(4.32, 7.28, style, 1.05);

    return g;
  }

  return {
    buildPlant,
    buildCurtain,
    buildFramedArt,
    buildOpenDoor,
    buildSlingRocker,
    buildChair,
    buildSectionalSofa,
    buildCoffeeTable,
    buildMediaWall,
    buildDiningSet,
    buildKitchen,
    buildBalconyFurniture,
  };
}
