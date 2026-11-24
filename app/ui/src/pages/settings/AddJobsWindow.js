import { html } from 'htm/preact';
import { useModel } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { Modal } from '../../components/Modal.js';
import { AddJobsModel } from '../../stores/add-jobs.js';
import { settingsStore } from '../../stores/settings.js';
import { pluralize } from '../../utils.js';

function PromotionList({ model, jobName }) {
  const details = model.jobDetails.value[jobName];
  if (details === 'loading') return html`<div class="add-job-state">Loading…</div>`;
  if (details.error) return html`<div class="add-job-state error">${details.error}</div>`;
  if (details.promotions.length === 0) return html`<div class="add-job-state">No promotions</div>`;

  const ticked = model.selectedJobsAndPromotions.value[jobName] ?? [];
  return details.promotions.map((promotionName) => html`
    <label class="add-job-promotion" key=${promotionName}>
      <input type="checkbox" checked=${ticked.includes(promotionName)}
             onChange=${() => model.togglePromotion(jobName, promotionName)} />
      ${promotionName}
    </label>
  `);
}

function JobRow({ model, jobName }) {
  const isExpanded = model.expandedJobs.value.includes(jobName);

  return html`
    <div class="add-job">
      <button class="add-job-toggle" type="button" aria-expanded=${isExpanded}
              onClick=${() => model.toggleExpanded(jobName)}>
        <span class="add-job-chevron">${isExpanded ? '▾' : '▸'}</span>
        <span class="add-job-name">${jobName}</span>
      </button>
      ${isExpanded ? html`<div class="add-job-kids"><${PromotionList} model=${model} jobName=${jobName} /></div>` : null}
    </div>
  `;
}

function JobList({ model }) {
  if (model.listError.value) return html`<div class="add-jobs-state error">${model.listError.value}</div>`;
  if (model.allJobNames.value === null) return html`<div class="add-jobs-state">Loading jobs…</div>`;

  const visibleJobNames = model.visibleJobNames.value;
  if (visibleJobNames.length === 0) return html`<div class="add-jobs-state">No jobs match.</div>`;
  return visibleJobNames.map((jobName) => html`<${JobRow} key=${jobName} model=${model} jobName=${jobName} />`);
}

export function AddJobsWindow({ onClose }) {
  const model = useModel(AddJobsModel);
  const { promotionsCount, newJobsCount, existingJobsCount } = model.summary.value;

  useEffect(() => {
    model.loadJobList();
  }, [model]);

  function onAddSelectedClicked() {
    settingsStore.addJobsToDraft(model.getJobsToAdd());
    onClose();
  }

  return html`
    <${Modal} className="add-jobs-window">
      <div class="add-jobs-head">
        <h4>Add jobs and promotions from Jenkins</h4>
        <button class="icon-btn" type="button" aria-label="Close" onClick=${onClose}>✕</button>
      </div>

      <div class="add-jobs-body">
        <div class="settings-row">
          <input class="settings-input add-jobs-search" type="text" placeholder="Search jobs…"
                 value=${model.searchInputText.value} onInput=${(event) => model.setSearchInputText(event.target.value)} />
          <button class="modal-btn-cancel add-jobs-refresh" type="button" disabled=${model.isLoading.value}
                  onClick=${() => model.refresh()}>↻ Refresh</button>
        </div>
        <p class="add-jobs-hint">Tick the promotions you want. A job's parameters are imported along with it.</p>
        <div class="add-jobs-list"><${JobList} model=${model} /></div>
      </div>

      <div class="add-jobs-foot">
        <span class="add-jobs-summary">
          ${pluralize(promotionsCount, 'promotion')} selected · ${pluralize(newJobsCount, 'new job')}, ${pluralize(existingJobsCount, 'existing job')}
        </span>
        <div class="modal-actions">
          <button class="modal-btn-cancel" type="button" onClick=${onClose}>Cancel</button>
          <button class="modal-btn-confirm primary" type="button" disabled=${promotionsCount === 0}
                  onClick=${onAddSelectedClicked}>Add selected</button>
        </div>
      </div>
    <//>
  `;
}
