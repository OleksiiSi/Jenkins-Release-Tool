import { html } from 'htm/preact';
import { useSignal } from '@preact/signals';
import { MessageBanner } from '@/commonComponents/MessageBanner.js';
import { Page } from '@/commonComponents/Page.js';
import { runStore } from '@/stores/run.js';
import { screenStore } from '@/stores/screen.js';
import { settingsStore } from '@/stores/settings.js';
import { ticketsStore } from '@/stores/tickets.js';
import { pluralize } from '@/utils.js';
import { TicketCard } from './components/TicketCard.js';

export function RunPage() {
  const isTokenMissing = useSignal(false);
  const errors = useSignal([]);
  const tickets = ticketsStore.ticketList.value;
  const count = ticketsStore.ticketCount.value;
  const draftCount = ticketsStore.draftCount.value;
  const jobsConfig = settingsStore.savedSettings.value.jobs_config;

  async function onRunAllClicked() {
    const result = await runStore.runAll();
    isTokenMissing.value = result.token_missing;
    errors.value = result.errors;
  }

  function onOpenSettingsClicked(event) {
    event.preventDefault();
    screenStore.switchToPage('settings');
  }

  function onHelpLinkClicked(event) {
    event.preventDefault();
    screenStore.switchToPage('help');
  }

  const header = html`
    <div class="tickets-header">
      <h2>Tickets (${count})</h2>
      <button class="add-ticket-btn" onClick=${() => ticketsStore.addTicket()}>+ Add ticket</button>
    </div>
  `;

  const footer = html`
    <button class="run-btn" disabled=${draftCount === 0} onClick=${onRunAllClicked}>
      ▶ Run all (${pluralize(draftCount, 'new ticket')})
    </button>
    <span class="run-status">${runStore.isRunInProgress.value ? 'Running…' : 'Ready to run'}</span>
  `;

  return html`
    <${Page} header=${header} footer=${footer}>
      <${MessageBanner} messageType="error" isVisible=${isTokenMissing.value} message="Can't start — Jenkins API token is not set.">
        <a href="#" onClick=${onOpenSettingsClicked}>Open settings →</a>
      <//>
      <${MessageBanner} messageType="error" isVisible=${errors.value.length > 0}
                        message="Can't start — there are errors:" errors=${errors.value} />

      <div class="page-content tickets-list">
        <${MessageBanner} messageType="info" isVisible=${count === 0} iconType="exclamation" title="Nothing to run yet.">
          <div>Add a ticket to build and promote your jobs.</div>
          <button class="add-ticket-btn" onClick=${() => ticketsStore.addTicket()}>+ Add ticket</button>
          <div class="no-tickets-help">First time here? <a href="#" onClick=${onHelpLinkClicked}>Help</a> explains every step.</div>
        <//>
        ${tickets.map((ticket, index) => html`<${TicketCard} key=${ticket.cardUid} ticket=${ticket} index=${index} jobsConfig=${jobsConfig} />`)}
      </div>
    <//>
  `;
}
