import { computed, createModel, signal } from '@preact/signals-core';
import { api } from '@/api.js';
import { ticketsStore } from './tickets.js';

const RunModel = createModel(() => {
  const isRunInProgress = signal(false);
  const runStatus = signal({ max_attempts: 1, tickets: {} });

  // { [runUid]: 'running' | 'done' | 'failed' }; a ticket missing from it is still waiting for its first status.
  const ticketStates = computed(() => Object.fromEntries(
      Object.entries(runStatus.value.tickets).map(([runUid, ticketStatus]) => [runUid, ticketStateOf(ticketStatus)])
  ));

  function ticketStateOf({ is_finished, jobs }) {
    if (!is_finished) return 'running';

    const hasFailure = Object.values(jobs).some((job) => job.status === 'failed'
        || Object.values(job.promotions).some((promotion) => promotion.status === 'failed'));
    return hasFailure ? 'failed' : 'done';
  }

  function isAnySubmittedTicketRunning() {
    return ticketsStore.ticketList.value.some(
        (ticket) => ticket.isSubmitted.value && (ticketStates.value[ticket.runUid.value] ?? 'running') === 'running'
    );
  }

  async function syncWithRunner() {
    isRunInProgress.value = !(await api().is_runner_finished());
    if (isAnySubmittedTicketRunning()) runStatus.value = await api().get_run_status();
  }

  async function runAll() {
    // Taken before the call: a draft added while it runs stays a draft.
    const drafts = ticketsStore.draftList.value;
    const requests = ticketsStore.buildTicketRequests();
    drafts.forEach((ticket) => ticket.markSending());

    try {
      const result = await api().run_all(requests);
      if (!result.token_missing && result.errors.length === 0) {
        drafts.forEach((ticket, index) => ticket.markSubmitted(result.run_uids[index], requests[index].ticket_id));
        isRunInProgress.value = true;
      }
      return result;
    }
    finally {
      // Also when the call itself fails, so no card stays locked.
      drafts.filter((ticket) => !ticket.isSubmitted.value).forEach((ticket) => ticket.markDraft());
    }
  }

  return {
    isRunInProgress: computed(() => isRunInProgress.value),
    runStatus: computed(() => runStatus.value),
    ticketStates,
    syncWithRunner,
    runAll,
  };
});

export const runStore = new RunModel();
