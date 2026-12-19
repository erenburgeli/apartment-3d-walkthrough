import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createBedroomModels(TEX = {}, ctx = {}, shared = {}) {
  const H = ctx.H ?? 2.75;
  const aptGroup = ctx.aptGroup;
  const ceilingGroup = ctx.ceilingGroup || aptGroup;

  const mat = (color, roughness = 0.65, metalness = 0.0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const glassMat = ctx.glassMat || new THREE.MeshPhysicalMaterial({
    color: 0xeaf4f8, transparent: true, opacity: 0.24, roughness: 0.06, metalness: 0.05, side: THREE.DoubleSide
  });
  const mirrorMat = ctx.mirrorMat || mat(0xdde4ea, 0.04, 0.96);
  const chromeMat = ctx.chromeMat || mat(0xd8dde2, 0.14, 0.92);
  const curtainMat = ctx.curtainMat || mat(0xfafaf7, 0.92, 0.0, {
    transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false
  });
  const aoMat = ctx.aoMat || new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false
  });

  const addMesh = (p, geom, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true, recv = true) => {
    const mesh = new THREE.Mesh(geom, m);
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    p.add(mesh);
    return mesh;
  };
  const box = (p, w, h, d, m, x, y, z, rx, ry, rz, c = true, r = true) =>
    addMesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz, c, r);
  const rbox = (p, w, h, d, rad, seg, m, x, y, z, rx, ry, rz, c = true, r = true) =>
    addMesh(p, new RoundedBoxGeometry(w, h, d, seg, rad), m, x, y, z, rx, ry, rz, c, r);
  const cyl = (p, rt, rb, h, seg, m, x, y, z, rx, ry, rz, c = true, r = true) =>
    addMesh(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, rx, ry, rz, c, r);
  const sph = (p, r, m, x, y, z, sx = 1, sy = 1, sz = 1, ws = 18, hs = 14) => {
    const mesh = addMesh(p, new THREE.SphereGeometry(r, ws, hs), m, x, y, z);
    mesh.scale.set(sx, sy, sz);
    return mesh;
  };
  const tube = (p, pts, r, seg, m, rSeg = 8) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    return addMesh(p, new THREE.TubeGeometry(curve, seg, r, rSeg, false), m, 0, 0, 0);
  };
  const ao = (p, w, d, x, z, y = 0.004) =>
    addMesh(p, new THREE.PlaneGeometry(w, d), aoMat, x, y, z, -Math.PI / 2, 0, 0, false, false);
  const scaleUV = (geom, u, v) => {
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
    uv.needsUpdate = true;
    return geom;
  };

  function buildSheerCurtain(parent, width, height, x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const cH = height - 0.03;
    const geom = new THREE.PlaneGeometry(width, cH, Math.round(width * 76), 16);
    const pos = geom.attributes.position;
    const folds = Math.max(8, Math.round(width * 5.2));
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getX(i) / width + 0.5) * Math.PI * 2 * folds;
      const drop = 0.5 - pos.getY(i) / cH;
      pos.setZ(i, Math.sin(t + drop * Math.sin(t * 0.18)) * (0.032 + drop * 0.018) + Math.sin(t * 0.37) * 0.009);
      pos.setY(i, pos.getY(i) + drop ** 4 * 0.009 * Math.cos(t * 0.65));
    }
    geom.computeVertexNormals();
    addMesh(g, geom, curtainMat, 0, cH / 2 + 0.015, 0, 0, 0, 0, false, true);
    box(g, width + 0.02, 0.026, 0.09, mat(0xf2f2ef, 0.4), 0, height - 0.013, 0, 0, 0, 0, false, false);
    parent.add(g);
  }

  function buildCeilingFan(parent, x, y, z, bladeLen = 0.55, withDome = false, lightColor = 0xfff3dc) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const whiteMat = mat(0xf6f6f4, 0.32, 0.05);
    const rodH = Math.max(0.12, H - y - 0.02);
    cyl(g, 0.075, 0.06, 0.04, 18, whiteMat, 0, rodH, 0);
    cyl(g, 0.014, 0.014, rodH, 12, whiteMat, 0, rodH / 2, 0);
    cyl(g, 0.11, 0.105, 0.075, 24, whiteMat, 0, 0, 0);
    if (withDome) {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.102, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
        mat(0xffffff, 0.2, 0, { emissive: lightColor, emissiveIntensity: 1.5 })
      );
      dome.position.y = -0.025;
      g.add(dome);
    } else {
      cyl(g, 0.082, 0.078, 0.012, 20, mat(0xeeeeee, 0.35), 0, -0.04, 0);
    }
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Group();
      arm.rotation.y = (i * Math.PI * 2) / 3;
      const blade = new THREE.Group();
      blade.rotation.x = 0.14;
      rbox(blade, bladeLen, 0.012, 0.105, 0.005, 2, whiteMat, bladeLen / 2 + 0.07, 0, 0);
      arm.add(blade);
      g.add(arm);
    }
    parent.add(g);
  }

  function buildGalleryFrame(parent, w, h, tex, frameColor, x, y, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const fMat = mat(frameColor, 0.38, 0.18), ft = 0.022, fd = 0.028;
    box(g, w, ft, fd, fMat, 0, h / 2 - ft / 2, 0);
    box(g, w, ft, fd, fMat, 0, -h / 2 + ft / 2, 0);
    box(g, ft, h - ft * 2, fd, fMat, -w / 2 + ft / 2, 0, 0);
    box(g, ft, h - ft * 2, fd, fMat, w / 2 - ft / 2, 0, 0);
    box(g, w - ft * 1.8, h - ft * 1.8, 0.006, mat(0xfaf9f5, 0.85), 0, 0, -0.004, 0, 0, 0, false, true);
    const artMat = tex ? mat(0xffffff, 0.65, 0, { map: tex }) : mat(0xebe8e1, 0.8);
    addMesh(g, new THREE.PlaneGeometry(w - ft * 3.4, h - ft * 3.4), artMat, 0, 0, 0.003, 0, 0, 0, false, true);
    parent.add(g);
  }

  // Cached procedural textures for kids' animal prints & teddy bow tie
  let cachedPrints = null, cachedBowTex = null;
  function getAnimalPrintTex(kind) {
    if (typeof document === 'undefined') return TEX.kids_animal_wall || null;
    if (!cachedPrints) {
      cachedPrints = [0, 1, 2].map((k) => {
        const c = document.createElement('canvas'); c.width = 256; c.height = 320;
        const g = c.getContext('2d'), cx = 128, cy = 168;
        g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, 256, 320);
        g.strokeStyle = '#222'; g.fillStyle = '#222'; g.lineWidth = 6; g.lineCap = 'round';
        if (k === 0) {
          for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 56, cy - 58, 22, 0, Math.PI * 2); g.fill(); }
          g.beginPath(); g.arc(cx, cy, 68, 0, Math.PI * 2); g.fillStyle = '#fbfaf7'; g.fill(); g.stroke();
          g.fillStyle = '#222';
          for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 22, cy - 10, 6, 0, Math.PI * 2); g.fill(); }
          g.beginPath(); g.ellipse(cx, cy + 12, 14, 10, 0, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(cx, cy + 20, 14, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
        } else if (k === 1) {
          for (const s of [-1, 1]) {
            g.beginPath(); g.ellipse(cx + s * 26, cy - 84, 16, 48, s * 0.12, 0, Math.PI * 2);
            g.fillStyle = '#fbfaf7'; g.fill(); g.stroke();
          }
          g.beginPath(); g.arc(cx, cy + 12, 58, 0, Math.PI * 2); g.fillStyle = '#fbfaf7'; g.fill(); g.stroke();
          g.fillStyle = '#222';
          for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 20, cy + 4, 5.5, 0, Math.PI * 2); g.fill(); }
          g.beginPath(); g.moveTo(cx - 7, cy + 18); g.lineTo(cx + 7, cy + 18); g.lineTo(cx, cy + 26); g.closePath(); g.fill();
        } else {
          for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 52, cy - 52, 20, 0, Math.PI * 2); g.fill(); }
          g.beginPath(); g.arc(cx, cy, 66, 0, Math.PI * 2); g.fillStyle = '#fbfaf7'; g.fill(); g.stroke();
          g.fillStyle = '#222';
          for (const s of [-1, 1]) {
            g.beginPath(); g.ellipse(cx + s * 24, cy - 6, 17, 13, s * -0.25, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + s * 22, cy - 8, 4, 0, Math.PI * 2); g.fill(); g.fillStyle = '#222';
          }
          g.beginPath(); g.ellipse(cx, cy + 16, 10, 7, 0, 0, Math.PI * 2); g.fill();
        }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
      });
    }
    return cachedPrints[kind % 3];
  }

  function getPolkaBowTex() {
    if (typeof document === 'undefined') return null;
    if (!cachedBowTex) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = '#243a5e'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#f8f8f5';
      for (let y = 16; y < 128; y += 32)
        for (let x = (y % 64 === 16 ? 16 : 32); x < 128; x += 32) {
          g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2); g.fill();
        }
      cachedBowTex = new THREE.CanvasTexture(c);
      cachedBowTex.colorSpace = THREE.SRGBColorSpace;
    }
    return cachedBowTex;
  }

  // 1. MASTER SUITE | X: [8.4, 13.4], Z: [4.0, 7.6]
  function buildMasterSuite(style = {}) {
    const isMin = style.id === 'minimalist';
    const fab = TEX.fabric_weave ? { bumpMap: TEX.fabric_weave, bumpScale: 0.008 } : {};
    const headMat = mat(0xc7c9cc, 0.88, 0, fab);
    const sheetMat = mat(style.bedSheet || 0xf5f5f2, 0.86, 0, fab);
    const spreadMat = mat(isMin ? 0x1e2c44 : (style.bedThrow || 0x24344d), 0.9, 0, fab);
    const pillowAccentMat = mat(isMin ? 0x2d3f5c : (style.cushion || 0x4b5c72), 0.88, 0, fab);
    const blackMetal = mat(style.metal || 0x1c1d20, style.metalRough ?? 0.35, style.metalness ?? 0.75);

    // Upholstered bed facing south, clear of the full-drop north sheer.
    const bed = new THREE.Group();
    bed.position.set(10.60, 0, 6.30);
    ao(bed, 2.08, 2.24, 0, 0);
    for (const [lx, lz, rx, rz] of [[-0.84, 0.9, -0.14, 0.14], [0.84, 0.9, -0.14, -0.14], [-0.84, -0.9, 0.14, 0.14], [0.84, -0.9, 0.14, -0.14]])
      cyl(bed, 0.018, 0.012, 0.19, 10, blackMetal, lx, 0.095, lz, rx, 0, rz);
    rbox(bed, 1.84, 0.14, 2.00, 0.025, 3, headMat, 0, 0.25, 0);
    box(bed, 1.86, 0.92, 0.04, mat(0xb5b7ba, 0.85), 0, 0.68, 0.99);
    rbox(bed, 0.90, 0.82, 0.095, 0.032, 3, headMat, -0.46, 0.74, 0.94);
    rbox(bed, 0.90, 0.82, 0.095, 0.032, 3, headMat, 0.46, 0.74, 0.94);
    rbox(bed, 1.76, 0.24, 1.90, 0.04, 3, sheetMat, 0, 0.44, -0.02);
    const quilt = rbox(bed, 1.82, 0.12, 1.42, 0.045, 6, spreadMat, 0, 0.525, -0.27);
    const qp = quilt.geometry.attributes.position;
    for (let i = 0; i < qp.count; i++) {
      const x = qp.getX(i), z = qp.getZ(i);
      const ripple = 0.007 * Math.sin(19 * x + z * 4) + 0.005 * Math.cos(12 * z - 5 * x);
      qp.setY(i, qp.getY(i) + ripple * Math.max(0, qp.getY(i) / 0.06));
    }
    quilt.geometry.computeVertexNormals();
    rbox(bed, 0.045, 0.29, 1.40, 0.015, 2, spreadMat, -0.90, 0.41, -0.27);
    rbox(bed, 0.045, 0.29, 1.40, 0.015, 2, spreadMat, 0.90, 0.41, -0.27);
    rbox(bed, 1.84, 0.28, 0.045, 0.015, 2, spreadMat, 0, 0.41, -0.97);
    rbox(bed, 1.80, 0.055, 0.16, 0.02, 2, sheetMat, 0, 0.575, 0.41);
    rbox(bed, 1.84, 0.045, 0.34, 0.02, 2, mat(isMin ? 0x162236 : (style.accent || 0x2f4159), 0.92, 0, fab), 0, 0.59, -0.74);
    for (const sx of [-0.43, 0.43]) {
      rbox(bed, 0.68, 0.17, 0.42, 0.07, 3, sheetMat, sx, 0.64, 0.71, -0.42, 0, 0);
      rbox(bed, 0.54, 0.15, 0.34, 0.065, 4, pillowAccentMat, sx * 0.92, 0.706, 0.443, -0.44, sx > 0 ? -0.06 : 0.06, 0);
      tube(bed, [[sx, 0.602, -0.91], [sx, 0.614, -0.75], [sx, 0.602, -0.57]], 0.002, 12, spreadMat);
    }
    aptGroup.add(bed);
    ctx.block(bed);

    // West glazing begins beyond the ensuite's north wall at Z=6.8.
    buildSheerCurtain(aptGroup, 3.98, H, 10.59, 7.40);
    buildSheerCurtain(aptGroup, 1.00, H, 8.60, 6.90, Math.PI / 2);
    ctx.addCollider(8.54, 12.58, 7.34, 7.53);
    ctx.addCollider(8.47, 8.66, 6.40, 7.40);

    // Glossy sliding faces on the solid east wall point west.
    const ward = new THREE.Group();
    ward.position.set(12.99, 0, 5.80);
    const glossWhite = new THREE.MeshPhysicalMaterial({ color: isMin ? 0xfbfbfb : style.cabinet, roughness: 0.22, clearcoat: 0.62, clearcoatRoughness: 0.12 });
    const seamMat = mat(0x8c9096, 0.5, 0.2), doorH = H - 0.07;
    ao(ward, 0.72, 3.06, -0.06, 0);
    box(ward, 0.62, 0.04, 3.04, mat(0xdcdede, 0.5), 0.02, 0.02, 0);
    box(ward, 0.60, H - 0.06, 3.04, mat(0xf0f0ee, 0.35), 0.03, H / 2, 0);
    for (const y of [0.033, H - 0.024]) box(ward, 0.062, 0.012, 3.04, chromeMat, -0.298, y, 0);
    for (let i = 0; i < 3; i++) {
      const dz = (i - 1) * 1.01, dx = -0.284 - (i === 1 ? 0.032 : 0);
      rbox(ward, 0.028, doorH, 1.02, 0.004, 2, glossWhite, dx, doorH / 2 + 0.04, dz);
      box(ward, 0.008, doorH - 0.08, 0.016, chromeMat, dx - 0.015, doorH / 2 + 0.04, dz + (i === 2 ? -0.49 : 0.49));
      for (const sy of [0.68, 1.36, 2.04])
        if (sy < doorH) box(ward, 0.006, 0.004, 1.01, seamMat, dx - 0.014, sy, dz, 0, 0, 0, false, false);
    }
    aptGroup.add(ward);
    ctx.block(ward);

    // Solid section of west wall between door and curtain
    const artTex = isMin ? TEX.art_poppy : (TEX[style.artType] || TEX.art_poppy);
    buildGalleryFrame(aptGroup, 0.66, 0.92, artTex, 0x1a1a1c, 8.484, 1.62, 5.88, Math.PI / 2);

    // White fan and four spots parallel to the wardrobe
    buildCeilingFan(ceilingGroup, 10.6, H - 0.22, 5.85, 0.56, false, style.lightColor || 0xfff1d6);
    const track = new THREE.Group();
    track.position.set(12.22, H - 0.023, 5.80);
    box(track, 0.036, 0.026, 2.62, blackMetal, 0, 0.01, 0, 0, 0, 0, false, false);
    const lensMat = mat(0xffffff, 0.2, 0, { emissive: style.lightColor || 0xfff1d6, emissiveIntensity: 1.5 });
    for (let i = 0; i < 4; i++) {
      const spot = new THREE.Group();
      spot.position.set(0, -0.01, -1.05 + i * 0.70);
      box(spot, 0.032, 0.024, 0.05, blackMetal, 0, 0, 0, 0, 0, 0, false, false);
      cyl(spot, 0.006, 0.006, 0.045, 8, blackMetal, 0, -0.03, 0, 0, 0, 0, false, false);
      const head = new THREE.Group();
      head.position.set(0, -0.065, 0);
      head.rotation.z = i % 2 === 0 ? 0.45 : -0.35;
      cyl(head, 0.028, 0.031, 0.095, 14, blackMetal, 0, 0, 0, 0, 0, 0, false, false);
      cyl(head, 0.024, 0.024, 0.006, 14, lensMat, 0, -0.047, 0, 0, 0, 0, false, false);
      spot.add(head);
      track.add(spot);
    }
    ceilingGroup.add(track);
  }

  // 2. MASTER ENSUITE | X: [5.8, 8.4], Z: [4.0, 6.8]
  function buildMasterEnsuite(style = {}) {
    const porcelain = mat(0xfcfcfc, 0.08, 0.04);
    const tileMat = mat(style.bathTile || 0xe7e4de, 0.38, 0.04);
    const marbleMat = mat(0xf5f4f0, 0.16, 0.05, TEX.marble_veined ? { map: TEX.marble_veined } : {});
    const vanityMat = mat(style.id === 'minimalist' ? 0xd3d5d6 : style.vanity, 0.42, 0, { map: TEX.weathered_wood_island });

    // South wall, west of the door swing
    const van = new THREE.Group();
    van.position.set(6.57, 0, 4.335);
    ao(van, 1.24, 0.56, 0, 0.02);
    rbox(van, 1.18, 0.44, 0.50, 0.01, 2, vanityMat, 0, 0.58, 0);
    for (const dy of [0.47, 0.69]) {
      rbox(van, 1.14, 0.205, 0.02, 0.006, 2, vanityMat, 0, dy, 0.252);
      box(van, 0.28, 0.012, 0.018, chromeMat, 0, dy + 0.065, 0.268);
    }
    rbox(van, 1.24, 0.036, 0.54, 0.008, 2, marbleMat, 0, 0.818, 0.005);
    cyl(van, 0.23, 0.19, 0.13, 28, porcelain, 0, 0.895, 0.03).scale.set(1.38, 1, 0.92);
    cyl(van, 0.20, 0.15, 0.025, 24, mat(0xe3e6e8, 0.15), 0, 0.952, 0.03, 0, 0, 0, false, true).scale.set(1.34, 1, 0.88);
    cyl(van, 0.022, 0.022, 0.01, 14, chromeMat, 0, 0.964, 0.03);
    cyl(van, 0.022, 0.026, 0.04, 14, chromeMat, 0, 0.855, -0.17);
    tube(van, [[0, 0.87, -0.17], [0, 1.07, -0.17], [0, 1.11, -0.09], [0, 1.05, -0.01]], 0.011, 18, chromeMat);
    cyl(van, 0.006, 0.006, 0.065, 8, chromeMat, -0.038, 0.90, -0.165, 0, 0, 1.2);
    cyl(van, 0.036, 0.038, 0.115, 16, mat(0x7c4f2b, 0.22, 0.05), -0.42, 0.892, -0.08);
    cyl(van, 0.012, 0.014, 0.035, 10, chromeMat, -0.42, 0.966, -0.08);
    box(van, 0.045, 0.008, 0.012, chromeMat, -0.405, 0.978, -0.08);
    rbox(van, 0.20, 0.036, 0.28, 0.012, 2, mat(0xf2f0eb, 0.92), 0.44, 0.854, 0.02);
    aptGroup.add(van);
    ctx.block(van);

    // Backlit LED frameless mirror on South wall
    box(van, 1.12, 0.78, 0.012, mat(0xffffff, 0.2, 0, { emissive: style.lightColor || 0xfff4e0, emissiveIntensity: 1.7 }), 0, 1.52, -0.259, 0, 0, 0, false, false);
    box(van, 1.06, 0.72, 0.008, mirrorMat, 0, 1.52, -0.249, 0, 0, 0, false, true);

    // Frameless glass corner shower
    const sh = new THREE.Group();
    sh.position.set(7.71, 0, 6.10);
    box(sh, 1.22, 0.022, 1.22, tileMat, 0, 0.011, 0, 0, 0, 0, false, true);
    box(sh, 0.06, 0.008, 0.76, chromeMat, 0.48, 0.024, 0, 0, 0, 0, false, false);
    box(sh, 1.24, 0.075, 0.08, tileMat, 0, 0.038, -0.60);
    box(sh, 1.24, 0.016, 0.086, marbleMat, 0, 0.082, -0.60);
    box(sh, 0.08, 0.075, 1.24, tileMat, -0.60, 0.038, 0);
    box(sh, 0.086, 0.016, 1.24, marbleMat, -0.60, 0.082, 0);
    const gH = 2.08, gY = 0.09 + gH / 2;
    box(sh, 0.64, gH, 0.012, glassMat, 0.29, gY, -0.60, 0, 0, 0, false, false);
    box(sh, 0.54, gH, 0.012, glassMat, -0.31, gY, -0.60, 0, 0, 0, false, false);
    box(sh, 0.012, gH, 1.20, glassMat, -0.60, gY, 0, 0, 0, 0, false, false);
    for (const hy of [0.42, 1.78]) {
      box(sh, 0.045, 0.07, 0.026, chromeMat, -0.035, hy, -0.60);
      box(sh, 0.032, 0.05, 0.032, chromeMat, -0.60, hy, -0.60);
    }
    cyl(sh, 0.009, 0.009, 0.34, 10, chromeMat, -0.49, 1.06, -0.64);
    cyl(sh, 0.009, 0.009, 0.34, 10, chromeMat, -0.49, 1.06, -0.56);
    cyl(sh, 0.008, 0.008, 1.22, 10, chromeMat, 0, 2.13, 0, 0, 0, Math.PI / 2);
    // Rainfall shower head, mixer & handheld wand on East wall
    rbox(sh, 0.022, 0.19, 0.12, 0.008, 2, chromeMat, 0.60, 1.12, 0);
    cyl(sh, 0.022, 0.022, 0.045, 14, chromeMat, 0.57, 1.16, 0, 0, 0, Math.PI / 2);
    cyl(sh, 0.018, 0.018, 0.04, 14, chromeMat, 0.57, 1.07, 0, 0, 0, Math.PI / 2);
    tube(sh, [[0.58, 1.20, 0], [0.58, 2.26, 0], [0.46, 2.34, 0], [0.24, 2.32, 0], [0.24, 2.26, 0]], 0.011, 20, chromeMat);
    cyl(sh, 0.135, 0.135, 0.014, 24, chromeMat, 0.24, 2.25, 0);
    cyl(sh, 0.125, 0.125, 0.004, 24, mat(0x55595e, 0.4, 0.5), 0.24, 2.242, 0);
    cyl(sh, 0.012, 0.009, 0.22, 12, chromeMat, 0.54, 1.40, 0.16, 0, 0, 0.22);
    tube(sh, [[0.57, 1.06, 0.04], [0.55, 0.80, 0.12], [0.53, 1.02, 0.18], [0.53, 1.30, 0.16]], 0.007, 16, chromeMat);
    // Recessed tiled niche on North wall with shampoo bottles
    box(sh, 0.52, 0.34, 0.06, mat(0xc9c5bc, 0.45), 0, 1.36, 0.60);
    box(sh, 0.48, 0.30, 0.04, mat(0xb5b0a6, 0.5), 0, 1.36, 0.585);
    box(sh, 0.52, 0.022, 0.15, marbleMat, 0, 1.20, 0.55);
    for (const [bx, bh, col] of [[0.14, 0.18, 0x6b4423], [0, 0.16, 0x2c3035], [-0.14, 0.14, 0xd8dfd8]]) {
      cyl(sh, 0.028, 0.029, bh, 12, mat(col, 0.3, 0.05), bx, 1.21 + bh / 2, 0.53);
      cyl(sh, 0.008, 0.009, 0.026, 8, mat(0x222222, 0.4), bx, 1.222 + bh, 0.53);
    }
    aptGroup.add(sh);
    ctx.block(sh);

    // Wall-hung porcelain toilet with chrome flush plate & TP roll
    const wc = new THREE.Group();
    wc.position.set(6.48, 0, 6.19);
    const wicker = mat(0xb88354, 0.89, 0, { bumpMap: TEX.fabric_bump, bumpScale: 0.004 });
    rbox(wc, 0.31, 0.15, 0.17, 0.022, 3, wicker, 0, 1.257, 0.44);
    for (const y of [1.21, 1.26, 1.32]) rbox(wc, 0.316, 0.009, 0.176, 0.004, 2, wicker, 0, y, 0.44);
    for (const x of [-0.075, 0.075]) cyl(wc, 0.057, 0.057, 0.134, 18, mat(0xfaf8ef, 0.9), x, 1.34, 0.44, Math.PI / 2);
    ao(wc, 0.46, 0.60, 0, 0.02);
    box(wc, 0.78, 1.16, 0.18, tileMat, -0.05, 0.58, 0.44);
    box(wc, 0.80, 0.024, 0.20, marbleMat, -0.05, 1.17, 0.44);
    rbox(wc, 0.22, 0.14, 0.012, 0.004, 2, chromeMat, 0, 1.00, 0.348);
    box(wc, 0.075, 0.075, 0.008, mat(0xc4c9ce, 0.12, 0.9), 0.045, 1.00, 0.342);
    box(wc, 0.055, 0.075, 0.008, mat(0xc4c9ce, 0.12, 0.9), -0.048, 1.00, 0.342);
    rbox(wc, 0.36, 0.28, 0.30, 0.08, 3, porcelain, 0, 0.27, 0.19);
    cyl(wc, 0.18, 0.135, 0.28, 24, porcelain, 0, 0.27, -0.03).scale.set(1, 1, 1.32);
    cyl(wc, 0.182, 0.182, 0.038, 24, porcelain, 0, 0.425, 0.01).scale.set(0.98, 1, 1.34);
    rbox(wc, 0.35, 0.036, 0.22, 0.016, 2, porcelain, 0, 0.425, 0.22);
    box(wc, 0.035, 0.035, 0.02, chromeMat, -0.36, 0.66, 0.345);
    cyl(wc, 0.006, 0.006, 0.13, 8, chromeMat, -0.36, 0.66, 0.29, Math.PI / 2, 0, 0);
    cyl(wc, 0.054, 0.054, 0.105, 18, mat(0xf7f6f2, 0.9), -0.32, 0.66, 0.26, 0, 0, Math.PI / 2);
    aptGroup.add(wc);
    ctx.block(wc);
  }

  // 3. KIDS BEDROOM | X: [9.6, 13.4], Z: [0.2, 3.8]
  function buildKidsBedroom(style = {}) {
    const whiteWood = mat(0xfaf9f6, 0.42, 0.02);
    const oakMat = mat(style.woodLight || 0xd6b588, 0.55, 0.02, TEX.oak_light ? { map: TEX.oak_light } : {});
    const trimMat = mat(0xffffff, 0.35);
    const fab = TEX.fabric_weave ? { bumpMap: TEX.fabric_weave, bumpScale: 0.006 } : {};

    // Half-height soft-grey polka-dot + animal decal wall panels (TEX.kids_animal_wall)
    const addAnimalWall = (w, h, x, y, z, rotY) => {
      const m = mat(0xffffff, 0.82, 0, TEX.kids_animal_wall ? { map: TEX.kids_animal_wall } : { color: 0xd8dce0 });
      addMesh(aptGroup, scaleUV(new THREE.PlaneGeometry(w, h), Math.max(1, w / 1.45), Math.max(1, h / 1.45)), m, x, y, z, 0, rotY, 0, false, true);
      const rail = new THREE.Group();
      rail.position.set(x, y + h / 2 + 0.012, z);
      rail.rotation.y = rotY;
      box(rail, w, 0.026, 0.022, trimMat, 0, 0, 0.008, 0, 0, 0, false, true);
      aptGroup.add(rail);
    };
    addAnimalWall(3.65, 1.44, 11.50, 0.72, 3.728, Math.PI);
    addAnimalWall(3.65, 1.44, 11.50, 0.72, 0.272, 0);
    addAnimalWall(3.45, 0.79, 13.328, 0.395, 2, -Math.PI / 2);

    // Roman blind overlaps the reveals of the east window.
    const blind = new THREE.Group();
    blind.position.set(13.31, 2.00, 2.0);
    blind.rotation.y = -Math.PI / 2;
    for (let i = 0; i < 4; i++)
      rbox(blind, 1.68, 0.14, 0.032, 0.014, 3, mat(0xe6e7e9, 0.88, 0, fab), 0, 0.24 - i * 0.125, i * 0.009, 0, 0, 0, false, true);
    box(blind, 1.70, 0.04, 0.05, trimMat, 0, 0.33, 0.005, 0, 0, 0, false, false);
    aptGroup.add(blind);

    function buildTwinBed(x, z, o) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      ao(g, 2.04, 1.08, 0, 0);
      for (const [px, ph] of [[0.95, 0.98], [-0.95, 0.74]]) {
        for (const pz of [-0.46, 0.46]) {
          rbox(g, 0.06, ph, 0.06, 0.01, 2, whiteWood, px, ph / 2, pz);
          sph(g, 0.032, whiteWood, px, ph + 0.016, pz, 1, 0.85, 1, 10, 8);
        }
        rbox(g, 0.045, 0.06, 0.90, 0.008, 2, whiteWood, px, ph - 0.05, 0);
        rbox(g, 0.045, 0.05, 0.90, 0.008, 2, whiteWood, px, 0.24, 0);
        for (let i = -3; i <= 3; i++) rbox(g, 0.02, ph - 0.34, 0.12, 0.004, 2, whiteWood, px, (ph + 0.18) / 2, i * 0.122);
      }
      for (const sz of [-0.46, 0.46]) box(g, 1.88, 0.12, 0.03, whiteWood, 0, 0.30, sz);
      if (o.trundle) {
        rbox(g, 1.80, 0.21, 0.90, 0.01, 2, whiteWood, 0, 0.125, -0.02);
        for (const x of [-0.77, 0.77]) {
          for (const z of [-0.39, 0.36]) cyl(g, 0.025, 0.025, 0.024, 16, mat(0x36383b), x, 0.025, z, Math.PI / 2);
        }
        rbox(g, 1.71, 0.13, 0.012, 0.005, 2, mat(0xe7e6e1, 0.44), 0, 0.125, -0.471);
        for (const kx of [-0.52, 0.52]) sph(g, 0.02, oakMat, kx, 0.13, -0.48, 1, 1, 0.8, 10, 8);
      }
      if (o.safetyRail) {
        rbox(g, 1.12, 0.036, 0.032, 0.008, 2, whiteWood, 0.14, 0.66, -0.46);
        for (let i = 0; i < 6; i++) box(g, 0.024, 0.30, 0.022, whiteWood, 0.64 - i * 0.20, 0.50, -0.46);
      }
      rbox(g, 1.84, 0.18, 0.88, 0.035, 3, mat(0xfbfaf7, 0.85), 0, 0.44, 0);
      rbox(g, 1.40, 0.10, 0.92, 0.035, 3, mat(o.duvet, 0.88, 0, fab), -0.22, 0.51, 0);
      rbox(g, 0.16, 0.055, 0.91, 0.02, 2, mat(o.cuff, 0.88), 0.45, 0.555, 0);
      rbox(g, 0.34, 0.025, 0.93, 0.01, 2, mat(o.stripe, 0.9), -0.34, 0.562, 0);
      rbox(g, 0.36, 0.13, 0.56, 0.055, 3, mat(o.p1, 0.88), 0.71, 0.58, 0, 0, 0, 0.35);
      rbox(g, 0.28, 0.11, 0.38, 0.05, 3, mat(o.p2, 0.88), 0.54, 0.57, 0.12, 0, -0.12, 0.28);
      if (o.starPillow) {
        const star = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 0.15 : 0.068, a = (i * Math.PI) / 5 - Math.PI / 2;
          i === 0 ? star.moveTo(Math.cos(a) * r, Math.sin(a) * r) : star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        star.closePath();
        const sGeom = new THREE.ExtrudeGeometry(star, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.022, bevelSegments: 3 });
        addMesh(g, sGeom, mat(0xf7df8b, 0.9), 0.52, 0.64, -0.14, 0.15, -1.15, 0.15);
      }
      aptGroup.add(g);
      ctx.block(g);
    }

    buildTwinBed(12.15, 3.19, { trundle: true, safetyRail: true, duvet: 0x7cb8d4, cuff: 0xf7e38c, stripe: 0xf29f8f, p1: 0xfaf9f5, p2: 0x9ad4b8 });
    buildTwinBed(12.15, 0.81, { starPillow: true, duvet: 0xf2b5c8, cuff: 0xfefefe, stripe: 0xf7d6e0, p1: 0xfdfbfc, p2: 0xe89eb5 });

    // Seated between the headboards, facing the bedroom doorway
    const bear = new THREE.Group();
    bear.position.set(12.89, -0.009, 2.0);
    bear.rotation.y = -Math.PI / 2;
    ao(bear, 0.78, 0.76, 0, 0.08);
    const fur = new THREE.MeshPhysicalMaterial({ color: 0x965e34, roughness: 0.96, sheen: 0.72, sheenColor: 0xdca876, sheenRoughness: 0.94, ...fab });
    const cream = mat(0xdab48b, 0.94), eyeMat = mat(0x111111, 0.08, 0.2), noseMat = mat(0x3a2112, 0.25);
    sph(bear, 0.28, fur, 0, 0.34, -0.02, 1.08, 1.18, 0.98);
    sph(bear, 0.19, cream, 0, 0.32, 0.14, 0.96, 1.08, 0.68);
    const head = new THREE.Group();
    head.position.set(0, 0.74, 0.02);
    head.rotation.set(0.08, -0.06, 0.05);
    sph(head, 0.22, fur, 0, 0, 0, 1.06, 0.98, 0.98);
    sph(head, 0.095, cream, 0, -0.04, 0.18, 1.12, 0.86, 0.78);
    sph(head, 0.038, noseMat, 0, -0.01, 0.25, 1.25, 0.85, 0.7);
    for (const s of [-1, 1]) {
      sph(head, 0.024, eyeMat, s * 0.075, 0.045, 0.19);
      sph(head, 0.005, trimMat, s * 0.075 - 0.007, 0.053, 0.211);
      tube(head, [[0, -0.028, 0.254], [0, -0.064, 0.252], [s * 0.026, -0.079, 0.244], [s * 0.05, -0.065, 0.241]], 0.0025, 12, noseMat);
      sph(head, 0.082, fur, s * 0.18, 0.16, -0.01, 1, 1, 0.55);
      sph(head, 0.048, cream, s * 0.18, 0.16, 0.022, 1, 1, 0.45);
    }
    bear.add(head);
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(s * 0.17, 0.131, 0.12);
      leg.rotation.y = s * 0.42;
      sph(leg, 0.12, fur, 0, 0, 0.16, 0.92, 0.86, 1.65);
      sph(leg, 0.115, fur, 0, 0.01, 0.34, 1, 1.15, 0.65);
      sph(leg, 0.078, cream, 0, 0.01, 0.40, 0.95, 1.12, 0.32);
      bear.add(leg);
      const arm = new THREE.Group();
      arm.position.set(s * 0.25, 0.46, 0.05);
      arm.rotation.set(0.32, s * 0.35, s * -0.58);
      sph(arm, 0.092, fur, 0, -0.14, 0.06, 0.92, 1.65, 0.92);
      sph(arm, 0.062, cream, 0, -0.27, 0.10, 0.9, 0.8, 0.6);
      bear.add(arm);
    }
    const bowTex = getPolkaBowTex();
    const bowMat = mat(bowTex ? 0xffffff : 0x243a5e, 0.72, 0, bowTex ? { map: bowTex } : {});
    sph(bear, 0.036, bowMat, 0, 0.56, 0.21, 1, 0.9, 0.8);
    for (const s of [-1, 1])
      addMesh(bear, new THREE.ConeGeometry(0.065, 0.13, 12), bowMat, s * 0.072, 0.56, 0.20, 0, 0, s * Math.PI / 2).scale.set(1, 1, 0.45);
    aptGroup.add(bear);
    ctx.block(bear);

    // White two-drawer nightstand and chair by the foot of the north bed
    const ns = new THREE.Group();
    ns.position.set(10.49, 0, 3.24);
    ao(ns, 0.52, 0.46, 0, 0);
    for (const [lx, lz] of [[-0.19, -0.16], [0.19, -0.16], [-0.19, 0.16], [0.19, 0.16]])
      cyl(ns, 0.016, 0.011, 0.11, 10, oakMat, lx, 0.055, lz);
    rbox(ns, 0.48, 0.42, 0.42, 0.012, 2, whiteWood, 0, 0.32, 0);
    rbox(ns, 0.50, 0.024, 0.44, 0.008, 2, oakMat, 0, 0.54, 0);
    for (const dy of [0.22, 0.41]) {
      rbox(ns, 0.44, 0.17, 0.018, 0.006, 2, whiteWood, 0, dy, -0.212);
      sph(ns, 0.016, oakMat, 0, dy, -0.23, 1, 1, 0.8, 10, 8);
    }
    cyl(ns, 0.045, 0.055, 0.04, 14, oakMat, 0.10, 0.57, 0.02);
    sph(ns, 0.072, mat(0xffffff, 0.25, 0, { emissive: 0xffecc4, emissiveIntensity: 1.2 }), 0.10, 0.64, 0.02, 1, 1.05, 1);
    box(ns, 0.17, 0.022, 0.22, mat(0x7cb8d4, 0.7), -0.10, 0.563, 0.02, 0, -0.12, 0);
    box(ns, 0.15, 0.02, 0.20, mat(0xf2b5c8, 0.7), -0.10, 0.584, 0.02, 0, 0.08, 0);
    aptGroup.add(ns);
    ctx.block(ns);

    const ch = new THREE.Group();
    ch.position.set(10.24, 0, 2.62);
    ch.rotation.y = 2.32;
    ao(ch, 0.36, 0.36, 0, 0);
    for (const [lx, lz, rx, rz] of [[-0.12, -0.12, -0.1, 0.1], [0.12, -0.12, -0.1, -0.1], [-0.12, 0.12, 0.1, 0.1], [0.12, 0.12, 0.1, -0.1]])
      cyl(ch, 0.013, 0.010, 0.30, 10, oakMat, lx, 0.15, lz, rx, 0, rz);
    rbox(ch, 0.32, 0.026, 0.30, 0.01, 2, whiteWood, 0, 0.305, 0);
    for (const sx of [-0.11, 0.11]) cyl(ch, 0.012, 0.012, 0.27, 10, oakMat, sx, 0.44, -0.12, -0.08, 0, 0);
    rbox(ch, 0.31, 0.13, 0.024, 0.01, 2, whiteWood, 0, 0.51, -0.135, -0.08, 0, 0);
    aptGroup.add(ch);
    ctx.block(ch);

    // Framed monochrome prints above the dado rail
    for (let i = 0; i < 3; i++)
      buildGalleryFrame(aptGroup, 0.30, 0.38, getAnimalPrintTex(i), 0x1d1e20, 11.50 + i * 0.42, 1.72, 0.284, 0);

    // Pastel balloons with hanging strings
    const strMat = mat(0xd8d6d0, 0.7);
    for (const [bx, by, bz, col, drop] of [[10.16, 2.12, 0.47, 0xf4a8bc, 0.96], [10.45, 1.97, 0.57, 0x9cd6de, 0.92]]) {
      const bMat = mat(col, 0.18, 0.06);
      sph(aptGroup, 0.145, bMat, bx, by, bz, 1, 1.22, 1);
      addMesh(aptGroup, new THREE.ConeGeometry(0.018, 0.024, 8), bMat, bx, by - 0.18, bz, Math.PI, 0, 0);
      tube(aptGroup, [[bx, by - 0.19, bz], [bx - 0.02, by - 0.19 - drop * 0.35, bz - 0.02], [bx + 0.02, by - 0.19 - drop * 0.72, bz + 0.02], [bx - 0.01, by - 0.19 - drop, bz]], 0.0028, 14, strMat, 5);
    }

    buildCeilingFan(ceilingGroup, 11.5, H - 0.22, 2, 0.50, true, style.lightColor || 0xfff3dc);
  }

  return { buildMasterSuite, buildMasterEnsuite, buildKidsBedroom, buildSheerCurtain };
}
