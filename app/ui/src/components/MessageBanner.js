import { html } from 'htm/preact';

const MESSAGE_TYPES = ['error', 'warning', 'success'];

export function MessageBanner({ isVisible = true, messageType, message, errors = [], children }) {
  if (!isVisible) return null;
  if (!MESSAGE_TYPES.includes(messageType)) {
    throw new Error(`MessageBanner: unknown messageType "${messageType}" (expected ${MESSAGE_TYPES.join(' or ')})`);
  }

  return html`
    <div class=${`message-banner ${messageType}`} role=${messageType === 'error' ? 'alert' : 'status'}>
      ${message} ${children}
      ${errors.length
          ? html`<ul>${errors.map((error) => html`<li>${error}</li>`)}</ul>`
          : null}
    </div>
  `;
}
