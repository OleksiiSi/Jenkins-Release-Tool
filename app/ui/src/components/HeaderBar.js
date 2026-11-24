import { html } from 'htm/preact';
import { api } from '../api.js'; // the one component allowed to call Python: exit is a stateless one-shot
import { screenStore } from '../stores/screen.js';
import { confirmStore } from '../stores/confirm.js';
import { connectionStore } from '../stores/connection.js';
import { settingsStore } from '../stores/settings.js';

function statusDotClasses(isConnected) {
  if (isConnected === null) return 'status-dot';
  return isConnected ? 'status-dot ok' : 'status-dot fail';
}

async function onExitClicked() {
  const confirmed = await confirmStore.ask({
    title: 'Exit Release Tool?',
    message: 'This will fully close Release Tool, including any in-progress app processes tracking current builds '
      + 'and promotions. Are you sure you want to exit?',
    confirmLabel: 'Exit',
  });
  if (!confirmed) return;

  await api().exit_app();
}

export function HeaderBar() {
  const currentPage = screenStore.currentPage.value;
  const tabButtonClasses = (name) => (currentPage === name ? 'tab-btn active' : 'tab-btn');

  return html`
    <div class="header-bar">
      <h1><span class="dot"></span> Release Tool</h1>
      <div class="conn-status">
        <span><span class=${statusDotClasses(connectionStore.jenkinsConnectionStatus.value)}></span> Jenkins</span>
        <span><span class=${statusDotClasses(connectionStore.teamsConnectionStatus.value)}></span> Teams</span>
      </div>
      <div class="header-bar-tabs">
        <button class=${tabButtonClasses('log')} onClick=${() => screenStore.switchToPage('log')}>📜 Log</button>
        <button class=${tabButtonClasses('settings')} onClick=${() => screenStore.switchToPage('settings')}>
          ⚙ Settings${settingsStore.hasUnsavedChanges.value
            ? html`<span class="unsaved-dot" role="img" aria-label="Unsaved changes" title="Unsaved changes"></span>`
            : null}
        </button>
        <button class=${tabButtonClasses('help')} onClick=${() => screenStore.switchToPage('help')}>? Help</button>
        <span class="header-bar-sep"></span>
        <button class="tab-btn danger" onClick=${onExitClicked}>⏻ Exit</button>
      </div>
    </div>
  `;
}
