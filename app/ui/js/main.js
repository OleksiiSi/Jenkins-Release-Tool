import {setAppConfig} from './app-config.js';
import {updateTicketCount, addTicket} from './tickets/ticket-list.js';
import {renderSettingsForm} from './settings/settings-render.js';
import {onSaveClicked, onResetClicked} from './settings/settings-actions.js';
import {updateTokenStatusUI, saveToken, changeToken} from './token.js';
import {setRunInProgress, runAll} from './run.js';
import {refreshConnectionChips} from './connection.js';
import {pollTick, clearLog} from './log.js';
import {confirmDialog} from './confirm-dialog.js';
import {showTab} from './tabs-modals.js';

window.addEventListener('pywebviewready', init);

async function init() {
    const settings = await window.pywebview.api.get_settings();

    setAppConfig(settings);
    renderSettingsForm(settings);

    const tokenStatus = await window.pywebview.api.get_token_status();
    updateTokenStatusUI(tokenStatus.saved);

    const finished = await window.pywebview.api.is_runner_finished();
    setRunInProgress(!finished);

    refreshConnectionChips().catch(console.error);
    updateTicketCount();

    wireStaticControls();

    pollTick().catch(console.error);
    setInterval(() => pollTick().catch(console.error), 2000);
    setInterval(() => refreshConnectionChips().catch(console.error), 30000);
}

function wireStaticControls() {
    document.getElementById('logTabBtn').addEventListener('click', () => showTab('log'));
    document.getElementById('settingsBtn').addEventListener('click', () => showTab('settings'));
    document.getElementById('helpBtn').addEventListener('click', () => showTab('help'));
    document.getElementById('exitBtn').addEventListener('click', onExitClicked);
    document.getElementById('addTicketBtn').addEventListener('click', addTicket);
    document.getElementById('tokenErrorBannerLink').addEventListener('click', (event) => { event.preventDefault(); showTab('settings');} );
    document.getElementById('runBtn').addEventListener('click', runAll);
    document.getElementById('logClearBtn').addEventListener('click', clearLog);
    document.getElementById('saveTokenBtn').addEventListener('click', saveToken);
    document.getElementById('changeTokenBtn').addEventListener('click', changeToken);
    document.getElementById('resetSettingsBtn').addEventListener('click', onResetClicked);
    document.getElementById('saveSettingsBtn').addEventListener('click', onSaveClicked);

    document.querySelectorAll('.back-btn').forEach((button) => {
        button.addEventListener('click', () => showTab('main'));
    });
}

async function onExitClicked() {
    const confirmed = await confirmDialog({
        title: 'Exit Release Tool?',
        message: 'This will fully close Release Tool, including any in-progress app processes tracking current builds '
            + 'and promotions. Are you sure you want to exit?',
        confirmLabel: 'Exit',
    });
    if (!confirmed) return;

    await window.pywebview.api.exit_app();
}
