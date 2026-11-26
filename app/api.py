import os

import webview

from core import secrets, settings_manager
from core.validation import validate
from core.clients.jenkins import JenkinsClient
from core.clients.ms_teams import MSTeamsClient
from core.log_buffer import LogBuffer
from core.models import JobRequest, LogLevel, RunStatus, SettingsStatus, TicketEnvRequest
from core.models.run_context import RunContext
from core.runner import Runner


class Api:
    def __init__(self):
        self._window: webview.Window | None = None

        # Created once so log lines survive _apply_settings().
        self._log_buffer = LogBuffer()

        self._apply_settings()

    def _apply_settings(self) -> None:
        settings = settings_manager.load_settings()

        self._jenkins_client = JenkinsClient(
            settings["jenkins"]["base_url"], settings["jenkins"]["username"], secrets.get_token() or ""
        )
        self._teams_client = MSTeamsClient(settings["notification_connectors"]["teams"]["webhook_url"])

        context = RunContext(
            jenkins_client=self._jenkins_client,
            poll_interval_seconds=settings["job_run_config"]["poll_interval_minutes"] * 60,
            max_retries=settings["job_run_config"]["max_retries"],
            teams_webhook_url=settings["notification_connectors"]["teams"]["webhook_url"] or None,
            log_buffer=self._log_buffer,
        )
        self._runner = Runner(context)

    def run_all(self, ticket_requests: list[dict]) -> dict:
        ticket_requests = [
            TicketEnvRequest(
                ticket_id=ticket_request["ticket_id"],
                jobs=[JobRequest(**job) for job in ticket_request["jobs"]],
            )
            for ticket_request in ticket_requests
        ]
        for index, ticket in enumerate(ticket_requests, start=1):
            ticket.ticket_id = ticket.ticket_id.strip() or f"Ticket {index}"

        user_input_check = validate(
            ticket_requests,
            self._jenkins_client,
            self._teams_client,
            self._log_buffer,
        )

        if not user_input_check.passed:
            return {"errors": user_input_check.errors, "token_missing": user_input_check.token_missing, "run_keys": []}

        return {"errors": [], "token_missing": False, "run_keys": self._runner.start(ticket_requests)}

    def get_new_logs(self) -> list[dict]:
        return [
            {"timestamp": entry.timestamp, "level": entry.level.value, "message": entry.message}
            for entry in self._log_buffer.pull_new_logs()
        ]

    def is_runner_finished(self) -> bool:
        return not self._runner.is_in_progress

    def get_run_status(self) -> RunStatus:
        return self._runner.run_status

    def list_jenkins_job_definitions(self) -> dict:
        try:
            return {"jobs": self._jenkins_client.list_job_definitions()}
        except Exception as exc:
            self._log_buffer.append(
                f"[System][Settings][Add Jobs and Promotions] Loading jobs from Jenkins failed: {exc}", LogLevel.FAILURE
            )
            return {"jobs": None}

    def get_settings(self) -> dict:
        return settings_manager.load_settings()

    def save_settings(self, data: dict) -> dict:
        if self._runner.is_in_progress:
            return {"status": SettingsStatus.LOCKED}

        settings_manager.save_settings(data)
        self._apply_settings()

        return {"status": SettingsStatus.OK}

    def reset_settings(self) -> dict:
        if self._runner.is_in_progress:
            return {"status": SettingsStatus.LOCKED}

        settings_manager.reset_to_defaults()
        self._apply_settings()

        return {"status": SettingsStatus.OK}

    def save_token(self, token: str) -> dict:
        if self._runner.is_in_progress:
            return {"status": SettingsStatus.LOCKED, **self.get_token_status()}

        secrets.set_token(token)
        self._apply_settings()

        # Without the cache: it would call a token accepted that has been revoked since.
        is_token_accepted = self._jenkins_client.check_connection(use_cache=False)
        tags = "[System][Settings][Save Token]"
        checked_url = self._jenkins_client.base_url  # the saved one, which the form may not show any more

        if is_token_accepted:
            self._log_buffer.append(f"{tags} Token saved. Jenkins accepted it (checked {checked_url})", LogLevel.SUCCESS)
        else:
            self._log_buffer.append(
                f"{tags} Token saved, but the check with Jenkins failed (checked {checked_url}): "
                f"{self._jenkins_client.last_check_detail}",
                LogLevel.FAILURE,
            )

        return {"status": SettingsStatus.OK, "is_token_accepted": is_token_accepted, **self.get_token_status()}

    def get_token_status(self) -> dict:
        return {"saved": secrets.has_token()}

    def get_connection_status(self) -> dict:
        return {
            "jenkins": self._jenkins_client.check_connection(),
            "teams": self._teams_client.check_connection(),
        }

    def exit_app(self) -> None:
        if self._window is not None:
            self._window.is_exiting = True
            self._window.destroy()

        os._exit(0)
