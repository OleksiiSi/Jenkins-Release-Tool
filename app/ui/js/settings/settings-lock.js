export const SETTINGS_LOCKED_MESSAGE = 'Settings are locked while builds or promotions are running.';

// `inert` makes the whole settings form non-clickable and non-focusable; the Back button stays outside it.
export function setSettingsLocked(shouldBeLocked) {
    document.getElementById('settingsLockBanner').classList.toggle('show', shouldBeLocked);
    document.querySelector('.settings-view-inner-scroll').inert = shouldBeLocked;
    document.querySelector('.settings-footer').inert = shouldBeLocked;
}
