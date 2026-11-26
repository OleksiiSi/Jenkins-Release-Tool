import { html } from 'htm/preact';
import { useModel } from '@preact/signals';
import { useRef } from 'preact/hooks';
import { JobSearchModel } from '../../../stores/job-search.js';
import { pluralize } from '../../../utils.js';

function JobList({ model, ticket, jobsConfig }) {
  const matchingJobNames = model.matchingJobNames.value;

  // With the tabindex, a mouse press on a job's name keeps the focus in here. Otherwise the list would close before the click.
  return html`
    <div class="job-search-list" tabindex="-1">
      ${matchingJobNames.length === 0
        ? html`<div class="job-search-empty">No jobs match.</div>`
        : matchingJobNames.map((jobName) => html`
          <label key=${jobName} class="job-search-option">
            <input type="checkbox" checked=${jobName in ticket.selectedJobsWithSharedValues.value}
                   onChange=${() => ticket.toggleJobSelection(jobName, jobsConfig[jobName])} />
            ${jobName}
          </label>
        `)}
    </div>
  `;
}

export function JobSearch({ ticket, jobsConfig }) {
  const model = useModel(JobSearchModel);
  const searchInput = useRef(null);
  const selectedJobCount = Object.keys(ticket.selectedJobsWithSharedValues.value).length;

  function onFocusOut(event) {
    const isFocusStillInside = event.currentTarget.contains(event.relatedTarget);
    if (!isFocusStillInside) model.closeList();
  }

  function onKeyDown(event) {
    if (event.key !== 'Escape') return;

    searchInput.current.focus(); // opens the list, so it has to be closed after that
    model.closeList();
  }

  return html`
    <div class="job-search">
      <div class="job-search-box" onFocusOut=${onFocusOut} onKeyDown=${onKeyDown}>
        <input class="job-search-input" type="text" autocomplete="off" aria-label="Search and add jobs"
               placeholder="Search and add jobs…" ref=${searchInput} value=${model.searchInputText.value}
               onFocus=${model.openList} onClick=${model.openList}
               onInput=${(event) => model.setSearchInputText(event.target.value)} />
        ${model.isListOpen.value ? html`<${JobList} model=${model} ticket=${ticket} jobsConfig=${jobsConfig} />` : null}
      </div>
      <span class="job-search-count">${selectedJobCount} of ${pluralize(Object.keys(jobsConfig).length, 'job')} selected</span>
    </div>
  `;
}
