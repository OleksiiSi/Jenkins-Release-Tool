import { html } from 'htm/preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { settingsStore } from '../../stores/settings.js';
import { SETTINGS_LOCKED_MESSAGE, TOKEN_REQUIRED_MESSAGE } from './errorMessages.js';

const SAVED_TOKEN_MASK = '••••••••••••••••';

// onError(message) shows the page's banner; onError(null) hides it.
export function TokenField({ onError }) {
  const isSaved = settingsStore.isTokenSaved.value;
  const tokenDraft = settingsStore.tokenDraft.value;
  const isShowingSavedToken = isSaved && tokenDraft === null;
  const tokenInput = useRef(null);

  // A disabled input can't take focus, so focus only after "Change" has re-enabled it.
  useLayoutEffect(() => {
    if (isSaved && !isShowingSavedToken) tokenInput.current.focus();
  }, [isShowingSavedToken]);

  async function onSaveTokenClicked() {
    onError(null);
    if (!settingsStore.tokenDraft.value) {
      onError(TOKEN_REQUIRED_MESSAGE);
      return;
    }

    if (await settingsStore.saveToken() === 'locked') onError(SETTINGS_LOCKED_MESSAGE);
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
          : html`<button class="list-add-btn" onClick=${onSaveTokenClicked}>Save token</button>`}
      </div>
      <div class="token-hint">The token is saved locally in Windows Credential Manager — you won't need to enter it again.</div>
    </div>
  `;
}
