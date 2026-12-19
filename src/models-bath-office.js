import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createBathOfficeModels(TEX = {}, ctx = {}, shared = {}) {
  const { H = 2.8, glassMat, mirrorMat, chromeMat, steelMat, aoMat, aptGroup } = ctx;
  const mChrome = chromeMat || new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.14, metalness: 0.94 });
  const mSteel = steelMat || new THREE.MeshStandardMaterial({ color: 0xc2c7ce, roughness: 0.30, metalness: 0.82 });
  const mGlass = glassMat || new THREE.MeshPhysicalMaterial({ color: 0x20262e, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.58 });
  const mMirror = mirrorMat || new THREE.MeshStandardMaterial({ color: 0xe8eff5, roughness: 0.04, metalness: 0.96 });
  const mAO = aoMat || new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false });

  const mat = (color, roughness = 0.72, metalness = 0.0, extra) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const grp = (x = 0, y = 0, z = 0, ry = 0, parent = aptGroup) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    if (parent) parent.add(g);
    return g;
  };

  const add = (p, geo, m, x = 0, y = 0, z = 0, cast = true, recv = true) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    p.add(mesh);
    return mesh;
  };
  const box = (p, w, h, d, m, x, y, z, cast = true) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, cast);
  const rbox = (p, w, h, d, r, m, x, y, z, cast = true) => add(p, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z, cast);
  const cyl = (p, rt, rb, h, seg, m, x, y, z, cast = true) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, cast);
  const tube = (p, pts, r, m, seg = 20, radSeg = 10) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    return add(p, new THREE.TubeGeometry(curve, seg, r, radSeg, false), m, 0, 0, 0, true, false);
  };
  const ao = (p, w, d, x = 0, z = 0, y = 0.004) => {
    const m = add(p, new THREE.PlaneGeometry(w, d), mAO, x, y, z, false, false);
    m.rotation.x = -Math.PI / 2;
    return m;
  };

  function callShared(fn, params) {
    if (typeof fn !== 'function') return false;
    const target = params.parent || aptGroup;
    const before = target ? target.children.length : 0;
    try {
      const m = fn.toString().match(/^[^(]*\(([^)]*)\)/);
      const raw = m ? m[1].trim() : '';
      let res;
      if (raw.startsWith('{')) {
        res = fn(params);
      } else {
        const names = raw ? raw.split(',').map(s => s.split('=')[0].trim().replace(/^\.\.\./, '')).filter(Boolean) : [];
        const args = names.map(n => {
          const k = n.toLowerCase();
          if (k === 'x') return params.x ?? 0;
          if (k === 'y') return params.y ?? 0;
          if (k === 'z') return params.z ?? 0;
          if (['ry', 'roty', 'rot', 'rotation', 'angle'].includes(k)) return params.ry ?? 0;
          if (k === 'w' || k === 'width') return params.w ?? 0.9;
          if (k === 'h' || k === 'height') return params.h ?? 0.7;
          if (['s', 'scale', 'size'].includes(k)) return params.scale ?? 1.0;
          if (k === 'style') return params.style;
          if (['tex', 'texture', 'art', 'arttex', 'map'].includes(k)) return params.tex;
          if (k === 'type' || k === 'arttype') return params.artType ?? 'minimalist';
          if (['color', 'potcolor', 'framecolor', 'woodcolor'].includes(k)) return params.color;
          if (['parent', 'group', 'target'].includes(k)) return target;
          return undefined;
        });
        res = fn(...args);
        if (res && res.isObject3D && !res.parent) {
          if (!names.some(n => n.toLowerCase() === 'x')) {
            res.position.set(params.x ?? 0, params.y ?? 0, params.z ?? 0);
            if (params.ry) res.rotation.y = params.ry;
          }
          if (target) target.add(res);
        }
      }
      return Boolean(res || (target && target.children.length > before));
    } catch {
      return false;
    }
  }

  function buildFallbackPlant(x, y, z, scale = 1, potCol = 0xeae5dc) {
    const g = grp(x, y, z);
    const potM = mat(potCol, 0.55);
    const leafM = mat(0x3b6b3f, 0.62, 0, { side: THREE.DoubleSide });
    cyl(g, 0.14 * scale, 0.10 * scale, 0.24 * scale, 18, potM, 0, 0.12 * scale, 0);
    cyl(g, 0.125 * scale, 0.125 * scale, 0.02 * scale, 16, mat(0x3a2a1e, 0.95), 0, 0.23 * scale, 0, false);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.2;
      const r = (0.08 + (i % 3) * 0.06) * scale;
      const h = (0.34 + (i % 4) * 0.10) * scale;
      tube(g, [[0, 0.22 * scale, 0], [Math.cos(a) * r * 0.5, h * 0.72, Math.sin(a) * r * 0.5], [Math.cos(a) * r, h, Math.sin(a) * r]], 0.006 * scale, mat(0x4b5c36, 0.8), 8, 6);
      const leaf = add(g, new THREE.SphereGeometry(0.085 * scale, 10, 8), leafM, Math.cos(a) * r * 1.05, h, Math.sin(a) * r * 1.05);
      leaf.scale.set(1.2, 0.25, 0.75);
      leaf.rotation.set(0.35, -a, 0.2);
    }
    return g;
  }

  function buildFallbackArt(x, y, z, w, h, ry, style) {
    const g = grp(x, y, z, ry);
    const fM = mat(style.woodDark || 0x2b2622, 0.45);
    rbox(g, w + 0.05, h + 0.05, 0.032, 0.005, fM, 0, 0, 0);
    box(g, w - 0.02, h - 0.02, 0.006, mat(0xf6f4ef, 0.85), 0, 0, 0.015, false);
    const artTex = TEX.art_minimalist || TEX[`art_${style.artType || 'minimalist'}`] || null;
    box(g, w - 0.14, h - 0.14, 0.004, mat(artTex ? 0xffffff : 0xd8cfc2, 0.75, 0, artTex ? { map: artTex } : undefined), 0, 0, 0.019, false);
    return g;
  }

  function buildFallbackRocker(x, z, ry, style) {
    const g = grp(x, 0, z, ry);
    const wM = mat(style.woodLight || 0xc59b6d, 0.52, 0, TEX.oak_light ? { map: TEX.oak_light } : undefined);
    const cM = mat(style.accent || style.cushion || 0xd6cab8, 0.86, 0, TEX.fabric_weave ? { map: TEX.fabric_weave } : undefined);
    for (const sx of [-0.31, 0.31]) {
      tube(g, [[sx, 0.08, -0.44], [sx, 0.022, 0], [sx, 0.08, 0.44]], 0.018, wM, 18, 8);
      tube(g, [[sx, 0.04, 0.26], [sx, 0.52, 0.22], [sx, 0.56, -0.26], [sx, 0.04, -0.28]], 0.017, wM, 16, 8);
    }
    const seat = rbox(g, 0.58, 0.075, 0.54, 0.025, cM, 0, 0.38, 0.02);
    seat.rotation.x = -0.18;
    const back = rbox(g, 0.58, 0.56, 0.08, 0.03, cM, 0, 0.66, -0.24);
    back.rotation.x = -0.26;
    ao(g, 0.78, 0.96, 0, 0);
    return g;
  }

  function buildFallbackChair(x, z, ry, style, scale = 1) {
    const g = grp(x, 0, z, ry);
    const wM = mat(style.woodLight || 0xd8be9a, 0.55);
    const sM = mat(0xf4f2ee, 0.45);
    for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
      const leg = cyl(g, 0.014 * scale, 0.011 * scale, 0.42 * scale, 10, wM, lx * scale, 0.20 * scale, lz * scale);
      leg.rotation.z = lx > 0 ? 0.09 : -0.09;
      leg.rotation.x = lz > 0 ? -0.09 : 0.09;
    }
    rbox(g, 0.40 * scale, 0.035 * scale, 0.38 * scale, 0.015 * scale, sM, 0, 0.41 * scale, 0);
    const bk = rbox(g, 0.38 * scale, 0.32 * scale, 0.032 * scale, 0.014 * scale, sM, 0, 0.60 * scale, -0.18 * scale);
    bk.rotation.x = -0.12;
    ao(g, 0.44 * scale, 0.44 * scale, 0, 0);
    return g;
  }

  // 1. MAIN BATHROOM (X: -3.8..-1.4, Z: -3.0..-0.4) & LAUNDRY (Z: -4.6..-3.0)
  function buildMainBathroomAndLaundry(style = {}) {
    const ceramicM = mat(0xf7f7f5, 0.14, 0.04);
    const whiteMat = mat(0xf4f4f1, 0.34);
    const vanityM = style.id === 'minimalist' && TEX.weathered_wood_island
      ? mat(0xffffff, 0.62, 0.02, { map: TEX.weathered_wood_island })
      : mat(style.vanity || 0x9b9286, 0.58, 0.02, TEX.weathered_wood_island ? { map: TEX.weathered_wood_island } : undefined);

    // Dark navy plush bath mat on wood-plank tile floor
    const matM = mat(0x1b2842, 0.94, 0, TEX.fabric_weave ? { map: TEX.fabric_weave } : undefined);
    rbox(aptGroup, 0.56, 0.022, 0.84, 0.01, matM, -2.65, 0.011, -1.15, false);

    // LEFT (East) wall: Floating 2-drawer vanity at (-1.72, -1.25), facing West (-X)
    const van = grp(-1.72, 0, -1.25);
    ao(van, 0.58, 1.12, 0.04, 0);
    rbox(van, 0.50, 0.52, 1.04, 0.01, vanityM, 0.03, 0.55, 0);
    // Two distinct drawer fronts with recessed shadow line & slim chrome pulls
    for (const dy of [0.42, 0.685]) {
      rbox(van, 0.024, 0.242, 1.02, 0.006, vanityM, -0.228, dy, 0);
      box(van, 0.018, 0.012, 0.42, mChrome, -0.246, dy + 0.095, 0);
    }
    // Integrated white countertop with recessed rectangular ceramic basin
    box(van, 0.54, 0.042, 0.26, ceramicM, 0.02, 0.831, -0.40);
    box(van, 0.54, 0.042, 0.26, ceramicM, 0.02, 0.831, 0.40);
    box(van, 0.14, 0.042, 0.54, ceramicM, 0.22, 0.831, 0);
    box(van, 0.08, 0.042, 0.54, ceramicM, -0.21, 0.831, 0);
    box(van, 0.34, 0.022, 0.54, ceramicM, -0.02, 0.72, 0);
    box(van, 0.018, 0.10, 0.54, ceramicM, 0.15, 0.77, 0);
    box(van, 0.018, 0.10, 0.54, ceramicM, -0.17, 0.77, 0);
    box(van, 0.32, 0.10, 0.018, ceramicM, -0.01, 0.77, -0.265);
    box(van, 0.32, 0.10, 0.018, ceramicM, -0.01, 0.77, 0.265);
    cyl(van, 0.024, 0.024, 0.006, 16, mChrome, -0.01, 0.734, 0, false);
    cyl(van, 0.014, 0.014, 0.007, 14, mat(0x1f2226, 0.5), -0.01, 0.735, 0, false);
    // Chrome arched gooseneck faucet + side lever handle
    cyl(van, 0.022, 0.026, 0.024, 16, mChrome, 0.19, 0.864, 0);
    tube(van, [[0.19, 0.87, 0], [0.19, 1.07, 0], [0.12, 1.13, 0], [0.03, 1.09, 0], [0.01, 1.01, 0]], 0.010, mChrome, 24, 10);
    cyl(van, 0.006, 0.006, 0.065, 10, mChrome, 0.19, 0.90, 0.038).rotation.x = Math.PI / 2;
    // Soap dispenser on vanity deck
    cyl(van, 0.032, 0.036, 0.11, 16, mat(0xdcd9d0, 0.35), 0.16, 0.905, 0.38);
    cyl(van, 0.007, 0.007, 0.035, 10, mChrome, 0.16, 0.975, 0.38);
    // 3 white hanging toothbrush holder cups with colorful toothbrushes
    box(van, 0.016, 0.018, 0.34, mChrome, 0.27, 1.03, -0.35);
    const brushCols = [[0x2b8be6, 0xff6b6b], [0x34c38f, 0xf7b731], [0x9b6dff, 0x45aaf2]];
    for (let i = 0; i < 3; i++) {
      const bz = -0.45 + i * 0.10;
      cyl(van, 0.033, 0.028, 0.095, 16, ceramicM, 0.235, 1.03, bz);
      for (let b = 0; b < 2; b++) {
        const tb = grp(0.235 + (b - 0.5) * 0.014, 1.07, bz + (b - 0.5) * 0.016, 0, van);
        tb.rotation.z = (b === 0 ? 0.18 : -0.14);
        tb.rotation.x = (b === 0 ? 0.12 : -0.12);
        cyl(tb, 0.004, 0.004, 0.14, 8, mat(brushCols[i][b], 0.35), 0, 0.03, 0, false);
        box(tb, 0.012, 0.022, 0.008, whiteMat, 0.004, 0.095, 0, false);
      }
    }

    // Wide backlit mirror with slim white shelf above at (-1.48, 1.55, -1.25)
    const mir = grp(-1.48, 1.55, -1.25);
    const glowM = new THREE.MeshBasicMaterial({ color: style.lightColor || 0xfff0d4 });
    box(mir, 0.014, 0.80, 1.08, glowM, 0.035, 0, 0, false);
    rbox(mir, 0.024, 0.76, 1.04, 0.008, mChrome, 0.01, 0, 0);
    box(mir, 0.008, 0.73, 1.01, mMirror, -0.004, 0, 0, false);
    // Slim white shelf above mirror + folded hand towel & amber bottle
    rbox(mir, 0.14, 0.024, 1.04, 0.005, whiteMat, -0.03, 0.46, 0);
    rbox(mir, 0.10, 0.045, 0.22, 0.016, mat(0xd8dfe6, 0.9), -0.03, 0.495, -0.28);
    cyl(mir, 0.028, 0.028, 0.12, 14, mat(0x7c4a21, 0.25, 0.05), -0.03, 0.532, 0.26);

    // Concealed-cistern wall-hung porcelain toilet at (-1.82, -2.35)
    const wc = grp(-1.82, 0, -2.35);
    const tileLedgeM = mat(style.bathTile || 0xf2f1ed, 0.28);
    // White tiled cistern wall & slim cap ledge
    box(wc, 0.24, 1.14, 0.96, tileLedgeM, 0.28, 0.57, 0);
    rbox(wc, 0.26, 0.032, 0.98, 0.006, ceramicM, 0.27, 1.155, 0);
    // Chrome dual-flush plate
    rbox(wc, 0.014, 0.14, 0.22, 0.004, mChrome, 0.155, 0.95, 0, false);
    rbox(wc, 0.018, 0.068, 0.078, 0.003, mSteel, 0.151, 0.95, -0.036, false);
    rbox(wc, 0.018, 0.068, 0.046, 0.003, mSteel, 0.151, 0.95, 0.044, false);
    // Wall-hung sculpted porcelain bowl (floating off floor)
    cyl(wc, 0.185, 0.125, 0.26, 24, ceramicM, -0.10, 0.27, 0);
    rbox(wc, 0.28, 0.25, 0.36, 0.05, ceramicM, 0.03, 0.28, 0);
    rbox(wc, 0.44, 0.038, 0.36, 0.018, ceramicM, -0.05, 0.415, 0);
    rbox(wc, 0.42, 0.022, 0.34, 0.01, ceramicM, -0.05, 0.442, 0);
    ao(wc, 0.50, 0.40, -0.04, 0);
    // Toilet paper roll on cistern wall
    cyl(wc, 0.008, 0.008, 0.14, 10, mChrome, 0.13, 0.66, 0.35).rotation.x = Math.PI / 2;
    cyl(wc, 0.054, 0.054, 0.105, 18, mat(0xfafaf8, 0.85), 0.11, 0.66, 0.36).rotation.x = Math.PI / 2;
    box(wc, 0.004, 0.12, 0.10, mat(0xfafaf8, 0.85), 0.058, 0.59, 0.36, false);
    // Woven wicker basket + rolled towels + small green potted plant on cistern ledge (Y = 1.17)
    const wickerM = mat(0xb68b57, 0.88, 0, TEX.fabric_weave ? { map: TEX.fabric_weave } : undefined);
    rbox(wc, 0.18, 0.13, 0.28, 0.02, wickerM, 0.27, 1.235, -0.22);
    for (let t = 0; t < 2; t++) {
      const tw = cyl(wc, 0.042, 0.042, 0.15, 14, mat(0xeeede8, 0.92), 0.27, 1.31, -0.27 + t * 0.095);
      tw.rotation.z = Math.PI / 2;
    }
    buildFallbackPlant(-1.55, 1.17, -2.10, 0.56, 0xf2efe9);

    // White wall-mounted bathroom heater high on South-East corner (-1.75, 2.22, -2.92)
    const htr = grp(-1.75, 2.22, -2.92);
    rbox(htr, 0.52, 0.19, 0.12, 0.024, whiteMat, 0, 0, 0);
    box(htr, 0.42, 0.055, 0.012, mat(0x2d3138, 0.55), 0, -0.025, 0.058, false);
    box(htr, 0.016, 0.008, 0.014, new THREE.MeshBasicMaterial({ color: 0xff3b30 }), 0.21, 0.045, 0.058, false);

    // RIGHT (West) wall: Built-in white rectangular soaking bathtub (X = -3.38, Z = -2.85..-1.13, L = 1.72, W = 0.78)
    const tub = grp(-3.38, 0, -1.99);
    const tL = 1.72, tW = 0.78, tH = 0.56;
    // Outer apron & deck rims forming genuine hollow curved recess
    box(tub, 0.06, tH, tL, ceramicM, 0.36, tH / 2, 0);
    box(tub, 0.08, tH, tL, ceramicM, -0.35, tH / 2, 0);
    box(tub, tW, tH, 0.11, ceramicM, 0, tH / 2, -tL / 2 + 0.055);
    box(tub, tW, tH, 0.11, ceramicM, 0, tH / 2, tL / 2 - 0.055);
    box(tub, tW - 0.12, 0.08, tL - 0.18, ceramicM, 0, 0.04, 0);
    // Curved sloped inner backrest + rounded rim lip
    const backSlope = rbox(tub, 0.62, 0.48, 0.06, 0.02, ceramicM, 0, 0.30, tL / 2 - 0.16);
    backSlope.rotation.x = 0.28;
    const frontSlope = rbox(tub, 0.62, 0.48, 0.06, 0.02, ceramicM, 0, 0.30, -tL / 2 + 0.14);
    frontSlope.rotation.x = -0.14;
    rbox(tub, tW + 0.02, 0.032, 0.10, 0.012, ceramicM, 0, tH, -tL / 2 + 0.05);
    rbox(tub, tW + 0.02, 0.032, 0.10, 0.012, ceramicM, 0, tH, tL / 2 - 0.05);
    rbox(tub, 0.09, 0.032, tL, 0.012, ceramicM, 0.355, tH, 0);
    rbox(tub, 0.10, 0.032, tL, 0.012, ceramicM, -0.35, tH, 0);
    cyl(tub, 0.028, 0.028, 0.008, 16, mChrome, 0, 0.084, -0.56, false);
    // Chrome tub filler spout, mixer plate, wall shower arm & showerhead
    rbox(tub, 0.016, 0.14, 0.18, 0.005, mChrome, -0.39, 0.76, -0.45);
    cyl(tub, 0.014, 0.014, 0.16, 12, mChrome, -0.31, 0.70, -0.45).rotation.z = Math.PI / 2;
    cyl(tub, 0.016, 0.016, 0.04, 12, mChrome, -0.23, 0.68, -0.45);
    tube(tub, [[-0.40, 2.08, -0.55], [-0.22, 2.08, -0.55], [-0.14, 2.02, -0.55]], 0.011, mChrome, 14, 10);
    const head = cyl(tub, 0.03, 0.085, 0.028, 22, mChrome, -0.11, 1.99, -0.55);
    head.rotation.z = 0.25;
    // Two minimalist bath bottles on tub corner
    cyl(tub, 0.028, 0.028, 0.14, 14, mat(0x2c3e50, 0.35), -0.33, tH + 0.085, 0.72);
    cyl(tub, 0.024, 0.024, 0.11, 14, mat(0xded9cf, 0.40), -0.33, tH + 0.070, 0.62);

    // LAUNDRY ROOM (X: -3.8..-1.4, Z: -4.6..-3.0)
    // Stacked front-load white washer & dryer on West side at (-3.38, -3.85), facing East (+X)
    const lnd = grp(-3.38, 0, -3.85);
    ao(lnd, 0.70, 0.68, 0, 0);
    const darkGlassM = mat(0x161b24, 0.08, 0.25);
    const ledM = new THREE.MeshBasicMaterial({ color: 0x38d9ff });
    for (let u = 0; u < 2; u++) {
      const uy = u * 0.875;
      rbox(lnd, 0.64, 0.85, 0.62, 0.016, whiteMat, 0, uy + 0.425, 0);
      // Circular dark-glass porthole door & chrome bezel ring
      const door = cyl(lnd, 0.20, 0.20, 0.036, 28, darkGlassM, 0.315, uy + 0.37, 0);
      door.rotation.z = Math.PI / 2;
      const bezel = add(lnd, new THREE.TorusGeometry(0.215, 0.022, 14, 32), mChrome, 0.328, uy + 0.37, 0);
      bezel.rotation.y = Math.PI / 2;
      // Top control fascia, rotary dial, detergent drawer seam & LED status bar
      box(lnd, 0.012, 0.14, 0.58, mat(0xeceee9, 0.32), 0.32, uy + 0.75, 0);
      box(lnd, 0.016, 0.09, 0.16, whiteMat, 0.322, uy + 0.75, -0.19);
      cyl(lnd, 0.028, 0.028, 0.024, 18, mChrome, 0.33, uy + 0.75, 0).rotation.z = Math.PI / 2;
      box(lnd, 0.016, 0.048, 0.16, mat(0x141920, 0.25), 0.322, uy + 0.75, 0.16, false);
      box(lnd, 0.018, 0.010, 0.10, ledM, 0.324, uy + 0.75, 0.16, false);
    }
    box(lnd, 0.62, 0.025, 0.60, mat(0xd8dad6, 0.45), 0, 0.862, 0);
    // Detergent & fabric softener bottles on top (Y = 1.725)
    rbox(lnd, 0.12, 0.26, 0.16, 0.024, mat(0x2874c5, 0.32), -0.06, 1.855, -0.14);
    cyl(lnd, 0.026, 0.028, 0.045, 14, whiteMat, -0.06, 2.005, -0.14);
    rbox(lnd, 0.11, 0.23, 0.14, 0.022, mat(0xb59ad6, 0.35), 0.05, 1.84, 0.08);
    cyl(lnd, 0.024, 0.026, 0.04, 14, whiteMat, 0.05, 1.975, 0.08);

    // Tall paneled white linen/utility cabinet on East side at (-1.75, -3.85), facing West (-X)
    const cabH = Math.min(2.42, H - 0.16);
    const cab = grp(-1.75, 0, -3.85);
    ao(cab, 0.60, 1.16, 0, 0);
    box(cab, 0.56, cabH, 1.12, whiteMat, 0, cabH / 2, 0);
    for (const sz of [-0.275, 0.275]) {
      // Lower & upper shaker door panels
      rbox(cab, 0.022, 0.88, 0.53, 0.004, whiteMat, -0.285, 0.52, sz);
      box(cab, 0.010, 0.72, 0.38, mat(0xebebe6, 0.38), -0.294, 0.52, sz, false);
      rbox(cab, 0.022, cabH - 1.06, 0.53, 0.004, whiteMat, -0.285, 1.00 + (cabH - 1.06) / 2, sz);
      box(cab, 0.010, cabH - 1.22, 0.38, mat(0xebebe6, 0.38), -0.294, 1.00 + (cabH - 1.06) / 2, sz, false);
      const hx = sz < 0 ? sz + 0.21 : sz - 0.21;
      cyl(cab, 0.007, 0.007, 0.20, 10, mSteel, -0.312, 1.16, hx);
      cyl(cab, 0.007, 0.007, 0.16, 10, mSteel, -0.312, 0.80, hx);
    }
  }

  // 2. HOME OFFICE (X: -3.6..-0.2, Z: 1.0..4.4)
  function buildHomeOffice(style = {}) {
    const woodDarkM = mat(style.woodDark || 0x5c4230, 0.44, 0.04, TEX.walnut_dark ? { map: TEX.walnut_dark } : undefined);
    const metalM = mat(style.metal || 0x26282e, style.metalRough ?? 0.34, style.metalness ?? 0.78);
    const darkMeshM = mat(0x2a2d34, 0.84);

    // Plush office rug at (-1.75, 2.70)
    const rugCol = style.cushion || style.accent || 0xd6cfc2;
    const rugM = mat(rugCol, 0.94, 0, TEX.fabric_weave ? { map: TEX.fabric_weave } : undefined);
    rbox(aptGroup, 2.25, 0.018, 2.55, 0.008, rugM, -1.75, 0.009, 2.70, false);

    // Executive desk facing West (-X) at (-1.25, 2.75)
    const desk = grp(-1.25, 0, 2.75, Math.PI);
    ao(desk, 0.90, 1.74, 0, 0);
    rbox(desk, 0.78, 0.042, 1.66, 0.012, woodDarkM, 0, 0.74, 0);
    rbox(desk, 0.54, 0.065, 1.38, 0.008, mat(0x24262b, 0.5, 0.3), -0.04, 0.688, 0);
    // Metallic sled legs on North & South ends
    for (const sz of [-0.72, 0.72]) {
      rbox(desk, 0.66, 0.028, 0.032, 0.006, metalM, 0, 0.014, sz);
      rbox(desk, 0.032, 0.71, 0.032, 0.006, metalM, -0.31, 0.365, sz);
      rbox(desk, 0.032, 0.71, 0.032, 0.006, metalM, 0.31, 0.365, sz);
    }
    // Leather desk mat, mechanical keyboard & ergonomic mouse
    rbox(desk, 0.38, 0.006, 0.82, 0.002, mat(0x23201e, 0.62), 0.14, 0.764, 0, false);
    const kb = grp(0.16, 0.768, -0.05, 0, desk);
    rbox(kb, 0.135, 0.018, 0.36, 0.004, mat(0x2f333a, 0.42, 0.25), 0, 0.009, 0);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 11; c++) {
        const kCol = (r === 0 && c === 0) ? 0xd96b43 : (r === 2 && c === 10) ? 0x4b8bbe : 0xe4e2dc;
        box(kb, 0.018, 0.008, 0.022, mat(kCol, 0.5), -0.044 + r * 0.028, 0.021, -0.145 + c * 0.029, false);
      }
    }
    rbox(desk, 0.11, 0.030, 0.066, 0.016, mat(0x2a2d33, 0.38), 0.16, 0.780, 0.26);
    // Coffee mug on coaster
    cyl(desk, 0.048, 0.048, 0.005, 16, mat(0x7c5c43, 0.7), 0.18, 0.765, -0.58, false);
    cyl(desk, 0.038, 0.035, 0.09, 16, mat(0xf2efe8, 0.3), 0.18, 0.812, -0.58);

    // Curved ultrawide monitor (CylinderGeometry arc) displaying TEX.monitor_ui with gentle glow
    const monR = 1.35, monArc = 0.64, monH = 0.34;
    const screenGeo = new THREE.CylinderGeometry(monR, monR, monH, 32, 1, true, -Math.PI / 2 - monArc / 2, monArc);
    const screenM = new THREE.MeshStandardMaterial({
      color: TEX.monitor_ui ? 0xffffff : 0x2b4568,
      map: TEX.monitor_ui || null,
      emissive: TEX.monitor_ui ? 0xffffff : 0x3b6fa0,
      emissiveMap: TEX.monitor_ui || null,
      emissiveIntensity: 0.52,
      roughness: 0.18,
      side: THREE.BackSide
    });
    add(desk, screenGeo, screenM, -0.18 + monR, 1.07, 0, false, false);
    const shellGeo = new THREE.CylinderGeometry(monR + 0.018, monR + 0.018, monH + 0.024, 32, 1, true, -Math.PI / 2 - monArc / 2 - 0.01, monArc + 0.02);
    add(desk, shellGeo, mat(0x1b1d22, 0.35, 0.55, { side: THREE.DoubleSide }), -0.18 + monR, 1.07, 0, true, false);
    // Monitor stand neck & V-base
    rbox(desk, 0.042, 0.30, 0.072, 0.008, metalM, -0.23, 0.91, 0);
    rbox(desk, 0.24, 0.014, 0.42, 0.005, metalM, -0.18, 0.768, 0);

    // Articulated TubeGeometry architect desk lamp on North-West corner
    cyl(desk, 0.082, 0.088, 0.022, 18, metalM, -0.18, 0.772, 0.62);
    tube(desk, [[-0.18, 0.78, 0.62], [-0.26, 1.08, 0.64], [-0.04, 1.24, 0.46], [0.06, 1.18, 0.38]], 0.009, metalM, 20, 8);
    const shade = cyl(desk, 0.024, 0.075, 0.11, 18, metalM, 0.07, 1.14, 0.36);
    shade.rotation.set(0.35, 0, -0.35);
    add(desk, new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: style.lightColor || 0xffe8bd }), 0.07, 1.11, 0.35, false, false);

    // Ergonomic task chair at (-1.95, 2.75), facing East (+X)
    const ch = grp(-1.95, 0, 2.75, Math.PI);
    ao(ch, 0.66, 0.66, 0, 0);
    cyl(ch, 0.026, 0.026, 0.34, 14, mChrome, 0, 0.24, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const arm = rbox(ch, 0.29, 0.024, 0.032, 0.008, metalM, Math.cos(a) * 0.145, 0.078, Math.sin(a) * 0.145);
      arm.rotation.y = -a;
      cyl(ch, 0.024, 0.024, 0.036, 12, mat(0x181a1e, 0.5), Math.cos(a) * 0.28, 0.026, Math.sin(a) * 0.28).rotation.z = Math.PI / 2;
    }
    rbox(ch, 0.48, 0.072, 0.48, 0.028, darkMeshM, -0.02, 0.45, 0);
    // Contoured spine, mesh backrest & armrests
    tube(ch, [[0.06, 0.42, 0], [0.23, 0.48, 0], [0.24, 0.86, 0]], 0.018, metalM, 14, 8);
    const bk = rbox(ch, 0.048, 0.52, 0.44, 0.02, darkMeshM, 0.21, 0.78, 0);
    bk.rotation.z = -0.10;
    rbox(ch, 0.045, 0.11, 0.24, 0.02, darkMeshM, 0.22, 1.10, 0);
    for (const sz of [-0.26, 0.26]) {
      tube(ch, [[0.02, 0.44, sz * 0.82], [0.02, 0.63, sz]], 0.013, metalM, 8, 8);
      rbox(ch, 0.24, 0.026, 0.068, 0.01, darkMeshM, -0.02, 0.645, sz);
    }

    // Floor-to-ceiling built-in bookcase along East wall (X = -0.52, Z = 2.70) facing West (-X) with 5 shelves & 36+ books + sculptures
    const bcH = H - 0.04, bcW = 2.24, bcD = 0.36;
    const bc = grp(-0.52, 0, 2.70, Math.PI);
    ao(bc, bcD + 0.06, bcW + 0.06, 0, 0);
    const bcM = mat(style.cabinet || 0xf1efe9, 0.48);
    box(bc, 0.022, bcH, bcW, bcM, -bcD / 2 + 0.011, bcH / 2, 0);
    box(bc, bcD, 0.42, bcW, bcM, 0, 0.21, 0);
    for (const sz of [-bcW / 2 + 0.018, -bcW / 6, bcW / 6, bcW / 2 - 0.018]) {
      box(bc, bcD, bcH, 0.032, bcM, 0, bcH / 2, sz);
    }
    const shelfYs = [0.42, 0.84, 1.26, 1.68, 2.10, bcH - 0.018];
    const bookPalette = [0x264653, 0x2a9d8f, 0xe9c46a, 0xe76f51, 0x3d5a80, 0x8d5b4c, 0xd8cfc2, 0x4a4e69, 0x6b705c, 0xa44a3f, 0x1d3557, 0xc9ada7];
    let bIdx = 0;
    for (let s = 0; s < shelfYs.length; s++) {
      box(bc, bcD, 0.028, bcW, bcM, 0, shelfYs[s], 0);
      if (s === 5) continue;
      for (let bay = 0; bay < 3; bay++) {
        const zStart = -bcW / 2 + 0.06 + bay * (bcW / 3);
        const yBase = shelfYs[s] + 0.014;
        // 3 books per bay in 2 clusters + sculptures = 40+ books across 15 cubbies
        if ((s + bay) % 4 === 1) {
          // Ceramic sculpture + small horizontal book stack
          const vCol = (s + bay) % 2 ? 0xe5dfd5 : 0xc97b58;
          cyl(bc, 0.036, 0.062, 0.21, 16, mat(vCol, 0.42), 0.02, yBase + 0.105, zStart + 0.18);
          for (let h = 0; h < 2; h++) {
            rbox(bc, 0.18, 0.030, 0.23, 0.004, mat(bookPalette[bIdx++ % bookPalette.length], 0.65), 0.02, yBase + 0.015 + h * 0.031, zStart + 0.42);
          }
          const ringSculpt = add(bc, new THREE.TorusGeometry(0.062, 0.020, 12, 22), mat(0xdfd8cd, 0.55), 0.02, yBase + 0.144, zStart + 0.42);
          ringSculpt.rotation.y = Math.PI / 2;
        } else {
          let cursor = zStart + 0.02;
          const count = 4 + ((s * 3 + bay) % 2);
          for (let k = 0; k < count; k++) {
            const bw = 0.026 + ((bIdx * 7) % 4) * 0.006;
            const bh = 0.20 + ((bIdx * 11) % 5) * 0.022;
            const bd = 0.17 + ((bIdx * 5) % 3) * 0.018;
            const bk = rbox(bc, bd, bh, bw, 0.003, mat(bookPalette[bIdx % bookPalette.length], 0.62), 0.02, yBase + bh / 2, cursor + bw / 2);
            if (k === count - 1 && (s + bay) % 2 === 0) {
              bk.rotation.x = 0.16;
              bk.position.z += 0.028;
            }
            cursor += bw + 0.005;
            bIdx++;
          }
          if ((s + bay) % 3 === 0) {
            add(bc, new THREE.SphereGeometry(0.055, 14, 12), mat(0xd4af6a, 0.28, 0.72), 0.03, yBase + 0.055, zStart + 0.52);
          }
        }
      }
    }

    // Reading sling rocker in North-West corner (-2.75, 3.65)
    if (!callShared(shared.buildSlingRocker, { x: -2.75, y: 0, z: 3.65, ry: 2.42, style })) {
      buildFallbackRocker(-2.75, 3.65, 2.42, style);
    }
    // Corner plant at (-0.65, 1.45)
    if (!callShared(shared.buildPlant, { x: -0.65, y: 0, z: 1.45, scale: 1.25, style, color: 0xe6dfd3 })) {
      buildFallbackPlant(-0.65, 0, 1.45, 1.25);
    }
    // Framed art on North wall at (-1.85, 1.62, 4.32)
    if (!callShared(shared.buildFramedArt, { x: -1.85, y: 1.62, z: 4.32, w: 1.05, h: 0.78, ry: Math.PI, style, tex: TEX.art_minimalist })) {
      buildFallbackArt(-1.85, 1.62, 4.32, 1.05, 0.78, Math.PI, style);
    }
  }

  // 3. PLAYROOM (Mamad safe room, X: -8.4..-3.8, Z: -3.2..-0.4)
  function buildPlayroom(style = {}) {
    const birchM = mat(style.woodLight || 0xdcc39e, 0.54, 0, TEX.oak_light ? { map: TEX.oak_light } : undefined);
    const whiteM = mat(0xf6f6f3, 0.36);

    // Round plush rug at (-6.1, -1.8)
    const rugM = mat(0xede6d9, 0.94, 0, TEX.fabric_weave ? { map: TEX.fabric_weave } : undefined);
    cyl(aptGroup, 1.15, 1.16, 0.020, 44, rugM, -6.1, 0.010, -1.8, false);
    const ring = add(aptGroup, new THREE.TorusGeometry(0.92, 0.012, 8, 48), mat(0xc7d2c2, 0.9), -6.1, 0.021, -1.8, false, true);
    ring.rotation.x = Math.PI / 2;

    // Floor-to-ceiling white sliding wardrobe along South wall (-6.1, -2.88)
    const wrH = H - 0.04, wrW = 2.40, wrD = 0.60;
    const wr = grp(-6.1, 0, -2.88);
    ao(wr, wrW + 0.08, wrD + 0.08, 0, 0);
    box(wr, wrW, wrH, wrD - 0.05, whiteM, 0, wrH / 2, -0.025);
    // Top & bottom aluminum tracks + 2 offset sliding doors with crisp vertical seam
    box(wr, wrW, 0.032, 0.06, mSteel, 0, 0.016, wrD / 2 - 0.03);
    box(wr, wrW, 0.032, 0.06, mSteel, 0, wrH - 0.016, wrD / 2 - 0.03);
    rbox(wr, wrW / 2 + 0.01, wrH - 0.06, 0.024, 0.004, whiteM, -wrW / 4, wrH / 2, wrD / 2 - 0.012);
    rbox(wr, wrW / 2 + 0.01, wrH - 0.06, 0.024, 0.004, whiteM, wrW / 4, wrH / 2, wrD / 2 - 0.040);
    box(wr, 0.014, wrH - 0.08, 0.028, mSteel, 0.002, wrH / 2, wrD / 2 - 0.012);
    box(wr, 0.014, wrH - 0.08, 0.028, mSteel, -wrW / 2 + 0.012, wrH / 2, wrD / 2 - 0.012);
    box(wr, 0.014, wrH - 0.08, 0.028, mSteel, wrW / 2 - 0.012, wrH / 2, wrD / 2 - 0.040);

    // Kids' craft/study desk under West window at (-7.85, -1.75), facing East (+X)
    const kd = grp(-7.85, 0, -1.75, Math.PI);
    ao(kd, 0.66, 1.30, 0, 0);
    rbox(kd, 0.62, 0.032, 1.24, 0.01, birchM, 0, 0.68, 0);
    // Drawer pedestal on South end
    rbox(kd, 0.54, 0.66, 0.38, 0.008, whiteM, 0.02, 0.33, -0.40);
    for (let d = 0; d < 3; d++) {
      rbox(kd, 0.018, 0.18, 0.34, 0.004, whiteM, -0.256, 0.13 + d * 0.20, -0.40);
      add(kd, new THREE.SphereGeometry(0.014, 10, 8), birchM, -0.272, 0.13 + d * 0.20, -0.40);
    }
    // Tapered birch legs on North end
    for (const lx of [-0.22, 0.22]) {
      const leg = cyl(kd, 0.020, 0.014, 0.67, 10, birchM, lx, 0.335, 0.52);
      leg.rotation.z = lx > 0 ? 0.06 : -0.06;
    }
    // Pencil cup with colored pencils & sketch pad on desk
    cyl(kd, 0.036, 0.032, 0.095, 16, mat(0x5da9b8, 0.45), 0.14, 0.744, 0.38);
    const pCols = [0xe74c3c, 0xf1c40f, 0x2ecc71, 0x3498db, 0x9b59b6, 0xe67e22];
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const pen = cyl(kd, 0.004, 0.004, 0.145, 6, mat(pCols[p], 0.5), 0.14 + Math.cos(a) * 0.016, 0.775, 0.38 + Math.sin(a) * 0.016, false);
      pen.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18);
    }
    box(kd, 0.26, 0.008, 0.34, whiteM, -0.04, 0.70, 0.02, false);
    // Kids' chair at (-7.15, -1.75) facing West (-X)
    if (!callShared(shared.buildChair, { x: -7.15, y: 0, z: -1.75, ry: -Math.PI / 2, scale: 0.9, style })) {
      buildFallbackChair(-7.15, -1.75, -Math.PI / 2, style, 0.92);
    }

    // Wooden Montessori toy shelf along East wall at (-4.15, -1.85), facing West (-X), with woven cubby bins
    const ms = grp(-4.15, 0, -1.85, Math.PI);
    ao(ms, 0.42, 1.32, 0, 0);
    const msW = 1.24, msD = 0.36, msH = 0.80;
    for (const sy of [0.04, 0.41, msH - 0.014]) box(ms, msD, 0.026, msW, birchM, 0, sy, 0);
    for (const sz of [-msW / 2 + 0.014, -msW / 6, msW / 6, msW / 2 - 0.014]) box(ms, msD, msH, 0.026, birchM, 0, msH / 2, sz);
    box(ms, 0.014, msH, msW, birchM, -msD / 2 + 0.007, msH / 2, 0);
    // 3 woven cubby bins in lower row
    const binM = mat(0xc49c69, 0.88, 0, TEX.fabric_weave ? { map: TEX.fabric_weave } : undefined);
    for (let b = 0; b < 3; b++) {
      const bz = -msW / 3 + b * (msW / 3);
      rbox(ms, 0.30, 0.28, 0.33, 0.02, binM, 0.01, 0.20, bz);
      box(ms, 0.012, 0.036, 0.11, mat(0x5b442b, 0.8), 0.16, 0.27, bz, false);
    }
    // Rainbow stacker & wooden blocks in upper cubbies
    const rCols = [0xe06d53, 0xf2b84b, 0x7fb685, 0x5d9cec];
    for (let r = 0; r < 4; r++) {
      const arc = add(ms, new THREE.TorusGeometry(0.11 - r * 0.022, 0.011, 10, 20, Math.PI), mat(rCols[r], 0.5), 0.02, 0.425, -0.41);
      arc.rotation.y = Math.PI / 2;
    }
    for (let bl = 0; bl < 4; bl++) {
      rbox(ms, 0.06, 0.06, 0.06, 0.008, mat(rCols[bl], 0.55), 0.02, 0.455 + (bl > 2 ? 0.06 : 0), -0.08 + (bl % 3) * 0.075);
    }
    // Wooden ring stacker on top of shelf
    cyl(ms, 0.010, 0.010, 0.18, 10, birchM, 0.02, msH + 0.09, 0.36);
    for (let k = 0; k < 4; k++) {
      const rg = add(ms, new THREE.TorusGeometry(0.055 - k * 0.009, 0.015, 10, 20), mat(rCols[k], 0.48), 0.02, msH + 0.024 + k * 0.031, 0.36);
      rg.rotation.x = Math.PI / 2;
    }

    // Wooden mini play kitchen along East wall South of shelf at (-4.12, -2.82), facing West (-X)
    const pk = grp(-4.12, 0, -2.82, Math.PI);
    ao(pk, 0.40, 0.74, 0, 0);
    rbox(pk, 0.34, 0.50, 0.68, 0.01, whiteM, 0, 0.25, 0);
    rbox(pk, 0.36, 0.026, 0.70, 0.008, birchM, 0, 0.51, 0);
    box(pk, 0.024, 0.44, 0.68, whiteM, -0.16, 0.74, 0);
    rbox(pk, 0.14, 0.022, 0.66, 0.006, birchM, -0.10, 0.94, 0);
    // Tiny stovetop burners, sink & wooden knobs
    for (const bz of [-0.22, -0.07]) cyl(pk, 0.052, 0.052, 0.008, 18, mat(0x282b30, 0.4), 0.01, 0.526, bz, false);
    box(pk, 0.19, 0.018, 0.22, mSteel, 0.01, 0.522, 0.18, false);
    tube(pk, [[-0.08, 0.52, 0.18], [-0.08, 0.63, 0.18], [-0.01, 0.65, 0.18], [0.01, 0.61, 0.18]], 0.007, mChrome, 14, 8);
    for (let kn = 0; kn < 3; kn++) cyl(pk, 0.016, 0.016, 0.022, 12, birchM, 0.18, 0.44, -0.24 + kn * 0.09).rotation.z = Math.PI / 2;
    rbox(pk, 0.018, 0.26, 0.28, 0.008, mGlass, 0.172, 0.22, -0.15, false);
    cyl(pk, 0.007, 0.007, 0.20, 10, birchM, 0.195, 0.36, -0.15).rotation.x = Math.PI / 2;

    // Pitched-roof wooden dollhouse on North-West side at (-7.12, -0.66), facing South (-Z)
    const dh = grp(-7.12, 0, -0.66, Math.PI);
    ao(dh, 0.78, 0.38, 0, 0);
    const blushM = mat(0xe6b8af, 0.55);
    box(dh, 0.72, 0.68, 0.02, mat(0xf6eee3, 0.7), 0, 0.34, -0.15);
    for (const dx of [-0.35, 0.35]) box(dh, 0.024, 0.68, 0.32, birchM, dx, 0.34, 0);
    for (const dy of [0.014, 0.34, 0.67]) box(dh, 0.72, 0.022, 0.32, birchM, 0, dy, 0);
    box(dh, 0.02, 0.66, 0.30, birchM, 0, 0.34, 0);
    // Pitched gable roof panels
    for (const s of [-1, 1]) {
      const rf = rbox(dh, 0.48, 0.026, 0.36, 0.006, blushM, s * 0.20, 0.80, 0);
      rf.rotation.z = -s * 0.58;
    }
    // Miniature dollhouse bed & table inside
    rbox(dh, 0.20, 0.07, 0.14, 0.01, mat(0x9fc2b2, 0.75), -0.18, 0.39, 0);
    cyl(dh, 0.06, 0.06, 0.09, 12, birchM, 0.18, 0.07, 0);

    // Mini basketball hoop in South-West corner (-7.75, -2.75), facing North-East
    const hp = grp(-7.75, 0, -2.75, Math.PI * 0.25);
    ao(hp, 0.64, 0.74, 0, -0.05);
    rbox(hp, 0.56, 0.12, 0.66, 0.03, mat(0x273449, 0.45), 0, 0.06, -0.05);
    cyl(hp, 0.026, 0.030, 1.78, 14, mat(0x1f2228, 0.4, 0.6), 0, 0.98, -0.14);
    // Backboard with red trim & target square
    const bbY = 1.88;
    rbox(hp, 0.74, 0.48, 0.024, 0.012, whiteM, 0, bbY, 0.02);
    const redM = mat(0xd93829, 0.4);
    box(hp, 0.70, 0.018, 0.006, redM, 0, bbY + 0.21, 0.034, false);
    box(hp, 0.70, 0.018, 0.006, redM, 0, bbY - 0.21, 0.034, false);
    box(hp, 0.018, 0.44, 0.006, redM, -0.34, bbY, 0.034, false);
    box(hp, 0.018, 0.44, 0.006, redM, 0.34, bbY, 0.034, false);
    box(hp, 0.24, 0.17, 0.006, redM, 0, bbY - 0.04, 0.033, false);
    box(hp, 0.20, 0.13, 0.007, whiteM, 0, bbY - 0.04, 0.034, false);
    // Orange TorusGeometry rim & tapered white net
    const rimM = mat(0xff5214, 0.32, 0.25);
    box(hp, 0.08, 0.05, 0.08, rimM, 0, bbY - 0.13, 0.06);
    const rim = add(hp, new THREE.TorusGeometry(0.16, 0.013, 12, 28), rimM, 0, bbY - 0.13, 0.24);
    rim.rotation.x = Math.PI / 2;
    const netM = new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.9, wireframe: true });
    add(hp, new THREE.CylinderGeometry(0.155, 0.095, 0.30, 12, 4, true), netM, 0, bbY - 0.28, 0.24, false, false);
    // Basketball on floor nearby
    add(aptGroup, new THREE.SphereGeometry(0.105, 18, 14), mat(0xd95f18, 0.72), -7.34, 0.105, -2.34);
  }

  return { buildMainBathroomAndLaundry, buildHomeOffice, buildPlayroom };
}
