import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createRoomModels(TEX, ctx, shared) {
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
    if (!ctx.aoMat) return null;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ctx.aoMat);
    m.rotation.set(-Math.PI / 2, 0, ry);
    m.position.set(x, 0.004, z);
    m.castShadow = false;
    m.receiveShadow = false;
    (parent || ctx.aptGroup).add(m);
    return m;
  };

  const getWoodMat = (style, dark = false) =>
    mat(dark ? (style.woodDark || '#6e5034') : (style.wood || '#c89b6b'), 0.62, 0.04);

  const getMetalMat = (style) =>
    mat(style.metal || '#222428', style.metalRough ?? 0.38, style.metalness ?? 0.8);

  const getChromeMat = () => ctx.chromeMat || mat('#e2e5e9', 0.16, 0.94);
  const getSteelMat = () => ctx.steelMat || mat('#aeb4bc', 0.3, 0.85);
  const getGlassMat = () =>
    ctx.glassMat || new THREE.MeshPhysicalMaterial({ color: '#eef6fa', transparent: true, opacity: 0.28, roughness: 0.06, metalness: 0.05 });
  const getMirrorMat = () => ctx.mirrorMat || mat('#e6eef2', 0.05, 0.98);

  const getFixtureMat = (style) => {
    if (style.id === 'mediterranean' || style.id === 'midcentury') {
      return mat('#cca555', 0.22, 0.92);
    }
    if (style.id === 'industrial' || style.id === 'minimalist') {
      return mat('#202226', 0.34, 0.82);
    }
    return getChromeMat();
  };

  // ===========================================================================
  // 1. buildMasterSuite(style) — Bounds X:[-8.6, -4.0], Z:[4.8, 8.2]
  // ===========================================================================
  function buildMasterSuite(style) {
    const g = new THREE.Group();
    const H = ctx.H || 2.85;
    const woodMat = getWoodMat(style);
    const woodDark = getWoodMat(style, true);
    const metalMat = getMetalMat(style);
    const sheetMat = mat(style.bedSheet || '#f6f5f1', 0.88, 0.02);
    const throwMat = mat(style.bedThrow || '#9ea8a4', 0.92, 0.01);
    const headboardMat = mat(style.sofa || '#d8d5ce', style.sofaRough ?? 0.86, 0.02);
    const rugTex = TEX[style.rugType] || TEX.rug_minimal;

    // Plush area rug under bed at (-6.65, 6.75)
    addBox(2.9, 0.014, 2.35, mat('#ffffff', 0.95, 0.0, { map: rugTex }), g, -6.65, 0.007, 6.75, 0, 0, 0, false);

    // Upholstered King Bed at (-6.65, 7.05) — headboard towards North wall (Z=8.12)
    const bed = new THREE.Group();
    bed.position.set(-6.65, 0, 7.05);
    addAOPlane(2.15, 2.35, bed, 0, 0.02);

    // Wood/slatted platform frame & tapered legs
    const legPos = [[-0.86, -0.94], [0.86, -0.94], [-0.86, 0.92], [0.86, 0.92]];
    legPos.forEach(([lx, lz]) => addCyl(0.028, 0.018, 0.14, 12, woodDark, bed, lx, 0.07, lz));
    addRBox(1.94, 0.18, 2.12, 0.025, woodMat, bed, 0, 0.22, 0.0);

    // Multi-panel channel-tufted headboard (5 vertical rounded panels)
    const hbZ = 1.03;
    addRBox(2.04, 1.18, 0.07, 0.02, woodDark, bed, 0, 0.66, hbZ + 0.03);
    for (let i = 0; i < 5; i++) {
      const px = -0.78 + i * 0.39;
      addRBox(0.365, 1.08, 0.085, 0.036, headboardMat, bed, px, 0.68, hbZ - 0.02);
    }

    // Thick pillow-top mattress
    addRBox(1.82, 0.26, 2.02, 0.045, sheetMat, bed, 0, 0.42, -0.02);
    addRBox(1.80, 0.07, 2.00, 0.03, mat('#ffffff', 0.9, 0.01), bed, 0, 0.54, -0.02);

    // Duvet body + folded duvet cuff
    addRBox(1.88, 0.10, 1.46, 0.042, sheetMat, bed, 0, 0.59, -0.29);
    addRBox(1.90, 0.085, 0.28, 0.04, mat(style.bedSheet || '#f6f5f1', 0.85, 0.02), bed, 0, 0.63, 0.34, 0.08, 0, 0);

    // 4 plump layered pillows (2 Euro shams + 2 sleeping pillows)
    const shamMat = mat(style.cushion || '#6f7f78', 0.9, 0.02);
    [-0.44, 0.44].forEach((px) => {
      addRBox(0.68, 0.44, 0.14, 0.06, shamMat, bed, px, 0.74, 0.84, -0.26, 0, 0);
      addRBox(0.64, 0.32, 0.15, 0.065, sheetMat, bed, px, 0.68, 0.66, -0.34, 0, 0);
    });
    // Accent bolster pillow
    addCyl(0.075, 0.075, 0.52, 16, throwMat, bed, 0, 0.64, 0.49, 0, 0, Math.PI / 2);

    // Textured throw blanket draped across foot of bed
    addRBox(1.94, 0.045, 0.52, 0.02, throwMat, bed, 0, 0.645, -0.72);
    addRBox(0.05, 0.34, 0.50, 0.02, throwMat, bed, -0.96, 0.47, -0.72);
    addRBox(0.05, 0.34, 0.50, 0.02, throwMat, bed, 0.96, 0.47, -0.72);
    g.add(bed);

    // Matching nightstands at (-7.92, 7.82) & (-5.38, 7.82) with ceramic bedside lamps
    const lampBaseMat = mat(style.id === 'industrial' ? '#3a3d42' : '#e6dfd4', 0.38, 0.08);
    const shadeMat = mat('#fff6e8', 0.92, 0.0, {
      emissive: new THREE.Color(style.lightColor || '#ffebd0'),
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff8e6',
      emissive: new THREE.Color('#ffdf9e'),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });

    const lampPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.065, 0.0),
      new THREE.Vector2(0.088, 0.06),
      new THREE.Vector2(0.095, 0.13),
      new THREE.Vector2(0.072, 0.20),
      new THREE.Vector2(0.032, 0.25),
      new THREE.Vector2(0.025, 0.28),
    ];
    const lampBaseGeo = new THREE.LatheGeometry(lampPts, 24);

    [-7.92, -5.38].forEach((nx) => {
      const ns = new THREE.Group();
      ns.position.set(nx, 0, 7.82);
      addAOPlane(0.62, 0.52, ns, 0, 0);
      // Legs
      [[-0.22, -0.17], [0.22, -0.17], [-0.22, 0.17], [0.22, 0.17]].forEach(([lx, lz]) =>
        addCyl(0.014, 0.010, 0.14, 10, metalMat, ns, lx, 0.07, lz)
      );
      // Carcass
      addRBox(0.52, 0.38, 0.42, 0.015, woodMat, ns, 0, 0.33, 0);
      // Two drawer fronts with seam & metallic pulls
      addRBox(0.47, 0.16, 0.02, 0.006, woodDark, ns, 0, 0.42, -0.21);
      addRBox(0.47, 0.16, 0.02, 0.006, woodDark, ns, 0, 0.24, -0.21);
      addBox(0.12, 0.012, 0.022, metalMat, ns, 0, 0.42, -0.225);
      addBox(0.12, 0.012, 0.022, metalMat, ns, 0, 0.24, -0.225);

      // Sculpted ceramic bedside lamp
      const lamp = new THREE.Group();
      lamp.position.set(0, 0.52, 0.02);
      addMesh(lampBaseGeo, lampBaseMat, lamp, 0, 0, 0);
      addCyl(0.008, 0.008, 0.12, 10, metalMat, lamp, 0, 0.31, 0);
      addMesh(new THREE.SphereGeometry(0.032, 14, 12), bulbMat, lamp, 0, 0.38, 0, 0, 0, 0, false, false);
      addCyl(0.115, 0.135, 0.21, 24, shadeMat, lamp, 0, 0.38, 0);
      ns.add(lamp);
      g.add(ns);
    });

    // Floor-to-ceiling glossy sliding wardrobe at East wall (-4.36, 7.28)
    const wr = new THREE.Group();
    wr.position.set(-4.36, 0, 7.28);
    const wardMat = mat(style.id === 'industrial' ? '#36393f' : '#f4f3ef', 0.22, 0.08);
    const trackMat = getSteelMat();
    addBox(0.62, H - 0.02, 1.72, wardMat, wr, 0, (H - 0.02) / 2, 0);
    // Top & bottom aluminum tracks
    addBox(0.04, 0.04, 1.72, trackMat, wr, -0.31, H - 0.04, 0);
    addBox(0.04, 0.04, 1.72, trackMat, wr, -0.31, 0.02, 0);
    // 2 sliding door panels + vertical track divider + recessed handles
    addRBox(0.026, H - 0.10, 0.84, 0.005, wardMat, wr, -0.315, H / 2, -0.42);
    addRBox(0.026, H - 0.10, 0.84, 0.005, wardMat, wr, -0.305, H / 2, 0.42);
    addBox(0.015, H - 0.08, 0.018, trackMat, wr, -0.325, H / 2, 0);
    addBox(0.016, 0.42, 0.022, metalMat, wr, -0.33, 1.15, -0.08);
    addBox(0.016, 0.42, 0.022, metalMat, wr, -0.32, 1.15, 0.08);
    g.add(wr);

    // Sheer pleated curtains flanking West corner window (-8.42, 6.32 & 7.98)
    if (shared?.buildCurtain) {
      shared.buildCurtain(-8.42, 6.32, 0.85, Math.PI / 2);
      shared.buildCurtain(-8.42, 7.98, 0.72, Math.PI / 2);
    }

    // Vivid red poppy painting next to ensuite door at (-4.09, 1.58, 5.15)
    const masterArtTex = style.id === 'minimalist' ? (TEX.art_poppy || TEX.art_minimal) : (TEX[style.artType] || TEX.art_minimal);
    if (shared?.buildFramedArt) {
      shared.buildFramedArt(-4.09, 1.58, 5.15, 0.62, 0.84, -Math.PI / 2, masterArtTex, style.metal || '#1e1f22');
    }

    // Corner botanical plant at (-8.15, 5.25)
    if (shared?.buildPlant) {
      shared.buildPlant(-8.15, 5.25, style, 1.05);
    }

    ctx.aptGroup.add(g);
    return g;
  }

  // ===========================================================================
  // 2. buildMasterEnsuite(style) — Bounds X:[-4.0, -1.8], Z:[4.8, 7.6]
  // ===========================================================================
  function buildMasterEnsuite(style) {
    const g = new THREE.Group();
    const fixMat = getFixtureMat(style);
    const chrome = getChromeMat();
    const glass = getGlassMat();
    const porcelain = mat('#f8f8f6', 0.14, 0.06);
    const marble = mat('#f2f0ec', 0.18, 0.05, { map: TEX.marble || TEX.tile_light });
    const vanityMat = mat(style.vanity || style.wood || '#c89b6b', 0.52, 0.04);
    const tileMat = mat(style.bathTile || '#ebeae5', 0.32, 0.04);

    // Floating vanity at South wall (-2.9, 5.15)
    const van = new THREE.Group();
    van.position.set(-2.9, 0, 5.15);
    addAOPlane(1.18, 0.56, van, 0, 0);
    // Main floating cabinet
    addRBox(1.12, 0.48, 0.48, 0.015, vanityMat, van, 0, 0.58, 0);
    // Two drawers with reveal seam & handles
    addRBox(1.06, 0.21, 0.022, 0.006, vanityMat, van, 0, 0.70, 0.245);
    addRBox(1.06, 0.21, 0.022, 0.006, vanityMat, van, 0, 0.46, 0.245);
    addBox(0.24, 0.014, 0.025, fixMat, van, 0, 0.70, 0.265);
    addBox(0.24, 0.014, 0.025, fixMat, van, 0, 0.46, 0.265);
    // Marble countertop
    addRBox(1.16, 0.04, 0.52, 0.01, marble, van, 0, 0.84, 0);
    // Recessed oval ceramic basin
    const basinPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.14, 0.01),
      new THREE.Vector2(0.20, 0.08),
      new THREE.Vector2(0.22, 0.12),
      new THREE.Vector2(0.20, 0.12),
      new THREE.Vector2(0.17, 0.06),
      new THREE.Vector2(0.0, 0.02),
    ];
    const basin = addMesh(new THREE.LatheGeometry(basinPts, 28), porcelain, van, 0, 0.85, 0.02);
    basin.scale.set(1.25, 1, 0.85);
    // Drain ring
    addCyl(0.022, 0.022, 0.006, 16, fixMat, van, 0, 0.875, 0.02);
    // Arched TubeGeometry faucet
    addCyl(0.022, 0.026, 0.025, 16, fixMat, van, 0, 0.87, -0.17);
    addTube(
      [[0, 0.87, -0.17], [0, 1.03, -0.16], [0, 1.08, -0.09], [0, 1.03, -0.02]],
      0.011,
      fixMat,
      van,
      18,
      10
    );
    // Lever handle
    addCyl(0.008, 0.008, 0.07, 10, fixMat, van, 0.04, 0.92, -0.17, 0, 0, -Math.PI / 2.4);
    // Soap dispenser
    addCyl(0.032, 0.036, 0.12, 16, mat('#d5cec2', 0.35, 0.05), van, 0.36, 0.92, -0.10);
    addCyl(0.008, 0.008, 0.04, 10, fixMat, van, 0.36, 1.00, -0.10);
    addBox(0.014, 0.01, 0.045, fixMat, van, 0.36, 1.02, -0.08);
    g.add(van);

    // Backlit LED frameless mirror at (-2.9, 1.48, 4.89)
    const ledGlow = new THREE.MeshStandardMaterial({
      color: '#fff6e4',
      emissive: new THREE.Color(style.lightColor || '#fff2d8'),
      emissiveIntensity: 1.6,
      roughness: 0.3,
    });
    addBox(1.06, 0.84, 0.016, ledGlow, g, -2.9, 1.48, 4.875, 0, 0, 0, false);
    addRBox(1.00, 0.78, 0.014, 0.006, getMirrorMat(), g, -2.9, 1.48, 4.895);

    // Frameless glass corner walk-in rain shower at (-2.35, 7.05)
    const sh = new THREE.Group();
    sh.position.set(-2.35, 0, 7.05);
    // Tiled curb & shower tray floor
    addBox(1.05, 0.07, 1.05, tileMat, sh, 0, 0.035, 0);
    addBox(1.05, 0.09, 0.06, tileMat, sh, 0, 0.045, -0.51);
    addBox(0.06, 0.09, 1.05, tileMat, sh, -0.51, 0.045, 0);
    // Drain grate
    addBox(0.14, 0.006, 0.14, chrome, sh, 0.05, 0.072, 0.05);
    // Frameless glass panels (West fixed panel + South hinged door)
    addBox(0.014, 2.08, 1.02, glass, sh, -0.51, 1.12, 0, 0, 0, 0, false);
    addBox(0.98, 2.08, 0.014, glass, sh, 0, 1.12, -0.51, 0, 0, 0, false);
    // Chrome hinges & door pull handle
    [0.45, 1.75].forEach((hy) => {
      addBox(0.04, 0.06, 0.035, chrome, sh, -0.49, hy, -0.51);
      addBox(0.035, 0.06, 0.04, chrome, sh, 0.48, hy, -0.51);
    });
    addCyl(0.01, 0.01, 0.28, 12, chrome, sh, -0.30, 1.12, -0.545);
    addCyl(0.01, 0.01, 0.28, 12, chrome, sh, -0.30, 1.12, -0.475);
    // Chrome rain shower arm + large rainfall head + handheld wand on East wall
    addCyl(0.014, 0.014, 1.25, 12, fixMat, sh, 0.47, 1.55, 0.15);
    addTube([[0.47, 2.16, 0.15], [0.22, 2.24, 0.15], [0.12, 2.18, 0.15]], 0.012, fixMat, sh, 16, 10);
    addCyl(0.15, 0.14, 0.022, 24, fixMat, sh, 0.12, 2.16, 0.15);
    // Handheld wand + flexible hose
    addCyl(0.018, 0.014, 0.18, 12, fixMat, sh, 0.44, 1.32, 0.02, 0.2, 0, 0.25);
    addTube([[0.46, 1.05, 0.15], [0.43, 0.82, 0.08], [0.44, 1.24, 0.02]], 0.007, chrome, sh, 16, 8);
    // Tiled shower niche on North wall with shampoo bottles
    addBox(0.46, 0.34, 0.08, mat(style.accentWall || '#d8d2c6', 0.45, 0.03), sh, 0.05, 1.32, 0.49);
    addCyl(0.028, 0.030, 0.17, 14, mat('#4f6d63', 0.35, 0.05), sh, -0.06, 1.24, 0.46);
    addCyl(0.026, 0.028, 0.14, 14, mat('#d8c3a5', 0.35, 0.05), sh, 0.04, 1.225, 0.46);
    addCyl(0.024, 0.024, 0.19, 14, mat('#343940', 0.3, 0.08), sh, 0.14, 1.25, 0.46);
    g.add(sh);

    // Wall-hung porcelain toilet at (-3.52, 7.22)
    const wc = new THREE.Group();
    wc.position.set(-3.52, 0, 7.22);
    addAOPlane(0.48, 0.62, wc, 0, -0.04);
    // LatheGeometry sculpted bowl
    const bowlPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.11, 0.03),
      new THREE.Vector2(0.16, 0.14),
      new THREE.Vector2(0.185, 0.28),
      new THREE.Vector2(0.19, 0.31),
      new THREE.Vector2(0.15, 0.31),
      new THREE.Vector2(0.12, 0.18),
      new THREE.Vector2(0.0, 0.12),
    ];
    const bowl = addMesh(new THREE.LatheGeometry(bowlPts, 24), porcelain, wc, 0, 0.12, -0.02);
    bowl.scale.set(0.95, 1, 1.28);
    // Back shroud connecting to North wall
    addRBox(0.35, 0.30, 0.22, 0.03, porcelain, wc, 0, 0.27, 0.18);
    // Rounded seat & lid
    const seat = addMesh(new THREE.TorusGeometry(0.155, 0.022, 12, 24), porcelain, wc, 0, 0.435, -0.03, Math.PI / 2, 0, 0);
    seat.scale.set(0.95, 1.22, 1);
    addRBox(0.33, 0.024, 0.38, 0.012, porcelain, wc, 0, 0.64, 0.15, -1.42, 0, 0);
    // Chrome wall flush plate
    addRBox(0.22, 0.14, 0.012, 0.004, chrome, wc, 0, 1.05, 0.33);
    addRBox(0.07, 0.08, 0.016, 0.003, mat('#cfd4da', 0.2, 0.9), wc, -0.045, 1.05, 0.325);
    addRBox(0.045, 0.08, 0.016, 0.003, mat('#cfd4da', 0.2, 0.9), wc, 0.045, 1.05, 0.325);
    // Toilet paper holder with roll on West wall
    addBox(0.08, 0.02, 0.02, chrome, wc, -0.40, 0.68, -0.10);
    addCyl(0.055, 0.055, 0.11, 18, mat('#fafaf7', 0.92, 0.0), wc, -0.35, 0.68, -0.10, 0, 0, Math.PI / 2);
    g.add(wc);

    ctx.aptGroup.add(g);
    return g;
  }

  // ===========================================================================
  // 3. buildKidsBedroom(style) — Bounds X:[-8.6, -5.2], Z:[1.45, 4.8]
  // ===========================================================================
  function buildKidsBedroom(style) {
    const g = new THREE.Group();
    const woodMat = getWoodMat(style);
    const woodDark = getWoodMat(style, true);
    const sheetMat = mat('#faf9f5', 0.88, 0.02);
    const dotsTex = TEX.kids_wall_dots || TEX.plaster_smooth;
    const rugTex = TEX[style.rugType] || TEX.rug_minimal;

    // Lower half-height painted accent wall panels with TEX.kids_wall_dots on South & North walls
    const dotsMat = mat('#ffffff', 0.85, 0.02, { map: dotsTex });
    addBox(3.32, 1.28, 0.015, dotsMat, g, -6.9, 0.64, 1.48, 0, 0, 0, false);
    addBox(3.32, 1.28, 0.015, dotsMat, g, -6.9, 0.64, 4.77, 0, 0, 0, false);
    // Wooden chair-rail trim along top of dot panels
    addBox(3.32, 0.04, 0.028, woodMat, g, -6.9, 1.28, 1.485);
    addBox(3.32, 0.04, 0.028, woodMat, g, -6.9, 1.28, 4.765);

    // Center rug at (-6.85, 3.12)
    addBox(2.15, 0.014, 1.45, mat('#ffffff', 0.95, 0.0, { map: rugTex }), g, -6.85, 0.007, 3.12, 0, 0, 0, false);

    // Two detailed paneled twin beds at (-7.25, 2.02) and (-7.25, 4.22)
    const twinConfigs = [
      { z: 2.02, throwCol: style.accent || '#6e8ea0', pillowCol: '#f2c97d' },
      { z: 4.22, throwCol: style.cushion || '#d48b7a', pillowCol: '#9dc0b6' },
    ];
    twinConfigs.forEach(({ z, throwCol, pillowCol }) => {
      const tb = new THREE.Group();
      tb.position.set(-7.25, 0, z);
      addAOPlane(2.12, 1.06, tb, 0, 0);

      // Bed rails & corner posts
      addRBox(2.02, 0.16, 0.98, 0.015, woodMat, tb, 0, 0.24, 0);
      // Headboard on West side (-X) with vertical paneling
      addRBox(0.06, 0.96, 1.02, 0.018, woodMat, tb, -1.00, 0.48, 0);
      for (let p = -2; p <= 2; p++) {
        addRBox(0.02, 0.52, 0.15, 0.006, woodDark, tb, -0.965, 0.62, p * 0.18);
      }
      // Footboard on East side (+X)
      addRBox(0.06, 0.62, 1.02, 0.018, woodMat, tb, 1.00, 0.31, 0);

      // Thick mattress + sheet
      addRBox(1.92, 0.20, 0.92, 0.035, sheetMat, tb, 0, 0.41, 0);
      // Duvet + folded throw
      const tMat = mat(throwCol, 0.9, 0.02);
      addRBox(1.38, 0.07, 0.94, 0.03, tMat, tb, 0.25, 0.53, 0);
      addRBox(0.45, 0.04, 0.96, 0.02, mat('#f7f4ec', 0.88, 0.01), tb, 0.72, 0.56, 0);
      // Pillows
      addRBox(0.32, 0.14, 0.56, 0.05, sheetMat, tb, -0.74, 0.57, 0, 0, 0, -0.22);
      addRBox(0.22, 0.12, 0.34, 0.045, mat(pillowCol, 0.88, 0.02), tb, -0.52, 0.56, 0, 0, 0, -0.18);
      g.add(tb);
    });

    // Framed art on South wall (-6.9, 1.58, 1.55)
    if (shared?.buildFramedArt) {
      shared.buildFramedArt(-6.9, 1.58, 1.55, 0.72, 0.54, 0, TEX[style.artType] || TEX.art_minimal, style.woodDark || '#6e5034');
    }

    // 3D glowing balloon wall sconces at (-6.10, 1.68, 1.62) & (-6.10, 1.68, 4.62)
    const balloonSpecs = [
      { z: 1.62, col: '#f7c6b8', dir: 1 },
      { z: 4.62, col: '#b8d8e8', dir: -1 },
    ];
    balloonSpecs.forEach(({ z, col, dir }) => {
      const bGroup = new THREE.Group();
      bGroup.position.set(-6.10, 1.68, z);
      const bMat = mat(col, 0.32, 0.05, {
        emissive: new THREE.Color(col),
        emissiveIntensity: 0.55,
      });
      // Balloon body (slightly elongated sphere)
      const balloon = addMesh(new THREE.SphereGeometry(0.14, 22, 18), bMat, bGroup, 0, 0.04, 0);
      balloon.scale.set(0.92, 1.18, 0.65);
      // Balloon knot
      addCyl(0.012, 0.024, 0.03, 12, bMat, bGroup, 0, -0.13, 0);
      // Delicate hanging string (TubeGeometry)
      addTube(
        [
          [0, -0.14, 0],
          [0.02, -0.26, dir * 0.01],
          [-0.025, -0.40, dir * 0.015],
          [0.015, -0.54, dir * 0.01],
        ],
        0.004,
        mat('#dfd9ce', 0.8, 0.0),
        bGroup,
        18,
        6
      );
      g.add(bGroup);
    });

    ctx.aptGroup.add(g);
    return g;
  }

  // ===========================================================================
  // 4. buildHomeOffice(style) — Bounds X:[-4.0, 0.0], Z:[1.45, 4.8]
  // ===========================================================================
  function buildHomeOffice(style) {
    const g = new THREE.Group();
    const H = ctx.H || 2.85;
    const woodMat = getWoodMat(style);
    const woodDark = getWoodMat(style, true);
    const metalMat = getMetalMat(style);
    const rugTex = TEX[style.rugType] || TEX.rug_minimal;

    // Feature East wall (acoustic oak slats for japandi, accent wall for others)
    if (style.id === 'japandi') {
      addBox(0.02, H, 3.25, mat('#24201c', 0.9, 0.0), g, -0.02, H / 2, 3.12, 0, 0, 0, false);
      for (let z = 1.56; z <= 4.70; z += 0.075) {
        addBox(0.028, H - 0.04, 0.036, woodMat, g, -0.038, H / 2, z);
      }
    } else {
      addBox(0.018, H, 3.26, mat(style.accentWall || '#ece8df', 0.86, 0.02), g, -0.02, H / 2, 3.12, 0, 0, 0, false);
    }

    // Plush office rug at (-1.95, 3.15)
    addBox(2.45, 0.014, 2.05, mat('#ffffff', 0.95, 0.0, { map: rugTex }), g, -1.95, 0.007, 3.15, 0, 0, 0, false);

    // Sculpted executive desk at (-1.65, 3.65)
    const desk = new THREE.Group();
    desk.position.set(-1.65, 0, 3.65);
    addAOPlane(1.72, 0.88, desk, 0, 0);
    // Beveled wood desktop
    addRBox(1.58, 0.048, 0.76, 0.012, woodMat, desk, 0, 0.74, 0);
    // Metallic sled legs
    [-0.68, 0.68].forEach((lx) => {
      addBox(0.035, 0.72, 0.035, metalMat, desk, lx, 0.36, -0.30);
      addBox(0.035, 0.72, 0.035, metalMat, desk, lx, 0.36, 0.30);
      addBox(0.035, 0.03, 0.64, metalMat, desk, lx, 0.02, 0);
      addBox(0.035, 0.03, 0.64, metalMat, desk, lx, 0.70, 0);
    });
    // Modesty/cable bar
    addBox(1.36, 0.04, 0.025, metalMat, desk, 0, 0.68, 0.24);

    // Leather desk mat
    addRBox(0.76, 0.006, 0.38, 0.003, mat('#2c2825', 0.68, 0.06), desk, 0, 0.768, -0.10);
    // Mechanical keyboard & mouse
    addRBox(0.36, 0.018, 0.13, 0.004, mat('#1f2124', 0.45, 0.25), desk, -0.06, 0.78, -0.10, 0.06, 0, 0);
    addRBox(0.33, 0.008, 0.10, 0.002, mat('#d8d5ce', 0.6, 0.05), desk, -0.06, 0.79, -0.10, 0.06, 0, 0);
    addRBox(0.06, 0.024, 0.10, 0.012, mat('#25272b', 0.38, 0.2), desk, 0.22, 0.782, -0.11);

    // Curved ultrawide monitor (curved CylinderGeometry arc segment!) showing TEX.monitor_ui with glow
    addBox(0.24, 0.012, 0.18, metalMat, desk, 0, 0.77, 0.18);
    addCyl(0.022, 0.026, 0.26, 12, metalMat, desk, 0, 0.90, 0.20);
    const monRadius = 1.35;
    const monArc = 0.62;
    const screenGeo = new THREE.CylinderGeometry(monRadius, monRadius, 0.35, 28, 1, true, Math.PI - monArc / 2, monArc);
    const screenMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: TEX.monitor_ui || null,
      emissive: new THREE.Color('#6fa6d8'),
      emissiveMap: TEX.monitor_ui || null,
      emissiveIntensity: 0.75,
      roughness: 0.18,
      metalness: 0.1,
      side: THREE.BackSide,
    });
    const screen = addMesh(screenGeo, screenMat, desk, 0, 1.08, 0.14 - monRadius, 0, 0, 0, false, false);
    screen.scale.x = -1;
    // Monitor back bezel shell
    const backGeo = new THREE.CylinderGeometry(monRadius + 0.014, monRadius + 0.014, 0.37, 28, 1, true, Math.PI - monArc / 2 - 0.01, monArc + 0.02);
    addMesh(backGeo, mat('#1c1e22', 0.42, 0.4, { side: THREE.FrontSide }), desk, 0, 1.08, 0.14 - monRadius);

    // Articulated TubeGeometry architect desk lamp with warm glowing shade
    addCyl(0.075, 0.082, 0.02, 18, metalMat, desk, -0.58, 0.775, 0.16);
    addTube(
      [[-0.58, 0.785, 0.16], [-0.66, 1.02, 0.22], [-0.54, 1.24, 0.10], [-0.46, 1.20, 0.05]],
      0.008,
      metalMat,
      desk,
      18,
      8
    );
    addCyl(0.032, 0.085, 0.12, 18, metalMat, desk, -0.45, 1.15, 0.04, 0.3, 0, -0.35);
    addMesh(
      new THREE.SphereGeometry(0.028, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#fff6de', emissive: '#ffda92', emissiveIntensity: 2.0 }),
      desk,
      -0.44,
      1.12,
      0.03,
      0,
      0,
      0,
      false,
      false
    );
    g.add(desk);

    // Ergonomic task chair at (-1.65, 2.90) facing North toward desk
    const chair = new THREE.Group();
    chair.position.set(-1.65, 0, 2.90);
    addAOPlane(0.68, 0.68, chair, 0, 0);
    // 5-star caster base
    addCyl(0.026, 0.026, 0.34, 14, metalMat, chair, 0, 0.25, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const dx = Math.cos(a) * 0.28;
      const dz = Math.sin(a) * 0.28;
      addTube([[0, 0.10, 0], [dx, 0.06, dz]], 0.015, metalMat, chair, 6, 8);
      addCyl(0.024, 0.024, 0.022, 12, mat('#18191b', 0.6, 0.2), chair, dx, 0.026, dz, 0, 0, Math.PI / 2);
    }
    // Contoured seat & mesh/leather back
    const chairFabric = mat(style.id === 'industrial' ? '#8c4e2b' : '#2d3138', 0.72, 0.06);
    addRBox(0.50, 0.075, 0.48, 0.028, chairFabric, chair, 0, 0.45, 0);
    addRBox(0.46, 0.56, 0.055, 0.024, chairFabric, chair, 0, 0.78, -0.22, -0.10, 0, 0);
    // Armrests
    [-0.27, 0.27].forEach((ax) => {
      addTube([[ax * 0.85, 0.44, -0.02], [ax, 0.52, -0.02], [ax, 0.64, -0.02]], 0.014, metalMat, chair, 8, 8);
      addRBox(0.065, 0.026, 0.26, 0.01, mat('#202226', 0.55, 0.1), chair, ax, 0.65, 0.0);
    });
    g.add(chair);

    // Floor-to-ceiling built-in bookcase on East wall (-0.34, 3.15) with 5 shelves & 36+ books
    const bc = new THREE.Group();
    bc.position.set(-0.34, 0, 3.15);
    const bcW = 0.36;
    const bcD = 1.92;
    addBox(0.025, H - 0.04, bcD, woodDark, bc, 0.17, (H - 0.04) / 2, 0); // back
    addBox(bcW, H - 0.04, 0.032, woodMat, bc, 0, (H - 0.04) / 2, -bcD / 2);
    addBox(bcW, H - 0.04, 0.032, woodMat, bc, 0, (H - 0.04) / 2, bcD / 2);
    addBox(bcW, H - 0.04, 0.028, woodMat, bc, 0, (H - 0.04) / 2, 0); // center divider

    const shelfYs = [0.42, 0.86, 1.30, 1.74, 2.18, 2.62];
    const bookColors = ['#2c3e50', '#c0533b', '#4d6b5e', '#d4a34a', '#e8e2d5', '#5d536b', '#8f5d42', '#3a5a78', '#b87a56'];
    let seed = 17;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    shelfYs.forEach((sy, sIdx) => {
      addBox(bcW, 0.028, bcD, woodMat, bc, 0, sy, 0);
      if (sIdx < 5) {
        // Populate left and right bays with 8+ books per shelf = 40+ books total
        [-0.86, 0.08].forEach((bayStart) => {
          let zCursor = bayStart;
          const bayEnd = bayStart + 0.78;
          while (zCursor < bayEnd - 0.06) {
            const bThick = 0.022 + rand() * 0.022;
            const bHeight = 0.20 + rand() * 0.12;
            const bDepth = 0.18 + rand() * 0.06;
            const tilt = rand() > 0.82 ? (rand() - 0.5) * 0.22 : 0;
            const col = bookColors[Math.floor(rand() * bookColors.length)];
            addBox(bDepth, bHeight, bThick, mat(col, 0.78, 0.04), bc, 0.02, sy + 0.014 + bHeight / 2, zCursor + bThick / 2, tilt, 0, 0);
            zCursor += bThick + 0.008 + (rand() > 0.75 ? 0.08 : 0);
          }
        });
        // Small ceramic sculpture on alternating shelves
        if (sIdx === 1 || sIdx === 3) {
          addMesh(
            new THREE.TorusGeometry(0.065, 0.022, 12, 22),
            mat('#e4ddd0', 0.42, 0.04),
            bc,
            -0.02,
            sy + 0.10,
            sIdx === 1 ? -0.14 : 0.76,
            0,
            Math.PI / 2.4,
            0
          );
        }
      }
    });
    g.add(bc);

    // Reading sling rocker in South-West corner (-2.95, 2.02)
    if (shared?.buildSlingRocker) {
      shared.buildSlingRocker(-2.95, 2.02, 0.65, style.sofa || '#8a5230', style.metal || '#202226');
    }
    // Corner plant (-0.55, 4.35)
    if (shared?.buildPlant) {
      shared.buildPlant(-0.55, 4.35, style, 0.92);
    }
    // Framed art (-2.0, 1.62, 1.55)
    if (shared?.buildFramedArt) {
      shared.buildFramedArt(-2.0, 1.62, 1.55, 0.84, 0.62, 0, TEX[style.artType] || TEX.art_minimal, style.metal || '#1e1f22');
    }

    ctx.aptGroup.add(g);
    return g;
  }

  // ===========================================================================
  // 5. buildPlayroom(style) — Bounds X:[-8.6, -5.2], Z:[-1.8, 1.45]
  // ===========================================================================
  function buildPlayroom(style) {
    const g = new THREE.Group();
    const H = ctx.H || 2.85;
    const woodMat = getWoodMat(style);
    const whiteMat = mat('#f7f6f2', 0.35, 0.04);
    const metalMat = getMetalMat(style);
    const rugTex = TEX[style.rugType] || TEX.rug_minimal;

    // Round plush rug at (-6.9, -0.15)
    addCyl(1.08, 1.08, 0.014, 36, mat('#ffffff', 0.95, 0.0, { map: rugTex }), g, -6.9, 0.007, -0.15);

    // Floor-to-ceiling white sliding wardrobe on South wall (-6.9, -1.46) with vertical door seam
    const wr = new THREE.Group();
    wr.position.set(-6.9, 0, -1.46);
    addBox(1.85, H - 0.02, 0.58, whiteMat, wr, 0, (H - 0.02) / 2, 0);
    addBox(0.012, H - 0.06, 0.02, getSteelMat(), wr, 0, H / 2, 0.295);
    addBox(0.02, 0.38, 0.018, metalMat, wr, -0.08, 1.12, 0.30);
    addBox(0.02, 0.38, 0.018, metalMat, wr, 0.08, 1.12, 0.30);
    g.add(wr);

    // Kids' craft/study desk under West window (-8.12, -0.15)
    const kDesk = new THREE.Group();
    kDesk.position.set(-8.12, 0, -0.15);
    addAOPlane(0.74, 1.24, kDesk, 0, 0);
    addRBox(0.62, 0.036, 1.16, 0.01, woodMat, kDesk, 0, 0.64, 0);
    // Drawer pedestal on South side
    addRBox(0.56, 0.58, 0.38, 0.012, whiteMat, kDesk, 0, 0.32, -0.36);
    [0.48, 0.28].forEach((dy) => {
      addRBox(0.02, 0.16, 0.34, 0.005, whiteMat, kDesk, 0.285, dy, -0.36);
      addCyl(0.012, 0.012, 0.02, 12, woodMat, kDesk, 0.30, dy, -0.36, 0, 0, Math.PI / 2);
    });
    // Tapered legs on North side
    addCyl(0.018, 0.012, 0.62, 10, woodMat, kDesk, -0.24, 0.31, 0.50);
    addCyl(0.018, 0.012, 0.62, 10, woodMat, kDesk, 0.24, 0.31, 0.50);
    // Pencil organizer cup with colorful pencils
    addCyl(0.036, 0.032, 0.095, 16, mat('#e5a95c', 0.6, 0.04), kDesk, -0.16, 0.705, 0.34);
    ['#d9534f', '#5cb85c', '#428bca', '#f0ad4e'].forEach((col, i) => {
      addCyl(0.004, 0.004, 0.14, 6, mat(col, 0.7, 0.0), kDesk, -0.16 + (i - 1.5) * 0.012, 0.74, 0.34 + (i % 2) * 0.01, 0.1, 0, (i - 1.5) * 0.08);
    });
    // Drawing pad
    addBox(0.28, 0.006, 0.36, mat('#ffffff', 0.9, 0.0), kDesk, 0.05, 0.662, 0.06);
    g.add(kDesk);

    // Desk chair at (-7.42, -0.15) facing West
    if (shared?.buildChair) {
      shared.buildChair(-7.42, -0.15, -Math.PI / 2, style.cushion || '#6f9a94', style.wood || '#c89b6b', 0.1);
    }

    // Wooden Montessori toy shelf on North wall (-7.2, 1.15) with woven cubby bins
    const shelf = new THREE.Group();
    shelf.position.set(-7.2, 0, 1.15);
    addAOPlane(1.48, 0.42, shelf, 0, 0);
    addRBox(1.42, 0.03, 0.36, 0.008, woodMat, shelf, 0, 0.06, 0);
    addRBox(1.42, 0.03, 0.36, 0.008, woodMat, shelf, 0, 0.42, 0);
    addRBox(1.42, 0.03, 0.36, 0.008, woodMat, shelf, 0, 0.78, 0);
    [-0.69, -0.23, 0.23, 0.69].forEach((sx) => addBox(0.028, 0.75, 0.36, woodMat, shelf, sx, 0.42, 0));
    // Woven cubby bins on bottom row
    const binMat = mat('#cbb694', 0.92, 0.0);
    [-0.46, 0, 0.46].forEach((bx) => {
      addRBox(0.36, 0.28, 0.30, 0.02, binMat, shelf, bx, 0.22, 0);
    });
    // Colorful wooden blocks on middle shelf
    ['#d96b52', '#5b8ea8', '#e6b85c', '#6ea67f'].forEach((c, i) => {
      addRBox(0.07, 0.07, 0.07, 0.008, mat(c, 0.65, 0.02), shelf, -0.54 + i * 0.085, 0.47, 0);
    });
    g.add(shelf);

    // Cute wooden mini play kitchen next to shelf at (-5.92, 1.12)
    const pk = new THREE.Group();
    pk.position.set(-5.92, 0, 1.12);
    addRBox(0.68, 0.52, 0.34, 0.012, whiteMat, pk, 0, 0.26, 0);
    addRBox(0.70, 0.026, 0.36, 0.008, woodMat, pk, 0, 0.53, 0);
    addBox(0.68, 0.44, 0.03, whiteMat, pk, 0, 0.74, 0.16);
    // Tiny stovetop burners, sink & knobs
    addCyl(0.055, 0.055, 0.008, 16, mat('#242629', 0.4, 0.5), pk, -0.18, 0.548, 0.02);
    addCyl(0.055, 0.055, 0.008, 16, mat('#242629', 0.4, 0.5), pk, -0.04, 0.548, 0.02);
    addBox(0.20, 0.01, 0.18, getSteelMat(), pk, 0.18, 0.545, 0.02);
    [-0.22, -0.14, -0.06].forEach((kx) => addCyl(0.015, 0.015, 0.02, 12, woodMat, pk, kx, 0.46, -0.175, Math.PI / 2, 0, 0));
    // Oven window
    addRBox(0.24, 0.22, 0.015, 0.008, mat('#2d333b', 0.2, 0.4), pk, -0.14, 0.24, -0.17);
    g.add(pk);

    // Wooden dollhouse with pitched roof on top of Montessori shelf (-7.2, 0.795, 1.15)
    const dh = new THREE.Group();
    dh.position.set(-7.55, 0.795, 1.14);
    addBox(0.46, 0.38, 0.24, mat('#f2e6d8', 0.75, 0.02), dh, 0, 0.19, 0);
    addBox(0.46, 0.02, 0.24, woodMat, dh, 0, 0.19, 0); // floor divider
    // Pitched roof
    addBox(0.32, 0.022, 0.28, mat('#d47c6a', 0.7, 0.02), dh, -0.12, 0.46, 0, 0, 0, 0.62);
    addBox(0.32, 0.022, 0.28, mat('#d47c6a', 0.7, 0.02), dh, 0.12, 0.46, 0, 0, 0, -0.62);
    g.add(dh);

    // Mini basketball hoop at (-5.65, -1.25) with pole, backboard, orange TorusGeometry rim & white net
    const hoop = new THREE.Group();
    hoop.position.set(-5.65, 0, -1.25);
    addRBox(0.38, 0.08, 0.46, 0.02, mat('#25282e', 0.55, 0.15), hoop, 0, 0.04, 0);
    addCyl(0.022, 0.026, 1.62, 12, metalMat, hoop, 0, 0.85, -0.10);
    // Backboard
    addRBox(0.64, 0.44, 0.025, 0.01, mat('#fafaf8', 0.32, 0.05), hoop, 0, 1.68, -0.06);
    addBox(0.24, 0.18, 0.028, mat('#e65c2e', 0.5, 0.05), hoop, 0, 1.62, -0.058);
    // Orange TorusGeometry rim
    addMesh(new THREE.TorusGeometry(0.145, 0.012, 10, 24), mat('#e85a24', 0.35, 0.3), hoop, 0, 1.54, 0.10, Math.PI / 2, 0, 0);
    // White net (open tapered cylinder)
    addMesh(
      new THREE.CylinderGeometry(0.14, 0.085, 0.24, 14, 1, true),
      mat('#f5f5f2', 0.9, 0.0, { wireframe: true }),
      hoop,
      0,
      1.42,
      0.10,
      0,
      0,
      0,
      false,
      false
    );
    g.add(hoop);

    ctx.aptGroup.add(g);
    return g;
  }

  // ===========================================================================
  // 6. buildMainBathroomAndLaundry(style)
  //    Main Bath X:[-4.2, -1.6], Z:[-2.2, 0.2] + Laundry X:[-4.2, -1.6], Z:[-3.8, -2.2]
  // ===========================================================================
  function buildMainBathroomAndLaundry(style) {
    const g = new THREE.Group();
    const fixMat = getFixtureMat(style);
    const chrome = getChromeMat();
    const glass = getGlassMat();
    const porcelain = mat('#f8f8f6', 0.14, 0.06);
    const marble = mat('#f2f0ec', 0.18, 0.05, { map: TEX.marble || TEX.tile_light });
    const vanityMat = mat(style.vanity || style.wood || '#c89b6b', 0.52, 0.04);
    const tileMat = mat(style.bathTile || '#ebeae5', 0.32, 0.04);

    // Floating vanity on East wall (-1.95, -0.95) facing West
    const van = new THREE.Group();
    van.position.set(-1.95, 0, -0.95);
    addAOPlane(0.58, 1.38, van, 0, 0);
    addRBox(0.50, 0.48, 1.32, 0.015, vanityMat, van, 0, 0.58, 0);
    // Drawer reveals & handles
    [-0.32, 0.32].forEach((dz) => {
      addRBox(0.022, 0.21, 0.62, 0.006, vanityMat, van, -0.255, 0.70, dz);
      addRBox(0.022, 0.21, 0.62, 0.006, vanityMat, van, -0.255, 0.46, dz);
      addBox(0.024, 0.014, 0.18, fixMat, van, -0.275, 0.70, dz);
      addBox(0.024, 0.014, 0.18, fixMat, van, -0.275, 0.46, dz);
    });
    // Marble top
    addRBox(0.54, 0.04, 1.36, 0.01, marble, van, 0, 0.84, 0);
    // Recessed sink basin
    const basinPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.14, 0.01),
      new THREE.Vector2(0.20, 0.08),
      new THREE.Vector2(0.22, 0.11),
      new THREE.Vector2(0.20, 0.11),
      new THREE.Vector2(0.16, 0.05),
      new THREE.Vector2(0.0, 0.02),
    ];
    const basin = addMesh(new THREE.LatheGeometry(basinPts, 26), porcelain, van, -0.02, 0.85, 0);
    basin.scale.set(0.85, 1, 1.28);
    // Arched faucet
    addCyl(0.022, 0.026, 0.025, 14, fixMat, van, 0.18, 0.87, 0);
    addTube([[0.18, 0.87, 0], [0.17, 1.03, 0], [0.10, 1.08, 0], [0.02, 1.03, 0]], 0.011, fixMat, van, 18, 10);
    // 3 toothbrush holder cups
    ['#d8d2c6', '#6f9a94', '#c77a58'].forEach((col, i) => {
      const cz = 0.44 + i * 0.085;
      addCyl(0.028, 0.024, 0.095, 14, mat(col, 0.4, 0.05), van, 0.10, 0.905, cz);
      addCyl(0.004, 0.004, 0.13, 6, mat('#ffffff', 0.5, 0.0), van, 0.10, 0.94, cz, 0.12, 0, 0.08);
    });
    g.add(van);

    // Wide backlit mirror on East wall
    const ledGlow = new THREE.MeshStandardMaterial({
      color: '#fff6e4',
      emissive: new THREE.Color(style.lightColor || '#fff2d8'),
      emissiveIntensity: 1.5,
      roughness: 0.3,
    });
    addBox(0.016, 0.86, 1.28, ledGlow, g, -1.64, 1.50, -0.95, 0, 0, 0, false);
    addRBox(0.014, 0.80, 1.22, 0.006, getMirrorMat(), g, -1.66, 1.50, -0.95);

    // Chrome wall towel bar with draped folded towels on East wall next to vanity
    addCyl(0.01, 0.01, 0.56, 12, chrome, g, -1.68, 1.02, -0.05, Math.PI / 2, 0, 0);
    addBox(0.06, 0.025, 0.025, chrome, g, -1.65, 1.02, -0.32);
    addBox(0.06, 0.025, 0.025, chrome, g, -1.65, 1.02, 0.22);
    addRBox(0.055, 0.46, 0.22, 0.02, mat('#f4f2ec', 0.92, 0.0), g, -1.685, 0.82, -0.14);
    addRBox(0.055, 0.42, 0.20, 0.02, mat(style.bedThrow || '#9ea8a4', 0.92, 0.0), g, -1.685, 0.84, 0.10);

    // Built-in soaking bathtub on West wall (-3.78, -1.05)
    const tub = new THREE.Group();
    tub.position.set(-3.78, 0, -1.05);
    // Tiled tub surround
    addBox(0.78, 0.54, 1.72, tileMat, tub, 0, 0.27, 0);
    // Sculpted porcelain rim & curved inner tub recess
    addRBox(0.74, 0.05, 1.66, 0.02, porcelain, tub, 0, 0.55, 0);
    addRBox(0.56, 0.02, 1.44, 0.04, mat('#e4ecef', 0.15, 0.08), tub, 0, 0.566, 0);
    // Glass shower screen with chrome hinges
    addBox(0.014, 1.48, 0.78, glass, tub, 0.36, 1.29, -0.44, 0, 0, 0, false);
    [0.72, 1.82].forEach((hy) => addBox(0.036, 0.055, 0.036, chrome, tub, 0.36, hy, -0.82));
    // Chrome rain shower arm & handheld wand on South end of tub
    addCyl(0.014, 0.014, 1.18, 12, fixMat, tub, 0, 1.54, -0.82);
    addTube([[0, 2.12, -0.82], [0, 2.20, -0.58], [0, 2.14, -0.48]], 0.012, fixMat, tub, 16, 10);
    addCyl(0.13, 0.12, 0.02, 22, fixMat, tub, 0, 2.12, -0.48);
    addCyl(0.016, 0.013, 0.16, 12, fixMat, tub, 0.14, 1.32, -0.78, 0.25, 0, -0.2);
    g.add(tub);

    // --- Laundry Room (Z:[-3.8, -2.2]) ---
    // Stacked front-load white washer & dryer at (-3.75, -3.05) facing East
    const laund = new THREE.Group();
    laund.position.set(-3.75, 0, -3.05);
    addAOPlane(0.72, 0.72, laund, 0, 0);
    const appWhite = mat('#f5f6f8', 0.26, 0.12);
    const darkGlass = mat('#15181d', 0.08, 0.45);
    const ledBlue = new THREE.MeshStandardMaterial({ color: '#6ad1ff', emissive: '#38b6ff', emissiveIntensity: 1.8 });

    [0.44, 1.32].forEach((uy, idx) => {
      // Main appliance cabinet
      addRBox(0.64, 0.85, 0.64, 0.02, appWhite, laund, 0, uy, 0);
      // Recessed circular dark-glass porthole door + chrome bezel ring
      addCyl(0.21, 0.21, 0.03, 28, darkGlass, laund, 0.315, uy - 0.06, 0, 0, 0, Math.PI / 2);
      addMesh(new THREE.TorusGeometry(0.215, 0.022, 12, 28), chrome, laund, 0.328, uy - 0.06, 0, 0, Math.PI / 2, 0);
      // Control dial + illuminated LED status bar
      addCyl(0.028, 0.028, 0.024, 16, chrome, laund, 0.322, uy + 0.30, 0, 0, 0, Math.PI / 2);
      addBox(0.012, 0.032, 0.14, ledBlue, laund, 0.322, uy + 0.30, -0.18, 0, 0, 0, false);
      // Detergent drawer on bottom unit (washer)
      if (idx === 0) {
        addRBox(0.014, 0.08, 0.16, 0.005, appWhite, laund, 0.322, uy + 0.30, 0.18);
      }
    });
    // Colorful detergent bottles on top of dryer
    addRBox(0.11, 0.22, 0.14, 0.02, mat('#3b82c4', 0.35, 0.05), laund, 0.04, 1.86, -0.14);
    addCyl(0.022, 0.022, 0.04, 12, mat('#f4f4f2', 0.4, 0.0), laund, 0.04, 1.98, -0.14);
    addRBox(0.09, 0.19, 0.11, 0.02, mat('#e67e45', 0.35, 0.05), laund, -0.02, 1.845, 0.06);
    addCyl(0.036, 0.038, 0.17, 14, mat('#69b380', 0.38, 0.05), laund, 0.08, 1.835, 0.20);
    g.add(laund);

    // Tall paneled white linen cabinet at (-2.02, -3.05) facing West
    const lin = new THREE.Group();
    lin.position.set(-2.02, 0, -3.05);
    addAOPlane(0.56, 0.92, lin, 0, 0);
    const cabMat = mat('#f5f4f0', 0.32, 0.04);
    addRBox(0.48, 2.24, 0.86, 0.015, cabMat, lin, 0, 1.12, 0);
    // Double paneled doors with vertical seam & handles
    [-0.21, 0.21].forEach((dz) => {
      addRBox(0.022, 2.16, 0.40, 0.006, cabMat, lin, -0.245, 1.12, dz);
      addBox(0.02, 0.22, 0.016, fixMat, lin, -0.265, 1.12, dz > 0 ? 0.04 : -0.04);
    });
    g.add(lin);

    ctx.aptGroup.add(g);
    return g;
  }

  return {
    buildMasterSuite,
    buildMasterEnsuite,
    buildKidsBedroom,
    buildHomeOffice,
    buildPlayroom,
    buildMainBathroomAndLaundry,
  };
}
