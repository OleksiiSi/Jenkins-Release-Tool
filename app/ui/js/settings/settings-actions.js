import { collectSettingsFromForm } from './settings-collect.js';
import { renderJobsTable } from './settings-render.js';
import { deleteDraftJob } from './jobs-draft.js';
import { showModal, hideModal } from '../tabs-modals.js';
import { tickets, jobPendingDeletion, setJobPendingDeletion } from '../session-state.js';
import { pluralize } from '../utils.js';
import { SETTINGS_LOCKED_MESSAGE } from './settings-lock.js';

export function onSaveClicked() {
    const { errors } = collectSettingsFromForm();

    if (errors.length) {
        alert('Fix the following before saving:\n' + errors.map((error) => `- ${error}`).join('\n'));
        return;
    }

    if (!tickets.length) {
        confirmSave();
        return;
    }

    document.getElementById('saveModalTickets').textContent = pluralize(tickets.length, 'ticket');
    showModal('saveModal');
}

export async function confirmSave() {
    const { settings, errors } = collectSettingsFromForm();

    hideModal('saveModal');
    if (errors.length) {
        alert('Fix the following before saving:\n' + errors.map((error) => `- ${error}`).join('\n'));
        return;
    }

    reloadOrAlert(await window.pywebview.api.save_settings(settings));
}

export function confirmDeleteJob() {
    hideModal('deleteJobModal');
    if (!jobPendingDeletion) return;

    deleteDraftJob(jobPendingDeletion);
    renderJobsTable();

    setJobPendingDeletion(null);
}

export async function confirmReset() {
    hideModal('resetModal');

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
