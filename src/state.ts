import { INITIAL_PLOTS, RECIPES, RESTORATION_STAGES, UPGRADES } from './data';
import type { GameState, ItemId, OfflineReport, RestorationStage } from './types';

const STORAGE_KEY = 'botanica_alchemica_save_v1';

export function createInitialState(): GameState {
  return {
    lastSavedAt: Date.now(),
    stageIndex: 0,
    plots: INITIAL_PLOTS.map((p) => ({ ...p })),
    inventory: {
      mondmoos: 8,
      kupferfarn: 4,
      glutbeere: 2,
      reiner_tau: 25,
      moos_tinktur: 0,
      farn_faser: 0,
      glut_essenz: 0,
      katalysator: 0
    },
    upgrades: [],
    activeTab: 'none',
    soundEnabled: true,
    hapticsEnabled: true,
    totalHarvests: 0,
    offlineReport: null
  };
}

export function getGrowthMultiplier(state: GameState): number {
  let mult = 1;
  if (state.stageIndex >= 1) mult += 0.35; // Kondensator-Bonus
  if (state.upgrades.includes('upg-schere')) mult += 0.25;
  return mult;
}

export function getExtraYield(state: GameState): number {
  let extra = 0;
  if (state.stageIndex >= 2) extra += 2; // Sonnen-Prisma-Bonus
  if (state.upgrades.includes('upg-kolben')) extra += 1;
  return extra;
}

export function getDewPerSec(state: GameState): number {
  if (state.stageIndex >= 1) return 2.5; // Automatischer Tau nach Stufe 1
  return 0.6;
}

export function simulateSeconds(state: GameState, dtSeconds: number, allowAutoHarvest = true): Partial<Record<ItemId, number>> {
  const gained: Partial<Record<ItemId, number>> = {};
  const addGain = (id: ItemId, qty: number) => {
    if (qty <= 0) return;
    state.inventory[id] = Number(((state.inventory[id] || 0) + qty).toFixed(2));
    gained[id] = Number(((gained[id] || 0) + qty).toFixed(1));
  };

  const dewRate = getDewPerSec(state);
  addGain('reiner_tau', dewRate * dtSeconds);

  const mult = getGrowthMultiplier(state);
  const extraYield = getExtraYield(state);

  for (const plot of state.plots) {
    if (plot.progress >= 100) {
      if (allowAutoHarvest && (plot.autoHarvest || state.upgrades.includes('upg-auto-1'))) {
        plot.progress = 0;
        addGain(plot.plantId, plot.yieldAmount + extraYield);
      }
      continue;
    }

    plot.progress = Math.min(100, plot.progress + plot.baseRatePerSec * mult * dtSeconds);
    if (plot.progress >= 100 && allowAutoHarvest && (plot.autoHarvest || state.upgrades.includes('upg-auto-1'))) {
      plot.progress = 0;
      addGain(plot.plantId, plot.yieldAmount + extraYield);
    }
  }

  return gained;
}

export function loadGame(): GameState {
  const fresh = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const merged: GameState = {
      ...fresh,
      ...parsed,
      inventory: { ...fresh.inventory, ...(parsed.inventory || {}) },
      plots: Array.isArray(parsed.plots) && parsed.plots.length > 0 ? parsed.plots : fresh.plots,
      upgrades: Array.isArray(parsed.upgrades) ? parsed.upgrades : [],
      activeTab: 'none',
      offlineReport: null
    };

    const now = Date.now();
    const elapsedSec = Math.min(28800, Math.max(0, (now - (parsed.lastSavedAt || now)) / 1000));
    if (elapsedSec >= 10) {
      const gains = simulateSeconds(merged, elapsedSec, true);
      const hasAny = Object.values(gains).some((v) => (v || 0) > 0);
      if (hasAny) {
        const report: OfflineReport = {
          secondsAway: Math.floor(elapsedSec),
          gains
        };
        merged.offlineReport = report;
      }
    }
    merged.lastSavedAt = now;
    return merged;
  } catch {
    return fresh;
  }
}

export function saveGame(state: GameState): void {
  try {
    const copy = { ...state, lastSavedAt: Date.now(), offlineReport: null };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveStage(state: GameState): RestorationStage {
  const idx = Math.min(state.stageIndex, RESTORATION_STAGES.length - 1);
  return RESTORATION_STAGES[idx];
}

export function getStageCompletionRatio(stage: RestorationStage): number {
  const totalReq = stage.slots.reduce((acc, s) => acc + s.required, 0);
  const totalIns = stage.slots.reduce((acc, s) => acc + s.inserted, 0);
  return totalReq > 0 ? totalIns / totalReq : 1;
}

export function canCraft(state: GameState, recipeId: string): boolean {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  return Object.entries(recipe.inputs).every(([itemId, amt]) => {
    return (state.inventory[itemId as ItemId] || 0) >= (amt || 0);
  });
}

export function craftRecipe(state: GameState, recipeId: string): boolean {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCraft(state, recipeId)) return false;

  for (const [itemId, amt] of Object.entries(recipe.inputs)) {
    const k = itemId as ItemId;
    state.inventory[k] = Number(((state.inventory[k] || 0) - (amt || 0)).toFixed(2));
  }
  state.inventory[recipe.outputId] = Number(((state.inventory[recipe.outputId] || 0) + recipe.outputQty).toFixed(2));
  return true;
}

export function canBuyUpgrade(state: GameState, upgradeId: string): boolean {
  if (state.upgrades.includes(upgradeId)) return false;
  const upg = UPGRADES.find((u) => u.id === upgradeId);
  if (!upg) return false;
  return Object.entries(upg.cost).every(([itemId, amt]) => {
    return (state.inventory[itemId as ItemId] || 0) >= (amt || 0);
  });
}

export function buyUpgrade(state: GameState, upgradeId: string): boolean {
  if (!canBuyUpgrade(state, upgradeId)) return false;
  const upg = UPGRADES.find((u) => u.id === upgradeId);
  if (!upg) return false;

  for (const [itemId, amt] of Object.entries(upg.cost)) {
    const k = itemId as ItemId;
    state.inventory[k] = Number(((state.inventory[k] || 0) - (amt || 0)).toFixed(2));
  }
  state.upgrades.push(upgradeId);
  return true;
}
