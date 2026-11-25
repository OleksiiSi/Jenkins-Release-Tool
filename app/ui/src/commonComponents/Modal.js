import { html } from 'htm/preact';

export function Modal({ className, children }) {
  return html`
    <div class="modal-overlay">
      <div class=${className ? `modal-box ${className}` : 'modal-box'}>${children}</div>
    </div>
  `;
}
