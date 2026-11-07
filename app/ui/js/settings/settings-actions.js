import { collectSettingsFromForm } from './settings-collect.js';
import { confirmDialog } from '../confirm-dialog.js';
import { tickets } from '../session-state.js';
import { pluralize } from '../utils.js';
import { SETTINGS_LOCKED_MESSAGE } from './settings-lock.js';

export async function onSaveClicked() {
    const { settings, errors } = collectSettingsFromForm();

    if (errors.length) {
        alert('Fix the following before saving:\n' + errors.map((error) => `- ${error}`).join('\n'));
        return;
    }

    if (tickets.length) {
        const confirmed = await confirmDialog({
            title: 'Save settings?',
            message: `Saving will clear ${pluralize(tickets.length, 'ticket')} on screen. Save anyway?`,
            confirmLabel: 'Save',
            isDestructive: false,
        });
        if (!confirmed) return;
    }

    reloadOrAlert(await window.pywebview.api.save_settings(settings));
}

export async function onResetClicked() {
    const confirmed = await confirmDialog({
        title: 'Reset settings?',
        message: 'This will restore the job list, the Jenkins URL, and other settings to their default values. '
            + 'Current changes will be lost, and any tickets on screen will be cleared.',
        confirmLabel: 'Reset',
    });
    if (!confirmed) return;

    reloadOrAlert(await window.pywebview.api.reset_settings());
}

// Reloading the page makes the main screen rebuild its ticket cards from the freshly applied settings.
function reloadOrAlert(result) {
    if (result.status === 'ok') {
        window.location.reload();
    } else {
        alert(SETTINGS_LOCKED_MESSAGE);
    }
}
