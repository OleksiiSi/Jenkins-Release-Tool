import { html } from 'htm/preact';
import { useModel } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { MessageBanner } from '../../../commonComponents/MessageBanner.js';
import { Modal } from '../../../commonComponents/Modal.js';
import { AddJobsModel } from '../../../stores/add-jobs.js';
import { screenStore } from '../../../stores/screen.js';
import { settingsStore } from '../../../stores/settings.js';
import { pluralize } from '../../../utils.js';

function UsedBadge() {
  return html`<span class="add-job-badge">Already used</span>`;
}

function UnsupportedParametersNote({ model, jobName }) {
  const unsupportedParameters = model.allJobs.value[jobName].unsupported_parameters;
  if (unsupportedParameters.length === 0) return null;

  return html`<div class="add-job-note">Unsupported parameters (Jenkins default is used): ${unsupportedParameters.join(', ')}</div>`;
}

function PromotionList({ model, jobName }) {
  const { promotions } = model.allJobs.value[jobName];
  if (promotions.length === 0) return html`<div class="add-job-state">No promotions</div>`;

  const { selectablePromotions } = model.jobStates.value[jobName];
  const selectedPromotions = model.selectedJobsAndPromotions.value[jobName] ?? [];

  return promotions.map((promotionName) => {
    const isPromotionInDraftSettings = !selectablePromotions.includes(promotionName);
    return html`
      <label class=${isPromotionInDraftSettings ? 'add-job-promotion used' : 'add-job-promotion'} key=${promotionName}>
        <input type="checkbox" disabled=${isPromotionInDraftSettings}
               checked=${isPromotionInDraftSettings || selectedPromotions.includes(promotionName)}
               onChange=${() => model.togglePromotion(jobName, promotionName)} />
        ${promotionName} ${isPromotionInDraftSettings ? html`<${UsedBadge} />` : null}
      </label>
    `;
  });
}

function JobRow({ model, jobName }) {
  const isExpanded = model.expandedJobs.value.includes(jobName);
  const { isFullyInDraftSettings, isFullySelected, isPartlySelected } = model.jobStates.value[jobName];

  return html`
    <div class=${isFullyInDraftSettings ? 'add-job used' : 'add-job'}>
      <div class="add-job-row">
        <input type="checkbox" aria-label=${jobName} disabled=${isFullyInDraftSettings}
               checked=${isFullyInDraftSettings || isFullySelected} indeterminate=${isPartlySelected}
               onChange=${() => model.toggleJob(jobName)} />
        <button class="add-job-toggle" type="button" aria-expanded=${isExpanded}
                onClick=${() => model.toggleExpanded(jobName)}>
          <span class="add-job-chevron">${isExpanded ? '▾' : '▸'}</span>
          <span class="add-job-name">${jobName}</span>
        </button>
        ${isFullyInDraftSettings ? html`<${UsedBadge} />` : null}
      </div>
      ${isExpanded ? html`
        <div class="add-job-kids">
          <${UnsupportedParametersNote} model=${model} jobName=${jobName} />
          <${PromotionList} model=${model} jobName=${jobName} />
        </div>
      ` : null}
    </div>
  `;
}

function LoadError({ onClose }) {
  function onOpenLogClicked() {
    onClose();
    screenStore.switchToPage('log');
  }

  return html`
    <${MessageBanner} messageType="error" iconType="exclamation" title="Snap, something went wrong">
      <div class="add-jobs-error-text">The jobs couldn't be loaded from Jenkins. Please check the Log for details.</div>
      <button class="modal-btn-cancel" type="button" onClick=${onOpenLogClicked}>Open the Log</button>
    <//>
  `;
}

function JobList({ model, onClose }) {
  if (model.hasLoadFailed.value) return html`<${LoadError} onClose=${onClose} />`;
  if (model.allJobs.value === null) return html`<div class="add-jobs-state">Loading jobs…</div>`;

  const matchingJobNames = model.matchingJobNames.value;
  if (matchingJobNames.length === 0) return html`<div class="add-jobs-state">No jobs match.</div>`;
  return matchingJobNames.map((jobName) => html`<${JobRow} key=${jobName} model=${model} jobName=${jobName} />`);
}

export function AddJobsWindow({ onClose }) {
  const model = useModel(AddJobsModel);
  const selectedPromotionsPerJob = Object.values(model.selectedJobsAndPromotions.value);

  useEffect(() => {
    model.loadJobs();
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
        <div class="add-jobs-list"><${JobList} model=${model} onClose=${onClose} /></div>
      </div>

      <div class="add-jobs-foot">
        <span class="add-jobs-summary">
          ${pluralize(selectedPromotionsPerJob.flat().length, 'promotion')} selected in ${pluralize(selectedPromotionsPerJob.length, 'job')}
        </span>
        <div class="modal-actions">
          <button class="modal-btn-cancel" type="button" onClick=${onClose}>Cancel</button>
          <button class="modal-btn-confirm primary" type="button" disabled=${selectedPromotionsPerJob.length === 0}
                  onClick=${onAddSelectedClicked}>Add selected</button>
        </div>
      </div>
    <//>
  `;
}
