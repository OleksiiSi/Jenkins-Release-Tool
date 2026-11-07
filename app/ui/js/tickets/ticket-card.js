import { jobsConfig } from '../app-config.js';
import { setTicketPendingRemoval } from '../session-state.js';
import { showModal, showTab } from '../tabs-modals.js';
import {
    ticketCardTemplate, checkboxRowTemplate, jobCheckboxRowTemplate, jobSectionTemplate, noJobsHintTemplate
} from '../templates.js';
import { pluralize } from '../utils.js';
import { renderParamInputList } from './param-input.js';

export function renderTicketCard(renderedTicketState) {
    const newCard = ticketCardTemplate.content.firstElementChild.cloneNode(true);

    const head = newCard.querySelector('.ticket-card-head');
    const idInput = newCard.querySelector('.ticket-id-input');
    const summary = newCard.querySelector('.ticket-summary');
    const removeBtn = newCard.querySelector('.icon-btn');
    const jobsList = newCard.querySelector('.jobs-checkbox-list');

    head.onclick = () => newCard.classList.toggle('expanded');

    idInput.value = renderedTicketState.ticketId;
    idInput.onclick = (event) => event.stopPropagation();
    idInput.oninput = () => { renderedTicketState.ticketId = idInput.value; };

    removeBtn.onclick = (event) => {
        event.stopPropagation();

        setTicketPendingRemoval({ ticketState: renderedTicketState, card: newCard });
        showModal('removeTicketModal');
    };

    function updateSummary() {
        const jobNames = [...renderedTicketState.selectedJobs];
        const promotionsCount = jobNames.reduce(
            (total, jobName) => total + renderedTicketState.selectedPromotionsByJob[jobName].size, 0
        );

        summary.textContent = `${pluralize(jobNames.length, 'job')} → ${pluralize(promotionsCount, 'promotion')}`;
    }

    fillJobsCheckboxList(jobsList, renderedTicketState, updateSummary);

    updateSummary();

    return newCard;
}

function fillCheckboxList(checkboxList, checkboxLabels, selectedValuesSet, onChange) {
    for (const checkboxLabel of checkboxLabels) {
        const newCheckboxRow = checkboxRowTemplate.content.firstElementChild.cloneNode(true);
        const newCheckboxInput = newCheckboxRow.querySelector('input[type="checkbox"]');
        const newCheckboxLabel = newCheckboxRow.querySelector('span');

        newCheckboxLabel.textContent = checkboxLabel;
        newCheckboxInput.onchange = () => {
            if (newCheckboxInput.checked) selectedValuesSet.add(checkboxLabel); else selectedValuesSet.delete(checkboxLabel);
            onChange();
        };

        checkboxList.appendChild(newCheckboxRow);
    }
}

function buildNoJobsHint() {
    const hint = noJobsHintTemplate.content.firstElementChild.cloneNode(true);

    hint.querySelector('.open-settings-link').onclick = (event) => { event.preventDefault(); showTab('settings'); };

    return hint;
}

function fillJobsCheckboxList(jobsListContainer, ticketState, onChange) {
    const jobNames = Object.keys(jobsConfig);

    if (!jobNames.length) {
        jobsListContainer.appendChild(buildNoJobsHint());
        return;
    }

    for (const jobName of jobNames) {
        const row = jobCheckboxRowTemplate.content.firstElementChild.cloneNode(true);
        const checkbox = row.querySelector('input[type="checkbox"]');
        const label = row.querySelector('.job-checkbox-label');
        const paramsBlock = row.querySelector('.job-params-block');

        label.textContent = jobName;
        paramsBlock.style.display = 'none';

        checkbox.onchange = () => {
            if (checkbox.checked) {
                ticketState.selectedJobs.add(jobName);
                ticketState.paramValuesByJob[jobName] = {};
                ticketState.selectedPromotionsByJob[jobName] = new Set();

                renderJobBlock(paramsBlock, jobName, ticketState, onChange);
                paramsBlock.style.display = '';
            } else {
                ticketState.selectedJobs.delete(jobName);
                delete ticketState.paramValuesByJob[jobName];
                delete ticketState.selectedPromotionsByJob[jobName];

                paramsBlock.innerHTML = '';
                paramsBlock.style.display = 'none';
            }

            onChange();
        };

        jobsListContainer.appendChild(row);
    }
}

function renderJobBlock(paramsBlock, jobName, ticketState, onChange) {
    paramsBlock.innerHTML = '';

    const jobDef = jobsConfig[jobName];

    if (jobDef.parameters.length) {
        const section = buildJobSection('Parameters');
        renderParamInputList(
            section.querySelector('.job-section-body'), jobDef.parameters, ticketState.paramValuesByJob[jobName], onChange
        );
        paramsBlock.appendChild(section);
    }

    if (jobDef.promotions.length) {
        const section = buildJobSection('Promotions');
        const body = section.querySelector('.job-section-body');
        body.classList.add('checkbox-list');
        fillCheckboxList(body, jobDef.promotions, ticketState.selectedPromotionsByJob[jobName], onChange);
        paramsBlock.appendChild(section);
    }
}

function buildJobSection(labelText) {
    const section = jobSectionTemplate.content.firstElementChild.cloneNode(true);
    section.querySelector('label').textContent = labelText;

    return section;
}
