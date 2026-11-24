import { computed, createModel, signal } from '@preact/signals-core';

const TicketModel = createModel((cardUid) => {
  const ticketId = signal('');
  const isCardExpanded = signal(true);
  // { [jobName]: { parameters: { [name]: value }, unsupportedParameters: string[], promotions: string[] } };
  // key order = the order jobs were checked
  const selectedJobs = signal({});

  function setTicketId(value) {
    ticketId.value = value;
  }

  function switchCardExpansion() {
    isCardExpanded.value = !isCardExpanded.value;
  }

  function toggleJobSelection(jobName, jobDef) {
    if (jobName in selectedJobs.value) {
      selectedJobs.value = Object.fromEntries(
          Object.entries(selectedJobs.value).filter(([name]) => name !== jobName)
      );
    }
    else {
      const parameters = Object.fromEntries(
          jobDef.parameters.map((parameter) => [parameter.name, parameter.default])
      );
      selectedJobs.value = {
        ...selectedJobs.value,
        [jobName]: { parameters, unsupportedParameters: jobDef.unsupported_parameters, promotions: [] },
      };
    }
  }

  function setJobParameter(jobName, parameterName, parameterValue) {
    const job = selectedJobs.value[jobName];
    selectedJobs.value = {
      ...selectedJobs.value,
      [jobName]: {
        ...job,
        parameters: { ...job.parameters, [parameterName]: parameterValue }
      },
    };
  }

  function togglePromotionSelection(jobName, promotionName) {
    const job = selectedJobs.value[jobName];
    const promotions = job.promotions.includes(promotionName)
      ? job.promotions.filter((promotion) => promotion !== promotionName)
      : [...job.promotions, promotionName];
    selectedJobs.value = { ...selectedJobs.value, [jobName]: { ...job, promotions } };
  }

  return {
    // Internal only, unlike ticketId: never shown or sent to Python. It is the Preact key of this ticket's card in the UI.
    get cardUid() { return cardUid; },
    ticketId: computed(() => ticketId.value),
    isCardExpanded: computed(() => isCardExpanded.value),
    selectedJobs: computed(() => selectedJobs.value),
    setTicketId,
    switchCardExpansion,
    toggleJobSelection,
    setJobParameter,
    togglePromotionSelection,
  };
});

const TicketListModel = createModel(() => {
  const ticketList = signal([]);
  // Never reused (not even after remove or clear), so a card keeps its identity when a neighbour is removed.
  let nextCardUid = 1;

  function addTicket() {
    ticketList.value = [...ticketList.value, new TicketModel(nextCardUid++)];
  }

  function removeTicket(ticket) {
    ticketList.value = ticketList.value.filter((existing) => existing !== ticket);
  }

  function removeAllTickets() {
    ticketList.value = [];
  }

  function buildTicketRequests() {
    return ticketList.value.map((ticket) => ({
      ticket_id: ticket.ticketId.value,
      jobs: Object.entries(ticket.selectedJobs.value).map(([jobName, job]) => ({
        job_name: jobName,
        parameters: { ...job.parameters },
        unsupported_parameters: [...job.unsupportedParameters],
        promotions: [...job.promotions],
      })),
    }));
  }

  return {
    ticketList: computed(() => ticketList.value),
    ticketCount: computed(() => ticketList.value.length),
    addTicket,
    removeTicket,
    removeAllTickets,
    buildTicketRequests,
  };
});

export const ticketsStore = new TicketListModel();
