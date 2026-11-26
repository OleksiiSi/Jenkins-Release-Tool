import { html } from 'htm/preact';
import { Grid } from '../../../commonComponents/Grid.js';
import { screenStore } from '../../../stores/screen.js';
import { JobSearch } from './JobSearch.js';
import { ParamInput } from './ParamInput.js';
import { TicketSection } from './TicketSection.js';

function ParameterCell({ ticket, jobName, paramDefinition }) {
  const parameterName = paramDefinition.name;
  const sharedParameter = ticket.sharedParameters.value.get(parameterName);
  const sourceJobName = sharedParameter?.sourceJobName ?? null;
  const isSource = sourceJobName === jobName;
  const isFollowing = sourceJobName !== null && !isSource;
  const isLocked = ticket.isLocked.value;

  return html`
    <td class=${isSource ? 'parameter-cell source' : 'parameter-cell'}>
      <div class="parameter-cell-content">
        <${ParamInput}
          paramDefinition=${paramDefinition}
          paramValue=${ticket.selectedJobsWithSharedValues.value[jobName].parameters[parameterName].value}
          label=${`${jobName}: ${parameterName}`}
          disabled=${isFollowing || isLocked}
          onChange=${(paramValue) => ticket.setJobParameter(jobName, parameterName, paramValue)} />
        ${sharedParameter === undefined || isFollowing || isLocked
            ? null 
            : html`<button class="same-for-all-btn" type="button" aria-pressed=${isSource}
              onClick=${() => ticket.setSharedSource(parameterName, isSource ? null : jobName)}>⇊ same for all</button>
        `}
        ${isFollowing ? html`
          <span class="following-note"
                title=${`Takes its value from ${sourceJobName}. To edit it here, turn off 'same for all' at ${sourceJobName}.`}>
            🔒 following ${sourceJobName}
          </span>
        ` : null}
      </div>
    </td>
  `;
}

function JobRow({ ticket, jobName, jobDef, columnParameters }) {
  return html`
    <tr>
      <th scope="row">
        <div class="job-name-cell">
          <span>${jobName}</span>
          ${ticket.isLocked.value ? null : html`
            <button class="icon-btn" type="button" aria-label=${`Remove ${jobName}`}
                    onClick=${() => ticket.toggleJobSelection(jobName, jobDef)}>✕</button>
          `}
        </div>
      </th>
      ${columnParameters.map((parameterName) => {
        const paramDefinition = jobDef.parameters.find(({ name }) => name === parameterName);
        return paramDefinition === undefined
          ? html`<td key=${parameterName} class="grid-not-available">n/a</td>`
          : html`<${ParameterCell} key=${parameterName} ticket=${ticket} jobName=${jobName} paramDefinition=${paramDefinition} />`;
      })}
    </tr>
  `;
}

function JobGrid({ ticket, jobsConfig }) {
  const selectedJobNames = Object.keys(jobsConfig).filter((jobName) => jobName in ticket.selectedJobsWithSharedValues.value);
  if (selectedJobNames.length === 0) return html`<div class="jobs-empty">No jobs selected yet. Search above to add one.</div>`;

  const paramDefinitions = selectedJobNames.flatMap((jobName) => jobsConfig[jobName].parameters);
  const columnParameters = [...new Set(paramDefinitions.map(({ name }) => name))];

  const header = html`
    <tr>
      <th scope="col">Job</th>
      ${columnParameters.map((parameterName) => html`
        <th key=${parameterName} scope="col">${parameterName}</th>
      `)}
    </tr>
  `;

  return html`
    <${Grid} header=${header}>
      ${selectedJobNames.map((jobName) => html`
        <${JobRow} key=${jobName} ticket=${ticket} jobName=${jobName} jobDef=${jobsConfig[jobName]} columnParameters=${columnParameters} />
      `)}
    <//>
  `;
}

function NoJobsMessage() {
  function onSettingsLinkClicked(event) {
    event.preventDefault();
    screenStore.switchToPage('settings');
  }

  return html`<div class="jobs-empty">No jobs yet — add them in <a href="#" onClick=${onSettingsLinkClicked}>Settings</a>.</div>`;
}

export function JobSection({ ticket, jobsConfig }) {
  return html`
    <${TicketSection} title="1 · Jobs" isExpanded=${ticket.isJobSectionExpanded.value}
                      onSwitchExpansion=${ticket.switchJobSectionExpansion}>
      ${Object.keys(jobsConfig).length === 0
        ? html`<${NoJobsMessage} />`
        : html`
          ${ticket.isLocked.value ? null : html`<${JobSearch} ticket=${ticket} jobsConfig=${jobsConfig} />`}
          <${JobGrid} ticket=${ticket} jobsConfig=${jobsConfig} />
        `}
    <//>
  `;
}
