// Jobs as edited in the Settings form, kept apart from app-config.js's applied jobsConfig until Save.
export let draftJobs = {};

export function setDraftJobs(jobsConfig) {
    draftJobs = structuredClone(jobsConfig);
}
