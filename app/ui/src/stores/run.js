import { computed, createModel, signal } from '@preact/signals-core';
import { api } from '../api.js';
import { ticketsStore } from './tickets.js';

const RunModel = createModel(() => {
  const isRunInProgress = signal(false);

  async function syncWithRunner() {
    isRunInProgress.value = !(await api().is_runner_finished());
  }

  async function runAll() {
    const result = await api().run_all(ticketsStore.buildTicketRequests());
    if (!result.token_missing && result.errors.length === 0) {
      ticketsStore.removeAllTickets();
      isRunInProgress.value = true;
    }
    return result;
  }

  return {
    isRunInProgress: computed(() => isRunInProgress.value),
    syncWithRunner,
    runAll,
  };
});

export const runStore = new RunModel();
