import threading
import time
import uuid
from concurrent.futures import Future, ThreadPoolExecutor, wait
from typing import Callable

from core import notifications
from core.config import MAX_WORKERS
from core.models import (
    BuildStatus,
    JobRequest,
    JobRunResult,
    JobRunStatus,
    LogLevel,
    PromotionResult,
    PromotionRunStatus,
    PromotionStatus,
    RunStatus,
    TicketEnvRequest,
    TicketRunResult,
    TicketRunStatus,
)
from core.models.run_context import RunContext


class Runner:
    def __init__(self, context: RunContext):
        self.context = context
        self._executor = ThreadPoolExecutor(max_workers=MAX_WORKERS)
        self._ticket_results: dict[str, TicketRunResult] = {}  # by run UID; ticket IDs can repeat
        # Guards the dict above and every result in it: workers write while the UI's threads read.
        self._lock = threading.Lock()

    @property
    def is_in_progress(self) -> bool:
        with self._lock:
            return not all(ticket_result.is_finished for ticket_result in self._ticket_results.values())

    def start(self, tickets: list[TicketEnvRequest]) -> list[str]:
        self.context.log_buffer.append(
            f"[System][Run Execution][Run All] Run started for tickets: {', '.join(ticket.ticket_id for ticket in tickets)}",
            LogLevel.INFO,
        )

        new_ticket_results = {uuid.uuid4().hex: self._create_ticket_result(ticket) for ticket in tickets}

        # Registered before anything runs, so the run counts as in progress and is readable from the start.
        with self._lock:
            self._ticket_results.update(new_ticket_results)

        for ticket, ticket_result in zip(tickets, new_ticket_results.values()):
            ticket_futures = [
                self._executor.submit(self._run_job, ticket, job, job_result)
                for job, job_result in zip(ticket.jobs, ticket_result.jobs)
            ]
            self._executor.submit(self._log_ticket_finished, ticket_result, ticket_futures)

        return list(new_ticket_results)

    @property
    def run_status(self) -> RunStatus:
        with self._lock:
            tickets = {
                run_uid: TicketRunStatus(
                    is_finished=ticket_result.is_finished,
                    jobs={job.job_name: self._job_status(job) for job in ticket_result.jobs},
                )
                for run_uid, ticket_result in self._ticket_results.items()
            }

        return RunStatus(max_attempts=self.context.max_retries + 1, tickets=tickets)

    @staticmethod
    def _job_status(job_result: JobRunResult) -> JobRunStatus:
        return JobRunStatus(
            status=job_result.status,
            build_number=job_result.build_number,
            attempt=job_result.retry_count + 1,
            promotions={
                promo.promotion_name: PromotionRunStatus(status=promo.status, attempt=promo.retry_count + 1)
                for promo in job_result.promotions
            },
        )

    @staticmethod
    def _create_ticket_result(ticket: TicketEnvRequest) -> TicketRunResult:
        return TicketRunResult(
            ticket_id=ticket.ticket_id,
            jobs=[
                JobRunResult(
                    ticket_id=ticket.ticket_id,
                    job_name=job.job_name,
                    promotions=[PromotionResult(promotion_name) for promotion_name in job.promotions],
                )
                for job in ticket.jobs
            ],
        )

    def _log_ticket_finished(self, ticket_result: TicketRunResult, futures: list[Future]) -> None:
        succeeded = 0
        failed = 0

        try:
            wait(futures)

            for future, job_result in zip(futures, ticket_result.jobs):
                exception = future.exception()

                if exception is not None:
                    failed += 1

                    with self._lock:
                        job_result.status = BuildStatus.FAILED

                    self.context.log_buffer.append(
                        f"[{ticket_result.ticket_id}][{job_result.job_name}][System] "
                        f"Unexpected error - job did not complete: {exception}",
                        LogLevel.FAILURE,
                    )

                    continue

                job_fully_succeeded = job_result.status == BuildStatus.SUCCESS and all(
                    promo.status == PromotionStatus.SUCCESS for promo in job_result.promotions
                )

                if job_fully_succeeded:
                    succeeded += 1
                else:
                    failed += 1

        finally:
            with self._lock:
                ticket_result.is_finished = True

        self.context.log_buffer.append(
            f"[{ticket_result.ticket_id}][System] Ticket finished: {succeeded} succeeded, {failed} failed "
            f"({len(futures)} jobs)",
            LogLevel.INFO,
        )

    def _notify(self, title: str, message: str, ticket_id: str, tag: str) -> None:
        teams_failure_detail = notifications.notify(title, message, self.context.teams_webhook_url)

        if teams_failure_detail:
            self.context.log_buffer.append(
                f"[{ticket_id}][{tag}][Notify] Teams notification failed: {teams_failure_detail}", LogLevel.FAILURE
            )

    def _run_job(self, ticket: TicketEnvRequest, job: JobRequest, job_result: JobRunResult) -> None:
        self._build_with_retries(ticket, job, job_result)

        if job_result.status != BuildStatus.SUCCESS:
            return

        if not job_result.promotions:
            self.context.log_buffer.append(
                f"[{ticket.ticket_id}][{job_result.tag}][Promote] No promotions selected - skipping promotion",
                LogLevel.INFO,
            )
            return

        promotion_futures = [
            self._executor.submit(self._run_promotion, job_result, promotion)
            for promotion in job_result.promotions
        ]

        wait(promotion_futures)

    def _run_promotion(self, job_result: JobRunResult, promo: PromotionResult) -> None:
        # Caught here, not after _run_job's wait(), so a crashed promotion shows as failed at once.
        try:
            self._promote_with_retries(job_result, promo)
        except Exception as exception:
            with self._lock:
                promo.status = PromotionStatus.FAILED

            self.context.log_buffer.append(
                f"[{job_result.ticket_id}][{job_result.tag}][Promote] Promotion to {promo.promotion_name} - "
                f"unexpected error: {exception}",
                LogLevel.FAILURE,
            )

    def _build_with_retries(self, ticket: TicketEnvRequest, job: JobRequest, job_result: JobRunResult) -> None:
        def on_build_number_resolved(build_number: int) -> None:
            with self._lock:
                job_result.build_number = build_number
            self.context.log_buffer.append(
                f"[{ticket.ticket_id}][{job_result.tag}][Build] Build number assigned", LogLevel.INFO
            )

        for attempt_num in range(self.context.max_retries + 1):
            with self._lock:
                job_result.status = BuildStatus.RETRYING if attempt_num > 0 else BuildStatus.BUILDING
                job_result.retry_count = attempt_num
                job_result.build_number = None  # the failed attempt's number isn't this attempt's

            params_text = ", ".join(f"{name}={value}" for name, value in job.parameters.items())
            message = f"Build triggered, {params_text}" if params_text else "Build triggered"
            self.context.log_buffer.append(
                f"[{ticket.ticket_id}][{job.job_name}][Build] {message}",
                LogLevel.INFO,
            )

            success, build_number, error_detail = self._run_single_build(job, on_build_number_resolved)
            with self._lock:
                job_result.build_number = build_number
            tag = job_result.tag

            if error_detail:
                self.context.log_buffer.append(
                    f"[{ticket.ticket_id}][{tag}][Build] ERROR: {error_detail}", LogLevel.FAILURE
                )

            if success and isinstance(build_number, int):
                with self._lock:
                    job_result.status = BuildStatus.SUCCESS
                self.context.log_buffer.append(f"[{ticket.ticket_id}][{tag}][Build] SUCCESS", LogLevel.SUCCESS)

                self._notify(
                    f"[{ticket.ticket_id}] {job.job_name} build succeeded",
                    f"Build #{build_number} succeeded.",
                    ticket.ticket_id,
                    tag,
                )

                return

            if attempt_num < self.context.max_retries:
                self.context.log_buffer.append(
                    f"[{ticket.ticket_id}][{tag}][Build] FAILURE, retry {attempt_num + 1}/{self.context.max_retries}",
                    LogLevel.FAILURE,
                )

            else:
                self.context.log_buffer.append(
                    f"[{ticket.ticket_id}][{tag}][Build] FAILURE, retries exhausted",
                    LogLevel.FAILURE
                )

        with self._lock:
            job_result.status = BuildStatus.FAILED

        self._notify(
            f"[{ticket.ticket_id}] {job.job_name} build failed",
            f"Build failed after {self.context.max_retries} retries.",
            ticket.ticket_id,
            job_result.tag,
        )

    def _run_single_build(
        self, job: JobRequest, on_build_number_resolved: Callable[[int], None]
    ) -> tuple[bool, int | None, str | None]:
        build_number = None

        try:
            queue_url = self.context.jenkins_client.trigger_build(
                job.job_name, job.parameters, job.unsupported_parameters
            )
            build_number = self.context.jenkins_client.resolve_build_number(queue_url)
            on_build_number_resolved(build_number)

            while True:
                time.sleep(self.context.poll_interval_seconds)

                status = self.context.jenkins_client.get_build_status(job.job_name, build_number)

                # building=False with result=None means the build is still waiting for an executor, not started.
                if not status["building"] and status["result"] is not None:
                    return status["result"] == "SUCCESS", build_number, None

        except Exception as exc:
            return False, build_number, str(exc)

    def _promote_with_retries(self, job_result: JobRunResult, promo: PromotionResult) -> None:
        assert job_result.build_number is not None, "a SUCCESS build must have a resolved build_number"
        build_number = job_result.build_number

        promotion_name = promo.promotion_name
        tag = job_result.tag

        if self.context.jenkins_client.promotion_exists(job_result.job_name, build_number, promotion_name):
            self.context.log_buffer.append(
                f"[{job_result.ticket_id}][{tag}][Promote] Promotion to {promotion_name} already exists - redoing it",
                LogLevel.WARNING,
            )

        for attempt in range(self.context.max_retries + 1):
            with self._lock:
                promo.status = PromotionStatus.RETRYING if attempt > 0 else PromotionStatus.PROMOTING
                promo.retry_count = attempt

            self.context.log_buffer.append(
                f"[{job_result.ticket_id}][{tag}][Promote] Promotion to {promotion_name} triggered", LogLevel.INFO
            )

            success, error_detail = self._run_single_promotion(job_result.job_name, build_number, promotion_name)

            if error_detail:
                self.context.log_buffer.append(
                    f"[{job_result.ticket_id}][{tag}][Promote] ERROR: {error_detail}", LogLevel.FAILURE
                )

            if success:
                with self._lock:
                    promo.status = PromotionStatus.SUCCESS

                self.context.log_buffer.append(
                    f"[{job_result.ticket_id}][{tag}][Promote] Promote to {promotion_name} - SUCCESS",
                    LogLevel.SUCCESS,
                )

                self._notify(
                    f"[{job_result.ticket_id}] {job_result.job_name} promoted to {promotion_name}",
                    f"Build #{build_number} promoted to {promotion_name}.",
                    job_result.ticket_id,
                    tag,
                )

                return

            if attempt < self.context.max_retries:
                self.context.log_buffer.append(
                    f"[{job_result.ticket_id}][{tag}][Promote] Promote to {promotion_name} - FAILURE, "
                    f"retry {attempt + 1}/{self.context.max_retries}",
                    LogLevel.FAILURE,
                )
            else:
                self.context.log_buffer.append(
                    f"[{job_result.ticket_id}][{tag}][Promote] Promote to {promotion_name} - FAILURE, "
                    f"retries exhausted",
                    LogLevel.FAILURE,
                )

        with self._lock:
            promo.status = PromotionStatus.FAILED
        self._notify(
            f"[{job_result.ticket_id}] {job_result.job_name} promotion to {promotion_name} failed",
            f"Promotion of build #{build_number} to {promotion_name} failed after {self.context.max_retries} retries.",
            job_result.ticket_id,
            tag,
        )

    def _run_single_promotion(self, job_name: str, build_number: int, promotion_name: str) -> tuple[bool, str | None]:
        try:
            self.context.jenkins_client.trigger_promotion(job_name, build_number, promotion_name)

            while True:
                time.sleep(self.context.poll_interval_seconds)

                status = self.context.jenkins_client.get_promotion_status(job_name, build_number, promotion_name)

                # building=False with result=None means the promotion hasn't started or appeared yet, not started.
                if not status["building"] and status["result"] is not None:
                    return status["result"] == "SUCCESS", None

        except Exception as exc:
            return False, str(exc)
