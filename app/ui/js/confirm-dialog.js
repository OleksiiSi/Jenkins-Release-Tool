import { showModal, hideModal } from './tabs-modals.js';

// Opens the shared #confirmModal and resolves true on confirm, false on cancel; message is optional.
// The confirm button is red by default; isDestructive: false gives the blue primary style.
export function confirmDialog({ title, message = '', confirmLabel, isDestructive = true }) {
    const modal = document.getElementById('confirmModal');
    const confirmButton = modal.querySelector('.modal-btn-confirm');
    const cancelButton = modal.querySelector('.modal-btn-cancel');

    document.getElementById('confirmModalTitle').textContent = title;
    document.getElementById('confirmModalMessage').textContent = message;
    document.getElementById('confirmModalMessage').hidden = !message;
    confirmButton.textContent = confirmLabel;
    confirmButton.classList.toggle('primary', !isDestructive);

    showModal('confirmModal');

    return new Promise((resolve) => {
        const settle = (confirmed) => {
            hideModal('confirmModal');
            resolve(confirmed);
        };

        confirmButton.onclick = () => settle(true);
        cancelButton.onclick = () => settle(false);
    });
}
