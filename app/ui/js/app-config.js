export let jobsConfig = {};
export let appliedJenkins = { base_url: '', username: '' };

export function setAppConfig(settings) {
    jobsConfig = settings.jobs_config;
    appliedJenkins = { base_url: settings.jenkins.base_url, username: settings.jenkins.username };
}
