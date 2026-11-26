import { computed, createModel, signal } from '@preact/signals-core';
import { api } from '../api.js';
import { ticketsStore } from './tickets.js';

const RunModel = createModel(() => {
  const isRunInProgress = signal(false);

  async function syncWithRunner() {
    isRunInProgress.value = !(await api().is_runner_finished());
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
    syncWithRunner,
    runAll,
  };
});

export const runStore = new RunModel();
