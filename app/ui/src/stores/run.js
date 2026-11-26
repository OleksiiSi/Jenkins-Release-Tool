import { computed, createModel, signal } from '@preact/signals-core';
import { api } from '@/api.js';
import { ticketsStore } from './tickets.js';

const RunModel = createModel(() => {
  const isRunInProgress = signal(false);
  const runStatus = signal({ maxAttempts: 1, tickets: {} });

  // By run UID, for the submitted tickets on screen: 'sent' (the UI's own: Run all accepted it, Python hasn't
  // reported it yet), 'running', 'done' or 'failed'.
  const ticketStates = computed(() => Object.fromEntries(
      ticketsStore.ticketList.value
          .filter((ticket) => ticket.isSubmitted.value)
          .map((ticket) => [ticket.runUid.value, ticketStateOf(runStatus.value.tickets[ticket.runUid.value])])
  ));

  // Drafts, and submitted tickets whose run has finished. Not while a ticket is only being sent: Run all may still
  // start its run.
  const removableTickets = computed(() => new Set(ticketsStore.ticketList.value.filter((ticket) =>
      !ticket.isReadOnly.value || ['done', 'failed'].includes(ticketStates.value[ticket.runUid.value])
  )));

  function ticketStateOf({ isFinished, jobs }) {
    if (!isFinished) return Object.values(jobs).every((job) => job.status === 'sent') ? 'sent' : 'running';

    const hasFailure = Object.values(jobs).some((job) => job.status === 'failed'
        || Object.values(job.promotions).some((promotion) => promotion.status === 'failed'));
    return hasFailure ? 'failed' : 'done';
  }

  // What the UI knows of a ticket Run all has just accepted, before Python reports it: exactly what was sent.
  function sentTicketStatus(ticketRequest) {
    return {
      isFinished: false,
      jobs: Object.fromEntries(
        ticketRequest.jobs.map((job) => [job.job_name, {
          status: 'sent',
          buildNumber: null,
          attempt: 1,
          promotions: Object.fromEntries(
              job.promotions.map((promotion) => [promotion, { status: 'sent', attempt: 1 }])
          ),
        }])
      ),
    };
  }

  function addSentTicketStatuses(runUids, ticketRequests) {
    const sentTicketStatuses = Object.fromEntries(
        runUids.map((runUid, index) => [runUid, sentTicketStatus(ticketRequests[index])])
    );
    runStatus.value = { ...runStatus.value, tickets: { ...runStatus.value.tickets, ...sentTicketStatuses } };
  }

  function hasUnfinishedTicket() {
    return Object.values(ticketStates.value).some((state) => state === 'sent' || state === 'running');
  }

  function mapValues(object, mapperCallback) {
    return Object.fromEntries(Object.entries(object).map(([key, value]) => [key, mapperCallback(value)]));
  }

  // Python answers in snake_case; the UI keeps its data in camelCase. Field by field, not a generic key converter:
  // run UIDs, job and promotion names are keys here too, and a converter would rename them (QA_16 -> qa16).
  function runStatusFromPython(pythonRunStatus) {
    return {
      maxAttempts: pythonRunStatus.max_attempts,
      tickets: mapValues(pythonRunStatus.tickets, (ticketStatus) => ({
        isFinished: ticketStatus.is_finished,
        jobs: mapValues(ticketStatus.jobs, (jobStatus) => ({
          status: jobStatus.status,
          buildNumber: jobStatus.build_number,
          attempt: jobStatus.attempt,
          promotions: jobStatus.promotions, // { status, attempt }: one-word names, the same in both cases
        })),
      })),
    };
  }

  async function syncWithRunner() {
    isRunInProgress.value = !(await api().is_runner_finished());
    if (!hasUnfinishedTicket()) return;

    // Merged, not replaced: an answer can be older than the newest Run all, and lack its tickets.
    const { maxAttempts, tickets } = runStatusFromPython(await api().get_run_status());
    runStatus.value = { maxAttempts, tickets: { ...runStatus.value.tickets, ...tickets } };
  }

  async function runAll() {
    // Taken before the call: a draft added while it runs stays a draft.
    const drafts = ticketsStore.draftList.value;
    const ticketRequests = ticketsStore.buildTicketRequests();
    drafts.forEach((ticket) => ticket.markSending());

    try {
      const result = await api().run_all(ticketRequests);
      if (!result.token_missing && result.errors.length === 0) {
        // Statuses first, so a submitted ticket never shows without one.
        addSentTicketStatuses(result.run_uids, ticketRequests);
        drafts.forEach((ticket, index) => ticket.markSubmitted(result.run_uids[index], ticketRequests[index].ticket_id));
        isRunInProgress.value = true;
      }
      return result;
    }
    finally {
      // Also when the call itself fails, so no card stays locked.
      drafts.filter((ticket) => !ticket.isSubmitted.value).forEach((ticket) => ticket.markDraft());
    }
  }

  return {
    isRunInProgress: computed(() => isRunInProgress.value),
    runStatus: computed(() => runStatus.value),
    ticketStates,
    removableTickets,
    syncWithRunner,
    runAll,
  };
});

export const runStore = new RunModel();
