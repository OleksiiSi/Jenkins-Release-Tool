import { draftJobs } from './jobs-draft.js';

function collectRequiredField(input, emptyMessage) {
    const value = input.value.trim();
    input.classList.toggle('error', !value);

    return { value, error: value ? null : emptyMessage };
}

export function collectSettingsFromForm() {
    const baseUrl = collectRequiredField(
        document.getElementById('jenkinsBaseUrl'), 'Jenkins base URL cannot be empty'
    );

    const username = collectRequiredField(
        document.getElementById('jenkinsUsername'), 'Jenkins username cannot be empty'
    );

    const pollIntervalMinutes = collectRequiredField(
        document.getElementById('pollIntervalMinutes'), 'Poll interval (min) cannot be empty'
    );

    const maxRetries = collectRequiredField(
        document.getElementById('maxRetries'), 'Max retries cannot be empty'
    );

    const settings = {
        jenkins: { base_url: baseUrl.value, username: username.value },
        notification_connectors: { teams: { webhook_url: document.getElementById('teamsWebhookUrl').value.trim() } },
        job_run_config: {
            poll_interval_minutes: Number(pollIntervalMinutes.value) || 0,
            max_retries: Number(maxRetries.value) || 0,
        },
        jobs_config: structuredClone(draftJobs),
    };

    const errors = [baseUrl, username, pollIntervalMinutes, maxRetries]
        .map((field) => field.error)
        .filter(Boolean);

    return { settings, errors };
}
