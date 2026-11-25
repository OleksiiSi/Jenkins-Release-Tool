import { html } from 'htm/preact';

export function TicketSection({ title, isExpanded, onSwitchExpansion, children }) {
  function onSummaryClicked(event) {
    event.preventDefault(); // the store opens and closes the section, not the browser
    onSwitchExpansion();
  }

  return html`
    <details class="ticket-section" open=${isExpanded}>
      <summary onClick=${onSummaryClicked}>
        <span class="chevron" aria-hidden="true">▶</span>
        <h3>${title}</h3>
      </summary>
      ${children}
    </details>
  `;
}
