import { html } from 'htm/preact';
import { Grid } from '@/commonComponents/Grid.js';
import { Spinner } from '@/commonComponents/Spinner.js';
import { runStore } from '@/stores/run.js';
import { settingsStore } from '@/stores/settings.js';
import { TicketSection } from './TicketSection.js';

function StatusCell({ styleType, sign = null, children }) {
  return html`
    <td class=${`status-cell ${styleType}`}>
      ${sign === null ? null : html`<span class="sign">${sign}</span>`}${children}
    </td>
  `;
}

function Attempt({ attempt, maxAttempts }) {
  return html`<span class="attempt">attempt ${attempt} of ${maxAttempts}</span>`;
}

function BuildCell({ jobStatus, jobUrl, maxAttempts }) {
  const { status, buildNumber, attempt } = jobStatus;
  // target="_blank": pywebview opens it in the default browser, a plain link would replace the app's page.
  const buildLink = buildNumber === null
    ? null
    : html`<a href=${`${jobUrl}/${buildNumber}/`} target="_blank">#${buildNumber}</a>`;
  const buildLinkPrefix = buildLink === null ? null : html`${buildLink} · `;

  const cellByStatus = {
    sent: { styleType: 'dim', text: 'sent' },
    pending: { styleType: 'dim', text: 'waiting' },
    building: { styleType: 'active', sign: html`<${Spinner} />`, text: html`${buildLinkPrefix}building` },
    retrying: {
      styleType: 'retry',
      sign: html`<${Spinner} />`,
      text: html`${buildLinkPrefix}<${Attempt} attempt=${attempt} maxAttempts=${maxAttempts} />`,
    },
    success: { styleType: 'ok', sign: '✓', text: buildLink },
    failed: { styleType: 'fail', sign: '✗', text: buildLink ?? 'failed' },
  };
  const { styleType, sign = null, text = null } = cellByStatus[status];

  return html`<${StatusCell} styleType=${styleType} sign=${sign}>${text}<//>`;
}

function PromotionCell({ isSelected, buildStatus, promotionStatus, maxAttempts }) {
  if (!isSelected) return html`<${StatusCell} styleType="dim">—<//>`;

  const { status, attempt } = promotionStatus;
  const cellByStatus = {
    sent: { styleType: 'dim', text: 'sent' },
    pending: { styleType: 'dim', text: buildStatus === 'failed' ? 'skipped' : 'waiting' },
    promoting: { styleType: 'active', sign: html`<${Spinner} />`, text: 'promoting' },
    retrying: {
      styleType: 'retry',
      sign: html`<${Spinner} />`,
      text: html`promoting · <${Attempt} attempt=${attempt} maxAttempts=${maxAttempts} />`,
    },
    success: { styleType: 'ok', sign: '✓' },
    failed: { styleType: 'fail', sign: '✗' },
  };
  const { styleType, sign = null, text = null } = cellByStatus[status];

  return html`<${StatusCell} styleType=${styleType} sign=${sign}>${text}<//>`;
}

function JobStatusRow({ jobName, jobUrl, jobStatus, selectedPromotions, columnPromotions, maxAttempts }) {
  return html`
    <tr>
      <th scope="row">${jobName}</th>
      <${BuildCell} jobStatus=${jobStatus} jobUrl=${jobUrl} maxAttempts=${maxAttempts} />
      ${columnPromotions.map((promotion) => html`
        <${PromotionCell} key=${promotion} isSelected=${selectedPromotions.includes(promotion)} buildStatus=${jobStatus.status}
                          promotionStatus=${jobStatus.promotions[promotion]} maxAttempts=${maxAttempts} />
      `)}
    </tr>
  `;
}

export function StatusSection({ ticket, jobsConfig }) {
  const selectedJobs = ticket.selectedJobsWithSharedValues.value;
  // In the order of the settings, like the sections above, and not in the order of selection.
  const selectedJobNames = Object.keys(jobsConfig).filter((jobName) => jobName in selectedJobs);

  const isPromotionSelected = (jobName, promotion) => selectedJobs[jobName].selectedPromotions.includes(promotion);

  // The Promotions grid's columns, without the ones no job of this ticket runs.
  const columnPromotions = [...new Set(selectedJobNames.flatMap((jobName) => jobsConfig[jobName].promotions))]
      .filter((promotion) => selectedJobNames.some((jobName) => isPromotionSelected(jobName, promotion)));
  const { maxAttempts, tickets } = runStore.runStatus.value;
  // Every job and selected promotion has a status: 'sent' from the run store until Python reports it.
  const ticketStatus = tickets[ticket.runUid.value];
  // The saved URL, the one the run uses; without a trailing slash, as JenkinsClient has it.
  const jenkinsBaseUrl = settingsStore.savedSettings.value.jenkins.base_url.replace(/\/+$/, '');

  const header = html`
    <tr>
      <th scope="col">Job</th>
      <th scope="col">Build</th>
      ${columnPromotions.map((promotion) => html`<th key=${promotion} scope="col">${promotion}</th>`)}
    </tr>
  `;

  return html`
    <${TicketSection} title="3 · Status" isExpanded=${ticket.isStatusSectionExpanded.value}
                      onSwitchExpansion=${ticket.switchStatusSectionExpansion}>
      <${Grid} header=${header}>
        ${selectedJobNames.map((jobName) => html`
          <${JobStatusRow} key=${jobName} jobName=${jobName} jobUrl=${`${jenkinsBaseUrl}/job/${encodeURIComponent(jobName)}`}
                           jobStatus=${ticketStatus.jobs[jobName]}
                           selectedPromotions=${selectedJobs[jobName].selectedPromotions}
                           columnPromotions=${columnPromotions} maxAttempts=${maxAttempts} />
        `)}
      <//>
    <//>
  `;
}
