# Tel Aviv 3D Walkable Apartment

**Live Demo (GitHub Pages):** https://erenburgeli.github.io/apartment-3d-walkthrough/

A photorealistic, interactive Three.js (r187) 3D apartment walkthrough set against a Tel Aviv golden-hour skyline. Walk freely through every room, switch interior design themes per room in real time, orbit in 3D Dollhouse mode, run a guided spline tour, and export WebM video directly from the browser.

## 5 Per-Room Interior Design Versions

Press **1–5** or click any style card in the right-hand panel to restyle the room you are standing in (or use **Apply All Rooms** / **Mix Designs**):

1. **Modern Minimalist** — Gallery-white walls, large-format pale porcelain tiles, pale European oak, matte black hardware, and a white quartz waterfall island.
2. **Warm Japandi** — Vertical oak acoustic slat accent walls, honey-oak wide planks, bouclé oatmeal seating, honed travertine, and rice-paper lantern pendants.
3. **Mediterranean Coastal** — Hand-troweled limewash plaster, honed travertine limestone, sage-olive cabinetry, brushed brass hardware, and woven rattan pendants.
4. **Industrial Loft** — Board-formed concrete walls, smoked dark walnut planks, cognac leather sectional, blackened steel framing, and wire-cage Edison pendants.
5. **Mid-Century Modern** — Eggshell & sage-teal walls, golden teak planks, deep teal velvet seating, mustard ochre accents, and a brushed brass Sputnik chandelier.

## Controls

- **Walk:** `W A S D` or `Arrow Keys` (`Shift` to walk faster)
- **Look:** Click-and-drag on the canvas, or click **FPS Lock** for pointer-locked mouse look (`Esc` to unlock)
- **View Modes:** Toggle between **Walk** and **3D Dollhouse** (hides ceilings; drag to orbit, scroll to zoom)
- **Lighting Mood:** Switch between **Sunset** (default), **Day**, and **Evening**
- **Navigation:** Click any room chip at the bottom or click directly on the **Floorplan Minimap** to teleport
- **Auto-Tour & Video Export:** Use **Play Tour**, **1x / 1.6x / 2.4x** speed, the clickable progress scrubber, and **Record WebM** to capture and download a 30fps walkthrough video

## Running Locally & GitHub Pages

No build step is required—Three.js r187 is loaded via an ES module import map from jsDelivr CDN.

```bash
# Serve locally from the project directory
npx serve .
# or
python3 -m http.server 8080
```

Then open `http://localhost:8080` in a modern browser. For **GitHub Pages**, push the repository and enable Pages from the root branch (`index.html`).
