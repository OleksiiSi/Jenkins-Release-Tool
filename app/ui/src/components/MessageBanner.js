import { html } from 'htm/preact';

const MESSAGE_TYPES = ['error', 'success'];

export function MessageBanner({ message, errors = [], messageType, children }) {
  if (!message) return null;
  if (!MESSAGE_TYPES.includes(messageType)) {
    throw new Error(`MessageBanner: unknown messageType "${messageType}" (expected ${MESSAGE_TYPES.join(' or ')})`);
  }

  return html`
    <div class=${`message-banner ${messageType}`}>
      ${message} ${children}
      ${errors.length
          ? html`<ul>${errors.map((error) => html`<li>${error}</li>`)}</ul>`
          : null}
    </div>
  `;
}
