import './styles.css';
import { loadGame, saveGame, simulateSeconds } from './state';
import { renderApp } from './ui';

const rootEl = document.getElementById('app');
if (!rootEl) {
  throw new Error('Root element #app not found');
}

const state = loadGame();

function refresh(): void {
  renderApp(rootEl!, state, refresh);
}

refresh();

// Loop für Wachstum & automatische Aktionen
let lastTime = performance.now();
window.setInterval(() => {
  const now = performance.now();
  const dt = Math.min(2, (now - lastTime) / 1000);
  lastTime = now;

  simulateSeconds(state, dt, true);
  refresh();
}, 200);

// Regelmäßiges Autosave alle 5 Sekunden
window.setInterval(() => {
  saveGame(state);
}, 5000);

window.addEventListener('beforeunload', () => {
  saveGame(state);
});
