import { html } from 'htm/preact';

const MESSAGE_TYPES = ['error', 'warning', 'success', 'info'];

const BANNER_ICON_PATHS = {
  exclamation: 'M12 5.25v8.5M12 18.75v.01',
};

function BannerIcon({ type }) {
  if (!(type in BANNER_ICON_PATHS)) {
    throw new Error(`BannerIcon: unknown type "${type}" (expected ${Object.keys(BANNER_ICON_PATHS).join(' or ')})`);
  }

  return html`
    <div class="message-banner-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d=${BANNER_ICON_PATHS[type]} /></svg>
    </div>
  `;
}

export function MessageBanner({
  isVisible = true, messageType, iconType = null, title = null, message, errors = [], children,
}) {
  if (!isVisible) return null;
  if (!MESSAGE_TYPES.includes(messageType)) {
    throw new Error(`MessageBanner: unknown messageType "${messageType}" (expected ${MESSAGE_TYPES.join(' or ')})`);
  }

  const isLarge = iconType !== null || title !== null;

  return html`
    <div class=${`message-banner ${messageType}${isLarge ? ' large' : ''}`}
         role=${messageType === 'error' ? 'alert' : 'status'}>
      ${iconType === null ? null : html`<${BannerIcon} type=${iconType} />`}
      ${title === null ? null : html`<div class="message-banner-title">${title}</div>`}
      ${message} ${children}
      ${errors.length
          ? html`<ul>${errors.map((error) => html`<li>${error}</li>`)}</ul>`
          : null}
    </div>
  `;
}
