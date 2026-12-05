import type { ItemDef, PlotState, RecipeDef, RestorationStage, UpgradeDef } from './types';

export const ITEMS: Record<string, ItemDef> = {
  mondmoos: {
    id: 'mondmoos',
    name: 'Mondmoos',
    category: 'Rohstoff',
    unit: 'g',
    desc: 'Silbrig schimmerndes Polstermoos aus feuchten Schattenrissen.'
  },
  kupferfarn: {
    id: 'kupferfarn',
    name: 'Kupferfarn',
    category: 'Rohstoff',
    unit: 'Stängel',
    desc: 'Zähe Wedel mit metallisch glänzenden Rippen.'
  },
  glutbeere: {
    id: 'glutbeere',
    name: 'Glutbeere',
    category: 'Rohstoff',
    unit: 'Frucht',
    desc: 'Warme, rubinrote Beeren mit hoher Essenzdichte.'
  },
  reiner_tau: {
    id: 'reiner_tau',
    name: 'Klarer Tau',
    category: 'Rohstoff',
    unit: 'ml',
    desc: 'Kondensiertes Wasser, wichtig für saubere Auszüge.'
  },
  moos_tinktur: {
    id: 'moos_tinktur',
    name: 'Mond-Tinktur',
    category: 'Alchemie',
    unit: 'Phiole',
    desc: 'Beruhigender Auszug aus Mondmoos und klarem Tau.'
  },
  farn_faser: {
    id: 'farn_faser',
    name: 'Kupfer-Faser',
    category: 'Alchemie',
    unit: 'Bündel',
    desc: 'Verdrillte Farnstränge für Leitungen und Filter.'
  },
  glut_essenz: {
    id: 'glut_essenz',
    name: 'Glut-Extrakt',
    category: 'Alchemie',
    unit: 'Tropfen',
    desc: 'Konzentrierte Wärme aus reifen Glutbeeren.'
  },
  katalysator: {
    id: 'katalysator',
    name: 'Aether-Salz',
    category: 'Alchemie',
    unit: 'Prise',
    desc: 'Kristallines Bindemittel für Apparaturen.'
  }
};

export const INITIAL_PLOTS: PlotState[] = [
  {
    id: 'plot-1',
    name: 'Beet I • Schattenschale',
    plantId: 'mondmoos',
    progress: 35,
    yieldAmount: 3,
    baseRatePerSec: 12,
    autoHarvest: false
  },
  {
    id: 'plot-2',
    name: 'Beet II • Kupferspalier',
    plantId: 'kupferfarn',
    progress: 10,
    yieldAmount: 2,
    baseRatePerSec: 8.5,
    autoHarvest: false
  },
  {
    id: 'plot-3',
    name: 'Beet III • Wärmekasten',
    plantId: 'glutbeere',
    progress: 0,
    yieldAmount: 2,
    baseRatePerSec: 6.5,
    autoHarvest: false
  }
];

export const RECIPES: RecipeDef[] = [
  {
    id: 'rec-tinktur',
    name: 'Mond-Tinktur ansetzen',
    outputId: 'moos_tinktur',
    outputQty: 1,
    inputs: { mondmoos: 6, reiner_tau: 15 },
    note: 'Grundlage für Kondensator-Ventile'
  },
  {
    id: 'rec-faser',
    name: 'Kupfer-Faser verdrillen',
    outputId: 'farn_faser',
    outputQty: 1,
    inputs: { kupferfarn: 5, mondmoos: 3 },
    note: 'Leitet Wärme und Feuchte sauber'
  },
  {
    id: 'rec-essenz',
    name: 'Glut-Extrakt destillieren',
    outputId: 'glut_essenz',
    outputQty: 1,
    inputs: { glutbeere: 4, reiner_tau: 20 },
    note: 'Speist Brennkammern und Prismen'
  },
  {
    id: 'rec-katalysator',
    name: 'Aether-Salz kristallisieren',
    outputId: 'katalysator',
    outputQty: 1,
    inputs: { moos_tinktur: 2, glut_essenz: 2, farn_faser: 1 },
    note: 'Hochwertiger Bindestoff für Stufe III'
  }
];

export const RESTORATION_STAGES: RestorationStage[] = [
  {
    id: 'stage-1',
    wingTitle: 'Flügel I • Tau-Gewölbe',
    apparatusName: 'Bewässerungs-Kondensator',
    blueprintCode: 'FIG. 01 — CONDENSATOR AQUAE',
    perkText: 'Schaltet automatischen Tau-Zufluss & schnellere Beete frei.',
    slots: [
      { itemId: 'mondmoos', label: 'Mondmoos-Polster', required: 12, inserted: 0 },
      { itemId: 'moos_tinktur', label: 'Dicht-Tinktur', required: 3, inserted: 0 },
      { itemId: 'farn_faser', label: 'Sicker-Fasern', required: 2, inserted: 0 }
    ]
  },
  {
    id: 'stage-2',
    wingTitle: 'Flügel II • Kuppel-Galerie',
    apparatusName: 'Sonnen-Prisma & Wärmetauscher',
    blueprintCode: 'FIG. 02 — PRISMA SOLIS',
    perkText: 'Verdoppelt die Erntemenge aller Pflanzbeete.',
    slots: [
      { itemId: 'farn_faser', label: 'Kupfer-Spulen', required: 5, inserted: 0 },
      { itemId: 'glut_essenz', label: 'Brenn-Phiole', required: 4, inserted: 0 },
      { itemId: 'reiner_tau', label: 'Kühl-Wasser', required: 60, inserted: 0 }
    ]
  },
  {
    id: 'stage-3',
    wingTitle: 'Flügel III • Zentral-Turm',
    apparatusName: 'Große Essenz-Apparatur',
    blueprintCode: 'FIG. 03 — TURRIS ESSENTIAE',
    perkText: 'Gewächshaus vollständig erweckt — Endlos-Ausbau aktiv.',
    slots: [
      { itemId: 'katalysator', label: 'Aether-Kerne', required: 4, inserted: 0 },
      { itemId: 'glut_essenz', label: 'Hoch-Extrakt', required: 6, inserted: 0 },
      { itemId: 'moos_tinktur', label: 'Grund-Tinktur', required: 8, inserted: 0 }
    ]
  }
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'upg-schere',
    name: 'Messing-Schnittschere',
    desc: '+25 % Wachstumstempo auf allen Beeten',
    cost: { kupferfarn: 8, mondmoos: 8 }
  },
  {
    id: 'upg-kolben',
    name: 'Doppelwand-Kolben',
    desc: '+1 Extra-Ertrag pro geerntetem Beet',
    cost: { moos_tinktur: 2, reiner_tau: 25 }
  },
  {
    id: 'upg-auto-1',
    name: 'Takt-Uhrwerk für Beet I',
    desc: 'Erntet Mondmoos bei 100 % automatisch',
    cost: { farn_faser: 2, glutbeere: 6 }
  }
];
