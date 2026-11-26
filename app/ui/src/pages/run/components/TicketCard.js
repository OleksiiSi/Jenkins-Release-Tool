import { html } from 'htm/preact';
import { confirmStore } from '@/stores/confirm.js';
import { ticketsStore } from '@/stores/tickets.js';
import { pluralize } from '@/utils.js';
import { JobSection } from './JobSection.js';
import { PromotionSection } from './PromotionSection.js';
import { StatusSection } from './StatusSection.js';

export function TicketCard({ ticket, index, jobsConfig }) {
  const selectedJobs = ticket.selectedJobsWithSharedValues.value;
  const isExpanded = ticket.isCardExpanded.value;
  const selectedJobNames = Object.keys(selectedJobs);
  const promotionCount = selectedJobNames.reduce((total, jobName) => total + selectedJobs[jobName].selectedPromotions.length, 0);

  async function onRemoveClicked(event) {
    event.stopPropagation();
    const confirmed = await confirmStore.ask({ title: 'Remove this ticket?', confirmLabel: 'Remove' });
    if (confirmed) ticketsStore.removeTicket(ticket);
  }

  return html`
    <div class=${isExpanded ? 'ticket-card expanded' : 'ticket-card'}>
      <div class="ticket-card-head" onClick=${() => ticket.switchCardExpansion()}>
        <div class="ticket-card-head-left">
          <span class="chevron">▶</span>
          <input class="ticket-id-input" aria-label="Ticket ID" placeholder=${`Ticket ${index + 1}`}
                 value=${ticket.ticketId.value} disabled=${ticket.isLocked.value}
                 onClick=${(event) => event.stopPropagation()}
                 onInput=${(event) => ticket.setTicketId(event.target.value)} />
        </div>
        <div class="ticket-head-right">
          <span class="ticket-summary">${pluralize(selectedJobNames.length, 'job')} → ${pluralize(promotionCount, 'promotion')}</span>
          <button class="icon-btn" type="button" aria-label="Remove ticket" onClick=${onRemoveClicked}>✕</button>
        </div>
      </div>
      ${isExpanded ? html`
        <div class="ticket-body">
          <${JobSection} ticket=${ticket} jobsConfig=${jobsConfig} />
          <${PromotionSection} ticket=${ticket} jobsConfig=${jobsConfig} />
          ${ticket.isSubmitted.value ? html`<${StatusSection} ticket=${ticket} jobsConfig=${jobsConfig} />` : null}
        </div>
      ` : null}
    </div>
  `;
}
