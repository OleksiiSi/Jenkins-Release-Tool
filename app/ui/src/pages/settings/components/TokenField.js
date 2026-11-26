import { html } from 'htm/preact';
import { useSignal } from '@preact/signals';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { confirmStore } from '../../../stores/confirm.js';
import { screenStore } from '../../../stores/screen.js';
import { settingsStore } from '../../../stores/settings.js';
import { ticketsStore } from '../../../stores/tickets.js';
import { pluralize } from '../../../utils.js';
import { SETTINGS_LOCKED_MESSAGE, TOKEN_REQUIRED_MESSAGE } from '../errorMessages.js';

const SAVED_TOKEN_MASK = '••••••••••••••••';

// The names after "empty" are the results of settingsStore.saveToken().
const TOKEN_BANNER_MAP = {
  empty: { messageType: 'error', message: TOKEN_REQUIRED_MESSAGE },
  locked: { messageType: 'error', message: SETTINGS_LOCKED_MESSAGE },
  accepted: { messageType: 'success', message: 'Token saved and accepted by Jenkins.' },
  refused: {
    messageType: 'warning',
    message: "Snap, something went wrong. The token is saved, but it couldn't be verified with Jenkins. "
      + 'Please check the Log for details.',
    children: html`<a href="#" onClick=${onOpenLogClicked}>Open the Log →</a>`,
  },
  // The check uses the saved URL and username, so its result says nothing about unsaved ones.
  checkedWithOldUrl: {
    messageType: 'warning',
    message: "Token saved, but checked with the old URL or username, because the new one isn't saved yet.",
  },
};

function onOpenLogClicked(event) {
  event.preventDefault();
  screenStore.switchToPage('log');
}

// resultBanner is the page's signal, so the outcome of a token save shows in the page's banner.
export function TokenField({ resultBanner }) {
  const isSaving = useSignal(false);
  const isSaved = settingsStore.isTokenSaved.value;
  const tokenDraft = settingsStore.tokenDraft.value;
  const isShowingSavedToken = isSaved && tokenDraft === null;
  const isChangingToken = isSaved && tokenDraft !== null; // Change was clicked
  const tokenInput = useRef(null);

  // A disabled input can't take focus, so focus only after "Change" has re-enabled it.
  useLayoutEffect(() => {
    if (isChangingToken) tokenInput.current.focus();
  }, [isChangingToken]);

  async function onSaveTokenClicked() {
    resultBanner.value = null;
    if (!settingsStore.tokenDraft.value?.trim()) {
      resultBanner.value = TOKEN_BANNER_MAP.empty;
      return;
    }

    const ticketCount = ticketsStore.ticketCount.value;
    if (ticketCount > 0) {
      const confirmed = await confirmStore.ask({
        title: 'Save token?',
        message: `Saving the token will clear ${pluralize(ticketCount, 'ticket')} on screen. Save anyway?`,
        confirmLabel: 'Save',
        isDestructive: false,
      });
      if (!confirmed) return;
    }

    isSaving.value = true;
    try {
      resultBanner.value = TOKEN_BANNER_MAP[await settingsStore.saveToken()];
    } finally {
      isSaving.value = false;
    }
  }

  function onCancelClicked() {
    settingsStore.setTokenDraft(null);
    if (resultBanner.value === TOKEN_BANNER_MAP.empty) resultBanner.value = null;
  }

  return html`
    <div class="settings-field">
      <label class="token-label" for="tokenInput">
        <span>Jenkins API token</span>
        <span class=${isSaved ? 'token-status saved' : 'token-status'}>${isSaved ? '● saved in keyring' : '● not saved'}</span>
      </label>
      <div class="settings-row">
        <input class="settings-input" id="tokenInput" type="password" autocomplete="off" ref=${tokenInput}
               placeholder="Paste new Jenkins API token"
               disabled=${isShowingSavedToken}
               value=${isShowingSavedToken ? SAVED_TOKEN_MASK : (tokenDraft ?? '')}
               onInput=${(event) => settingsStore.setTokenDraft(event.target.value)} />
        ${isShowingSavedToken
          ? html`<button class="list-add-btn" onClick=${() => settingsStore.setTokenDraft('')}>Change</button>`
          : html`
            <button class="list-add-btn" disabled=${isSaving.value} onClick=${onSaveTokenClicked}>
              ${isSaving.value ? 'Saving…' : 'Save token'}
            </button>
          `}
        ${isChangingToken
          ? html`<button class="list-add-btn" disabled=${isSaving.value} onClick=${onCancelClicked}>Cancel</button>`
          : null}
      </div>
      <div class="token-hint">The token is saved locally in Windows Credential Manager — you won't need to enter it again.</div>
    </div>
  `;
}
