import { computed, createModel, signal } from '@preact/signals-core';
import { api } from '../api.js';
import { connectionStore } from './connection.js';
import { ticketsStore } from './tickets.js';

const SettingsModel = createModel(() => {
  const savedSettings = signal(null);
  const draftSettings = signal(null);
  const isTokenSaved = signal(false);
  // null = no token change in progress (a saved token shows as a mask); a string = the user is typing a token
  const tokenDraft = signal(null);

  // Python imports with the saved URL/username, so jobs can't be added from a draft that points elsewhere.
  const hasUnsavedJenkinsChange = computed(() => {
    const { base_url, username } = savedSettings.value.jenkins;
    const draftJenkins = draftSettings.value.jenkins;
    return draftJenkins.base_url.trim() !== base_url || draftJenkins.username.trim() !== username;
  });

  // For comparing settings: spaces around a value and a number typed as text are not changes.
  function settingsToString(settings) {
    return JSON.stringify(settings, (_key, value) => (typeof value === 'object' ? value : String(value).trim()));
  }

  const hasUnsavedChanges = computed(() => settingsToString(draftSettings.value) !== settingsToString(savedSettings.value));

  const REQUIRED_FIELDS = [
    {
      field: 'base_url',
      message: 'Jenkins base URL cannot be empty',
      read: (settingsToCheck) => settingsToCheck.jenkins.base_url,
    },
    {
      field: 'username',
      message: 'Jenkins username cannot be empty',
      read: (settingsToCheck) => settingsToCheck.jenkins.username,
    },
    {
      field: 'poll_interval_minutes',
      message: 'Poll interval (min) cannot be empty',
      read: (settingsToCheck) => settingsToCheck.job_run_config.poll_interval_minutes,
    },
    {
      field: 'max_retries',
      message: 'Max retries cannot be empty',
      read: (settingsToCheck) => settingsToCheck.job_run_config.max_retries,
    },
  ];

  async function load() {
    savedSettings.value = await api().get_settings();
    draftSettings.value = structuredClone(savedSettings.value);
    isTokenSaved.value = (await api().get_token_status()).saved;
  }

  // Python stays the source of truth: re-read it, recheck the connections and drop tickets built on the old jobs.
  async function reloadAfterChange() {
    await load();
    connectionStore.refresh().catch(console.error);
    ticketsStore.removeAllTickets();
  }

  function updateDraftSettings(updaterCallback) {
    const draftSettingsCopy = structuredClone(draftSettings.value);
    updaterCallback(draftSettingsCopy);
    draftSettings.value = draftSettingsCopy;
  }

  function deleteDraftJob(jobName) {
    updateDraftSettings((settingsToChange) => {
      delete settingsToChange.jobs_config[jobName];
    });
  }

  // The job stays, possibly with no promotions left (it then just builds).
  function deleteDraftPromotion(jobName, promotionName) {
    updateDraftSettings((settingsToChange) => {
      settingsToChange.jobs_config[jobName].promotions = settingsToChange.jobs_config[jobName].promotions.filter(
        (promotion) => promotion !== promotionName
      );
    });
  }

  // A new job is taken whole; an existing job keeps its stored parameters and gets the union of promotions.
  function addJobsToDraft(jobsToAdd) {
    updateDraftSettings((settingsToChange) => {
      for (const [jobName, job] of Object.entries(jobsToAdd)) {
        const existingJob = settingsToChange.jobs_config[jobName];
        if (existingJob) existingJob.promotions = [...new Set([...existingJob.promotions, ...job.promotions])];
        else settingsToChange.jobs_config[jobName] = structuredClone(job);
      }
    });
  }

  function validateDraftSettings() {
    return REQUIRED_FIELDS
      .filter(({ read }) => String(read(draftSettings.value)).trim() === '')
      .map(({ field, message }) => ({ field, message }));
  }

  async function saveSettings() {
    const draft = draftSettings.value;
    const result = await api().save_settings({
      jenkins: {
          base_url: draft.jenkins.base_url.trim(),
          username: draft.jenkins.username.trim()
      },
      notification_connectors: {
          teams: {
            webhook_url: draft.notification_connectors.teams.webhook_url.trim()
          }
      },
      job_run_config: {
        poll_interval_minutes: Number(draft.job_run_config.poll_interval_minutes) || 0,
        max_retries: Number(draft.job_run_config.max_retries) || 0,
      },
      jobs_config: structuredClone(draft.jobs_config),
    });
    if (result.status === 'ok') await reloadAfterChange();
    return result.status;
  }

  async function resetSettings() {
    const result = await api().reset_settings();
    if (result.status === 'ok') await reloadAfterChange();
    return result.status;
  }

  function setTokenDraft(value) {
    tokenDraft.value = value;
  }

  // 'locked' (nothing saved), 'checkedWithOldUrl', 'accepted' or 'refused' (by Jenkins)
  async function saveToken() {
    const result = await api().save_token(tokenDraft.value.trim());
    if (result.status === 'locked') return 'locked';

    // Python built a new Runner for the new token, which knows nothing of the tickets on screen.
    ticketsStore.removeAllTickets();
    isTokenSaved.value = result.saved;
    tokenDraft.value = null;
    connectionStore.refresh().catch(console.error);

    if (hasUnsavedJenkinsChange.value) return 'checkedWithOldUrl';
    return result.is_token_accepted ? 'accepted' : 'refused';
  }

  return {
    savedSettings: computed(() => savedSettings.value),
    draftSettings: computed(() => draftSettings.value),
    isTokenSaved: computed(() => isTokenSaved.value),
    tokenDraft: computed(() => tokenDraft.value),
    hasUnsavedJenkinsChange,
    hasUnsavedChanges,
    load,
    updateDraftSettings,
    addJobsToDraft,
    deleteDraftJob,
    deleteDraftPromotion,
    validateDraftSettings,
    saveSettings,
    resetSettings,
    setTokenDraft,
    saveToken,
  };
});

export const settingsStore = new SettingsModel();
