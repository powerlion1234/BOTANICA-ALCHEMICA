import { ITEMS, RECIPES, RESTORATION_STAGES, UPGRADES } from './data';
import {
  buyUpgrade,
  canBuyUpgrade,
  canCraft,
  craftRecipe,
  getActiveStage,
  getExtraYield,
  getStageCompletionRatio,
  saveGame
} from './state';
import { sound, vibrate } from './audio';
import type { DrawerTab, GameState, ItemId } from './types';

function formatQty(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function formatInputs(inputs: Partial<Record<ItemId, number>>): string {
  return Object.entries(inputs)
    .map(([id, qty]) => `${qty} ${ITEMS[id]?.name ?? id}`)
    .join(' + ');
}

export function renderApp(root: HTMLElement, state: GameState, onMutate: () => void): void {
  const stage = getActiveStage(state);
  const ratio = getStageCompletionRatio(stage);
  const pct = Math.round(ratio * 100);
  const extraYield = getExtraYield(state);

  const topResources: ItemId[] = ['mondmoos', 'kupferfarn', 'glutbeere', 'reiner_tau'];

  root.innerHTML = `
    <div class="app-shell">
      <header class="top-bar">
        <div class="wing-badge">
          <span class="rivet"></span>
          <span class="serif"><strong>${stage.wingTitle}</strong></span>
          <span class="mono panel-sub">${pct}%</span>
        </div>

        <div class="top-resources">
          ${topResources
            .map(
              (id) => `
            <div class="res-chip">
              <span>${ITEMS[id].name}:</span>
              <span class="mono">${formatQty(state.inventory[id] || 0)}</span>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="top-actions">
          <button class="icon-btn ${state.soundEnabled ? 'active' : ''}" data-action="toggle-sound">
            TON ${state.soundEnabled ? 'AN' : 'AUS'}
          </button>
          <button class="icon-btn ${state.hapticsEnabled ? 'active' : ''}" data-action="toggle-haptics">
            VIB ${state.hapticsEnabled ? 'AN' : 'AUS'}
          </button>
          <button class="icon-btn" data-action="save-now">SICHERN</button>
        </div>
      </header>

      <main class="stage-grid">
        <section class="panel-frame">
          <div class="panel-header">
            <span class="panel-title serif">Pflanzbeete • Pflegen & Ernten</span>
            <span class="panel-sub mono">Tippen = Pflege • +${extraYield} Ertrag-Bonus</span>
          </div>
          <div class="plots-list">
            ${state.plots
              .map((plot) => {
                const ready = plot.progress >= 100;
                const itemName = ITEMS[plot.plantId]?.name ?? plot.plantId;
                const autoLabel = plot.autoHarvest || state.upgrades.includes('upg-auto-1') ? ' • AUTO' : '';
                return `
                  <div class="plot-card ${ready ? 'ready' : ''}" data-action="tap-plot" data-plot-id="${plot.id}">
                    <div>
                      <div class="plot-name">${plot.name} <span class="panel-sub">${autoLabel}</span></div>
                      <div class="plot-meta mono">${itemName} • Ernte: ${plot.yieldAmount + extraYield} • ${Math.floor(plot.progress)}%</div>
                      <div class="meter-track">
                        <div class="meter-fill" style="width:${Math.min(100, plot.progress)}%"></div>
                      </div>
                    </div>
                    <div class="plot-action-tag">${ready ? 'Ernten' : 'Pflegen'}</div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>

        <section class="panel-frame">
          <div class="panel-header">
            <span class="panel-title serif">Restaurierungs-Ziel</span>
            <span class="panel-sub mono">Etappe ${Math.min(state.stageIndex + 1, RESTORATION_STAGES.length)}/${RESTORATION_STAGES.length}</span>
          </div>
          <div class="blueprint-box">
            <div>
              <div class="blueprint-top">
                <div>
                  <div class="blueprint-code mono">${stage.blueprintCode}</div>
                  <div class="serif" style="font-size:15px;font-weight:700;">${stage.apparatusName}</div>
                </div>
                <div class="mono" style="font-size:12px;font-weight:700;">${pct}%</div>
              </div>

              <div class="slots-list">
                ${stage.slots
                  .map((slot, idx) => {
                    const done = slot.inserted >= slot.required;
                    const have = Math.floor(state.inventory[slot.itemId] || 0);
                    return `
                      <div class="slot-row">
                        <div>
                          <strong>${slot.label}</strong>
                          <div class="panel-sub mono">${ITEMS[slot.itemId].name} (Vorrat: ${have})</div>
                        </div>
                        <div class="mono" style="font-size:12px;">${slot.inserted}/${slot.required}</div>
                        <button
                          class="slot-btn"
                          data-action="insert-slot"
                          data-slot-idx="${idx}"
                          ${done || have <= 0 ? 'disabled' : ''}
                        >
                          ${done ? 'Fertig' : 'Einsetzen'}
                        </button>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <div>
              <div class="stage-progress-bar">
                <div class="stage-progress-fill" style="width:${pct}%"></div>
              </div>
              <div class="perk-line">${stage.perkText}</div>
            </div>
          </div>
        </section>
      </main>

      <nav class="bottom-deck">
        <button class="deck-btn inv-main ${state.activeTab === 'inventory' ? 'active' : ''}" data-action="open-tab" data-tab="inventory">
          INVENTAR
        </button>
        <button class="deck-btn ${state.activeTab === 'alchemy' ? 'active' : ''}" data-action="open-tab" data-tab="alchemy">
          Alchemie
        </button>
        <button class="deck-btn ${state.activeTab === 'tools' ? 'active' : ''}" data-action="open-tab" data-tab="tools">
          Werkzeuge
        </button>
        <button class="deck-btn ${state.activeTab === 'wing' ? 'active' : ''}" data-action="open-tab" data-tab="wing">
          Flügel
        </button>
        <button class="deck-btn" data-action="harvest-all">
          Alles ernten
        </button>
      </nav>

      ${state.activeTab !== 'none' ? renderDrawer(state) : ''}
      ${state.offlineReport ? renderOfflineReport(state) : ''}
    </div>
  `;

  bindEvents(root, state, onMutate);
}

function renderDrawer(state: GameState): string {
  const titles: Record<Exclude<DrawerTab, 'none'>, string> = {
    inventory: 'Inventar • Vorräte & Essenzen',
    alchemy: 'Alchemie-Tisch • Rezepte ansetzen',
    tools: 'Werkzeuge • Gewächshaus-Ausbau',
    wing: 'Flügel-Übersicht • Etappen'
  };

  const title = state.activeTab === 'none' ? '' : titles[state.activeTab];
  let contentHtml = '';

  if (state.activeTab === 'inventory') {
    contentHtml = Object.values(ITEMS)
      .map((item) => {
        const qty = state.inventory[item.id] || 0;
        return `
          <div class="card-item">
            <div>
              <div class="serif" style="font-weight:700;font-size:14px;">${item.name}</div>
              <div class="panel-sub" style="color:var(--ink-dark-muted);">${item.category} • ${item.desc}</div>
            </div>
            <div class="mono" style="font-size:13px;font-weight:700;">${formatQty(qty)} ${item.unit}</div>
          </div>
        `;
      })
      .join('');
  } else if (state.activeTab === 'alchemy') {
    contentHtml = RECIPES.map((rec) => {
      const ok = canCraft(state, rec.id);
      const outItem = ITEMS[rec.outputId];
      return `
        <div class="card-item">
          <div>
            <div class="serif" style="font-weight:700;font-size:14px;">${rec.name}</div>
            <div class="mono" style="font-size:11px;margin-top:3px;">Bedarf: ${formatInputs(rec.inputs)}</div>
            <div class="panel-sub" style="color:var(--ink-dark-muted);margin-top:2px;">Ergibt: +${rec.outputQty} ${outItem.name} • ${rec.note}</div>
          </div>
          <button class="action-btn" data-action="craft" data-recipe-id="${rec.id}" ${ok ? '' : 'disabled'}>
            Herstellen
          </button>
        </div>
      `;
    }).join('');
  } else if (state.activeTab === 'tools') {
    contentHtml = UPGRADES.map((upg) => {
      const owned = state.upgrades.includes(upg.id);
      const ok = canBuyUpgrade(state, upg.id);
      return `
        <div class="card-item">
          <div>
            <div class="serif" style="font-weight:700;font-size:14px;">${upg.name}</div>
            <div class="panel-sub" style="color:var(--ink-dark-muted);margin-top:2px;">${upg.desc}</div>
            <div class="mono" style="font-size:11px;margin-top:4px;">${owned ? 'Bereits verbaut' : 'Kosten: ' + formatInputs(upg.cost)}</div>
          </div>
          <button class="action-btn" data-action="buy-upgrade" data-upgrade-id="${upg.id}" ${owned || !ok ? 'disabled' : ''}>
            ${owned ? 'Verbaut' : 'Einbauen'}
          </button>
        </div>
      `;
    }).join('');
  } else if (state.activeTab === 'wing') {
    contentHtml = RESTORATION_STAGES.map((st, idx) => {
      const status = idx < state.stageIndex ? 'Abgeschlossen' : idx === state.stageIndex ? 'Aktiv' : 'Ausstehend';
      return `
        <div class="card-item">
          <div>
            <div class="serif" style="font-weight:700;font-size:14px;">${st.wingTitle}</div>
            <div style="font-size:12px;margin-top:2px;">Apparat: <strong>${st.apparatusName}</strong></div>
            <div class="panel-sub" style="color:var(--ink-dark-muted);margin-top:3px;">${st.perkText}</div>
          </div>
          <div class="mono" style="font-size:11px;font-weight:700;">${status}</div>
        </div>
      `;
    }).join('');
  }

  return `
    <div class="drawer-overlay">
      <div class="drawer-header">
        <span class="serif" style="font-weight:700;font-size:15px;">${title}</span>
        <button class="close-btn" data-action="close-drawer">Schließen</button>
      </div>
      <div class="drawer-body">${contentHtml}</div>
    </div>
  `;
}

function renderOfflineReport(state: GameState): string {
  const rep = state.offlineReport;
  if (!rep) return '';
  const mins = Math.max(1, Math.round(rep.secondsAway / 60));
  const lines = Object.entries(rep.gains)
    .filter(([, v]) => (v || 0) > 0)
    .map(([id, v]) => `<li><span class="mono">+${formatQty(v || 0)}</span> ${ITEMS[id]?.name ?? id}</li>`)
    .join('');

  return `
    <div class="report-banner">
      <div>
        <div class="blueprint-code mono">SCHICHTBERICHT • CA. ${mins} MIN ABWESEND</div>
        <h3 class="serif" style="margin:4px 0 8px;">Das Gewächshaus hat weitergearbeitet</h3>
        <ul style="margin:0;padding-left:18px;font-size:13px;">${lines}</ul>
      </div>
      <div style="text-align:right;">
        <button class="action-btn" data-action="dismiss-report">Bericht übernehmen</button>
      </div>
    </div>
  `;
}

function bindEvents(root: HTMLElement, state: GameState, onMutate: () => void): void {
  root.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const action = el.dataset.action;

      if (action === 'tap-plot') {
        const plotId = el.dataset.plotId;
        const plot = state.plots.find((p) => p.id === plotId);
        if (!plot) return;

        if (plot.progress >= 100) {
          plot.progress = 0;
          const total = plot.yieldAmount + getExtraYield(state);
          state.inventory[plot.plantId] = Number(((state.inventory[plot.plantId] || 0) + total).toFixed(2));
          state.totalHarvests += 1;
          sound.playHarvest(state.soundEnabled);
          vibrate(state.hapticsEnabled, 14);
        } else {
          plot.progress = Math.min(100, plot.progress + 14);
          sound.playTick(state.soundEnabled);
          vibrate(state.hapticsEnabled, 8);
        }
        onMutate();
      } else if (action === 'harvest-all') {
        let harvestedAny = false;
        const extra = getExtraYield(state);
        for (const plot of state.plots) {
          if (plot.progress >= 100) {
            plot.progress = 0;
            state.inventory[plot.plantId] = Number(((state.inventory[plot.plantId] || 0) + plot.yieldAmount + extra).toFixed(2));
            state.totalHarvests += 1;
            harvestedAny = true;
          }
        }
        if (harvestedAny) {
          sound.playHarvest(state.soundEnabled);
          vibrate(state.hapticsEnabled, 16);
          onMutate();
        }
      } else if (action === 'insert-slot') {
        const idx = Number(el.dataset.slotIdx);
        const stage = getActiveStage(state);
        const slot = stage.slots[idx];
        if (!slot || slot.inserted >= slot.required) return;

        const have = Math.floor(state.inventory[slot.itemId] || 0);
        if (have <= 0) return;

        const needed = slot.required - slot.inserted;
        const useQty = Math.min(have, needed);
        state.inventory[slot.itemId] = Number(((state.inventory[slot.itemId] || 0) - useQty).toFixed(2));
        slot.inserted += useQty;

        sound.playTick(state.soundEnabled);
        vibrate(state.hapticsEnabled, 12);

        const allDone = stage.slots.every((s) => s.inserted >= s.required);
        if (allDone) {
          sound.playStageComplete(state.soundEnabled);
          vibrate(state.hapticsEnabled, 35);
          if (state.stageIndex < RESTORATION_STAGES.length - 1) {
            state.stageIndex += 1;
          } else {
            // Nach dem letzten Flügel neuen Zyklus-Bonus gewähren und Slots zurücksetzen
            state.inventory.katalysator = (state.inventory.katalysator || 0) + 2;
            stage.slots.forEach((s) => {
              s.inserted = 0;
            });
          }
        }
        onMutate();
      } else if (action === 'open-tab') {
        const tab = el.dataset.tab as DrawerTab;
        state.activeTab = state.activeTab === tab ? 'none' : tab;
        sound.playTick(state.soundEnabled);
        onMutate();
      } else if (action === 'close-drawer') {
        state.activeTab = 'none';
        onMutate();
      } else if (action === 'craft') {
        const recId = el.dataset.recipeId;
        if (recId && craftRecipe(state, recId)) {
          sound.playHarvest(state.soundEnabled);
          vibrate(state.hapticsEnabled, 12);
          onMutate();
        }
      } else if (action === 'buy-upgrade') {
        const upgId = el.dataset.upgradeId;
        if (upgId && buyUpgrade(state, upgId)) {
          sound.playStageComplete(state.soundEnabled);
          vibrate(state.hapticsEnabled, 20);
          onMutate();
        }
      } else if (action === 'toggle-sound') {
        state.soundEnabled = !state.soundEnabled;
        onMutate();
      } else if (action === 'toggle-haptics') {
        state.hapticsEnabled = !state.hapticsEnabled;
        onMutate();
      } else if (action === 'save-now') {
        saveGame(state);
        sound.playTick(state.soundEnabled);
      } else if (action === 'dismiss-report') {
        state.offlineReport = null;
        onMutate();
      }
    });
  });
          }
