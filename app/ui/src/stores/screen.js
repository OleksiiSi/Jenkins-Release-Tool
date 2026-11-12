import { computed, createModel, signal } from '@preact/signals-core';

const ScreenModel = createModel(() => {
  const currentPage = signal('run');

  function switchToPage(name) {
    currentPage.value = name;
  }

  return {
    // Stores keep the writable signal private and expose a read-only computed view, so only their methods write.
    currentPage: computed(() => currentPage.value),
    switchToPage,
  };
});

export const screenStore = new ScreenModel();
