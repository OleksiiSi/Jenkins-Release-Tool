import { computed, createModel, signal } from '@preact/signals-core';
import { api } from '../api.js';

const ConnectionModel = createModel(() => {
  // null until the first check
  const jenkinsConnectionStatus = signal(null);
  const teamsConnectionStatus = signal(null);

  async function refresh() {
    const status = await api().get_connection_status();
    jenkinsConnectionStatus.value = status.jenkins;
    teamsConnectionStatus.value = status.teams;
  }

  return {
    jenkinsConnectionStatus: computed(() => jenkinsConnectionStatus.value),
    teamsConnectionStatus: computed(() => teamsConnectionStatus.value),
    refresh,
  };
});

export const connectionStore = new ConnectionModel();
