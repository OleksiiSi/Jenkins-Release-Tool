import { html } from 'htm/preact';

export function ParamInput({ paramDefinition, paramValue, onChange, disabled = false }) {
  switch (paramDefinition.type) {
    case 'boolean':
      return html`<input type="checkbox" checked=${paramValue === 'true'} disabled=${disabled}
                         onChange=${(event) => onChange(event.target.checked ? 'true' : 'false')} />`;

    case 'dropdown':
      return html`
        <select class="settings-input" value=${paramValue} disabled=${disabled}
                onChange=${(event) => onChange(event.target.value)}>
          <option value="">— select —</option>
          ${paramDefinition.dropdown_options.map((option) => html`<option value=${option}>${option}</option>`)}
        </select>
      `;

    case 'string':
      return html`<input type="text" class="param-text-input" value=${paramValue} disabled=${disabled}
                         onInput=${(event) => onChange(event.target.value)} />`;

    default:
      throw new Error(`ParamInput: unknown parameter definition type "${paramDefinition.type}"`);
  }
}
