export type ItemId =
  | 'mondmoos'
  | 'kupferfarn'
  | 'glutbeere'
  | 'reiner_tau'
  | 'moos_tinktur'
  | 'farn_faser'
  | 'glut_essenz'
  | 'katalysator';

export type DrawerTab = 'none' | 'inventory' | 'alchemy' | 'tools' | 'wing';

export interface ItemDef {
  id: ItemId;
  name: string;
  category: 'Rohstoff' | 'Alchemie';
  unit: string;
  desc: string;
}

export interface PlotState {
  id: string;
  name: string;
  plantId: ItemId;
  progress: number; // 0..100
  yieldAmount: number;
  baseRatePerSec: number;
  autoHarvest: boolean;
}

export interface RecipeDef {
  id: string;
  name: string;
  outputId: ItemId;
  outputQty: number;
  inputs: Partial<Record<ItemId, number>>;
  note: string;
}

export interface StageSlot {
  itemId: ItemId;
  label: string;
  required: number;
  inserted: number;
}

export interface RestorationStage {
  id: string;
  wingTitle: string;
  apparatusName: string;
  blueprintCode: string;
  perkText: string;
  slots: StageSlot[];
}

export interface UpgradeDef {
  id: string;
  name: string;
  desc: string;
  cost: Partial<Record<ItemId, number>>;
}

export interface OfflineReport {
  secondsAway: number;
  gains: Partial<Record<ItemId, number>>;
}

export interface GameState {
  lastSavedAt: number;
  stageIndex: number;
  plots: PlotState[];
  inventory: Record<ItemId, number>;
  upgrades: string[];
  activeTab: DrawerTab;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  totalHarvests: number;
  offlineReport: OfflineReport | null;
}
