import { html } from 'htm/preact';
import { useSignal } from '@preact/signals';
import { useLayoutEffect } from 'preact/hooks';
import { MessageBanner } from '../../commonComponents/MessageBanner.js';
import { Page } from '../../commonComponents/Page.js';
import { confirmStore } from '../../stores/confirm.js';
import { runStore } from '../../stores/run.js';
import { settingsStore } from '../../stores/settings.js';
import { ticketsStore } from '../../stores/tickets.js';
import { pluralize } from '../../utils.js';
import { JobsTable } from './components/JobsTable.js';
import { TokenField } from './components/TokenField.js';
import { FIX_BEFORE_SAVING_MESSAGE, SETTINGS_LOCKED_MESSAGE } from './errorMessages.js';

function FormInput({ id, label, value, isInvalid, onInput, type = 'text', min, placeholder, isNarrow = false }) {
  const input = html`
    <input class=${isInvalid ? 'settings-input error' : 'settings-input'} id=${id} type=${type} min=${min}
           placeholder=${placeholder} value=${value} onInput=${onInput} />
  `;

  return html`
    <div class="settings-field">
      <label for=${id}>${label}</label>
      ${isNarrow ? html`<div class="settings-row settings-row-narrow">${input}</div>` : input}
    </div>
  `;
}

export function SettingsPage() {
  // Outcome of the last Save, Reset or Save token: { messageType, message, errors? }, null = none
  const resultBanner = useSignal(null);
  const invalidFields = useSignal([]);
  const draftSettings = settingsStore.draftSettings.value;
  const isLocked = runStore.isRunInProgress.value;
  const hasUnsavedChanges = settingsStore.hasUnsavedChanges.value;

  // "Settings saved successfully!" is out of date as soon as something changes.
  useLayoutEffect(() => {
    if (hasUnsavedChanges && resultBanner.value?.messageType === 'success') resultBanner.value = null;
  }, [hasUnsavedChanges]);

  async function onSaveClicked() {
    resultBanner.value = null;
    const errors = settingsStore.validateDraftSettings();
    invalidFields.value = errors.map((error) => error.field);

    if (errors.length > 0) {
      resultBanner.value = {
        messageType: 'error',
        message: FIX_BEFORE_SAVING_MESSAGE,
        errors: errors.map((error) => error.message),
      };

      return;
    }

    const ticketCount = ticketsStore.ticketCount.value;
    if (ticketCount > 0) {
      const confirmed = await confirmStore.ask({
        title: 'Save settings?',
        message: `Saving will clear ${pluralize(ticketCount, 'ticket')} on screen. Save anyway?`,
        confirmLabel: 'Save',
        isDestructive: false,
      });
      if (!confirmed) return;
    }

    resultBanner.value = await settingsStore.saveSettings() === 'locked'
      ? { messageType: 'error', message: SETTINGS_LOCKED_MESSAGE }
      : { messageType: 'success', message: 'Settings saved successfully!' };
  }

  async function onResetClicked() {
    const confirmed = await confirmStore.ask({
      title: 'Reset settings?',
      message: 'This will restore the job list, the Jenkins URL, and other settings to their default values. '
        + 'Current changes will be lost, and any tickets on screen will be cleared.',
      confirmLabel: 'Reset',
    });
    if (!confirmed) return;

    const isResetRefused = await settingsStore.resetSettings() === 'locked';
    resultBanner.value = isResetRefused ? { messageType: 'error', message: SETTINGS_LOCKED_MESSAGE } : null;
    if (!isResetRefused) invalidFields.value = [];
  }

  const footer = html`
    <div class="settings-footer" inert=${isLocked}>
      <button class="btn-reset" onClick=${onResetClicked}>Reset to defaults</button>
      <button class="btn-save" disabled=${!hasUnsavedChanges} onClick=${onSaveClicked}>Save</button>
    </div>
  `;

  return html`
    <${Page} footer=${footer}>
      <${MessageBanner} messageType="warning" isVisible=${isLocked}
                        message="Locked while builds or promotions are running." />
      <${MessageBanner} messageType="warning" isVisible=${hasUnsavedChanges && !isLocked}
                        message="● You have unsaved changes. Press Save to apply them." />
      <${MessageBanner} isVisible=${resultBanner.value !== null} ...${resultBanner.value} />

      <div class="page-content settings-view-inner-scroll" inert=${isLocked}>
        <div class="settings-inner">

          <div class="settings-section">
            <h3>Jenkins</h3>
            <${FormInput} id="jenkinsBaseUrl" label="Base URL" value=${draftSettings.jenkins.base_url}
                          isInvalid=${invalidFields.value.includes('base_url')}
                          onInput=${(event) => settingsStore.updateDraftSettings((draftSettingsCopy) => {
                            draftSettingsCopy.jenkins.base_url = event.target.value;
                          })} />
            <${FormInput} id="jenkinsUsername" label="Username" value=${draftSettings.jenkins.username}
                          placeholder="Jenkins account username (paired with the API token below)"
                          isInvalid=${invalidFields.value.includes('username')}
                          onInput=${(event) => settingsStore.updateDraftSettings((draftSettingsCopy) => {
                            draftSettingsCopy.jenkins.username = event.target.value;
                          })} />
            <${TokenField} resultBanner=${resultBanner} />
          </div>

          <div class="settings-section">
            <h3>Job Run Behavior</h3>
            <p class="section-hint">Controls how each triggered build/promotion is watched: how often its status is polled, and how many times a failed attempt is retried before giving up.</p>
            <${FormInput} id="pollIntervalMinutes" label="Poll interval (min)" type="number" min="1" isNarrow
                          value=${draftSettings.job_run_config.poll_interval_minutes}
                          isInvalid=${invalidFields.value.includes('poll_interval_minutes')}
                          onInput=${(event) => settingsStore.updateDraftSettings((draftSettingsCopy) => {
                            draftSettingsCopy.job_run_config.poll_interval_minutes = event.target.value;
                          })} />
            <${FormInput} id="maxRetries" label="Max retries" type="number" min="0" isNarrow
                          value=${draftSettings.job_run_config.max_retries}
                          isInvalid=${invalidFields.value.includes('max_retries')}
                          onInput=${(event) => settingsStore.updateDraftSettings((draftSettingsCopy) => {
                            draftSettingsCopy.job_run_config.max_retries = event.target.value;
                          })} />
          </div>

          <${JobsTable} />

          <div class="settings-section">
            <h3>Notifications</h3>
            <${FormInput} id="teamsWebhookUrl" label="MS Teams webhook URL"
                          value=${draftSettings.notification_connectors.teams.webhook_url}
                          onInput=${(event) => settingsStore.updateDraftSettings((draftSettingsCopy) => {
                            draftSettingsCopy.notification_connectors.teams.webhook_url = event.target.value;
                          })} />
          </div>

        </div>
      </div>
    <//>
  `;
}
