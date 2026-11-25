import { html } from 'htm/preact';
import { screenStore } from './stores/screen.js';
import { HeaderBar } from './commonComponents/HeaderBar.js';
import { ConfirmDialog } from './commonComponents/ConfirmDialog.js';
import { RunPage } from './pages/run/RunPage.js';
import { LogPage } from './pages/log/LogPage.js';
import { SettingsPage } from './pages/settings/SettingsPage.js';
import { HelpPage } from './pages/help/HelpPage.js';

const PAGES = {
  run: RunPage,
  log: LogPage,
  settings: SettingsPage,
  help: HelpPage
};

// Hidden pages unmount, so state that must survive a tab switch lives in a store.
export function App() {
  const CurrentPage = PAGES[screenStore.currentPage.value];
  return html`<${HeaderBar} /><${CurrentPage} /><${ConfirmDialog} />`;
}
