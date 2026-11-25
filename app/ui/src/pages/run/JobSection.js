import { html } from 'htm/preact';
import { screenStore } from '../../stores/screen.js';
import { ParamInput } from './ParamInput.js';

function ParameterDetails({ ticket, jobName, jobDef }) {
  if (jobDef.parameters.length === 0) return null;

  const jobSelection = ticket.selectedJobsWithSharedValues.value[jobName];

  return html`
    <div class="field-row">
      <label>Parameters</label>
      <div>
        ${jobDef.parameters.map((paramDefinition) => {
          const sharedParameter = ticket.sharedParameters.value.get(paramDefinition.name);
          const sourceJobName = sharedParameter?.sourceJobName ?? null;
          const isFollowing = sourceJobName !== null && sourceJobName !== jobName;

          return html`
            <div class="field-row param-input-row">
              <label>${paramDefinition.name}</label>
              <div class="param-input-line">
                <${ParamInput}
                  paramDefinition=${paramDefinition}
                  paramValue=${jobSelection.parameters[paramDefinition.name].value}
                  disabled=${isFollowing}
                  onChange=${(paramValue) => ticket.setJobParameter(jobName, paramDefinition.name, paramValue)} />
                ${sharedParameter === undefined || isFollowing ? null : html`
                  <label class="shared-toggle">
                    <input type="checkbox" checked=${sourceJobName === jobName}
                           onChange=${(event) => ticket.setSharedSource(paramDefinition.name, event.target.checked ? jobName : null)} />
                    <span>same for all jobs</span>
                  </label>
                `}
                ${isFollowing ? html`<span class="shared-lock">🔒 following ${sourceJobName}</span>` : null}
              </div>
            </div>
          `;
        })}
      </div>
    </div>
  `;
}

function PromotionDetails({ ticket, jobName, jobDef }) {
  if (jobDef.promotions.length === 0) return null;

  const jobSelection = ticket.selectedJobsWithSharedValues.value[jobName];

  return html`
    <div class="field-row">
      <label>Promotions</label>
      <div class="checkbox-list">
        ${jobDef.promotions.map((promotion) => html`
          <label>
            <input type="checkbox" checked=${jobSelection.promotions.includes(promotion)}
                   onChange=${() => ticket.togglePromotionSelection(jobName, promotion)} />
            <span>${promotion}</span>
          </label>
        `)}
      </div>
    </div>
  `;
}

function JobDetails({ ticket, jobName, jobDef }) {
  return html`
    <div class="job-params-block">
      <${ParameterDetails} ticket=${ticket} jobName=${jobName} jobDef=${jobDef} />
      <${PromotionDetails} ticket=${ticket} jobName=${jobName} jobDef=${jobDef} />
    </div>
  `;
}

function JobRow({ ticket, jobName, jobDef }) {
  const isChecked = jobName in ticket.selectedJobsWithSharedValues.value;

  return html`
    <div class="job-checkbox-row">
      <label>
        <input type="checkbox" checked=${isChecked} onChange=${() => ticket.toggleJobSelection(jobName, jobDef)} />
        <span class="job-checkbox-label">${jobName}</span>
      </label>
      ${isChecked ? html`<${JobDetails} ticket=${ticket} jobName=${jobName} jobDef=${jobDef} />` : null}
    </div>
  `;
}

export function JobSection({ ticket, jobsConfig }) {
  const jobNames = Object.keys(jobsConfig);

  function onSettingsLinkClicked(event) {
    event.preventDefault();
    screenStore.switchToPage('settings');
  }

  return html`
    <div class="field-row">
      <label>Jobs</label>
      <div class="jobs-checkbox-list">
        ${jobNames.length === 0
          ? html`<div class="jobs-empty">No jobs yet — add them in <a href="#" onClick=${onSettingsLinkClicked}>Settings</a>.</div>`
          : jobNames.map((jobName) => html`<${JobRow} key=${jobName} ticket=${ticket} jobName=${jobName} jobDef=${jobsConfig[jobName]} />`)}
      </div>
    </div>
  `;
}
