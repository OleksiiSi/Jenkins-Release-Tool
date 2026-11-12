import { html } from 'htm/preact';
import { screenStore } from '../stores/screen.js';

export function TabView({ children }) {
  return html`
    <div class="tab-view">
      <div class="tab-back-bar">
        <button class="back-btn" onClick=${() => screenStore.switchToPage('run')}>← Back</button>
      </div>
      ${children}
    </div>
  `;
}
