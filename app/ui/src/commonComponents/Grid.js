import { html } from 'htm/preact';

export function Grid({ header, children }) {
  return html`
    <div class="grid-frame">
      <table class="grid">
        <thead>${header}</thead>
        <tbody>${children}</tbody>
      </table>
    </div>
  `;
}
