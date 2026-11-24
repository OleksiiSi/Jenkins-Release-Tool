import { computed, createModel, signal } from '@preact/signals-core';
import { api } from '../api.js';
import { settingsStore } from './settings.js';

// Exported as the class, not an instance: AddJobsWindow creates one per open, so closing the window drops its state.
export const AddJobsModel = createModel(() => {
  const allJobNames = signal(null); // null while the list loads
  const listError = signal(null);
  const searchInputText = signal('');
  const expandedJobs = signal([]);
  const jobDetails = signal({}); // { [job]: 'loading' | JenkinsJobDefinition | JenkinsError }
  const selectedJobsAndPromotions = signal({}); // { [job]: string[] }

  // The window disables Refresh while this is true: two calls in flight could answer out of order.
  const isLoading = computed(
    () => (allJobNames.value === null && listError.value === null) || Object.values(jobDetails.value).includes('loading')
  );

  const visibleJobNames = computed(() => {
    const needle = searchInputText.value.trim().toLowerCase();
    return (allJobNames.value ?? []).filter((jobName) => jobName.toLowerCase().includes(needle));
  });

  function getJobsToAdd() {
    const jobs = {};
    for (const [jobName, ticked] of Object.entries(selectedJobsAndPromotions.value)) {
      const { parameters, promotions } = jobDetails.value[jobName];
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
  async function loadJobList() {
    try {
      const result = await api().list_jenkins_jobs();
      if (result.error) listError.value = result.error;
      else allJobNames.value = result.jobs;
    } catch (error) {
      listError.value = String(error);
    }
  }

  function refresh() {
    allJobNames.value = null;
    listError.value = null;
    expandedJobs.value = [];
    jobDetails.value = {};
    selectedJobsAndPromotions.value = {};
    return loadJobList();
  }

  function setSearchInputText(text) {
    searchInputText.value = text;
  }

  async function loadJobDetails(jobName) {
    jobDetails.value = { ...jobDetails.value, [jobName]: 'loading' };
    let result;
    try {
      result = await api().get_jenkins_job(jobName);
    } catch (error) {
      result = { error: String(error) };
    }
    jobDetails.value = { ...jobDetails.value, [jobName]: result };
  }

  // The first expand fetches; later ones reuse the answer (or the fetch still in flight).
  function toggleExpanded(jobName) {
    if (expandedJobs.value.includes(jobName)) {
      expandedJobs.value = expandedJobs.value.filter((name) => name !== jobName);
      return;
    }
    expandedJobs.value = [...expandedJobs.value, jobName];
    if (!(jobName in jobDetails.value)) loadJobDetails(jobName);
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
    allJobNames: computed(() => allJobNames.value),
    listError: computed(() => listError.value),
    searchInputText: computed(() => searchInputText.value),
    expandedJobs: computed(() => expandedJobs.value),
    jobDetails: computed(() => jobDetails.value),
    selectedJobsAndPromotions: computed(() => selectedJobsAndPromotions.value),
    isLoading,
    visibleJobNames,
    summary,
    loadJobList,
    refresh,
    setSearchInputText,
    toggleExpanded,
    togglePromotion,
    getJobsToAdd,
  };
});
