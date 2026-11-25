import { html } from 'htm/preact';
import { useSignal } from '@preact/signals';
import { confirmStore } from '../../../stores/confirm.js';
import { settingsStore } from '../../../stores/settings.js';
import { AddJobsWindow } from './AddJobsWindow.js';

function ParameterChip({ parameter }) {
  const details = [parameter.default ? `default: ${parameter.default}` : 'no default'];
  if (parameter.dropdown_options.length) details.push(`options: ${parameter.dropdown_options.join(', ')}`);

  return html`
    <span class="chip" title=${details.join(' · ')}>
      <span class="chip-name">${parameter.name}</span> <span class="chip-type">${parameter.type}</span>
    </span>
  `;
}

function PromotionChip({ jobName, promotionName }) {
  return html`
    <span class="chip">
      <span class="chip-name">${promotionName}</span>
      <button class="chip-remove" type="button" aria-label="Remove promotion"
              onClick=${() => settingsStore.deleteDraftPromotion(jobName, promotionName)}>✕</button>
    </span>
  `;
}

function JobsTableRow({ jobName, job }) {
  async function onDeleteClicked() {
    const confirmed = await confirmStore.ask({
      title: 'Delete job?',
      message: `"${jobName}" and its promotions will be removed from the list. The change applies when you press Save.`,
      confirmLabel: 'Delete',
    });
    if (confirmed) settingsStore.deleteDraftJob(jobName);
  }

  return html`
    <tr class="jobs-row">
      <td class="jobs-row-name">${jobName}</td>
      <td class="jobs-row-params">
        ${job.parameters.map((parameter) => html`<${ParameterChip} key=${parameter.name} parameter=${parameter} />`)}
      </td>
      <td class="jobs-row-promotions">
        ${job.promotions.map((promotionName) => html`<${PromotionChip} key=${promotionName} jobName=${jobName} promotionName=${promotionName} />`)}
      </td>
      <td>
        <button class="icon-btn jobs-row-remove" type="button" aria-label="Remove job" onClick=${onDeleteClicked}>✕</button>
      </td>
    </tr>
  `;
}

export function JobsTable() {
  // Local: the overlay covers the header bar, so no tab switch can unmount the page while the window is open.
  const isAddWindowOpen = useSignal(false);
  const jobs = settingsStore.draftSettings.value.jobs_config;
  const jobNames = Object.keys(jobs);
  const isAddBlocked = settingsStore.hasUnsavedJenkinsChange.value;

  return html`
    <div class="settings-section">
      <h3>Jobs (${jobNames.length})</h3>
      <div class="jobs-toolbar">
        <p class="section-hint">Jobs, their parameters and their promotions, imported from Jenkins.</p>
        <button class="list-add-btn" type="button" 
                disabled=${isAddBlocked}
                title=${isAddBlocked ? 'Save the new Jenkins URL/username first' : ''}
                onClick=${() => { isAddWindowOpen.value = true; }}>+ Add job or promotion</button>
      </div>
      ${isAddWindowOpen.value ? html`<${AddJobsWindow} onClose=${() => { isAddWindowOpen.value = false; }} />` : null}
      <div class="jobs-table-frame">
        <table class="jobs-table">
          <colgroup>
            <col class="jobs-col-name" />
            <col />
            <col />
            <col class="jobs-col-remove" />
          </colgroup>
          <thead>
            <tr class="jobs-row jobs-head">
              <th>Job</th>
              <th>Parameters</th>
              <th>Promotions</th>
              <th aria-label="Actions"></th>
            </tr>
          </thead>
          <tbody>
            ${jobNames.map((jobName) => html`<${JobsTableRow} key=${jobName} jobName=${jobName} job=${jobs[jobName]} />`)}
          </tbody>
        </table>
        ${jobNames.length === 0 ? html`<div class="jobs-empty">No jobs yet. Add them from Jenkins.</div>` : null}
      </div>
    </div>
  `;
}
