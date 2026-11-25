import { html } from 'htm/preact';
import { screenStore } from '../stores/screen.js';

function BackButton() {
  return html`<button class="back-btn" onClick=${() => screenStore.switchToPage('run')}>← Back</button>`;
}

export function Page({ header = html`<${BackButton} />`, footer = null, children }) {
  return html`
    <div class="page">
      <div class="page-header">${header}</div>
      ${children}
      ${footer === null ? null : html`<div class="page-footer">${footer}</div>`}
    </div>
  `;
}
