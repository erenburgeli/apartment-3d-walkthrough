import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createKitchenModels(TEX, ctx, shared) {
  const { H, chromeMat, steelMat, aptGroup, ceilingGroup, addBox, addRBox, addCyl, addAO } = ctx;

  const mkMat = (color, roughness = 0.5, metalness = 0.05, map = null, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(map ? { map } : {}), ...extra });

  const addMesh = (geo, mat, x, y, z, parent, cast = true, recv = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  };

  const addRotCyl = (rt, rb, h, seg, mat, x, y, z, rx, ry, rz, parent, cast = false) => {
    const m = addMesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, parent, cast, false);
    m.rotation.set(rx, ry, rz);
    return m;
  };

  const addSeg = (p1, p2, r, mat, parent, cast = true) => {
    const d = new THREE.Vector3().subVectors(p2, p1);
    const len = d.length();
    if (len < 1e-4) return null;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
    m.position.copy(p1).add(p2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.castShadow = cast;
    parent.add(m);
    return m;
  };

  const addPolyline = (pts, r, mat, parent) => {
    for (let i = 0; i < pts.length - 1; i++) {
      addSeg(pts[i], pts[i + 1], r, mat, parent);
      if (i > 0) addMesh(new THREE.SphereGeometry(r * 1.15, 8, 8), mat, pts[i].x, pts[i].y, pts[i].z, parent, false, false);
    }
  };

  const addCurveTube = (pts, r, mat, parent, segs = 20, radSegs = 8) =>
    addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, r, radSegs, false), mat, 0, 0, 0, parent, true, false);

  function buildEiffelChair(parent, x, z, rotY, seatMat, legMat, wireMat) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    addMesh(new RoundedBoxGeometry(0.44, 0.036, 0.42, 3, 0.015), seatMat, 0, 0.45, 0.01, g);
    const shell = new RoundedBoxGeometry(0.42, 0.36, 0.03, 5, 0.012);
    const pos = shell.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + 1.5 * pos.getX(i) ** 2);
    shell.computeVertexNormals();
    addMesh(shell, seatMat, 0, 0.64, -0.19, g).rotation.x = -0.12;
    [[-0.17, 0.16, -0.21, 0.22], [0.17, 0.16, 0.21, 0.22], [-0.16, -0.15, -0.21, -0.21], [0.16, -0.15, 0.21, -0.21]]
      .forEach(([tx, tz, bx, bz]) => {
        addSeg(new THREE.Vector3(tx, 0.436, tz), new THREE.Vector3(bx, 0.01, bz), 0.013, legMat, g);
        addCyl(0.014, 0.017, 0.012, 10, wireMat, bx, 0.006, bz, g);
      });
    [
      [[-0.19, 0.18, 0.19], [0.19, 0.18, -0.18]], [[0.19, 0.18, 0.19], [-0.19, 0.18, -0.18]],
      [[-0.19, 0.18, 0.19], [0.19, 0.18, 0.19]], [[-0.19, 0.18, -0.18], [0.19, 0.18, -0.18]],
      [[-0.19, 0.18, 0.19], [-0.19, 0.18, -0.18]], [[0.19, 0.18, 0.19], [0.19, 0.18, -0.18]],
      [[-0.17, 0.43, 0.16], [0, 0.18, 0]], [[0.17, 0.43, 0.16], [0, 0.18, 0]],
      [[-0.16, 0.43, -0.15], [0, 0.18, 0]], [[0.16, 0.43, -0.15], [0, 0.18, 0]],
    ].forEach(([a, b]) => addSeg(new THREE.Vector3(...a), new THREE.Vector3(...b), 0.0045, wireMat, g, false));
    parent.add(g);
    addAO(0.59, 0.59, x, z, parent, 0.33);
    ctx.block(g);
    return g;
  }

  function buildDiningSet(style) {
    const g = new THREE.Group(), cg = new THREE.Group();
    const tx = 3.75, tz = -0.75, tw = 0.80, tl = 1.46, th = 0.75;
    const id = style?.id || 'minimalist';
    const lightCol = style?.lightColor || 0xffe2b0;

    const topMat = mkMat(0xf6f6f3, 0.26, 0.04);
    const blackMat = mkMat(0x1b1c20, 0.42, 0.55);
    const seatMat = mkMat(0x1d1e22, 0.38, 0.08);
    const oakWarmMat = mkMat(style?.woodLight || 0xc8a477, 0.58, 0.05, TEX.oak_warm);
    const legMat = id === 'japandi'
      ? mkMat(style?.woodLight || 0xd4b994, 0.52, 0.04, TEX.oak_light)
      : (id === 'midcentury' || id === 'industrial')
        ? mkMat(style?.woodDark || 0x5c3d28, 0.48, 0.06, TEX.walnut_dark)
        : blackMat;

    // White oval with a rolled perimeter, leaving an aisle into the gallery.
    const r = tw / 2, straightHalf = (tl - tw) / 2;
    const pill = new THREE.Shape();
    pill.absarc(0, straightHalf, r, 0, Math.PI, false);
    pill.absarc(0, -straightHalf, r, Math.PI, Math.PI * 2, false);
    const topGeo = new THREE.ExtrudeGeometry(pill, {
      depth: 0.032, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 3, curveSegments: 28,
    });
    topGeo.rotateX(Math.PI / 2);
    addMesh(topGeo, topMat, tx, th - 0.006, tz, g, true, true);
    ctx.addCollider(tx - r - 0.008, tx + r + 0.008, tz - tl / 2, tz + tl / 2);
    addBox(0.30, 0.028, 1.02, legMat, tx, th - 0.05, tz, g, true, false);

    // Splayed V-legs & cross stretchers
    [
      [[tx - 0.06, th - 0.05, tz - 0.42], [tx - 0.34, 0.01, tz - 0.58]],
      [[tx + 0.06, th - 0.05, tz - 0.42], [tx + 0.34, 0.01, tz - 0.58]],
      [[tx - 0.06, th - 0.05, tz + 0.42], [tx - 0.34, 0.01, tz + 0.58]],
      [[tx + 0.06, th - 0.05, tz + 0.42], [tx + 0.34, 0.01, tz + 0.58]],
    ].forEach(([a, b]) => {
      addSeg(new THREE.Vector3(...a), new THREE.Vector3(...b), 0.024, legMat, g);
      addCyl(0.026, 0.026, 0.012, 12, blackMat, b[0], 0.006, b[2], g, false, true);
    });
    addSeg(new THREE.Vector3(tx - 0.21, 0.34, tz - 0.50), new THREE.Vector3(tx + 0.21, 0.34, tz - 0.50), 0.014, legMat, g);
    addSeg(new THREE.Vector3(tx - 0.21, 0.34, tz + 0.50), new THREE.Vector3(tx + 0.21, 0.34, tz + 0.50), 0.014, legMat, g);
    addSeg(new THREE.Vector3(tx, 0.34, tz - 0.50), new THREE.Vector3(tx, 0.34, tz + 0.50), 0.016, legMat, g);
    addAO(1.18, 1.88, tx, tz, g, 0.30);

    // Keep the northeast corner open to the gallery.
    [
      [tx - 0.60, -0.93, Math.PI / 2 + 0.05], [tx - 0.60, -0.35, Math.PI / 2 - 0.04],
      [tx + 0.60, -1.16, -Math.PI / 2 - 0.05], [tx, 0.11, Math.PI + 0.06],
    ].forEach(([cx, cz, ry]) => buildEiffelChair(g, cx, cz, ry, seatMat, legMat, blackMat));

    // Wooden tray + yellow ceramic vase + green botanical plant centerpiece
    const trayY = th + 0.008;
    addMesh(new RoundedBoxGeometry(0.26, 0.016, 0.42, 3, 0.005), oakWarmMat, tx, trayY, tz, g, true, true);
    [[0.26, 0.012, 0, -0.204], [0.26, 0.012, 0, 0.204], [0.012, 0.40, -0.124, 0], [0.012, 0.40, 0.124, 0]]
      .forEach(([w, d, dx, dz]) => addBox(w, 0.018, d, oakWarmMat, tx + dx, trayY + 0.012, tz + dz, g, false, false));

    const vasePts = [[0, 0], [0.046, 0], [0.068, 0.05], [0.072, 0.11], [0.048, 0.165], [0.028, 0.205], [0.036, 0.228], [0.030, 0.228], [0.023, 0.20]]
      .map(([vx, vy]) => new THREE.Vector2(vx, vy));
    addMesh(new THREE.LatheGeometry(vasePts, 24), mkMat(0xe5b832, 0.22, 0.05), tx + 0.02, trayY + 0.008, tz - 0.05, g, true, true);

    const stemMat = mkMat(0x2f5a2c, 0.72, 0.02);
    const leafMat = mkMat(0x3f7a38, 0.62, 0.02, null, { side: THREE.DoubleSide });
    const leafGeo = new THREE.SphereGeometry(0.026, 8, 6);
    leafGeo.scale(1.6, 0.18, 0.75);
    const vx = tx + 0.02, vy = trayY + 0.22, vz = tz - 0.05;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.3, sp = 0.09 + (i % 2) * 0.045;
      const p1 = new THREE.Vector3(vx + Math.cos(ang) * sp * 0.55, vy + 0.09, vz + Math.sin(ang) * sp * 0.55);
      const p2 = new THREE.Vector3(vx + Math.cos(ang) * sp, vy + 0.16 + (i % 3) * 0.04, vz + Math.sin(ang) * sp);
      addCurveTube([new THREE.Vector3(vx, vy - 0.02, vz), p1, p2], 0.0028, stemMat, g, 10, 5);
      for (let k = 1; k <= 3; k++) {
        const pos = new THREE.Vector3().lerpVectors(p1, p2, k / 3.2);
        addMesh(leafGeo, leafMat, pos.x, pos.y, pos.z, g, false, false).rotation.set(0.35 * (k % 2 ? 1 : -1), ang + k * 0.7, 0.25);
      }
    }
    addCyl(0.032, 0.030, 0.065, 16, mkMat(0xebe6dd, 0.55, 0.04), tx - 0.04, trayY + 0.04, tz + 0.10, g, true, true);

    // Overhead dining chandelier / geometric spider conduit light
    const bulbMat = mkMat(lightCol, 0.15, 0.0, null, { emissive: lightCol, emissiveIntensity: 2.0 });
    if (id === 'midcentury') {
      const brassMat = mkMat(0xd4a94f, 0.24, 0.88);
      const milkMat = mkMat(0xfff6e5, 0.18, 0.02, null, { emissive: lightCol, emissiveIntensity: 1.35 });
      const cy = H - 0.55;
      addCyl(0.065, 0.065, 0.025, 20, brassMat, tx, H - 0.015, tz, cg, false, false);
      addCyl(0.010, 0.010, 0.54, 12, brassMat, tx, H - 0.28, tz, cg, false, false);
      addMesh(new THREE.SphereGeometry(0.056, 18, 16), brassMat, tx, cy, tz, cg, false, false);
      for (let i = 0; i < 8; i++) {
        const az = (i / 8) * Math.PI * 2, el = i % 2 === 0 ? 0.36 : -0.32, len = i % 2 === 0 ? 0.34 : 0.30;
        const tip = new THREE.Vector3(tx + Math.cos(az) * Math.cos(el) * len, cy + Math.sin(el) * len, tz + Math.sin(az) * Math.cos(el) * len);
        addSeg(new THREE.Vector3(tx, cy, tz), tip, 0.006, brassMat, cg, false);
        addMesh(new THREE.SphereGeometry(0.044, 14, 12), milkMat, tip.x, tip.y, tip.z, cg, false, false);
      }
    } else {
      const soffitY = H - 0.31, wx = 4.714, boxY = 1.48, boxZ = -1.45;
      addRotCyl(0.062, 0.062, 0.032, 20, blackMat, wx, boxY, boxZ, 0, 0, Math.PI / 2, cg);
      addRotCyl(0.052, 0.052, 0.035, 16, mkMat(0x282a30, 0.5, 0.4), wx - 0.001, boxY, boxZ, 0, 0, Math.PI / 2, cg);
      [
        { wz: boxZ - 0.12, px: tx + 0.22, pz: tz - 0.52, d: 0.44 }, { wz: boxZ - 0.07, px: tx - 0.22, pz: tz - 0.52, d: 0.40 },
        { wz: boxZ - 0.02, px: tx + 0.22, pz: tz, d: 0.44 }, { wz: boxZ + 0.03, px: tx - 0.22, pz: tz, d: 0.40 },
        { wz: boxZ + 0.08, px: tx - 0.22, pz: tz + 0.52, d: 0.40 }, { wz: boxZ + 0.13, px: tx + 0.22, pz: tz + 0.52, d: 0.44 },
      ].forEach(({ wz, px, pz, d }) => {
        const fanY = boxY + Math.abs(wz - boxZ) * 1.6 + 0.12;
        addPolyline([
          new THREE.Vector3(wx, boxY, boxZ), new THREE.Vector3(wx, fanY, wz),
          new THREE.Vector3(wx, soffitY, wz), new THREE.Vector3(px + 0.22, soffitY, wz), new THREE.Vector3(px, soffitY, pz),
        ], 0.007, blackMat, cg);
        addCyl(0.022, 0.022, 0.016, 12, blackMat, px, soffitY - 0.008, pz, cg, false, false);
        addCyl(0.0032, 0.0032, d, 8, blackMat, px, soffitY - d / 2, pz, cg, false, false);
        const py = soffitY - d - 0.075;
        addCyl(0.032, 0.032, 0.155, 16, blackMat, px, py, pz, cg, true, false);
        addCyl(0.012, 0.018, 0.029, 16, blackMat, px, py + 0.085, pz, cg, false, false);
        addCyl(0.033, 0.033, 0.008, 24, steelMat, px, py - 0.064, pz, cg, false, false);
        addCyl(0.025, 0.025, 0.012, 14, bulbMat, px, py - 0.074, pz, cg, false, false);
      });
    }

    aptGroup.add(g);
    ceilingGroup.add(cg);
    return g;
  }

  function buildKitchen(style) {
    const g = new THREE.Group(), cg = new THREE.Group();
    const id = style?.id || 'minimalist';
    const lightCol = style?.lightColor || 0xffe4b8;

    const cabMat = mkMat(style?.cabinet || 0xf3f2ee, 0.36, 0.04);
    const whiteCabMat = mkMat(0xf4f4f1, 0.34, 0.03);
    const quartzMat = mkMat(style?.counter || 0xf7f6f3, 0.18, 0.05, TEX.marble_veined);
    const toeMat = mkMat(0x1b1c20, 0.65, 0.12);
    const seamMat = mkMat(0x2a2c32, 0.6, 0.1);
    const blackMat = mkMat(0x18191d, 0.38, 0.6);
    const oakWarmMat = mkMat(style?.woodLight || 0xc59a6b, 0.56, 0.04, TEX.oak_warm);
    const ovenGlassMat = mkMat(0x101114, 0.10, 0.35);
    const ledMat = mkMat(lightCol, 0.15, 0.0, null, { emissive: lightCol, emissiveIntensity: 2.2 });

    // Longitudinal island with recessed knee space on both stool sides.
    const ix = 2.56, iz = -2.25, iw = 1.00, il = 2.00, ih = 0.90;
    const islandWoodMat = id === 'minimalist'
      ? mkMat(0xf4f2ef, 0.54, 0, TEX.weathered_wood_island, { bumpMap: TEX.wood_bump, bumpScale: 0.002 })
      : id === 'japandi' ? mkMat(style?.woodLight || 0xd6ba92, 0.56, 0.04, TEX.oak_light)
        : id === 'mediterranean' ? mkMat(style?.woodLight || 0xc99f70, 0.60, 0.04, TEX.oak_warm)
          : mkMat(style?.woodDark || 0x5c3e2b, 0.52, 0.06, TEX.walnut_dark);

    ctx.addCollider(ix - iw / 2, ix + iw / 2, iz - il / 2, iz + il / 2);
    addBox(0.52, 0.09, il - 0.16, toeMat, ix, 0.045, iz, g, false, true);
    addBox(0.62, 0.75, il - 0.10, islandWoodMat, ix, 0.465, iz, g);
    for (const s of [-1, 1]) {
      addRBox(iw, 0.847, 0.05, 0.005, 3, islandWoodMat, ix, 0.4235, iz + s * (il / 2 - 0.025), g);
    }
    if (id !== 'minimalist') {
      const slatZ = new THREE.BoxGeometry(0.018, 0.74, 0.016), slatX = new THREE.BoxGeometry(0.016, 0.74, 0.018);
      for (let sx = -iw / 2 + 0.04; sx <= iw / 2 - 0.04; sx += 0.038) addMesh(slatZ, islandWoodMat, ix + sx, 0.47, iz + il / 2 - 0.002, g, false, true);
      for (let sz = -il / 2 + 0.05; sz <= il / 2 - 0.05; sz += 0.042) {
        addMesh(slatX, islandWoodMat, ix - 0.313, 0.47, iz + sz, g, false, true);
        addMesh(slatX, islandWoodMat, ix + 0.313, 0.47, iz + sz, g, false, true);
      }
    }
    addBox(0.61, 0.012, il - 0.10, seamMat, ix, 0.842, iz, g, false, false);
    addRBox(iw, 0.054, il, 0.006, 3, id === 'minimalist' ? islandWoodMat : quartzMat, ix, ih - 0.027, iz, g);
    addAO(iw + 0.24, il + 0.24, ix, iz, g, 0.34);

    // 4 slim black wireframe barstools (2 West, 2 East)
    const padMat = mkMat(0x1f2024, 0.45, 0.08);
    // Stagger the west pair past the pillar return so the cook can reach both work aisles.
    [[ix - 0.56, -2.32, Math.PI / 2], [ix - 0.56, -2.91, Math.PI / 2],
      [ix + 0.59, iz + 0.42, -Math.PI / 2], [ix + 0.59, iz - 0.42, -Math.PI / 2]]
      .forEach(([sx, sz, ry]) => {
        const sg = new THREE.Group(), sh = 0.65;
        sg.position.set(sx, 0, sz);
        sg.rotation.y = ry;
        [[-0.17, -0.15, -0.20, -0.18], [0.17, -0.15, 0.20, -0.18], [-0.17, 0.15, -0.20, 0.18], [0.17, 0.15, 0.20, 0.18]]
          .forEach(([x1, z1, x2, z2]) => addSeg(new THREE.Vector3(x1, sh, z1), new THREE.Vector3(x2, 0.008, z2), 0.0075, blackMat, sg));
        [
          [[-0.19, 0.23, 0.17], [0.19, 0.23, 0.17]], [[-0.19, 0.23, -0.17], [0.19, 0.23, -0.17]],
          [[-0.19, 0.23, -0.17], [-0.19, 0.23, 0.17]], [[0.19, 0.23, -0.17], [0.19, 0.23, 0.17]],
          [[-0.17, sh, -0.15], [-0.17, sh + 0.16, -0.18]], [[0.17, sh, -0.15], [0.17, sh + 0.16, -0.18]],
          [[-0.17, sh + 0.16, -0.18], [0.17, sh + 0.16, -0.18]], [[-0.17, sh + 0.08, -0.165], [0.17, sh + 0.08, -0.165]],
        ].forEach(([a, b]) => addSeg(new THREE.Vector3(...a), new THREE.Vector3(...b), 0.006, blackMat, sg, false));
        addMesh(new RoundedBoxGeometry(0.35, 0.024, 0.32, 3, 0.01), padMat, 0, sh + 0.01, 0, sg, true, true);
        for (let i = -3; i <= 3; i++) addSeg(new THREE.Vector3(i * 0.042, sh, -0.15), new THREE.Vector3(i * 0.042, sh + 0.16, -0.18), 0.0035, blackMat, sg);
        for (const x of [-0.20, 0.20]) for (const z of [-0.18, 0.18]) addCyl(0.01, 0.013, 0.012, 10, padMat, x, 0.006, z, sg);
        addAO(0.54, 0.54, sx, sz, g, 0.34);
        g.add(sg);
        ctx.block(sg);
      });

    // Geometric black wire fruit bowl + colorful 3D fruit
    const bx = ix - 0.02, bz = iz + 0.56, by = ih;
    addMesh(new THREE.TorusGeometry(0.085, 0.0035, 8, 20), blackMat, bx, by + 0.004, bz, g, false, false).rotation.x = Math.PI / 2;
    addMesh(new THREE.TorusGeometry(0.158, 0.004, 8, 20), blackMat, bx, by + 0.105, bz, g, false, false).rotation.x = Math.PI / 2;
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * Math.PI * 2, a1 = ((i + 1) / 10) * Math.PI * 2;
      const p0 = new THREE.Vector3(bx + Math.cos(a0) * 0.085, by + 0.004, bz + Math.sin(a0) * 0.085);
      const p1 = new THREE.Vector3(bx + Math.cos(a0 + 0.31) * 0.158, by + 0.105, bz + Math.sin(a0 + 0.31) * 0.158);
      const p2 = new THREE.Vector3(bx + Math.cos(a1) * 0.085, by + 0.004, bz + Math.sin(a1) * 0.085);
      addSeg(p0, p1, 0.003, blackMat, g, false);
      addSeg(p1, p2, 0.003, blackMat, g, false);
    }
    [
      [0.04, 0.042, 0.03, 0.034, 0xc92c28, 1], [-0.045, 0.044, 0.025, 0.036, 0xe87b1e, 1],
      [0.01, 0.042, -0.05, 0.034, 0x6cb338, 1], [-0.04, 0.040, -0.045, 0.032, 0xf2cf32, 1.25],
      [0.055, 0.040, -0.03, 0.031, 0xf2cf32, 1.25], [0, 0.082, 0.005, 0.035, 0xd4352c, 1],
      [-0.02, 0.078, -0.02, 0.033, 0x76bc3e, 1],
    ].forEach(([fx, fy, fz, r, col, sx]) => addMesh(new THREE.SphereGeometry(r, 12, 10), mkMat(col, 0.34, 0.03), bx + fx, by + fy, bz + fz, g, true, false).scale.set(sx, 0.94, 1));

    // Espresso machine + 2 mugs
    const ex = ix + 0.04, ez = iz - 0.62;
    addMesh(new RoundedBoxGeometry(0.24, 0.30, 0.26, 3, 0.014), blackMat, ex, ih + 0.15, ez, g, true, true);
    addBox(0.02, 0.25, 0.22, steelMat, ex + 0.118, ih + 0.16, ez, g, false, false);
    addBox(0.11, 0.028, 0.22, steelMat, ex + 0.15, ih + 0.014, ez, g, true, true);
    addCyl(0.036, 0.032, 0.045, 14, chromeMat, ex + 0.155, ih + 0.22, ez, g, false, false);
    addSeg(new THREE.Vector3(ex + 0.155, ih + 0.20, ez), new THREE.Vector3(ex + 0.255, ih + 0.195, ez + 0.035), 0.009, blackMat, g, false);
    addCurveTube([new THREE.Vector3(ex + 0.12, ih + 0.21, ez - 0.07), new THREE.Vector3(ex + 0.17, ih + 0.15, ez - 0.09), new THREE.Vector3(ex + 0.16, ih + 0.09, ez - 0.10)], 0.004, chromeMat, g, 10, 6);
    [0xf2efe9, 0x3b4248].forEach((mc, idx) => {
      const mx = ex - 0.04 + idx * 0.09, mz = ez + 0.20 + idx * 0.07, mMat = mkMat(mc, 0.25, 0.04);
      addCyl(0.036, 0.033, 0.082, 16, mMat, mx, ih + 0.041, mz, g, true, true);
      addMesh(new THREE.TorusGeometry(0.022, 0.005, 8, 12, Math.PI), mMat, mx - 0.034, ih + 0.045, mz, g, false, false).rotation.z = Math.PI / 2;
      addCyl(0.030, 0.030, 0.004, 12, mkMat(0x2a1810, 0.18, 0.05), mx, ih + 0.074, mz, g, false, false);
    });

    // 2. 3 HANGING ISLAND PENDANTS & L-SHAPED TRACK LIGHT (7 spotlights)
    const py = 1.86, brassMat = mkMat(0xd4a94f, 0.24, 0.88);
    const whiteGlobeMat = mkMat(0xfaf8f4, 0.26, 0.04, null, { emissive: lightCol, emissiveIntensity: 0.42 });
    const milkGlowMat = mkMat(0xfff5e4, 0.20, 0.02, null, { emissive: lightCol, emissiveIntensity: 1.25 });
    const paperMat = mkMat(0xf7efe0, 0.88, 0.0, null, { emissive: lightCol, emissiveIntensity: 0.95, side: THREE.DoubleSide });
    const rattanMat = mkMat(0xb98a52, 0.82, 0.02, TEX.oak_warm, { side: THREE.DoubleSide });

    [-1.57, -2.25, -2.93].forEach((pz, idx) => {
      const stemMat = id === 'midcentury' ? brassMat : blackMat, cordLen = H - py - 0.15;
      addCyl(0.045, 0.045, 0.018, 16, stemMat, ix, H - 0.01, pz, cg, false, false);
      addCyl(0.0035, 0.0035, cordLen, 8, stemMat, ix, H - cordLen / 2, pz, cg, false, false);
      if (id === 'japandi') {
        addMesh(new THREE.SphereGeometry(0.17, 20, 14), paperMat, ix, py, pz, cg, false, false).scale.set(1, 0.78, 1);
        for (let k = -2; k <= 2; k++) addMesh(new THREE.TorusGeometry(Math.cos(k * 0.36) * 0.171, 0.0025, 6, 22), oakWarmMat, ix, py + k * 0.042, pz, cg, false, false).rotation.x = Math.PI / 2;
        addCyl(0.036, 0.044, 0.028, 14, oakWarmMat, ix, py + 0.135, pz, cg, false, false);
      } else if (id === 'mediterranean') {
        addMesh(new THREE.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), rattanMat, ix, py - 0.02, pz, cg, true, false);
        addMesh(new THREE.TorusGeometry(0.176, 0.006, 8, 24), oakWarmMat, ix, py - 0.062, pz, cg, false, false).rotation.x = Math.PI / 2;
        addMesh(new THREE.SphereGeometry(0.038, 12, 10), ledMat, ix, py - 0.01, pz, cg, false, false);
      } else if (id === 'industrial') {
        addCyl(0.032, 0.038, 0.06, 14, blackMat, ix, py + 0.12, pz, cg, false, false);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          addCurveTube([
            new THREE.Vector3(ix + Math.cos(a) * 0.036, py + 0.095, pz + Math.sin(a) * 0.036),
            new THREE.Vector3(ix + Math.cos(a) * 0.13, py, pz + Math.sin(a) * 0.13),
            new THREE.Vector3(ix + Math.cos(a) * 0.09, py - 0.12, pz + Math.sin(a) * 0.09),
          ], 0.0032, blackMat, cg, 10, 5);
        }
        addMesh(new THREE.TorusGeometry(0.09, 0.004, 6, 18), blackMat, ix, py - 0.12, pz, cg, false, false).rotation.x = Math.PI / 2;
        addMesh(new THREE.SphereGeometry(0.034, 12, 10), mkMat(0xffa73d, 0.15, 0, null, { emissive: 0xff9828, emissiveIntensity: 2.2 }), ix, py + 0.02, pz, cg, false, false).scale.set(1, 1.45, 1);
      } else if (id === 'midcentury') {
        addCyl(0.016, 0.026, 0.11, 14, brassMat, ix, py + 0.15, pz, cg, false, false);
        addMesh(new THREE.SphereGeometry(0.13, 20, 16), milkGlowMat, ix, py, pz, cg, false, false);
      } else {
        addMesh(new THREE.SphereGeometry(0.142, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), idx === 1 ? blackMat : whiteGlobeMat, ix, py + 0.007, pz, cg, true, false);
        addMesh(new THREE.SphereGeometry(0.142, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), whiteGlobeMat, ix, py - 0.007, pz, cg, true, false);
        addCyl(0.139, 0.139, 0.015, 40, milkGlowMat, ix, py, pz, cg, false, false);
        addCyl(0.012, 0.021, 0.032, 20, stemMat, ix, py + 0.159, pz, cg, false, false);
      }
    });

    const ty = H - 0.013;
    addBox(0.034, 0.026, 2.20, blackMat, 3.35, ty, -2.62, cg, false, false);
    addBox(2.02, 0.026, 0.034, blackMat, 2.35, ty, -3.70, cg, false, false);
    [
      [3.35, -1.70, 0.35, 0], [3.35, -2.35, 0.40, 0], [3.35, -3.00, 0.38, 0], [3.35, -3.60, 0.25, -0.25],
      [2.75, -3.70, 0, -0.42], [2.10, -3.70, 0, -0.42], [1.45, -3.70, 0, -0.38],
    ].forEach(([sx, sz, txRot, tzRot]) => {
      const sp = new THREE.Group(), head = new THREE.Group();
      sp.position.set(sx, ty - 0.02, sz);
      addBox(0.032, 0.018, 0.046, blackMat, 0, 0, 0, sp, false, false);
      addCyl(0.006, 0.006, 0.028, 10, blackMat, 0, -0.017, 0, sp);
      head.position.set(0, -0.04, 0);
      head.rotation.set(tzRot, 0, -txRot);
      addCyl(0.026, 0.026, 0.095, 14, blackMat, 0, -0.025, 0, head, false, false);
      addCyl(0.020, 0.020, 0.008, 12, ledMat, 0, -0.070, 0, head, false, false);
      sp.add(head);
      cg.add(sp);
    });

    // Tall run starts at the interior plaster face, not the wall centre.
    const sz = -4.22, sDepth = 0.62, sFront = sz + sDepth / 2, tallH = H - 0.11;
    ctx.addCollider(1.22, 4.68, -4.53, sFront + 0.07);
    addBox(3.46, 0.09, sDepth - 0.06, toeMat, 2.95, 0.045, sz - 0.02, g, false, true);
    // Two independent stainless columns, each with a freezer drawer and snapshots.
    for (const s of [-1, 1]) {
      const fx = 1.78 + s * 0.278;
      addRBox(0.55, 2.01, sDepth, 0.012, 3, steelMat, fx, 1.095, sz, g);
      addBox(0.55, H - 2.12, sDepth, cabMat, fx, 2.11 + (H - 2.12) / 2, sz, g);
      for (const [h, y] of [[0.548, 0.37], [1.44, 1.374]]) {
        addRBox(0.544, h, 0.034, 0.009, 3, steelMat, fx, y, sFront + 0.016, g);
      }
      const hx = fx - s * 0.211;
      addCyl(0.009, 0.009, 0.92, 16, chromeMat, hx, 1.22, sFront + 0.062, g);
      for (const y of [0.79, 1.65]) addBox(0.016, 0.016, 0.034, steelMat, hx, y, sFront + 0.047, g);
      for (let i = 0; i < 6; i++) {
        const x = fx + s * (i % 2 ? 0.13 : -0.063);
        const y = 1.05 + Math.floor(i / 2) * 0.262 + Math.sin(i + s) * 0.05;
        const snap = addBox(0.145, 0.167, 0.004, mkMat(0xffffff, 0.35, 0, TEX.snapshots[(i + s + 1) % 6]), x, y, sFront + 0.035, g);
        snap.rotation.z = Math.sin(i * 2 + s) * 0.148;
        addRotCyl(0.015, 0.015, 0.01, 16, mkMat([0xe36c55, 0x429197, 0xf4ba47][i % 3]), x, y + 0.067, sFront + 0.04, Math.PI / 2, 0, 0, g);
      }
    }

    // Built-in black double oven & microwave stack next to fridge at X = +2.65 (X = +2.34..+2.96) + filler panel (X = +2.96..+3.05)
    const ox = 2.65;
    addBox(0.62, tallH, sDepth, cabMat, ox, 0.09 + tallH / 2, sz, g, true, true);
    [{ y: 0.89, h: 0.56, handle: true }, { y: 1.49, h: 0.56, handle: true }, { y: 1.98, h: 0.36, handle: false }].forEach(({ y, h, handle }) => {
      addBox(0.58, h, 0.032, ovenGlassMat, ox, y, sFront + 0.008, g, true, false);
      addBox(0.54, 0.038, 0.008, mkMat(0x1f2228, 0.2, 0.4), ox, y + h / 2 - 0.035, sFront + 0.024, g, false, false);
      addBox(0.08, 0.016, 0.006, mkMat(0x88ccff, 0.2, 0, null, { emissive: 0x66b8ff, emissiveIntensity: 1.2 }), ox, y + h / 2 - 0.035, sFront + 0.029, g, false, false);
      if (handle) {
        addRotCyl(0.008, 0.008, 0.46, 10, steelMat, ox, y + h / 2 - 0.085, sFront + 0.048, 0, 0, Math.PI / 2, g);
        addBox(0.012, 0.012, 0.032, steelMat, ox - 0.19, y + h / 2 - 0.085, sFront + 0.032, g, false, false);
        addBox(0.012, 0.012, 0.032, steelMat, ox + 0.19, y + h / 2 - 0.085, sFront + 0.032, g, false, false);
      }
    });
    addBox(0.09, tallH, sDepth, cabMat, 3.005, 0.09 + tallH / 2, sz, g, true, true);

    // East Alcove (X = +3.05..+4.68) + warm-oak upper box (X = +3.05..+4.15, Y = 1.68)
    addBox(1.63, 0.77, sDepth, cabMat, 3.865, 0.475, sz, g, true, true);
    [3.06, 3.60, 4.15].forEach((sx) => addBox(0.005, 0.76, 0.008, seamMat, sx, 0.475, sFront + 0.001, g, false, false));
    addBox(1.63, 0.042, sDepth + 0.02, quartzMat, 3.865, 0.881, sz + 0.01, g, true, true);
    addBox(1.63, 0.62, 0.016, quartzMat, 3.865, 1.21, -4.522, g, false, true);
    const upperDepth = 0.36, upperZ = -4.35, topBandH = Math.max(0.35, H - 1.90);
    addBox(1.63, topBandH, upperDepth, whiteCabMat, 3.865, 1.88 + topBandH / 2, upperZ, g, true, true);
    addBox(0.53, 0.38, upperDepth, whiteCabMat, 4.415, 1.69, upperZ, g, true, true);
    [3.60, 4.15].forEach((sx) => addBox(0.005, topBandH - 0.02, 0.008, seamMat, sx, 1.88 + topBandH / 2, upperZ + upperDepth / 2 + 0.001, g, false, false));
    addBox(1.10, 0.36, upperDepth + 0.01, oakWarmMat, 3.60, 1.68, upperZ + 0.005, g, true, true);
    addBox(1.04, 0.30, 0.02, mkMat(0x9a7248, 0.65, 0.04, TEX.oak_warm), 3.60, 1.68, upperZ + upperDepth / 2 - 0.004, g, false, false);
    addBox(1.08, 0.008, 0.012, ledMat, 3.60, 1.495, upperZ + 0.08, g, false, false);

    // 4. EAST L-COUNTERTOP (X = +4.45, Z = -4.25..-1.55) facing WEST (-X)
    const eastX = 4.43, eastDepth = 0.60, eastFront = eastX - eastDepth / 2;
    ctx.addCollider(4.11, 4.73, -3.91, -1.55);
    addBox(eastDepth - 0.08, 0.09, 2.36, toeMat, eastX + 0.03, 0.045, -2.73, g, false, true);
    addBox(eastDepth, 0.59, 2.36, cabMat, eastX, 0.385, -2.73, g);
    addBox(0.04, 0.18, 2.36, cabMat, eastFront + 0.02, 0.77, -2.73, g);
    addBox(0.56, 0.18, 0.04, cabMat, eastX + 0.02, 0.77, -1.57, g);
    [-3.65, -3.00, -2.35, -1.70].forEach((cz) => addBox(0.008, 0.76, 0.005, seamMat, eastFront - 0.001, 0.475, cz, g, false, false));

    // Quartz top framing undermount stainless sink at Z = -2.35
    const sinkZ = -2.35, sinkW = 0.40, sinkL = 0.58;
    addBox(eastDepth + 0.02, 0.042, 1.25, quartzMat, eastX - 0.01, 0.881, -3.265, g, true, true);
    addBox(eastDepth + 0.02, 0.042, 0.51, quartzMat, eastX - 0.01, 0.881, -1.805, g, true, true);
    addBox(0.10, 0.042, sinkL, quartzMat, 4.68, 0.881, sinkZ, g, true, true);
    addBox(0.13, 0.042, sinkL, quartzMat, 4.175, 0.881, sinkZ, g, true, true);

    // Recessed undermount sink + gooseneck chrome faucet (TubeGeometry) + soap dispenser
    addBox(sinkW, 0.014, sinkL, steelMat, 4.44, 0.70, sinkZ, g, false, true);
    addBox(sinkW, 0.165, 0.012, steelMat, 4.44, 0.782, sinkZ - sinkL / 2, g, false, true);
    addBox(sinkW, 0.165, 0.012, steelMat, 4.44, 0.782, sinkZ + sinkL / 2, g, false, true);
    addBox(0.012, 0.165, sinkL, steelMat, 4.64, 0.782, sinkZ, g, false, true);
    addBox(0.012, 0.165, sinkL, steelMat, 4.24, 0.782, sinkZ, g, false, true);
    addCyl(0.042, 0.042, 0.006, 16, chromeMat, 4.44, 0.71, sinkZ, g, false, false);
    addCyl(0.024, 0.028, 0.045, 16, chromeMat, 4.68, 0.922, sinkZ, g, true, false);
    addCurveTube([
      new THREE.Vector3(4.68, 0.94, sinkZ), new THREE.Vector3(4.68, 1.18, sinkZ),
      new THREE.Vector3(4.60, 1.26, sinkZ), new THREE.Vector3(4.48, 1.22, sinkZ), new THREE.Vector3(4.46, 1.11, sinkZ),
    ], 0.011, chromeMat, g, 24, 10);
    addCyl(0.014, 0.016, 0.032, 12, chromeMat, 4.46, 1.095, sinkZ, g, false, false);
    addSeg(new THREE.Vector3(4.68, 0.945, sinkZ + 0.022), new THREE.Vector3(4.66, 0.985, sinkZ + 0.085), 0.0055, chromeMat, g, false);
    addCyl(0.028, 0.030, 0.115, 14, blackMat, 4.68, 0.96, sinkZ + 0.34, g, true, false);
    addCyl(0.007, 0.007, 0.04, 10, chromeMat, 4.68, 1.035, sinkZ + 0.34, g, false, false);
    addSeg(new THREE.Vector3(4.68, 1.052, sinkZ + 0.34), new THREE.Vector3(4.635, 1.045, sinkZ + 0.34), 0.005, chromeMat, g, false);

    // 5-burner gas cooktop + kettle + cutting board at Z = -3.55
    const hz = -3.50;
    addBox(0.49, 0.014, 0.76, ovenGlassMat, 4.44, 0.909, hz, g, true, true);
    [[0, 0, 0.056], [-0.12, -0.23, 0.040], [0.12, -0.23, 0.036], [-0.12, 0.23, 0.036], [0.12, 0.23, 0.044]].forEach(([dx, dz, br]) => {
      addCyl(br, br * 1.06, 0.016, 16, blackMat, 4.44 + dx, 0.922, hz + dz, g, false, false);
      addCyl(br * 0.75, br * 0.75, 0.008, 14, mkMat(0x52483c, 0.4, 0.65), 4.44 + dx, 0.931, hz + dz, g, false, false);
    });
    for (let k = -1; k <= 1; k++) addBox(0.44, 0.008, 0.010, blackMat, 4.44, 0.936, hz + k * 0.23, g, false, false);
    for (let k = -1; k <= 1; k += 2) addBox(0.010, 0.008, 0.68, blackMat, 4.44 + k * 0.12, 0.936, hz, g, false, false);
    for (let k = 0; k < 5; k++) addCyl(0.014, 0.016, 0.016, 12, steelMat, 4.225, 0.922, hz - 0.24 + k * 0.12, g, false, false);

    const kx = 4.55, kz = hz + 0.20;
    addCyl(0.055, 0.088, 0.125, 18, blackMat, kx, 1.00, kz, g, true, false);
    addCyl(0.052, 0.055, 0.016, 16, steelMat, kx, 1.068, kz, g, false, false);
    addMesh(new THREE.SphereGeometry(0.014, 10, 8), oakWarmMat, kx, 1.084, kz, g, false, false);
    addCurveTube([new THREE.Vector3(kx - 0.06, 0.97, kz), new THREE.Vector3(kx - 0.115, 1.04, kz), new THREE.Vector3(kx - 0.13, 1.08, kz)], 0.010, blackMat, g, 10, 8);
    addMesh(new THREE.TorusGeometry(0.072, 0.009, 8, 18, Math.PI), blackMat, kx, 1.06, kz, g, false, false);

    addMesh(new RoundedBoxGeometry(0.28, 0.022, 0.38, 3, 0.006), oakWarmMat, 4.42, 0.913, -2.92, g, true, true);
    const knife = new THREE.Group();
    knife.position.set(4.41, 0.928, -2.90);
    knife.rotation.y = -0.42;
    addBox(0.032, 0.003, 0.18, chromeMat, 0, 0, -0.04, knife, false, false);
    addBox(0.020, 0.014, 0.11, mkMat(0x2d2018, 0.55, 0.05), 0, 0.003, 0.10, knife, false, false);
    g.add(knife);

    // Transparent black-ring skeleton wall clock (TEX.clock_face) at (+4.72, 1.92, -3.55) facing -X
    const clk = new THREE.Group();
    clk.position.set(4.72, 1.92, -3.55);
    clk.rotation.y = -Math.PI / 2;
    addMesh(new THREE.TorusGeometry(0.22, 0.010, 10, 36), blackMat, 0, 0, 0, clk, true, false);
    addMesh(new THREE.TorusGeometry(0.165, 0.005, 8, 32), blackMat, 0, 0, 0, clk, false, false);
    if (TEX.clock_face) {
      addMesh(new THREE.CircleGeometry(0.212, 32), new THREE.MeshStandardMaterial({
        map: TEX.clock_face, transparent: true, opacity: 0.92, roughness: 0.35, metalness: 0.1, depthWrite: false,
      }), 0, 0, 0.003, clk, false, false);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addSeg(new THREE.Vector3(Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0), new THREE.Vector3(Math.cos(a) * 0.215, Math.sin(a) * 0.215, 0), i % 3 === 0 ? 0.0045 : 0.0025, blackMat, clk, false);
    }
    addRotCyl(0.012, 0.012, 0.014, 12, blackMat, 0, 0, 0.008, Math.PI / 2, 0, 0, clk);
    addSeg(new THREE.Vector3(0, 0, 0.012), new THREE.Vector3(-0.085, 0.065, 0.012), 0.004, blackMat, clk, false);
    addSeg(new THREE.Vector3(0, 0, 0.014), new THREE.Vector3(0.125, 0.082, 0.014), 0.003, blackMat, clk, false);
    g.add(clk);

    aptGroup.add(g);
    ceilingGroup.add(cg);
    return g;
  }

  return { buildDiningSet, buildKitchen };
}
