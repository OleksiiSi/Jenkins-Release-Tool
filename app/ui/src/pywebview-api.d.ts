// Types of the data that crosses the JS-to-Python bridge that pywebview injects at runtime.
// Mirrors api.py's `Api` class method-for-method. Editor tooling only: nothing loads or enforces it.
// The bridge itself is accessed only through src/api.js.

interface Settings {
    jenkins: { base_url: string; username: string };
    notification_connectors: { teams: { webhook_url: string } };
    job_run_config: { poll_interval_minutes: number; max_retries: number };
    jobs_config: Record<string, JenkinsJobDefinition>;
}

interface JobRequest {
    job_name: string;
    parameters: Record<string, string>;
    unsupported_parameters: string[];
    promotions: string[];
}

interface TicketRequest {
    ticket_id: string;
    jobs: JobRequest[];
}

interface RunAllResult {
    errors: string[];
    token_missing: boolean;
    run_uids: string[]; // one per ticket sent, in order; empty when validation failed
}

// These mirror the core.models types of the same names.
interface RunStatus {
    max_attempts: number;
    tickets: Record<string, TicketRunStatus>;
}

interface TicketRunStatus {
    is_finished: boolean;
    jobs: Record<string, JobRunStatus>;
}

interface JobRunStatus {
    status: "pending" | "building" | "retrying" | "success" | "failed";
    build_number: number | null;
    attempt: number;
    promotions: Record<string, PromotionRunStatus>;
}

interface PromotionRunStatus {
    status: "pending" | "promoting" | "retrying" | "success" | "failed";
    attempt: number;
}

interface LogEntryJson {
    timestamp: string;
    level: "info" | "ok" | "fail" | "warn";
    message: string;
}

interface TokenStatus {
    saved: boolean;
}

interface ConnectionStatus {
    jenkins: boolean;
    teams: boolean;
}

// Mirrors core.models.ParameterDefinition.
interface ImportedParameterDef {
    name: string;
    type: "string" | "boolean" | "dropdown";
    default: string;
    dropdown_options: string[];
}

// Mirrors core.models.JobDefinition.
interface JenkinsJobDefinition {
    parameters: ImportedParameterDef[];
    unsupported_parameters: string[];
    promotions: string[];
}

// Mirrors core.models.SettingsStatus; "locked" means a run is in progress.
interface SettingsResult {
    status: "ok" | "locked";
}

interface PywebviewApi {
    run_all(ticketRequests: TicketRequest[]): Promise<RunAllResult>;
    get_new_logs(): Promise<LogEntryJson[]>;
    is_runner_finished(): Promise<boolean>;
    get_run_status(): Promise<RunStatus>;
    // null: it failed, and the reason is in the log
    list_jenkins_job_definitions(): Promise<{ jobs: Record<string, JenkinsJobDefinition> | null }>;
    get_settings(): Promise<Settings>;
    save_settings(data: Settings): Promise<SettingsResult>;
    reset_settings(): Promise<SettingsResult>;
    // is_token_accepted is missing when locked
    save_token(token: string): Promise<SettingsResult & TokenStatus & { is_token_accepted?: boolean }>;
    get_token_status(): Promise<TokenStatus>;
    get_connection_status(): Promise<ConnectionStatus>;
    exit_app(): Promise<void>;
}
