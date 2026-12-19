// Interior design themes, apartment room bounds, and spatial room detection
// for the Tel Aviv 3D walkable apartment walkthrough.

export const STYLES = [
  {
    id: 'minimalist',
    name: 'Modern Minimalist',
    subtitle: 'Tel Aviv Gallery Contemporary',
    desc: 'Crisp warm gallery white walls, large-format pale porcelain tiles, pale natural oak, matte black architectural hardware, light warm-grey sectional, and a white quartz island with oak waterfall sides.',
    swatches: ['#f5f3ee', '#d8c3a5', '#2a3441'],
    wall: '#f5f3ee',
    accentWall: '#ece8df',
    ceiling: '#faf9f6',
    floorType: 'tile_light',
    wood: '#d8be98',
    woodDark: '#8b7052',
    metal: '#1f2124',
    metalRough: 0.42,
    metalness: 0.78,
    sofa: '#d8d5ce',
    sofaRough: 0.88,
    accent: '#2c3b4d',
    cushion: '#4f6d63',
    cabinet: '#f7f6f3',
    counter: '#f6f5f2',
    rugType: 'rug_minimal',
    bedSheet: '#f6f5f1',
    bedThrow: '#9ea8a4',
    artType: 'art_minimal',
    wallType: 'plaster_smooth',
    bathTile: '#ebeae5',
    vanity: '#d8be98',
    lightColor: '#fff5e4',
    roomNotes: {
      living: 'Gallery-white walls anchor the light warm-grey sectional, navy-slate and pale oak TV console, and expressive figurative art diptych.',
      balcony: 'Seamless indoor-outdoor flow onto timber decking with matte-black lounge frames overlooking the Tel Aviv skyline.',
      kitchen: 'Handleless glossy white cabinetry paired with a crisp white quartz waterfall island wrapped in pale European oak.',
      hallway: 'Clean architectural sightlines framed by the 2x4 black-and-white family gallery wall and recessed linear illumination.',
      bath: 'Spa-clean large-format porcelain surround, floating pale oak vanity, and matte black architectural fixtures.',
      playroom: 'Bright gallery backdrop keeps colorful toys organized in low white-and-oak cubbies with soft woven floor seating.',
      kids: 'Airy warm-white walls accented with delicate pastel polka dots, pale oak bunk/bed frames, and glossy white wardrobes.',
      office: 'Calm distraction-free workspace in the Mamad safe room featuring a pale oak desk, matte black shelving, and crisp daylighting.',
      master: 'Restful sanctuary with crisp white percale linens, sage-grey throw, pale oak millwork, and glossy white floor-to-ceiling wardrobes.',
    },
  },
  {
    id: 'japandi',
    name: 'Warm Japandi',
    subtitle: 'Zen Oak & Wabi-Sabi Calm',
    desc: 'Natural oak acoustic slat accent walls, honey-oak wide planks, tactile bouclé oatmeal linen seating, honed travertine stone, fluted oak island, rice-paper lantern pendants, and braided jute rugs.',
    swatches: ['#ede5d8', '#c69a6b', '#4d463f'],
    wall: '#efe8dc',
    accentWall: '#d4be9e',
    ceiling: '#f5f0e6',
    floorType: 'wood_oak',
    wood: '#c89b6b',
    woodDark: '#6e5034',
    metal: '#35312d',
    metalRough: 0.48,
    metalness: 0.65,
    sofa: '#e3dacb',
    sofaRough: 0.94,
    accent: '#9c7853',
    cushion: '#7a7568',
    cabinet: '#d5b994',
    counter: '#e2d6c3',
    rugType: 'rug_jute',
    bedSheet: '#f0eae0',
    bedThrow: '#a9927a',
    artType: 'art_japandi',
    wallType: 'plaster_warm',
    bathTile: '#dfd5c5',
    vanity: '#b88c5e',
    lightColor: '#ffedd2',
    roomNotes: {
      living: 'Vertical oak acoustic slats and a low bouclé oatmeal sectional ground the room beneath soft rice-paper lantern light.',
      balcony: 'Warm cedar decking, low slatted teak seating, and serene ceramic planters evoke an urban Japanese engawa.',
      kitchen: 'Fluted honey-oak island topped with honed travertine stone, paired with warm sand-toned minimalist cabinetry.',
      hallway: 'Warm limewash plaster transitions softly past natural timber door casings and hand-woven runners.',
      bath: 'Wabi-sabi travertine tones, warm oak vanity joinery, and bronze-charcoal fixtures create an onsen-inspired retreat.',
      playroom: 'Montessori-inspired natural oak shelving, braided jute floor mats, and warm oatmeal textiles keep playtime serene.',
      kids: 'Honey-oak wide planks paired with muted earth-tone dots, soft oatmeal bedding, and warm wooden storage.',
      office: 'Minimalist joinery desk in solid oak, calm travertine accents, and diffused warm lantern glow for deep focus.',
      master: 'Organic textured plaster, layered raw linen bedding, oak slat headboard backdrop, and grounded timber nightstands.',
    },
  },
  {
    id: 'mediterranean',
    name: 'Mediterranean Coastal',
    subtitle: 'Sun-Washed Levantine Villa',
    desc: 'Hand-troweled warm limewash plaster, honed travertine limestone floors, sage-olive kitchen cabinetry, brushed brass hardware, crisp white linen sofa with terracotta and sea-glass pillows, and woven rattan pendants.',
    swatches: ['#f3eadc', '#7c8a6e', '#c76f4a'],
    wall: '#f2e9db',
    accentWall: '#e6d8c3',
    ceiling: '#f8f3ea',
    floorType: 'travertine',
    wood: '#c9a67c',
    woodDark: '#7d5b3b',
    metal: '#c49f59',
    metalRough: 0.30,
    metalness: 0.88,
    sofa: '#f4f0e8',
    sofaRough: 0.90,
    accent: '#c76f4a',
    cushion: '#6f9a94',
    cabinet: '#7d8c70',
    counter: '#efe7da',
    rugType: 'rug_coastal',
    bedSheet: '#f8f5ef',
    bedThrow: '#c87755',
    artType: 'art_med',
    wallType: 'plaster_warm',
    bathTile: '#e8decb',
    vanity: '#7d8c70',
    lightColor: '#fff1d6',
    roomNotes: {
      living: 'Sun-washed limewash walls and travertine floors brighten the crisp white linen sofa dressed in terracotta and sea-glass cushions.',
      balcony: 'Classic Tel Aviv coastal terrace with woven rattan textures, olive trees in clay pots, and golden Mediterranean light.',
      kitchen: 'Sage-olive shaker cabinetry finished with brushed brass hardware, honed limestone counters, and woven rattan pendants.',
      hallway: 'Soft chalky plaster reflects coastal daylight along travertine limestone tiles toward the sun-filled living area.',
      bath: 'Warm travertine stone walls paired with a sage-olive vanity and luminous brushed brass taps and mirror trim.',
      playroom: 'Airy limewash backdrop with woven baskets, natural linen cushions, and sunlit coastal colors.',
      kids: 'Breezy coastal retreat with warm travertine, sage and terracotta accents, and light timber furnishings.',
      office: 'Relaxed studio atmosphere with sun-bleached oak desk, brass task lamp, and tactile limewash walls.',
      master: 'Crisp white coastal linens layered with a terracotta waffle throw, brushed brass sconces, and warm travertine underfoot.',
    },
  },
  {
    id: 'industrial',
    name: 'Industrial Loft',
    subtitle: 'Raw Concrete & Cognac Leather',
    desc: 'Board-formed exposed concrete walls, dramatic charcoal accent wall, smoked dark walnut planks, distressed cognac leather sofa, blackened steel framing, matte charcoal cabinetry with soapstone island, and cage pendants.',
    swatches: ['#8f8d88', '#33363a', '#9e562e'],
    wall: '#b8b5ae',
    accentWall: '#323539',
    ceiling: '#c9c6bf',
    floorType: 'wood_walnut',
    wood: '#5e4332',
    woodDark: '#36251c',
    metal: '#1d1e20',
    metalRough: 0.38,
    metalness: 0.85,
    sofa: '#96522d',
    sofaRough: 0.56,
    accent: '#b86b35',
    cushion: '#3e444b',
    cabinet: '#2c2f33',
    counter: '#3f4348',
    rugType: 'rug_industrial',
    bedSheet: '#dcd9d2',
    bedThrow: '#4a4d52',
    artType: 'art_industrial',
    wallType: 'concrete',
    bathTile: '#6d7074',
    vanity: '#36251c',
    lightColor: '#ffe6c4',
    roomNotes: {
      living: 'Board-formed concrete and a charcoal feature wall frame the distressed cognac leather sectional and blackened steel accents.',
      balcony: 'Dark weathered timber decking paired with blackened steel lounge chairs and warm Edison filament lighting.',
      kitchen: 'Matte charcoal architectural cabinetry anchored by a dark honed soapstone island and industrial wire-cage pendants.',
      hallway: 'Raw concrete gallery corridor accented by monochrome photography and matte blackened steel hardware.',
      bath: 'Moody slate-grey tilework, smoked walnut floating vanity, and blackened steel fixtures deliver boutique-hotel drama.',
      playroom: 'Textured concrete softened by smoked walnut planks, vintage overdyed rugs, and durable steel-and-wood storage.',
      kids: 'Balanced urban loft look pairing warm walnut flooring and playful wall accents with sturdy dark-framed furniture.',
      office: 'Architectural studio aesthetic with a smoked walnut and blackened steel desk against raw board-formed concrete.',
      master: 'Charcoal accent wall, crisp stone-grey linens, smoked walnut planks, and warm amber bedside Edison glow.',
    },
  },
  {
    id: 'midcentury',
    name: 'Mid-Century Modern',
    subtitle: '1960s Teak, Teal & Brass',
    desc: 'Warm eggshell walls, muted sage-teal accent wall, golden teak wood planks and tapered-leg teak furniture, deep teal velvet sofa, brushed brass Sputnik chandelier, mustard ochre accents, and Bauhaus geometric rugs.',
    swatches: ['#f4efe3', '#235e63', '#d49a2a'],
    wall: '#f4efe2',
    accentWall: '#5c7c79',
    ceiling: '#faf6ec',
    floorType: 'wood_teak',
    wood: '#b56e39',
    woodDark: '#7a4520',
    metal: '#cfab57',
    metalRough: 0.24,
    metalness: 0.92,
    sofa: '#1f5a60',
    sofaRough: 0.78,
    accent: '#d49a2a',
    cushion: '#d49a2a',
    cabinet: '#b56e39',
    counter: '#f3eee2',
    rugType: 'rug_midcentury',
    bedSheet: '#f6f2e8',
    bedThrow: '#d49a2a',
    artType: 'art_midcentury',
    wallType: 'plaster_smooth',
    bathTile: '#e3ebe7',
    vanity: '#b56e39',
    lightColor: '#fff0cf',
    roomNotes: {
      living: 'Deep teal velvet sofa and tapered teak credenza pop against warm eggshell walls, a Bauhaus geometric rug, and brass Sputnik glow.',
      balcony: 'Warm golden teak tones extend outdoors with sculptural mid-century lounge seating and brass-trimmed lanterns.',
      kitchen: 'Rich bookmatched teak cabinetry paired with warm white quartz counters and gleaming brushed brass pulls.',
      hallway: 'Golden teak planks lead past muted sage-teal accents, modernist artwork, and crisp brass architectural lighting.',
      bath: 'Retro-modern seafoam-ivory tile, warm teak vanity with tapered legs, and radiant brushed brass hardware.',
      playroom: 'Playful Bauhaus primary geometry, warm teak shelving, and mustard ochre accents inspire creative play.',
      kids: 'Cheerful mid-century palette with warm teak floors, mustard and teal highlights, and clean modernist lines.',
      office: 'Iconic executive teak desk, brushed brass accents, and muted sage-teal wall create an inspiring design studio.',
      master: 'Sage-teal feature wall behind a warm teak headboard, crisp ivory sheets, mustard ochre throw, and brass globe lamps.',
    },
  },
];

export const STYLE_MAP = Object.fromEntries(STYLES.map((style) => [style.id, style]));

export const ROOMS = [
  {
    id: 'living',
    name: 'Living Room',
    short: 'Living',
    x0: 0.0,
    x1: 4.8,
    z0: 0.0,
    z1: 5.0,
    spawn: [2.4, 1.58, 0.85],
    yaw: 3.14,
  },
  {
    id: 'balcony',
    name: 'Sunset Balcony',
    short: 'Balcony',
    x0: 0.0,
    x1: 4.8,
    z0: 5.0,
    z1: 7.6,
    spawn: [2.4, 1.58, 5.85],
    yaw: 3.14,
  },
  {
    id: 'kitchen',
    name: 'Kitchen & Dining',
    short: 'Kitchen',
    x0: 1.15,
    x1: 4.8,
    z0: -4.6,
    z1: 0.0,
    spawn: [2.2, 1.58, -0.35],
    yaw: -0.35,
  },
  {
    id: 'hallway',
    name: 'Gallery Hallway',
    short: 'Hallway',
    x0: 4.8,
    x1: 9.6,
    z0: -1.25,
    z1: 0.05,
    spawn: [5.4, 1.58, -0.60],
    yaw: -1.57,
  },
  {
    id: 'bath',
    name: 'Main Bath & Laundry',
    short: 'Main Bath',
    x0: 6.2,
    x1: 8.6,
    z0: -5.45,
    z1: -1.25,
    spawn: [7.4, 1.58, -1.80],
    yaw: 0.0,
  },
  {
    id: 'playroom',
    name: 'Playroom (Mamad)',
    short: 'Playroom',
    x0: 8.6,
    x1: 13.2,
    z0: -4.05,
    z1: -1.25,
    spawn: [9.4, 1.58, -1.90],
    yaw: -1.15,
  },
  {
    id: 'office',
    name: 'Home Office',
    short: 'Office',
    x0: 5.0,
    x1: 8.4,
    z0: 0.05,
    z1: 3.6,
    spawn: [7.75, 1.58, 1.70],
    yaw: 1.57,
  },
  {
    id: 'kids',
    name: "Kids' Bedroom",
    short: "Kids' Rm",
    x0: 9.6,
    x1: 13.2,
    z0: 0.05,
    z1: 3.6,
    spawn: [10.25, 1.58, 1.85],
    yaw: -1.57,
  },
  {
    id: 'master',
    name: 'Master Suite',
    short: 'Master',
    x0: 6.2,
    x1: 13.2,
    z0: 3.6,
    z1: 7.2,
    spawn: [9.2, 1.58, 4.20],
    yaw: -2.75,
  },
];

const HALLWAY_NORTH_LEG = { id: 'hallway', x0: 8.4, x1: 9.6, z0: 0.05, z1: 3.6 };
const ENTRANCE_ALCOVE = { id: 'living', x0: 0.0, x1: 1.15, z0: -1.65, z1: 0.0 };

/**
 * Determine which apartment room contains world coordinate (x, z).
 * Handles the L-shaped hallway (including its North leg) and Recessed Entrance
 * Alcove cleanly, and falls back to the nearest room bounding box if standing
 * in a threshold or doorway.
 * @param {number} x
 * @param {number} z
 * @returns {string} Room id
 */
export function detectRoom(x, z) {
  if (x >= 8.4 && x <= 9.6 && z >= 0.05 && z <= 3.6) {
    return 'hallway';
  }
  if (x >= 0 && x <= 1.15 && z >= -1.65 && z <= 0) {
    return 'living';
  }

  for (let i = 0; i < ROOMS.length; i++) {
    const r = ROOMS[i];
    if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) {
      return r.id;
    }
  }

  let bestId = ROOMS[0].id;
  let bestDistSq = Infinity;
  const boxes = [...ROOMS, HALLWAY_NORTH_LEG, ENTRANCE_ALCOVE];
  for (let i = 0; i < boxes.length; i++) {
    const r = boxes[i];
    const cx = Math.max(r.x0, Math.min(x, r.x1));
    const cz = Math.max(r.z0, Math.min(z, r.z1));
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestId = r.id;
    }
  }
  return bestId;
}
