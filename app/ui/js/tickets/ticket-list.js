import { tickets, removeTicket } from '../session-state.js';
import { confirmDialog } from '../confirm-dialog.js';
import { renderTicketCard } from './ticket-card.js';

export function createTicketState() {
    return {
        ticketId: '',
        selectedJobs: new Set(),
        paramValuesByJob: {},
        selectedPromotionsByJob: {},
    };
}

export function addTicket() {
    const ticketState = createTicketState();
    tickets.push(ticketState);

    document.getElementById('ticketsList').appendChild(renderTicketCard(ticketState, removeTicketCard));

    updateTicketCount();
    renumberTicketPlaceholders();
}

async function removeTicketCard(ticketState, card) {
    const confirmed = await confirmDialog({ title: 'Remove this ticket?', confirmLabel: 'Remove' });
    if (!confirmed) return;

    removeTicket(ticketState);
    card.remove();
    updateTicketCount();
    renumberTicketPlaceholders();
}

export function renumberTicketPlaceholders() {
    const cards = document.getElementById('ticketsList').children;

    [...cards].forEach((card, index) => {
        card.querySelector('.ticket-id-input').placeholder = `Ticket ${index + 1}`;
    });
}

export function updateTicketCount() {
    const count = tickets.length;
    document.getElementById('ticketCount').textContent = `${count}`;
    document.getElementById('ticketsHeader').textContent = `Tickets (${count})`;
}
