import { html } from 'htm/preact';
import { useEffect } from 'preact/hooks';
import { confirmStore } from '../stores/confirm.js';

export function ConfirmDialog() {
  const request = confirmStore.request.value;

  // Drop focus from the button that opened the dialog, so Enter/Space can't re-trigger it behind the overlay.
  useEffect(() => {
    if (request) document.activeElement?.blur();
  }, [request]);

  if (!request) return null;
  const { title, message, confirmLabel, isDestructive } = request;

  return html`
    <div class="modal-overlay">
      <div class="modal-box">
        <h4>${title}</h4>
        ${message ? html`<p>${message}</p>` : null}
        <div class="modal-actions">
          <button class="modal-btn-cancel" onClick=${() => confirmStore.answer(false)}>Cancel</button>
          <button class=${isDestructive ? 'modal-btn-confirm' : 'modal-btn-confirm primary'}
                  onClick=${() => confirmStore.answer(true)}>${confirmLabel}</button>
        </div>
      </div>
    </div>
  `;
}
