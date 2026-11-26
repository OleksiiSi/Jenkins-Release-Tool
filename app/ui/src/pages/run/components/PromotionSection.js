import { html } from 'htm/preact';
import { Grid } from '../../../commonComponents/Grid.js';
import { TicketSection } from './TicketSection.js';

function PromotionRow({ ticket, jobName, availablePromotions, columnPromotions }) {
  const { selectedPromotions } = ticket.selectedJobsWithSharedValues.value[jobName];

  return html`
    <tr>
      <th scope="row">${jobName}</th>
      ${columnPromotions.map((promotion) => availablePromotions.includes(promotion)
        ? html`
          <td>
            <input type="checkbox" class="promotion-checkbox" aria-label=${`${jobName}: ${promotion}`}
                   checked=${selectedPromotions.includes(promotion)} disabled=${ticket.isLocked.value}
                   onChange=${() => ticket.togglePromotionSelection(jobName, promotion)} />
          </td>
        `
        : html`<td class="grid-not-available">n/a</td>`
      )}
    </tr>
  `;
}

function AllJobsSelectionCheckbox({ ticket, promotion, jobNames }) {
  const selectedJobs = ticket.selectedJobsWithSharedValues.value;
  const isPromotionSelected = (jobName) => selectedJobs[jobName].selectedPromotions.includes(promotion);
  const isSelectedForAllJobs = jobNames.every(isPromotionSelected);
  const isSelectedForSomeJobs = jobNames.some(isPromotionSelected) && !isSelectedForAllJobs;

  return html`
    <input type="checkbox" class="promotion-checkbox" aria-label=${`All jobs: ${promotion}`}
           checked=${isSelectedForAllJobs} indeterminate=${isSelectedForSomeJobs}
           onChange=${(event) => ticket.setPromotionSelectionForJobs(jobNames, promotion, event.target.checked)} />
  `;
}

function AllJobsSelectionRow({ ticket, selectedJobNames, columnPromotions, jobsConfig }) {
  return html`
    <tr class="promotion-all-jobs">
      <th scope="row">(all)</th>
      ${columnPromotions.map((promotion) => html`
        <td key=${promotion}>
          <${AllJobsSelectionCheckbox}
            ticket=${ticket}
            promotion=${promotion}
            jobNames=${selectedJobNames.filter((jobName) => jobsConfig[jobName].promotions.includes(promotion))} />
        </td>
      `)}
    </tr>
  `;
}

function PromotionGrid({ ticket, selectedJobNames, columnPromotions, jobsConfig }) {
  const header = html`
    <tr>
      <th scope="col">Job</th>
      ${columnPromotions.map((promotion) => html`<th key=${promotion} scope="col">${promotion}</th>`)}
    </tr>
    ${ticket.isLocked.value ? null : html`
      <${AllJobsSelectionRow} ticket=${ticket} selectedJobNames=${selectedJobNames}
                              columnPromotions=${columnPromotions} jobsConfig=${jobsConfig} />
    `}
  `;

  return html`
    <${Grid} header=${header}>
      ${selectedJobNames.map((jobName) => html`
        <${PromotionRow} key=${jobName} ticket=${ticket} jobName=${jobName}
                         availablePromotions=${jobsConfig[jobName].promotions} columnPromotions=${columnPromotions} />
      `)}
    <//>
  `;
}

export function PromotionSection({ ticket, jobsConfig }) {
  // In the order of the settings, like the Jobs section above, and not in the order of selection.
  const selectedJobNames = Object.keys(jobsConfig).filter((jobName) => jobName in ticket.selectedJobsWithSharedValues.value);
  const columnPromotions = [...new Set(selectedJobNames.flatMap((jobName) => jobsConfig[jobName].promotions))];

  if (selectedJobNames.length === 0) return null;

  return html`
    <${TicketSection} title="2 · Promotions" isExpanded=${ticket.isPromotionSectionExpanded.value}
                      onSwitchExpansion=${ticket.switchPromotionSectionExpansion}>
      ${columnPromotions.length === 0
        ? html`<div class="jobs-empty">The selected jobs have no promotions.</div>`
        : html`
          <${PromotionGrid} ticket=${ticket} selectedJobNames=${selectedJobNames}
                            columnPromotions=${columnPromotions} jobsConfig=${jobsConfig} />
        `}
    <//>
  `;
}
