import { html } from 'htm/preact';
import { useSignal } from '@preact/signals';
import { MessageBanner } from '../../components/MessageBanner.js';
import { TabView } from '../../components/TabView.js';
import { confirmStore } from '../../stores/confirm.js';
import { runStore } from '../../stores/run.js';
import { settingsStore } from '../../stores/settings.js';
import { ticketsStore } from '../../stores/tickets.js';
import { pluralize } from '../../utils.js';
import { JobsTable } from './JobsTable.js';
import { FIX_BEFORE_SAVING_MESSAGE, SETTINGS_LOCKED_MESSAGE } from './errorMessages.js';
import { TokenField } from './TokenField.js';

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
  const bannerMessage = useSignal(null);
  const bannerErrors = useSignal([]);
  const bannerMessageType = useSignal(null);
  const invalidFields = useSignal([]);
  const draftSettings = settingsStore.draftSettings.value;
  const isLocked = runStore.isRunInProgress.value;

  function showBanner(message, messageType = null, errors = []) {
    bannerMessage.value = message;
    bannerErrors.value = errors;
    bannerMessageType.value = messageType;
  }

  async function onSaveClicked() {
    showBanner(null);
    const errors = settingsStore.validateDraftSettings();
    invalidFields.value = errors.map((error) => error.field);
    if (errors.length > 0) {
      showBanner(FIX_BEFORE_SAVING_MESSAGE, 'error', errors.map((error) => error.message));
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

    if (await settingsStore.saveSettings() === 'locked') showBanner(SETTINGS_LOCKED_MESSAGE, 'error');
    else showBanner('Settings saved successfully!', 'success');
  }

  async function onResetClicked() {
    showBanner(null);
    const confirmed = await confirmStore.ask({
      title: 'Reset settings?',
      message: 'This will restore the job list, the Jenkins URL, and other settings to their default values. '
        + 'Current changes will be lost, and any tickets on screen will be cleared.',
      confirmLabel: 'Reset',
    });
    if (!confirmed) return;

    if (await settingsStore.resetSettings() === 'locked') showBanner(SETTINGS_LOCKED_MESSAGE, 'error');
  }

  return html`
    <${TabView}>
      ${isLocked ? html`<div class="lock-banner">Locked while builds or promotions are running.</div>` : null}
      <${MessageBanner} message=${bannerMessage.value} errors=${bannerErrors.value} messageType=${bannerMessageType.value} />

      <div class="settings-view-inner-scroll" inert=${isLocked}>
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
            <${TokenField} onError=${(message) => showBanner(message, 'error')} />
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

      <div class="settings-footer" inert=${isLocked}>
        <button class="btn-reset" onClick=${onResetClicked}>Reset to defaults</button>
        <button class="btn-save" onClick=${onSaveClicked}>Save</button>
      </div>
    <//>
  `;
}
