// Side effect: installs Preact's signals integration, so a component re-renders when a signal it reads changes.
import '@preact/signals';
import { render } from 'preact';
import { html } from 'htm/preact';
import { api, apiReady } from './api.js';
import { App } from './App.js';
import { logStore } from './stores/log.js';
import { connectionStore } from './stores/connection.js';
import { runStore } from './stores/run.js';
import { settingsStore } from './stores/settings.js';

const LOG_POLL_MS = 2000;
const CONNECTION_REFRESH_MS = 30000;

// Pollers live here, not in a page, so they keep running when a page unmounts.
async function poll() {
  logStore.append(await api().get_new_logs());
  await runStore.syncWithRunner();
}

// Not top-level await: pywebview injects its bridge after the page has loaded, and a pending top-level
// await in the entry module could hold the load event back while we wait for it.
async function boot() {
  await apiReady;
  await settingsStore.load();
  await runStore.syncWithRunner();
  connectionStore.refresh().catch(console.error);
  render(html`<${App} />`, document.getElementById('app'));

  setInterval(() => poll().catch(console.error), LOG_POLL_MS);
  setInterval(() => connectionStore.refresh().catch(console.error), CONNECTION_REFRESH_MS);
}

boot().catch(console.error);
