import * as THREE from 'three';

const SIZE = 512;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function speckle(ctx, S, seed, count, minA, maxA, maxR = 2.2, rgb = [0, 0, 0]) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const a = minA + r() * (maxA - minA);
    ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
    ctx.fillRect(r() * S, r() * S, 1 + r() * maxR, 1 + r() * maxR);
  }
}

function drawWood(ctx, S, { base, grain, dark, planks = 4, seed = 10, gap = 2, bump = false, deck = false }) {
  const r = rng(seed);
  const pw = S / planks;
  ctx.fillStyle = bump ? '#222' : dark;
  ctx.fillRect(0, 0, S, S);

  for (let p = 0; p < planks; p++) {
    const x = p * pw;
    const toneShift = (r() - 0.5) * (bump ? 16 : 18);
    if (bump) {
      const v = Math.round(180 + toneShift);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
    } else {
      ctx.fillStyle = base;
    }
    ctx.fillRect(x + gap * 0.5, 0, pw - gap, S);

    if (!bump) {
      ctx.fillStyle = toneShift > 0
        ? `rgba(255,245,230,${(toneShift / 180).toFixed(3)})`
        : `rgba(30,18,10,${(-toneShift / 180).toFixed(3)})`;
      ctx.fillRect(x + gap * 0.5, 0, pw - gap, S);
    }

    // Longitudinal grain lines
    const lines = deck ? 26 : 38;
    for (let i = 0; i < lines; i++) {
      const gx = x + gap + r() * (pw - gap * 2);
      const amp = 1.5 + r() * 4.5;
      const freq = 0.012 + r() * 0.025;
      const phase = r() * Math.PI * 2;
      ctx.beginPath();
      for (let y = 0; y <= S; y += 16) {
        const ox = Math.sin(y * freq + phase) * amp;
        const px = Math.max(x + gap, Math.min(x + pw - gap, gx + ox));
        if (y === 0) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.strokeStyle = bump
        ? `rgba(${r() > 0.5 ? 230 : 120},${r() > 0.5 ? 230 : 120},${r() > 0.5 ? 230 : 120},${(0.12 + r() * 0.16).toFixed(2)})`
        : grain;
      ctx.globalAlpha = bump ? 1 : 0.14 + r() * 0.28;
      ctx.lineWidth = 0.7 + r() * 1.6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Occasional wood knot
    if (r() > 0.42 && !deck) {
      const kx = x + pw * (0.28 + r() * 0.44);
      const ky = S * (0.15 + r() * 0.7);
      const kr = 4 + r() * 6;
      ctx.save();
      ctx.translate(kx, ky);
      ctx.scale(0.65, 1.8);
      ctx.beginPath();
      ctx.arc(0, 0, kr, 0, Math.PI * 2);
      ctx.fillStyle = bump ? 'rgba(90,90,90,0.45)' : 'rgba(42,26,14,0.28)';
      ctx.fill();
      ctx.strokeStyle = bump ? 'rgba(140,140,140,0.35)' : 'rgba(60,36,18,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Staggered plank cross-joint
    if (!deck) {
      const jy = ((p * 173 + 90) % (S - 60)) + 30;
      ctx.fillStyle = bump ? '#2a2a2a' : dark;
      ctx.fillRect(x, jy, pw, 2);
    }
  }
}

function drawTileGrid(ctx, S, { bg, grout, cols, rows, seed, bump = false, speck = 500 }) {
  const r = rng(seed);
  ctx.fillStyle = bump ? '#282828' : grout;
  ctx.fillRect(0, 0, S, S);
  const tw = S / cols;
  const th = S / rows;
  const g = bump ? 3 : 2.5;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * tw;
      const y = row * th;
      const v = (r() - 0.5) * 10;
      if (bump) {
        const c = Math.round(212 + v);
        ctx.fillStyle = `rgb(${c},${c},${c})`;
      } else {
        ctx.fillStyle = bg;
      }
      ctx.fillRect(x + g * 0.5, y + g * 0.5, tw - g, th - g);
      if (!bump) {
        ctx.fillStyle = v > 0
          ? `rgba(255,255,255,${(v / 140).toFixed(3)})`
          : `rgba(80,72,62,${(-v / 180).toFixed(3)})`;
        ctx.fillRect(x + g * 0.5, y + g * 0.5, tw - g, th - g);
      }
    }
  }
  speckle(ctx, S, seed + 77, speck, 0.02, 0.06, 2.5, bump ? [160, 160, 160] : [130, 122, 112]);
}

function drawPlaster(ctx, S, base, cloudA, cloudB, seed) {
  const r = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 65; i++) {
    const x = r() * S;
    const y = r() * S;
    const rad = 35 + r() * 95;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    const col = r() > 0.5 ? cloudA : cloudB;
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  speckle(ctx, S, seed + 31, 900, 0.015, 0.045, 2, [110, 102, 92]);
}

export function createTextures(renderer) {
  const maxAniso = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);

  function makeTex(drawFn, { srgb = true, repeat = true } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, SIZE);
    const tex = new THREE.CanvasTexture(canvas);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    return tex;
  }

  const TEX = {};

  // --- FLOORS & BUMPS ---
  TEX.tile_light = makeTex((ctx, S) => {
    drawTileGrid(ctx, S, { bg: '#edeae3', grout: '#d2cdc3', cols: 2, rows: 2, seed: 101, speck: 700 });
    // Delicate porcelain mineral wisps
    const r = rng(102);
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = `rgba(185,178,166,${(0.06 + r() * 0.07).toFixed(3)})`;
      ctx.lineWidth = 1 + r() * 3;
      ctx.beginPath();
      const y = r() * S;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(S * 0.33, y + (r() - 0.5) * 40, S * 0.66, y + (r() - 0.5) * 40, S, y + (r() - 0.5) * 20);
      ctx.stroke();
    }
  });

  TEX.tile_bump = makeTex((ctx, S) => {
    drawTileGrid(ctx, S, { bg: '#d4d4d4', grout: '#242424', cols: 2, rows: 2, seed: 101, bump: true, speck: 600 });
  }, { srgb: false });

  TEX.travertine = makeTex((ctx, S) => {
    drawTileGrid(ctx, S, { bg: '#e5dac6', grout: '#c7b99f', cols: 2, rows: 2, seed: 105, speck: 900 });
    const r = rng(106);
    for (let i = 0; i < 90; i++) {
      const y = r() * S;
      ctx.fillStyle = r() > 0.45
        ? `rgba(190,172,145,${(0.08 + r() * 0.14).toFixed(3)})`
        : `rgba(248,242,230,${(0.1 + r() * 0.14).toFixed(3)})`;
      ctx.fillRect(0, y, S, 1.5 + r() * 6);
    }
    // Natural honed limestone pores
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = `rgba(130,114,90,${(0.12 + r() * 0.16).toFixed(3)})`;
      ctx.fillRect(r() * S, r() * S, 4 + r() * 14, 1 + r() * 1.8);
    }
  });

  TEX.wood_oak = makeTex((ctx, S) => {
    drawWood(ctx, S, { base: '#d4b48a', grain: '#9b764d', dark: '#8d6b45', planks: 4, seed: 201 });
  });

  TEX.wood_walnut = makeTex((ctx, S) => {
    drawWood(ctx, S, { base: '#5a3f2e', grain: '#2e1d13', dark: '#24160e', planks: 4, seed: 202 });
  });

  TEX.wood_teak = makeTex((ctx, S) => {
    drawWood(ctx, S, { base: '#b5703a', grain: '#77421c', dark: '#5b3012', planks: 4, seed: 203 });
  });

  TEX.wood_deck = makeTex((ctx, S) => {
    drawWood(ctx, S, { base: '#9d744d', grain: '#6a4a2d', dark: '#261b12', planks: 6, seed: 204, gap: 6, deck: true });
  });

  TEX.wood_bump = makeTex((ctx, S) => {
    drawWood(ctx, S, { base: '#bdbdbd', grain: '#888', dark: '#222', planks: 4, seed: 201, bump: true });
  }, { srgb: false });

  // --- WALLS & BUMPS ---
  TEX.plaster_smooth = makeTex((ctx, S) => {
    drawPlaster(ctx, S, '#f4f2ec', 'rgba(255,255,255,0.22)', 'rgba(215,208,196,0.14)', 301);
  });

  TEX.plaster_warm = makeTex((ctx, S) => {
    drawPlaster(ctx, S, '#eee5d7', 'rgba(255,248,236,0.28)', 'rgba(196,177,150,0.2)', 302);
  });

  TEX.concrete = makeTex((ctx, S) => {
    drawPlaster(ctx, S, '#a9a69f', 'rgba(220,218,212,0.22)', 'rgba(95,93,88,0.22)', 303);
    // Board-formed horizontal formwork seams & tie-rod holes
    ctx.fillStyle = 'rgba(65,64,60,0.28)';
    for (let y = 128; y < S; y += 128) ctx.fillRect(0, y, S, 2);
    for (let y = 64; y < S; y += 128) {
      for (const x of [128, 384]) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(62,60,56,0.45)';
        ctx.fill();
      }
    }
    speckle(ctx, S, 304, 1400, 0.03, 0.09, 2.5, [60, 58, 54]);
  });

  TEX.concrete_bump = makeTex((ctx, S) => {
    drawPlaster(ctx, S, '#9a9a9a', 'rgba(220,220,220,0.3)', 'rgba(70,70,70,0.3)', 303);
    ctx.fillStyle = '#303030';
    for (let y = 128; y < S; y += 128) ctx.fillRect(0, y, S, 3);
    for (let y = 64; y < S; y += 128) {
      for (const x of [128, 384]) {
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#262626';
        ctx.fill();
      }
    }
    speckle(ctx, S, 305, 1600, 0.05, 0.14, 2.5, [40, 40, 40]);
  }, { srgb: false });

  TEX.slats = makeTex((ctx, S) => {
    const r = rng(310);
    ctx.fillStyle = '#232220';
    ctx.fillRect(0, 0, S, S);
    const count = 16;
    const step = S / count;
    const slatW = step * 0.68;
    for (let i = 0; i < count; i++) {
      const x = i * step + (step - slatW) * 0.5;
      const g = ctx.createLinearGradient(x, 0, x + slatW, 0);
      g.addColorStop(0, '#b58858');
      g.addColorStop(0.5, '#cfa474');
      g.addColorStop(1, '#a97d4f');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, slatW, S);
      // Subtle grain
      ctx.fillStyle = 'rgba(85,55,28,0.16)';
      for (let k = 0; k < 5; k++) ctx.fillRect(x + r() * slatW, 0, 1.2, S);
    }
  });

  TEX.slats_bump = makeTex((ctx, S) => {
    ctx.fillStyle = '#181818';
    ctx.fillRect(0, 0, S, S);
    const count = 16;
    const step = S / count;
    const slatW = step * 0.68;
    for (let i = 0; i < count; i++) {
      const x = i * step + (step - slatW) * 0.5;
      const g = ctx.createLinearGradient(x, 0, x + slatW, 0);
      g.addColorStop(0, '#bcbcbc');
      g.addColorStop(0.15, '#efefef');
      g.addColorStop(0.85, '#efefef');
      g.addColorStop(1, '#bcbcbc');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, slatW, S);
    }
  }, { srgb: false });

  TEX.bath_tile = makeTex((ctx, S) => {
    drawTileGrid(ctx, S, { bg: '#eceae4', grout: '#ccc9c0', cols: 4, rows: 8, seed: 320, speck: 450 });
  });

  TEX.marble = makeTex((ctx, S) => {
    const r = rng(330);
    ctx.fillStyle = '#f6f4ef';
    ctx.fillRect(0, 0, S, S);
    drawPlaster(ctx, S, '#f6f4ef', 'rgba(255,255,255,0.2)', 'rgba(218,213,204,0.16)', 331);
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      let x = r() * S;
      let y = 0;
      ctx.moveTo(x, y);
      const warm = r() > 0.72;
      ctx.strokeStyle = warm
        ? `rgba(176,158,132,${(0.09 + r() * 0.14).toFixed(3)})`
        : `rgba(138,140,144,${(0.08 + r() * 0.18).toFixed(3)})`;
      ctx.lineWidth = 0.8 + r() * 3.2;
      for (let s = 1; s <= 12; s++) {
        y = (s / 12) * S;
        x += (r() - 0.35) * 65;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });

  // --- FABRICS & RUGS ---
  TEX.fabric_bump = makeTex((ctx, S) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);
    const step = 4;
    for (let y = 0; y < S; y += step) {
      ctx.fillStyle = (y / step) % 2 === 0 ? 'rgba(235,235,235,0.35)' : 'rgba(40,40,40,0.35)';
      ctx.fillRect(0, y, S, 2);
    }
    for (let x = 0; x < S; x += step) {
      ctx.fillStyle = (x / step) % 2 === 0 ? 'rgba(230,230,230,0.32)' : 'rgba(45,45,45,0.32)';
      ctx.fillRect(x, 0, 2, S);
    }
    speckle(ctx, S, 401, 1400, 0.05, 0.12, 2, [255, 255, 255]);
  }, { srgb: false });

  TEX.leather_bump = makeTex((ctx, S) => {
    const r = rng(402);
    ctx.fillStyle = '#8c8c8c';
    ctx.fillRect(0, 0, S, S);
    // Pebbled leather cells
    for (let i = 0; i < 1800; i++) {
      const x = r() * S;
      const y = r() * S;
      const rad = 2.5 + r() * 4.5;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle = r() > 0.5 ? 'rgba(210,210,210,0.18)' : 'rgba(65,65,65,0.16)';
      ctx.fill();
    }
    // Subtle natural creases
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      const x0 = r() * S;
      const y0 = r() * S;
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + (r() - 0.5) * 90, y0 + (r() - 0.5) * 90, x0 + (r() - 0.5) * 160, y0 + (r() - 0.5) * 160);
      ctx.strokeStyle = 'rgba(40,40,40,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }, { srgb: false });

  TEX.rug_minimal = makeTex((ctx, S) => {
    ctx.fillStyle = '#e7e2d8';
    ctx.fillRect(0, 0, S, S);
    speckle(ctx, S, 410, 2200, 0.03, 0.08, 2.2, [145, 138, 126]);
    ctx.strokeStyle = '#6c6860';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, S - 52, S - 52);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(72,74,78,0.45)';
    for (let i = 1; i <= 4; i++) {
      const y = 26 + ((S - 52) / 5) * i;
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(S - 48, y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(S * 0.34, 48);
    ctx.lineTo(S * 0.34, S - 48);
    ctx.moveTo(S * 0.66, 48);
    ctx.lineTo(S * 0.66, S - 48);
    ctx.stroke();
  }, { repeat: false });

  TEX.rug_jute = makeTex((ctx, S) => {
    const r = rng(411);
    ctx.fillStyle = '#c8aa7e';
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 8) {
      for (let x = 0; x < S; x += 16) {
        const off = ((y / 8) % 2) * 8;
        ctx.fillStyle = r() > 0.5 ? 'rgba(150,118,76,0.36)' : 'rgba(225,204,168,0.36)';
        ctx.fillRect((x + off) % S, y, 14, 6);
      }
    }
    ctx.strokeStyle = '#9b7b50';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, S - 14, S - 14);
  }, { repeat: false });

  TEX.rug_coastal = makeTex((ctx, S) => {
    ctx.fillStyle = '#efe9dc';
    ctx.fillRect(0, 0, S, S);
    const bands = [
      [42, 18, '#c7704c'],
      [70, 10, '#7c8a6e'],
      [S - 60, 18, '#c7704c'],
      [S - 80, 10, '#7c8a6e'],
    ];
    for (const [y, h, c] of bands) {
      ctx.fillStyle = c;
      ctx.fillRect(22, y, S - 44, h);
    }
    // Woven diamond motifs
    ctx.strokeStyle = '#6f9a94';
    ctx.lineWidth = 3;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const cx = 86 + col * 112;
        const cy = 145 + row * 110;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 28);
        ctx.lineTo(cx + 34, cy);
        ctx.lineTo(cx, cy + 28);
        ctx.lineTo(cx - 34, cy);
        ctx.closePath();
        ctx.stroke();
      }
    }
    speckle(ctx, S, 412, 1600, 0.03, 0.07, 2, [130, 118, 100]);
  }, { repeat: false });

  TEX.rug_industrial = makeTex((ctx, S) => {
    drawPlaster(ctx, S, '#4a4b4e', 'rgba(158,92,52,0.22)', 'rgba(30,32,36,0.35)', 413);
    ctx.strokeStyle = 'rgba(204,178,142,0.35)';
    ctx.lineWidth = 10;
    ctx.strokeRect(28, 28, S - 56, S - 56);
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, S - 96, S - 96);
    // Faded vintage medallion
    ctx.save();
    ctx.translate(S / 2, S / 2);
    ctx.fillStyle = 'rgba(158,86,46,0.34)';
    ctx.beginPath();
    ctx.moveTo(0, -110);
    ctx.lineTo(85, 0);
    ctx.lineTo(0, 110);
    ctx.lineTo(-85, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(218,198,170,0.38)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    speckle(ctx, S, 414, 2400, 0.04, 0.12, 2.5, [215, 208, 198]);
  }, { repeat: false });

  TEX.rug_midcentury = makeTex((ctx, S) => {
    ctx.fillStyle = '#f0e9da';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#1f5a60';
    ctx.fillRect(36, 36, 200, 220);
    ctx.fillStyle = '#d49a2a';
    ctx.beginPath();
    ctx.arc(345, 160, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b95835';
    ctx.fillRect(256, 286, 220, 190);
    ctx.fillStyle = '#25282c';
    ctx.beginPath();
    ctx.arc(146, 382, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#25282c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(36, 272);
    ctx.lineTo(S - 36, 272);
    ctx.stroke();
    speckle(ctx, S, 415, 1400, 0.02, 0.06, 2, [120, 110, 95]);
  }, { repeat: false });

  // --- ARTWORKS & APARTMENT DETAILS ---
  TEX.art_minimal = makeTex((ctx, S) => {
    // Expressive green-dress figurative painting on warm linen
    drawPlaster(ctx, S, '#f3efe6', 'rgba(255,252,246,0.35)', 'rgba(218,208,192,0.22)', 501);
    // Soft ochre/sage painterly backdrop wash
    const bg = ctx.createRadialGradient(S * 0.52, S * 0.45, 20, S * 0.52, S * 0.5, 240);
    bg.addColorStop(0, 'rgba(212,196,170,0.35)');
    bg.addColorStop(1, 'rgba(243,239,230,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);
    // Flowing emerald-sage dress
    ctx.fillStyle = '#2d6a56';
    ctx.beginPath();
    ctx.moveTo(235, 190);
    ctx.bezierCurveTo(205, 285, 155, 390, 138, 472);
    ctx.lineTo(368, 472);
    ctx.bezierCurveTo(352, 375, 310, 278, 284, 190);
    ctx.closePath();
    ctx.fill();
    // Highlight folds on dress
    ctx.fillStyle = 'rgba(98,158,132,0.55)';
    ctx.beginPath();
    ctx.moveTo(255, 205);
    ctx.bezierCurveTo(240, 305, 215, 395, 210, 470);
    ctx.lineTo(290, 470);
    ctx.bezierCurveTo(286, 375, 276, 290, 272, 205);
    ctx.closePath();
    ctx.fill();
    // Shoulders, neck & head
    ctx.fillStyle = '#d9b59a';
    ctx.beginPath();
    ctx.ellipse(258, 132, 24, 30, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(247, 156, 22, 36);
    // Dark expressive hair
    ctx.fillStyle = '#23201e';
    ctx.beginPath();
    ctx.arc(254, 122, 28, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(286, 162);
    ctx.quadraticCurveTo(256, 146, 224, 162);
    ctx.closePath();
    ctx.fill();
    // Gestural charcoal contour lines
    ctx.strokeStyle = 'rgba(30,34,32,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(234, 192);
    ctx.quadraticCurveTo(188, 325, 150, 468);
    ctx.moveTo(286, 192);
    ctx.quadraticCurveTo(328, 325, 360, 468);
    ctx.stroke();
  }, { repeat: false });

  TEX.art_minimal_2 = makeTex((ctx, S) => {
    // Expressive blue figurative companion painting
    drawPlaster(ctx, S, '#f2efe8', 'rgba(255,253,248,0.35)', 'rgba(210,214,220,0.22)', 502);
    // Deep slate/cobalt draped figure
    ctx.fillStyle = '#2b4c6f';
    ctx.beginPath();
    ctx.moveTo(222, 185);
    ctx.bezierCurveTo(175, 270, 156, 375, 165, 470);
    ctx.lineTo(356, 470);
    ctx.bezierCurveTo(366, 365, 328, 268, 290, 185);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(116,158,196,0.52)';
    ctx.beginPath();
    ctx.moveTo(248, 200);
    ctx.bezierCurveTo(225, 295, 232, 390, 245, 468);
    ctx.lineTo(318, 468);
    ctx.bezierCurveTo(308, 370, 296, 285, 276, 200);
    ctx.closePath();
    ctx.fill();
    // Head & serene profile
    ctx.fillStyle = '#d7b296';
    ctx.beginPath();
    ctx.ellipse(256, 134, 24, 29, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(245, 156, 22, 32);
    ctx.fillStyle = '#1f232b';
    ctx.beginPath();
    ctx.arc(260, 124, 28, Math.PI * 0.9, Math.PI * 2.2);
    ctx.fill();
    // Minimalist cobalt gesture arc
    ctx.strokeStyle = 'rgba(32,56,84,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 270, 168, -0.6, 1.4);
    ctx.stroke();
  }, { repeat: false });

  TEX.art_japandi = makeTex((ctx, S) => {
    drawPlaster(ctx, S, '#ece4d6', 'rgba(255,250,242,0.3)', 'rgba(182,162,135,0.22)', 503);
    // Wabi-sabi clay arch
    ctx.fillStyle = '#c4a784';
    ctx.beginPath();
    ctx.arc(256, 250, 130, Math.PI, 0);
    ctx.lineTo(386, 440);
    ctx.lineTo(126, 440);
    ctx.closePath();
    ctx.fill();
    // Sumi-e enso brushstroke
    ctx.strokeStyle = '#2d2925';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(256, 240, 108, 0.35, Math.PI * 1.92);
    ctx.stroke();
  }, { repeat: false });

  TEX.art_med = makeTex((ctx, S) => {
    const sky = ctx.createLinearGradient(0, 0, 0, S * 0.65);
    sky.addColorStop(0, '#f4e7d2');
    sky.addColorStop(1, '#e8c49a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, S, S);
    // Calm Mediterranean sea
    ctx.fillStyle = '#5e8f96';
    ctx.fillRect(0, 310, S, 110);
    // Warm sunlit terracotta wall arch framing the view
    ctx.fillStyle = '#c97652';
    ctx.fillRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(256, 220, 148, Math.PI, 0);
    ctx.lineTo(404, 445);
    ctx.lineTo(108, 445);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = sky;
    ctx.fillRect(100, 60, 320, 260);
    ctx.fillStyle = '#5b8f96';
    ctx.fillRect(100, 300, 320, 150);
    ctx.fillStyle = '#f5d996';
    ctx.beginPath();
    ctx.arc(256, 235, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, { repeat: false });

  TEX.art_industrial = makeTex((ctx, S) => {
    drawPlaster(ctx, S, '#303236', 'rgba(92,94,98,0.35)', 'rgba(18,19,22,0.45)', 505);
    ctx.fillStyle = 'rgba(186,102,48,0.75)';
    ctx.fillRect(72, 130, 190, 260);
    ctx.fillStyle = 'rgba(222,216,204,0.82)';
    ctx.fillRect(210, 88, 220, 170);
    ctx.fillStyle = 'rgba(24,25,28,0.85)';
    ctx.fillRect(160, 220, 260, 95);
    ctx.strokeStyle = '#d48b52';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 420);
    ctx.lineTo(448, 92);
    ctx.stroke();
  }, { repeat: false });

  TEX.art_midcentury = makeTex((ctx, S) => {
    ctx.fillStyle = '#f3ede0';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#1f5a60';
    ctx.beginPath();
    ctx.arc(195, 220, 125, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d49a2a';
    ctx.beginPath();
    ctx.arc(325, 290, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c45b38';
    ctx.fillRect(110, 320, 155, 135);
    ctx.fillStyle = '#202226';
    ctx.beginPath();
    ctx.arc(315, 135, 44, 0, Math.PI * 2);
    ctx.fill();
  }, { repeat: false });

  TEX.art_poppy = makeTex((ctx, S) => {
    drawPlaster(ctx, S, '#f6f1e6', 'rgba(255,252,246,0.35)', 'rgba(224,214,196,0.2)', 507);
    // Olive stem & bud
    ctx.strokeStyle = '#4f6a46';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(252, 485);
    ctx.quadraticCurveTo(234, 360, 262, 232);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(246, 385);
    ctx.quadraticCurveTo(185, 345, 154, 305);
    ctx.stroke();
    // Vivid crimson & vermilion poppy petals
    const petals = [
      [256, 175, 76, 62, -0.2, '#c8201e'],
      [195, 225, 78, 60, 0.35, '#de2c22'],
      [318, 222, 78, 60, -0.35, '#e33626'],
      [256, 265, 82, 58, 0.08, '#b51a19'],
    ];
    for (const [x, y, rx, ry, rot, col] of petals) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Velvet dark center & golden stamens
    ctx.fillStyle = '#1b1718';
    ctx.beginPath();
    ctx.arc(256, 222, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e6c35a';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(256 + Math.cos(a) * 34, 222 + Math.sin(a) * 34, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: false });

  TEX.photo_grid = makeTex((ctx, S) => {
    // 2x4 B&W family/architectural photo wall
    ctx.fillStyle = '#f2efe9';
    ctx.fillRect(0, 0, S, S);
    const cols = 4;
    const rows = 2;
    const padX = 24;
    const padY = 48;
    const gap = 16;
    const fw = (S - padX * 2 - gap * (cols - 1)) / cols;
    const fh = (S - padY * 2 - gap * (rows - 1)) / rows;
    const r = rng(510);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = padX + col * (fw + gap);
        const y = padY + row * (fh + gap);
        // Black frame + white mat
        ctx.fillStyle = '#1e1f22';
        ctx.fillRect(x, y, fw, fh);
        ctx.fillStyle = '#f8f7f4';
        ctx.fillRect(x + 5, y + 5, fw - 10, fh - 10);
        // B&W photo interior
        const ix = x + 13;
        const iy = y + 13;
        const iw = fw - 26;
        const ih = fh - 26;
        const g = ctx.createLinearGradient(ix, iy, ix, iy + ih);
        g.addColorStop(0, '#d8d8d8');
        g.addColorStop(0.58, '#8a8a8a');
        g.addColorStop(1, '#2c2c2c');
        ctx.fillStyle = g;
        ctx.fillRect(ix, iy, iw, ih);
        // Simple monochrome subject variation
        ctx.fillStyle = '#1d1d1d';
        const mode = (row * cols + col) % 4;
        if (mode === 0) {
          ctx.beginPath();
          ctx.arc(ix + iw * 0.5, iy + ih * 0.42, iw * 0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(ix + iw * 0.25, iy + ih * 0.62, iw * 0.5, ih * 0.38);
        } else if (mode === 1) {
          ctx.fillRect(ix + iw * 0.12, iy + ih * 0.3, iw * 0.32, ih * 0.7);
          ctx.fillRect(ix + iw * 0.54, iy + ih * 0.18, iw * 0.34, ih * 0.82);
        } else if (mode === 2) {
          ctx.beginPath();
          ctx.moveTo(ix, iy + ih);
          ctx.lineTo(ix + iw * 0.38, iy + ih * 0.42);
          ctx.lineTo(ix + iw * 0.72, iy + ih * 0.62);
          ctx.lineTo(ix + iw, iy + ih * 0.32);
          ctx.lineTo(ix + iw, iy + ih);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(ix + iw * (0.35 + r() * 0.3), iy + ih * 0.45, iw * 0.24, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, { repeat: false });

  TEX.mamad_door = makeTex((ctx, S) => {
    // White steel Mamad door with subtle bevel and photo magnets
    ctx.fillStyle = '#f2f1ed';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#d4d1c9';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, S - 24, S - 24);
    ctx.strokeStyle = '#e0ddd6';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, S - 68, S - 68);
    // Heavy Mamad handle backplate on right
    ctx.fillStyle = '#c8c6c0';
    ctx.fillRect(S - 72, S * 0.46, 26, 86);
    ctx.fillStyle = '#9e9c96';
    ctx.fillRect(S - 104, S * 0.5, 44, 14);
    // Photo magnets & little snapshots stuck to steel door
    const magnets = [
      [118, 128, 72, 86, -0.06, '#5b8fa6', '#d85a4a'],
      [212, 114, 78, 64, 0.05, '#7e9a70', '#e0b248'],
      [148, 236, 82, 62, 0.04, '#c78862', '#3a6e8c'],
      [256, 212, 68, 84, -0.08, '#8a7ca8', '#d96b52'],
      [194, 326, 74, 58, -0.03, '#4f7a6e', '#e5a93c'],
    ];
    for (const [x, y, w, h, rot, imgCol, pinCol] of magnets) {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = imgCol;
      ctx.fillRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 18);
      ctx.fillStyle = pinCol;
      ctx.beginPath();
      ctx.arc(0, -h / 2 + 5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }, { repeat: false });

  TEX.tv_screen = makeTex((ctx, S) => {
    // Architectural sunset art (Frame-TV ambient mode)
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#1e2c48');
    g.addColorStop(0.38, '#7a4b68');
    g.addColorStop(0.68, '#e27d58');
    g.addColorStop(0.86, '#f6be70');
    g.addColorStop(1, '#26232c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // Glowing sun disc
    ctx.fillStyle = '#fff0c2';
    ctx.beginPath();
    ctx.arc(S * 0.62, S * 0.62, 54, 0, Math.PI * 2);
    ctx.fill();
    // Minimalist Bauhaus architectural silhouette
    ctx.fillStyle = '#1b1d26';
    ctx.fillRect(0, S * 0.78, S, S * 0.22);
    ctx.fillRect(46, S * 0.44, 130, S * 0.36);
    ctx.fillRect(190, S * 0.56, 95, S * 0.24);
    ctx.fillRect(365, S * 0.5, 110, S * 0.3);
    // Warm lit architectural windows
    ctx.fillStyle = 'rgba(255,214,142,0.8)';
    for (let row = 0; row < 4; row++) {
      ctx.fillRect(68, S * 0.49 + row * 28, 86, 10);
    }
  }, { repeat: false });

  TEX.monitor_ui = makeTex((ctx, S) => {
    // Crisp dark IDE screen
    ctx.fillStyle = '#13161c';
    ctx.fillRect(0, 0, S, S);
    // Top titlebar & tabs
    ctx.fillStyle = '#1b1f28';
    ctx.fillRect(0, 0, S, 30);
    for (const [i, col] of ['#ff5f56', '#ffbd2e', '#27c93f'].entries()) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(16 + i * 16, 15, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sidebar file tree
    ctx.fillStyle = '#171b23';
    ctx.fillRect(0, 30, 108, S - 52);
    const r = rng(520);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i === 3 ? '#2a3344' : 'transparent';
      if (i === 3) ctx.fillRect(0, 44 + i * 22, 108, 18);
      ctx.fillStyle = i === 3 ? '#7cc4ff' : '#6c768a';
      ctx.fillRect(16 + (i % 3 === 0 ? 0 : 10), 49 + i * 22, 42 + r() * 34, 7);
    }
    // Syntax-highlighted code lines
    const syntax = ['#c792ea', '#82aaff', '#c3e88d', '#f78c6c', '#89ddff', '#d6deeb'];
    for (let line = 0; line < 18; line++) {
      const y = 48 + line * 17;
      ctx.fillStyle = '#424b5d';
      ctx.fillRect(120, y, 14, 6);
      let x = 148 + (line % 4) * 14;
      const tokens = 2 + Math.floor(r() * 4);
      for (let t = 0; t < tokens; t++) {
        const w = 18 + r() * 54;
        if (x + w > S - 52) break;
        ctx.fillStyle = syntax[Math.floor(r() * syntax.length)];
        ctx.fillRect(x, y, w, 7);
        x += w + 8;
      }
    }
    // Bottom terminal panel
    ctx.fillStyle = '#101319';
    ctx.fillRect(108, S - 134, S - 108, 112);
    ctx.fillStyle = '#252b37';
    ctx.fillRect(108, S - 134, S - 108, 2);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === 0 ? '#7ee787' : '#8b949e';
      ctx.fillRect(124, S - 114 + i * 20, 90 + r() * 210, 7);
    }
    // Status bar
    ctx.fillStyle = '#2359a8';
    ctx.fillRect(0, S - 22, S, 22);
  }, { repeat: false });

  TEX.clock_face = makeTex((ctx, S) => {
    // Transparent minimalist wall clock
    ctx.clearRect(0, 0, S, S);
    const c = S / 2;
    const rad = S * 0.44;
    ctx.strokeStyle = 'rgba(38,40,44,0.85)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(c, c, rad, 0, Math.PI * 2);
    ctx.stroke();
    // 12 crisp hour markers
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const inner = i % 3 === 0 ? rad - 36 : rad - 20;
      ctx.lineWidth = i % 3 === 0 ? 7 : 3.5;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
      ctx.lineTo(c + Math.cos(a) * (rad - 8), c + Math.sin(a) * (rad - 8));
      ctx.stroke();
    }
    // Hands (~10:10)
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1f2124';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c - 95, c - 58);
    ctx.stroke();
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + 128, c - 78);
    ctx.stroke();
    ctx.fillStyle = '#c85a3a';
    ctx.beginPath();
    ctx.arc(c, c, 11, 0, Math.PI * 2);
    ctx.fill();
  }, { repeat: false });

  TEX.kids_wall_dots = makeTex((ctx, S) => {
    // Subtle pastel polka dots on transparent background (tiles cleanly)
    ctx.clearRect(0, 0, S, S);
    const palette = [
      'rgba(154,178,168,0.42)',
      'rgba(216,174,148,0.42)',
      'rgba(212,188,128,0.42)',
      'rgba(164,176,196,0.42)',
      'rgba(196,158,158,0.40)',
    ];
    const cols = 4;
    const rows = 4;
    const cw = S / cols;
    const ch = S / rows;
    let idx = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cx = (col + 0.5 + (row % 2 === 0 ? 0 : 0.5)) * cw % S;
        const cy = (row + 0.5) * ch;
        ctx.fillStyle = palette[idx++ % palette.length];
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  TEX.ao_shadow = makeTex((ctx, S) => {
    // Soft radial contact shadow
    ctx.clearRect(0, 0, S, S);
    const c = S / 2;
    const g = ctx.createRadialGradient(c, c, S * 0.04, c, c, S * 0.48);
    g.addColorStop(0, 'rgba(0,0,0,0.58)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }, { srgb: false, repeat: false });

  // --- SKIES ---
  TEX.sky_sunset = makeTex((ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#1c2a4a');
    g.addColorStop(0.32, '#5a4e76');
    g.addColorStop(0.58, '#d47c62');
    g.addColorStop(0.76, '#f6b874');
    g.addColorStop(1, '#ffe4b2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // Soft golden sun glow
    const sun = ctx.createRadialGradient(S * 0.5, S * 0.72, 10, S * 0.5, S * 0.72, 180);
    sun.addColorStop(0, 'rgba(255,246,214,0.92)');
    sun.addColorStop(0.35, 'rgba(255,198,128,0.45)');
    sun.addColorStop(1, 'rgba(255,160,100,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, S, S);
    // Wispy lit clouds
    const r = rng(601);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(255,214,174,${(0.08 + r() * 0.12).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(r() * S, S * (0.28 + r() * 0.34), 45 + r() * 90, 6 + r() * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: false });

  TEX.sky_day = makeTex((ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#3a7bc8');
    g.addColorStop(0.45, '#7cb4e8');
    g.addColorStop(0.8, '#c6e2f7');
    g.addColorStop(1, '#edf5fb');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    const r = rng(602);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = `rgba(255,255,255,${(0.14 + r() * 0.18).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(r() * S, S * (0.22 + r() * 0.42), 40 + r() * 85, 10 + r() * 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: false });

  TEX.sky_night = makeTex((ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#070b18');
    g.addColorStop(0.55, '#111b34');
    g.addColorStop(0.85, '#1d2b4a');
    g.addColorStop(1, '#2b3957');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // Crisp stars
    const r = rng(603);
    for (let i = 0; i < 180; i++) {
      const a = 0.25 + r() * 0.75;
      const rad = 0.6 + r() * 1.4;
      ctx.fillStyle = `rgba(235,244,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(r() * S, r() * S * 0.76, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soft crescent moon
    ctx.fillStyle = '#f4f0dc';
    ctx.beginPath();
    ctx.arc(S * 0.74, S * 0.24, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c1326';
    ctx.beginPath();
    ctx.arc(S * 0.74 + 7, S * 0.24 - 4, 16, 0, Math.PI * 2);
    ctx.fill();
  }, { repeat: false });

  return TEX;
}
