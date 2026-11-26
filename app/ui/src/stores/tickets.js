import { computed, createModel, signal } from '@preact/signals-core';

const TicketModel = createModel((cardUid) => {
  const ticketId = signal('');
  const runUid = signal(null);
  const isSending = signal(false);
  const isCardExpanded = signal(true);
  const isJobSectionExpanded = signal(true);
  const isPromotionSectionExpanded = signal(true);
  const isStatusSectionExpanded = signal(true);
  // { [jobName]: { parameters: { [name]: { value, isSharingSource, definition } },
  // unsupportedParameterNames: string[], selectedPromotions: string[] } }
  const selectedJobsBaseline = signal({});

  // Map<parameterName, { sharingJobNames, sourceJobName }>
  const sharedParameters = computed(() => new Map(
      [...findShareableParameters(selectedJobsBaseline.value)].map(([parameterName, sharingJobNames]) => {
        const sourceJobName = sharingJobNames.find(
            (jobName) => selectedJobsBaseline.value[jobName].parameters[parameterName].isSharingSource
        ) ?? null;

        return [parameterName, { sharingJobNames, sourceJobName }];
      })
  ));

  const selectedJobsWithSharedValues = computed(() => applySharing(selectedJobsBaseline.value, sharedParameters.value));

  // The parameters that two or more of the ticket's jobs define, all of them the same way (same type and dropdown
  // options): Map<parameterName, sharingJobNames>.
  function findShareableParameters(ticketJobs) {
    const definitionsByParameter = new Map(); // parameterName -> { distinctDefinitions: Set of type + options, jobNames }

    for (const [jobName, job] of Object.entries(ticketJobs)) {
      for (const [name, { definition: { type, dropdown_options } }] of Object.entries(job.parameters)) {
        if (!definitionsByParameter.has(name)) definitionsByParameter.set(name, { distinctDefinitions: new Set(), jobNames: [] });
        definitionsByParameter.get(name).distinctDefinitions.add(JSON.stringify([type, dropdown_options]));
        definitionsByParameter.get(name).jobNames.push(jobName);
      }
    }

    return new Map(
        [...definitionsByParameter]
            .filter(([, { distinctDefinitions, jobNames }]) => jobNames.length >= 2 && distinctDefinitions.size === 1)
            .map(([name, { jobNames }]) => [name, jobNames])
    );
  }

  // The value of a source replaces the values of the other jobs that share its parameter. ticketJobs keeps their own
  // values, so they come back when the sharing ends.
  function applySharing(ticketJobs, sharedParametersOfJobs) {
    return Object.fromEntries(
        Object.entries(ticketJobs).map(([jobName, job]) => {
          const parameters = Object.fromEntries(
              Object.entries(job.parameters).map(([parameterName, parameter]) => {
                const sourceJobName = sharedParametersOfJobs.get(parameterName)?.sourceJobName ?? null;
                const value = sourceJobName === null
                    ? parameter.value
                    : ticketJobs[sourceJobName].parameters[parameterName].value;

                return [parameterName, { ...parameter, value }];
              })
          );

          return [jobName, { ...job, parameters }];
        })
    );
  }

  function setTicketId(value) {
    ticketId.value = value;
  }

  // A ticket goes draft → sending → submitted, or back to draft when the run is refused.
  function markSending() {
    isSending.value = true;
  }

  function markDraft() {
    isSending.value = false;
  }

  function markSubmitted(submittedRunUid, submittedTicketId) {
    isSending.value = false;
    runUid.value = submittedRunUid;
    ticketId.value = submittedTicketId;
    isJobSectionExpanded.value = false;
    isPromotionSectionExpanded.value = false;
  }

  function switchCardExpansion() {
    isCardExpanded.value = !isCardExpanded.value;
  }

  function switchJobSectionExpansion() {
    isJobSectionExpanded.value = !isJobSectionExpanded.value;
  }

  function switchPromotionSectionExpansion() {
    isPromotionSectionExpanded.value = !isPromotionSectionExpanded.value;
  }

  function switchStatusSectionExpansion() {
    isStatusSectionExpanded.value = !isStatusSectionExpanded.value;
  }

  function toggleJobSelection(jobName, jobDef) {
    if (jobName in selectedJobsBaseline.value) {
      selectedJobsBaseline.value = Object.fromEntries(
          Object.entries(selectedJobsBaseline.value).filter(([name]) => name !== jobName)
      );
    }
    else {
      const parameters = Object.fromEntries(
          jobDef.parameters.map((parameter) => [
            parameter.name,
            { value: parameter.default, isSharingSource: false, definition: parameter },
          ])
      );

      selectedJobsBaseline.value = {
        ...selectedJobsBaseline.value,
        [jobName]: {
          parameters,
          unsupportedParameterNames: jobDef.unsupported_parameters,
          selectedPromotions: [],
        },
      };
    }
  }

  function setJobParameter(jobName, parameterName, parameterValue) {
    const job = selectedJobsBaseline.value[jobName];
    selectedJobsBaseline.value = {
      ...selectedJobsBaseline.value,
      [jobName]: {
        ...job,
        parameters: { ...job.parameters, [parameterName]: { ...job.parameters[parameterName], value: parameterValue } }
      },
    };
  }

  // jobName = null releases the parameter: every job gets its own value back and is editable again.
  function setSharedSource(parameterName, jobName) {
    selectedJobsBaseline.value = Object.fromEntries(
        Object.entries(selectedJobsBaseline.value).map(([name, job]) => {
          if (parameterName in job.parameters) {
            const parameter = { ...job.parameters[parameterName], isSharingSource: name === jobName };
            return [name, { ...job, parameters: { ...job.parameters, [parameterName]: parameter } }];
          }
          else {
            return [name, job];
          }
        })
    );
  }

  function togglePromotionSelection(jobName, promotionName) {
    const job = selectedJobsBaseline.value[jobName];
    const selectedPromotions = job.selectedPromotions.includes(promotionName)
      ? job.selectedPromotions.filter((promotion) => promotion !== promotionName)
      : [...job.selectedPromotions, promotionName];
    selectedJobsBaseline.value = { ...selectedJobsBaseline.value, [jobName]: { ...job, selectedPromotions } };
  }

  function setPromotionSelectionForJobs(jobNames, promotionName, isSelected) {
    for (const jobName of jobNames) {
      const isSelectedNow = selectedJobsBaseline.value[jobName].selectedPromotions.includes(promotionName);
      if (isSelectedNow !== isSelected) togglePromotionSelection(jobName, promotionName);
    }
  }

  return {
    // Internal only, unlike ticketId: never shown or sent to Python. It is the Preact key of this ticket's card in the UI.
    get cardUid() { return cardUid; },
    ticketId: computed(() => ticketId.value),
    runUid: computed(() => runUid.value),
    isSubmitted: computed(() => runUid.value !== null),
    isReadOnly: computed(() => isSending.value || runUid.value !== null),
    isCardExpanded: computed(() => isCardExpanded.value),
    isJobSectionExpanded: computed(() => isJobSectionExpanded.value),
    isPromotionSectionExpanded: computed(() => isPromotionSectionExpanded.value),
    isStatusSectionExpanded: computed(() => isStatusSectionExpanded.value),
    selectedJobsWithSharedValues,
    sharedParameters,
    setTicketId,
    markSending,
    markDraft,
    markSubmitted,
    switchCardExpansion,
    switchJobSectionExpansion,
    switchPromotionSectionExpansion,
    switchStatusSectionExpansion,
    toggleJobSelection,
    setJobParameter,
    setSharedSource,
    togglePromotionSelection,
    setPromotionSelectionForJobs,
  };
});

const TicketListModel = createModel(() => {
  const ticketList = signal([]);
  // Never reused (not even after remove or clear), so a card keeps its identity when a neighbour is removed.
  let nextCardUid = 1;

  const draftList = computed(() => ticketList.value.filter((ticket) => !ticket.isReadOnly.value));

  function addTicket() {
    ticketList.value = [...ticketList.value, new TicketModel(nextCardUid++)];
  }

  function removeTicket(ticket) {
    ticketList.value = ticketList.value.filter((existing) => existing !== ticket);
  }

  function removeAllTickets() {
    ticketList.value = [];
  }

  // A blank ID is sent as the placeholder its card shows, so the card, the Log and Teams name it the same.
  function buildTicketRequests() {
    return draftList.value.map((ticket) => ({
      ticket_id: ticket.ticketId.value.trim() || `Ticket ${ticketList.value.indexOf(ticket) + 1}`,
      jobs: Object.entries(ticket.selectedJobsWithSharedValues.value).map(([jobName, job]) => ({
        job_name: jobName,
        parameters: Object.fromEntries(Object.entries(job.parameters).map(([name, parameter]) => [name, parameter.value])),
        unsupported_parameters: [...job.unsupportedParameterNames],
        promotions: [...job.selectedPromotions],
      })),
    }));
  }

  return {
    ticketList: computed(() => ticketList.value),
    ticketCount: computed(() => ticketList.value.length),
    draftList,
    draftCount: computed(() => draftList.value.length),
    addTicket,
    removeTicket,
    removeAllTickets,
    buildTicketRequests,
  };
});

export const ticketsStore = new TicketListModel();
