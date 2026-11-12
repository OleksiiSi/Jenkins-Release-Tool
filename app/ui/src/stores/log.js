import { computed, createModel, signal } from '@preact/signals-core';

const LogModel = createModel(() => {
  const entries = signal([]);

  function append(newEntries) {
    // An empty poll must not replace the array: it would re-render the Log page every tick.
    if (newEntries.length === 0) return;
    entries.value = [...entries.value, ...newEntries];
  }

  function clear() {
    entries.value = [];
  }

  return {
    entries: computed(() => entries.value),
    append,
    clear,
  };
});

export const logStore = new LogModel();
