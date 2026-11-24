import { computed, createModel, signal } from '@preact/signals-core';
import { api } from '../api.js';
import { settingsStore } from './settings.js';

// Exported as the class, not an instance: AddJobsWindow creates one per open, so closing the window drops its state.
export const AddJobsModel = createModel(() => {
  const allJobs = signal(null); // { [job]: JenkinsJobDefinition }, null until loaded
  const listError = signal(null);
  const searchInputText = signal('');
  const expandedJobs = signal([]);
  const selectedJobsAndPromotions = signal({}); // { [job]: string[] }

  // The window disables Refresh while this is true: two calls in flight could answer out of order.
  const isLoading = computed(() => allJobs.value === null && listError.value === null);

  const matchingJobNames = computed(() => {
    const needle = searchInputText.value.trim().toLowerCase();
    return Object.keys(allJobs.value ?? {}).filter((jobName) => jobName.toLowerCase().includes(needle));
  });

  function getJobsToAdd() {
    const jobsToAdd = {};
    for (const [jobName, selectedPromotions] of Object.entries(selectedJobsAndPromotions.value)) {
      const jobDefinition = allJobs.value[jobName];
      jobsToAdd[jobName] = {
        ...jobDefinition,
        promotions: jobDefinition.promotions.filter((promotion) => selectedPromotions.includes(promotion)),
      };
    }
    return jobsToAdd;
  }

  // { [job]: what its checkbox and badges show }
  const jobStates = computed(() => {
    const jobsConfig = settingsStore.draftSettings.value.jobs_config;
    const states = {};

    for (const [jobName, { promotions }] of Object.entries(allJobs.value ?? {})) {
      const promotionsInDraftSettings = jobsConfig[jobName]?.promotions ?? [];
      const selectablePromotions = promotions.filter((promotion) => !promotionsInDraftSettings.includes(promotion));
      const isJobSelected = jobName in selectedJobsAndPromotions.value;
      const selectedPromotionsCount = selectedJobsAndPromotions.value[jobName]?.length ?? 0;

      states[jobName] = {
        selectablePromotions,
        isFullyInDraftSettings: jobName in jobsConfig && selectablePromotions.length === 0,
        isFullySelected: isJobSelected && selectedPromotionsCount === selectablePromotions.length,
        isPartlySelected: isJobSelected && selectedPromotionsCount < selectablePromotions.length,
      };
    }

    return states;
  });

  // Python only turns RequestException into {error}; any other throw must not leave the window stuck loading.
  async function loadJobs() {
    try {
      const result = await api().list_jenkins_job_definitions();
      if (result.error) listError.value = result.error;
      else allJobs.value = result.jobs;
    } catch (error) {
      listError.value = String(error);
    }
  }

  function refresh() {
    allJobs.value = null;
    listError.value = null;
    expandedJobs.value = [];
    selectedJobsAndPromotions.value = {};
    return loadJobs();
  }

  function setSearchInputText(text) {
    searchInputText.value = text;
  }

  function toggleExpanded(jobName) {
    expandedJobs.value = expandedJobs.value.includes(jobName)
      ? expandedJobs.value.filter((name) => name !== jobName)
      : [...expandedJobs.value, jobName];
  }

  // Selects every selectable promotion, or clears them if all are selected. A job without promotions is selected as [].
  function toggleJob(jobName) {
    const { selectablePromotions, isFullySelected } = jobStates.value[jobName];
    const selectionAfterToggle = { ...selectedJobsAndPromotions.value };

    if (isFullySelected) delete selectionAfterToggle[jobName];
    else selectionAfterToggle[jobName] = selectablePromotions;

    selectedJobsAndPromotions.value = selectionAfterToggle;
  }

  // Deselecting the last promotion removes the job's key, so "key present" means "job selected".
  function togglePromotion(jobName, promotionName) {
    const selectedPromotions = selectedJobsAndPromotions.value[jobName] ?? [];
    const promotionsAfterToggle = selectedPromotions.includes(promotionName)
      ? selectedPromotions.filter((promotion) => promotion !== promotionName)
      : [...selectedPromotions, promotionName];

    const selectionAfterToggle = { ...selectedJobsAndPromotions.value };

    if (promotionsAfterToggle.length === 0) delete selectionAfterToggle[jobName];
    else selectionAfterToggle[jobName] = promotionsAfterToggle;

    selectedJobsAndPromotions.value = selectionAfterToggle;
  }

  return {
    allJobs: computed(() => allJobs.value),
    listError: computed(() => listError.value),
    searchInputText: computed(() => searchInputText.value),
    expandedJobs: computed(() => expandedJobs.value),
    selectedJobsAndPromotions: computed(() => selectedJobsAndPromotions.value),
    isLoading,
    matchingJobNames,
    jobStates,
    loadJobs,
    refresh,
    setSearchInputText,
    toggleExpanded,
    toggleJob,
    togglePromotion,
    getJobsToAdd,
  };
});
