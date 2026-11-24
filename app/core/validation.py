from core import secrets
from core.clients.jenkins import JenkinsClient
from core.clients.ms_teams import MSTeamsClient
from core.log_buffer import LogBuffer
from core.models import LogLevel, TicketEnvRequest, ValidationResult


def validate(
    tickets: list[TicketEnvRequest],
    jenkins_client: JenkinsClient,
    teams_client: MSTeamsClient,
    log_buffer: LogBuffer,
) -> ValidationResult:
    validation_result = ValidationResult()

    for ticket in tickets:
        validation_result.errors.extend(_validate_jobs_and_environments_selected(ticket))

    validation_result.token_missing = not secrets.has_token()
    validation_result.errors.extend(_validate_connectivity(validation_result.token_missing, jenkins_client, teams_client, log_buffer))

    return validation_result


def _validate_jobs_and_environments_selected(ticket: TicketEnvRequest) -> list[str]:
    if not ticket.jobs:
        return [f"{ticket.ticket_id}: no jobs selected"]

    return []


def _validate_connectivity(
    token_missing: bool, jenkins_client: JenkinsClient, teams_client: MSTeamsClient, log_buffer: LogBuffer
) -> list[str]:
    errors = []

    if not token_missing:
        if jenkins_client.check_connection():
            _log_connectivity_pass(log_buffer, "Jenkins", jenkins_client)
        else:
            errors.append("Jenkins connection check failed")
            log_buffer.append(
                f"[System][Pre-Run Validation][Connection Check] Jenkins connection check failed: {jenkins_client.last_check_detail}",
                LogLevel.FAILURE,
            )

    if teams_client.webhook_url.strip():
        if teams_client.check_connection():
            _log_connectivity_pass(log_buffer, "Teams", teams_client)
        else:
            log_buffer.append(
                f"[System][Pre-Run Validation][Connection Check] Teams connection check failed: {teams_client.last_check_detail}",
                LogLevel.FAILURE,
            )

    return errors


def _log_connectivity_pass(log_buffer: LogBuffer, service_name: str, client: JenkinsClient | MSTeamsClient) -> None:
    if client.last_check_was_cached:
        log_buffer.append(
            f"[System][Pre-Run Validation][Connection Check] {service_name} connection check skipped (cached, last check OK)",
            LogLevel.INFO,
        )
    else:
        log_buffer.append(f"[System][Pre-Run Validation][Connection Check] {service_name} connection check passed", LogLevel.SUCCESS)
