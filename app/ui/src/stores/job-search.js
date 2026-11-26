import { computed, createModel, signal } from '@preact/signals-core';
import { settingsStore } from './settings.js';

// Exported as the class, not an instance: every ticket card's JobSearch creates its own, so each card has its own search.
export const JobSearchModel = createModel(() => {
  const searchInputText = signal('');
  const isListOpen = signal(false);

  const matchingJobNames = computed(() => {
    const needle = searchInputText.value.trim().toLowerCase();
    return Object.keys(settingsStore.savedSettings.value.jobs_config).filter((jobName) => jobName.toLowerCase().includes(needle));
  });

  function setSearchInputText(text) {
    searchInputText.value = text;
    openList();
  }

  function openList() {
    isListOpen.value = true;
  }

  function closeList() {
    isListOpen.value = false;
  }

  return {
    searchInputText: computed(() => searchInputText.value),
    isListOpen: computed(() => isListOpen.value),
    matchingJobNames,
    setSearchInputText,
    openList,
    closeList,
  };
});
