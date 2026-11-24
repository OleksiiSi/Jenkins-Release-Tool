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
    const jobs = {};
    for (const [jobName, ticked] of Object.entries(selectedJobsAndPromotions.value)) {
      const { parameters, promotions } = allJobs.value[jobName];
      jobs[jobName] = { parameters, promotions: promotions.filter((promotion) => ticked.includes(promotion)) };
    }
    return jobs;
  }

  const summary = computed(() => {
    const jobsConfig = settingsStore.draftSettings.value.jobs_config;
    const jobs = getJobsToAdd();
    const addedJobNames = Object.keys(jobs);
    return {
      promotionsCount: addedJobNames.reduce((total, jobName) => total + jobs[jobName].promotions.length, 0),
      newJobsCount: addedJobNames.filter((jobName) => !(jobName in jobsConfig)).length,
      existingJobsCount: addedJobNames.filter((jobName) => jobName in jobsConfig).length,
    };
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

  // A job is in the map only while it has a ticked promotion, so "key present" means "job selected".
  function togglePromotion(jobName, promotionName) {
    const ticked = selectedJobsAndPromotions.value[jobName] ?? [];
    const nowTicked = ticked.includes(promotionName)
      ? ticked.filter((promotion) => promotion !== promotionName)
      : [...ticked, promotionName];

    const selectionAfterToggle = { ...selectedJobsAndPromotions.value, [jobName]: nowTicked };
    if (nowTicked.length === 0) delete selectionAfterToggle[jobName];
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
    summary,
    loadJobs,
    refresh,
    setSearchInputText,
    toggleExpanded,
    togglePromotion,
    getJobsToAdd,
  };
});
