import { tickets, setRunInProgressFlag, clearTickets } from './session-state.js';
import { updateTicketCount } from './tickets/ticket-list.js';
import { setSettingsLocked } from './settings/settings-lock.js';

function buildJobRequest(jobName, ticketState) {
    return {
        job_name: jobName,
        parameters: { ...ticketState.paramValuesByJob[jobName] },
        promotions: [...ticketState.selectedPromotionsByJob[jobName]],
    };
}

export async function runAll() {
    const ticketRequests = tickets.map((ticketState) => ({
        ticket_id: ticketState.ticketId,
        jobs: [...ticketState.selectedJobs].map((jobName) => buildJobRequest(jobName, ticketState)),
    }));

    const runResult = await window.pywebview.api.run_all(ticketRequests);

    const tokenBanner = document.getElementById('tokenErrorBanner');
    const errorBanner = document.getElementById('errorBanner');

    tokenBanner.classList.remove('show');
    errorBanner.classList.remove('show');

    if (runResult.token_missing) {
        tokenBanner.classList.add('show');
    }

    if (runResult.errors.length) {
        const errorList = document.getElementById('errorList');
        errorList.innerHTML = '';

        for (const error of runResult.errors) {
            const errorListItem = document.createElement('li');
            errorListItem.textContent = error;

            errorList.appendChild(errorListItem);
        }

        errorBanner.classList.add('show');
    }

    if (runResult.token_missing || runResult.errors.length) {
        return;
    }

    clearTickets();
    document.getElementById('ticketsList').innerHTML = '';
    updateTicketCount();

    setRunInProgress(true);
}

export function setRunInProgress(inProgress) {
    setRunInProgressFlag(inProgress);
    setSettingsLocked(inProgress);

    document.getElementById('runStatus').textContent = inProgress ? 'Running…' : 'Ready to run';
}
