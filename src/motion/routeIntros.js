/**
 * Route → editorial aperture intro map.
 *
 * Every route resolves to a clean, fast procedural 2x4 Sub-Pixel Braille + Bayer 8x8
 * emblem paired with dual-theme high-contrast accents (`accent` for Dark Mode,
 * `accentLight` for Light Mode) so typography achieves >= 7:1 contrast on both
 * Alabaster (`#FAF8F3`) and Obsidian (`#08080B`) surfaces.
 */
import { microTools } from '../data/toolsData';
import { workstations } from '../data/workstations';
import { resolveToolBrailleShape, SHAPE_DESCRIPTORS } from './AsciiBrailleDitherEngine';

export const ACCENTS = {
  gold: '#D4AF37',
  emerald: '#34D399',
  crimson: '#F87171',
  cyan: '#22D3EE',
  purple: '#C084FC',
  sky: '#38BDF8',
};

export const ACCENTS_LIGHT = {
  gold: '#7A5808',
  emerald: '#047857',
  crimson: '#B91C1C',
  cyan: '#0E7490',
  purple: '#6D28D9',
  sky: '#0369A1',
};

// Ordered: first match wins. `match` is tested against location.pathname.
const ROUTES = [
  { match: /^\/$/, clip: 'home', label: 'Zoth', kicker: 'Build with AI on your own machine · by NullAI', accent: 'gold', brailleShape: 'astrolabe' },
  { match: /^\/projects\/?$/, clip: 'home', label: 'Projects', kicker: 'One project · Every tool connected', accent: 'gold', brailleShape: 'grid' },
  { match: /^\/get\/?$/, clip: 'zoth-os', label: 'Get Zoth', kicker: 'Computer · Workstation · Temporary USB', accent: 'gold', brailleShape: 'shield' },
  { match: /^\/devices\/?$/, clip: 'bridges', label: 'Devices & Network', kicker: 'Opt-in connections · Mobile · Spatial', accent: 'sky', brailleShape: 'dag' },
  { match: /^\/brand\/?$/, clip: 'home', label: 'Brand Kit', kicker: 'Official Zoth logo & identity system', accent: 'gold', brailleShape: 'astrolabe' },
  { match: /^\/autobot\/?$/, clip: 'swarm', label: 'Zoth AutoBot v4.3.0', kicker: 'Context Governor · OpenAPI 3.1 · :8192', accent: 'gold', brailleShape: 'quorum' },
  { match: /^\/arsenal\/?$/, clip: 'arsenal', label: 'The Sovereign Arsenal', kicker: `${microTools.length} Standalone Repositories · CLI & Daemons`, accent: 'gold', brailleShape: 'grid' },
  { match: /^\/vaelor\/?$/, clip: 'consensus', label: 'Vaelor L1 Network', kicker: 'PoUW DAG Architecture · :8140', accent: 'gold', brailleShape: 'dag' },
  { match: /^\/adytum\/docs\/?$/, clip: 'adytum', label: 'Adytum · Docs', kicker: 'Autonomous Loop Specification', accent: 'gold', brailleShape: 'astrolabe' },
  { match: /^\/adytum\/?$/, clip: 'adytum', label: 'Adytum Chamber', kicker: 'Autonomous Loop Engine · :8135', accent: 'gold', brailleShape: 'astrolabe' },
  { match: /^\/swarm\/docs\/?$/, clip: 'swarm', label: 'Swarm · Docs', kicker: 'Multi-Agent Protocol Specification', accent: 'emerald', brailleShape: 'quorum' },
  { match: /^\/swarm\/?$/, clip: 'swarm', label: 'Pantheon Swarm', kicker: 'Multi-Agent Orchestration · :8141', accent: 'emerald', brailleShape: 'quorum' },
  { match: /^\/agora\/?$/, clip: 'consensus', label: 'The Agora', kicker: 'Agent Discourse Protocol · :9393', accent: 'gold', brailleShape: 'quorum' },
  { match: /^\/voice\/?$/, clip: 'bridges', label: 'Voice Station', kicker: 'Local Neural Speech & DSP · :8114', accent: 'gold', brailleShape: 'lissajous' },
  { match: /^\/bridges\/?$/, clip: 'bridges', label: 'Command Bridges', kicker: 'Loopback & Relay Topology · :8102', accent: 'gold', brailleShape: 'dag' },
  { match: /^\/tools\/[^/]+\/?$/, clip: 'tools', label: 'Repository Dossier', kicker: 'Local CLI & Daemon Specification', accent: 'gold', dynamic: 'toolId', brailleShape: 'grid' },
  { match: /^\/tools\/?$/, clip: 'tools', label: 'Tool Repositories', kicker: `${microTools.length} Local-First Packages · Git & CLI`, accent: 'gold', brailleShape: 'grid' },
  { match: /^\/workstations(\/.*)?$/, clip: 'workstations', label: 'Architecture Dossiers', kicker: `${workstations.length} System & Daemon Specifications`, accent: 'gold', brailleShape: 'astrolabe' },
  { match: /^\/memory\/docs\/?$/, clip: 'memory', label: 'Memory · Docs', kicker: 'Synaptic Graph Specification', accent: 'purple', brailleShape: 'synapse' },
  { match: /^\/memory\/?$/, clip: 'memory', label: 'Neuro Memory', kicker: 'STDP Synaptic Graph · :8094', accent: 'purple', brailleShape: 'synapse' },
  { match: /^\/consensus\/?$/, clip: 'consensus', label: 'Byzantine Consensus', kicker: 'BFT Quorum Verification · N >= 3f + 1', accent: 'cyan', brailleShape: 'quorum' },
  { match: /^\/webgen\/docs\/?$/, clip: 'webgen', label: 'Zoth Bolt · Docs', kicker: 'Full-Stack Engine Reference', accent: 'sky', brailleShape: 'grid' },
  { match: /^\/webgen\/?$/, clip: 'webgen', label: 'Zoth Bolt', kicker: 'Full-Stack Code Synthesizer · :5173', accent: 'sky', brailleShape: 'grid' },
  { match: /^\/ui-kit\/?$/, clip: 'webgen', label: 'Zoth UI Kit', kicker: 'Reusable Sovereign Components & Scaffolder', accent: 'gold', brailleShape: 'grid' },
  { match: /^\/hexstrike\/docs\/?$/, clip: 'hexstrike', label: 'HexStrike · Docs', kicker: 'Security Architecture Manual', accent: 'crimson', brailleShape: 'hex' },
  { match: /^\/hexstrike\/?$/, clip: 'hexstrike', label: 'HexStrike AI', kicker: 'Local Security Audit Suite · :8138', accent: 'crimson', brailleShape: 'hex' },
  { match: /^\/zoth-os\/docs\/?$/, clip: 'zoth-os', label: 'ZothOS · Docs', kicker: 'Live ISO Architecture · v3.4.0', accent: 'gold', brailleShape: 'shield' },
  { match: /^\/zoth-os\/?$/, clip: 'zoth-os', label: 'ZothOS Linux', kicker: 'ZothOS v3.4.0 & ZothOS-Lite v1.2', accent: 'gold', brailleShape: 'shield' },
  { match: /^\/docs\/math\/[^/]+\/?$/, clip: 'docs-math', label: 'Math Pillar', kicker: 'Formal Mathematical Proof', accent: 'gold', dynamic: 'pillarId', brailleShape: 'astrolabe' },
  { match: /^\/docs\/math\/?$/, clip: 'docs-math', label: 'Six Math Pillars', kicker: 'Formal Foundations', accent: 'gold', brailleShape: 'astrolabe' },
  { match: /^\/docs\/?$/, clip: 'docs', label: 'Documentation', kicker: 'System Specifications & Guides', accent: 'gold', brailleShape: 'shield' },
  { match: /^\/faqs\/?$/, clip: 'faqs', label: 'Studio FAQs', kicker: 'Architecture & Open Repositories', accent: 'gold', brailleShape: 'astrolabe' },
  { match: /^\/gallery\/?$/, clip: 'home', label: 'Studio Gallery', kicker: 'Architectural Diagrams & Artifacts', accent: 'gold', brailleShape: 'astrolabe' },
  { match: /^\/ax\/docs\/?$/, clip: 'ax', label: 'AX · Docs', kicker: 'Agent Experience Standard', accent: 'cyan', brailleShape: 'dag' },
  { match: /^\/ax\/?$/, clip: 'ax', label: 'AX Protocol', kicker: 'Machine-Readable Discovery Standard', accent: 'cyan', brailleShape: 'dag' },
];

export const INTRO_CLIPS = Array.from(new Set(ROUTES.map((r) => r.clip)));

function prettifySlug(slug) {
  return decodeURIComponent(slug)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function resolveToolCategoryStyle(tool) {
  if (!tool) return { clip: 'tools', accentKey: 'gold' };
  if (tool.id === 'zoth-os') return { clip: 'zoth-os', accentKey: 'gold' };
  const cat = (tool.category || tool.band || '').toLowerCase();
  if (cat.includes('security') || cat.includes('recon') || cat.includes('opsec') || cat.includes('enclave') || cat.includes('red') || cat.includes('blue')) {
    return { clip: 'hexstrike', accentKey: 'crimson' };
  }
  if (cat.includes('memory') || cat.includes('brain')) {
    return { clip: 'memory', accentKey: 'purple' };
  }
  if (cat.includes('swarm') || cat.includes('core') || cat.includes('consensus')) {
    return { clip: 'swarm', accentKey: 'emerald' };
  }
  if (cat.includes('web') || cat.includes('growth') || cat.includes('seo') || cat.includes('build')) {
    return { clip: 'webgen', accentKey: 'sky' };
  }
  if (cat.includes('ai') || cat.includes('knowledge')) {
    return { clip: 'consensus', accentKey: 'cyan' };
  }
  if (cat.includes('planning')) {
    return { clip: 'adytum', accentKey: 'gold' };
  }
  if (cat.includes('voice') || cat.includes('commerce') || cat.includes('pod') || cat.includes('mcp')) {
    return { clip: 'bridges', accentKey: 'emerald' };
  }
  return { clip: 'tools', accentKey: 'gold' };
}

/** Resolve the intro config for a pathname. Returns null for unknown routes. */
export function resolveRouteIntro(pathname) {
  const path = pathname || '/';
  const idx = ROUTES.findIndex((r) => r.match.test(path));
  if (idx === -1) return null;
  const route = ROUTES[idx];
  let label = route.label;
  let kicker = route.kicker || 'Local-First AI Systems';
  let clip = route.clip;
  let accentKey = route.accent;
  let brailleShape = route.brailleShape || 'astrolabe';
  let seenGroupKey = path.replace(/\/$/, '') || '/';

  if (route.dynamic === 'toolId') {
    seenGroupKey = 'tools-detail';
    const slug = path.replace(/\/$/, '').split('/').pop();
    const matchedTool = microTools.find((t) => t.id === slug || t.repo === slug);
    const matchedWs = !matchedTool ? workstations.find((w) => w.id === slug) : null;
    if (matchedTool) {
      label = matchedTool.name;
      const portTag = matchedTool.localPort ? ` · :${matchedTool.localPort}` : '';
      kicker = `${matchedTool.category} · v${matchedTool.version || '2.5.0'}${portTag}`;
      const style = resolveToolCategoryStyle(matchedTool);
      clip = style.clip;
      accentKey = style.accentKey;
      brailleShape = resolveToolBrailleShape(matchedTool);
    } else if (matchedWs) {
      label = matchedWs.name.split('//')[0].trim();
      kicker = `${matchedWs.band || 'Architecture'} · Local Specification`;
      const style = resolveToolCategoryStyle(matchedWs);
      clip = style.clip;
      accentKey = style.accentKey;
      brailleShape = resolveToolBrailleShape({ id: slug, category: matchedWs.band });
    } else if (slug) {
      label = prettifySlug(slug);
      brailleShape = resolveToolBrailleShape({ id: slug });
    }
  } else if (route.dynamic) {
    seenGroupKey = 'docs-math-detail';
    const slug = path.replace(/\/$/, '').split('/').pop();
    if (slug) label = `${route.label} · ${prettifySlug(slug)}`;
  }

  const descriptor = SHAPE_DESCRIPTORS[brailleShape] || SHAPE_DESCRIPTORS.astrolabe;

  return {
    key: path.replace(/\/$/, '') || '/',
    seenGroupKey,
    clip,
    label,
    kicker,
    brailleShape,
    brailleName: descriptor.name,
    brailleFormula: descriptor.formula,
    brailleBadge: descriptor.badge,
    index: String(Math.max(1, INTRO_CLIPS.indexOf(clip) + 1)).padStart(2, '0'),
    total: String(INTRO_CLIPS.length).padStart(2, '0'),
    accent: ACCENTS[accentKey] || ACCENTS.gold,
    accentLight: ACCENTS_LIGHT[accentKey] || ACCENTS_LIGHT.gold,
  };
}

export function clipSources() {
  return [];
}
