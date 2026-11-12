import { computed, createModel, signal } from '@preact/signals-core';

const ConfirmModel = createModel(() => {
  const request = signal(null);
  let resolvePending = null;

  function answer(confirmed) {
    request.value = null;
    if (resolvePending) resolvePending(confirmed);
    resolvePending = null;
  }

  function ask({ title, message = '', confirmLabel, isDestructive = true }) {
    // A second ask() while one is open answers the old one "no", so its caller never hangs.
    if (resolvePending) answer(false);
    request.value = { title, message, confirmLabel, isDestructive };

    return new Promise((resolve) => {
      resolvePending = resolve;
    });
  }

  return {
    request: computed(() => request.value),
    ask,
    answer,
  };
});

export const confirmStore = new ConfirmModel();
