// Jobs as edited in the Settings form, kept apart from app-config.js's applied jobsConfig until Save.
export let draftJobs = {};

export function setDraftJobs(jobsConfig) {
    draftJobs = structuredClone(jobsConfig);
}

export function deleteDraftJob(jobName) {
    delete draftJobs[jobName];
}

// The job stays, possibly with no promotions left (it then just builds).
export function deleteDraftPromotion(jobName, promotionName) {
    draftJobs[jobName].promotions = draftJobs[jobName].promotions.filter((name) => name !== promotionName);
}
