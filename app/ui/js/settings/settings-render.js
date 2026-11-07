import { confirmDialog } from '../confirm-dialog.js';
import { jobsRowTemplate, parameterChipTemplate, promotionChipTemplate } from '../templates.js';
import { draftJobs, setDraftJobs, deleteDraftJob, deleteDraftPromotion } from './jobs-draft.js';

export function renderSettingsForm(settings) {
    document.getElementById('jenkinsBaseUrl').value = settings.jenkins.base_url;
    document.getElementById('jenkinsUsername').value = settings.jenkins.username;
    document.getElementById('pollIntervalMinutes').value = settings.job_run_config.poll_interval_minutes;
    document.getElementById('maxRetries').value = settings.job_run_config.max_retries;
    document.getElementById('teamsWebhookUrl').value = settings.notification_connectors.teams.webhook_url;

    setDraftJobs(settings.jobs_config);
    renderJobsTable();
}

export function renderJobsTable() {
    const jobNames = Object.keys(draftJobs);
    const table = document.getElementById('jobsTable');

    document.getElementById('jobsHeader').textContent = `Jobs (${jobNames.length})`;
    document.getElementById('jobsEmpty').hidden = jobNames.length > 0;
    table.innerHTML = '';

    for (const jobName of jobNames) {
        table.appendChild(buildJobsRow(jobName, draftJobs[jobName]));
    }
}

function buildJobsRow(jobName, job) {
    const row = jobsRowTemplate.content.firstElementChild.cloneNode(true);

    row.querySelector('.jobs-row-name').textContent = jobName;
    row.querySelector('.jobs-row-params').append(...job.parameters.map(buildParameterChip));
    row.querySelector('.jobs-row-promotions').append(
        ...job.promotions.map((promotionName) => buildPromotionChip(jobName, promotionName))
    );

    row.querySelector('.jobs-row-remove').onclick = async () => {
        const confirmed = await confirmDialog({
            title: 'Delete job?',
            message: `"${jobName}" and its promotions will be removed from the list. The change applies when you press Save.`,
            confirmLabel: 'Delete',
        });
        if (!confirmed) return;

        deleteDraftJob(jobName);
        renderJobsTable();
    };

    return row;
}

function buildPromotionChip(jobName, promotionName) {
    const chip = promotionChipTemplate.content.firstElementChild.cloneNode(true);

    chip.querySelector('.chip-name').textContent = promotionName;
    chip.querySelector('.chip-remove').onclick = () => {
        deleteDraftPromotion(jobName, promotionName);
        renderJobsTable();
    };

    return chip;
}

function buildParameterChip(parameter) {
    const chip = parameterChipTemplate.content.firstElementChild.cloneNode(true);

    chip.querySelector('.chip-name').textContent = parameter.name;
    chip.querySelector('.chip-type').textContent = parameter.type;

    const details = [parameter.default ? `default: ${parameter.default}` : 'no default'];
    if (parameter.dropdown_options.length) details.push(`options: ${parameter.dropdown_options.join(', ')}`);
    chip.title = details.join(' · ');

    return chip;
}
