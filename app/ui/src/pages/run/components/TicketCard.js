import { html } from 'htm/preact';
import { Spinner } from '@/commonComponents/Spinner.js';
import { confirmStore } from '@/stores/confirm.js';
import { runStore } from '@/stores/run.js';
import { ticketsStore } from '@/stores/tickets.js';
import { pluralize } from '@/utils.js';
import { JobSection } from './JobSection.js';
import { PromotionSection } from './PromotionSection.js';
import { StatusSection } from './StatusSection.js';

function TicketPill({ ticketState }) {
  const pillByState = {
    sent: { sign: '●', label: 'Sent' },
    running: { sign: html`<${Spinner} />`, label: 'Running' },
    done: { sign: '✓', label: 'Done' },
    failed: { sign: '✗', label: 'Failed' },
  };
  const { sign, label } = pillByState[ticketState];

  return html`<span class=${`ticket-pill ${ticketState}`}>${sign} ${label}</span>`;
}

export function TicketCard({ ticket, index, jobsConfig }) {
  const selectedJobs = ticket.selectedJobsWithSharedValues.value;
  const isExpanded = ticket.isCardExpanded.value;
  const selectedJobNames = Object.keys(selectedJobs);
  const promotionCount = selectedJobNames.reduce((total, jobName) => total + selectedJobs[jobName].selectedPromotions.length, 0);
  const isSubmitted = ticket.isSubmitted.value;
  const ticketState = isSubmitted ? runStore.ticketStates.value[ticket.runUid.value] : null;
  const canRemove = runStore.removableTickets.value.has(ticket);

  const cardClasses = [
    'ticket-card',
    isExpanded ? 'expanded' : null,
    isSubmitted ? `submitted state-${ticketState}` : null,
  ].filter(Boolean).join(' ');

  async function onRemoveClicked(event) {
    event.stopPropagation();
    const confirmed = await confirmStore.ask({ title: 'Remove this ticket?', confirmLabel: 'Remove' });
    if (confirmed) ticketsStore.removeTicket(ticket);
  }

  return html`
    <div class=${cardClasses}>
      <div class="ticket-card-head" onClick=${() => ticket.switchCardExpansion()}>
        <div class="ticket-card-head-left">
          <span class="chevron">▶</span>
          <input class="ticket-id-input" aria-label="Ticket ID" placeholder=${`Ticket ${index + 1}`}
                 value=${ticket.ticketId.value} disabled=${ticket.isReadOnly.value}
                 onClick=${(event) => event.stopPropagation()}
                 onInput=${(event) => ticket.setTicketId(event.target.value)} />
        </div>
        <div class="ticket-head-right">
          ${isSubmitted ? html`<${TicketPill} ticketState=${ticketState} />` : null}
          <span class="ticket-summary">${pluralize(selectedJobNames.length, 'job')} → ${pluralize(promotionCount, 'promotion')}</span>
          <button class="icon-btn" type="button" aria-label="Remove ticket" disabled=${!canRemove}
                  title=${canRemove ? null : 'You can remove it once it has finished.'} onClick=${onRemoveClicked}>✕</button>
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
