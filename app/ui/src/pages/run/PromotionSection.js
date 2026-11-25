import { html } from 'htm/preact';
import { TicketSection } from './TicketSection.js';

function PromotionRow({ ticket, jobName, availablePromotions, columnPromotions }) {
  const { selectedPromotions } = ticket.selectedJobsWithSharedValues.value[jobName];

  return html`
    <tr>
      <th scope="row">${jobName}</th>
      ${columnPromotions.map((promotion) => availablePromotions.includes(promotion)
        ? html`
          <td>
            <input type="checkbox" aria-label=${`${jobName}: ${promotion}`}
                   checked=${selectedPromotions.includes(promotion)}
                   onChange=${() => ticket.togglePromotionSelection(jobName, promotion)} />
          </td>
        `
        : html`<td class="promotion-not-available">n/a</td>`
      )}
    </tr>
  `;
}

function PromotionGrid({ ticket, selectedJobNames, columnPromotions, jobsConfig }) {
  return html`
    <div class="promotion-grid-frame">
      <table class="promotion-grid">
        <thead>
          <tr>
            <th scope="col">Job</th>
            ${columnPromotions.map((promotion) => html`<th key=${promotion} scope="col">${promotion}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${selectedJobNames.map((jobName) => html`
            <${PromotionRow} key=${jobName} ticket=${ticket} jobName=${jobName}
                             availablePromotions=${jobsConfig[jobName].promotions} columnPromotions=${columnPromotions} />
          `)}
        </tbody>
      </table>
    </div>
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
