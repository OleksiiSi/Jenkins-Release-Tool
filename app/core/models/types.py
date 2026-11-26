from dataclasses import dataclass, field
from datetime import datetime
from enum import StrEnum
from typing import Literal, TypedDict


# =============================== STATUS ENUMS ================================

class BuildStatus(StrEnum):
    """State of one JobRunResult's build, before/during/after retries."""

    PENDING = "pending"
    BUILDING = "building"
    RETRYING = "retrying"
    SUCCESS = "success"
    FAILED = "failed"


class PromotionStatus(StrEnum):
    """State of one PromotionResult, before/during/after retries."""

    PENDING = "pending"
    PROMOTING = "promoting"
    RETRYING = "retrying"
    SUCCESS = "success"
    FAILED = "failed"


class SettingsStatus(StrEnum):
    """Outcome of an Api call that changes settings or the token; LOCKED means a run is in progress."""

    OK = "ok"
    LOCKED = "locked"


class LogLevel(StrEnum):
    """Matches the UI's log-line color classes: info/ok/fail/warn."""

    INFO = "info"
    SUCCESS = "ok"
    FAILURE = "fail"
    WARNING = "warn"


# ================================= UI BRIDGE =================================

@dataclass
class LogEntry:
    """One buffered log line, held in a LogBuffer's append-order list.

    :ivar logged_at: Recorded at append time, not left for the polling
        caller to stamp on arrival - polling happens on an interval, so
        arrival time drifts from event time, worse across a sleep/resume.
    """

    logged_at: datetime
    message: str
    level: LogLevel

    @property
    def timestamp(self) -> str:
        """`logged_at` formatted as "mm-dd-yyyy HH:MM:SS.mmm"."""
        return self.logged_at.strftime("%m-%d-%Y %H:%M:%S.%f")[:-3]


ParameterType = Literal["string", "boolean", "dropdown"]


# TypedDicts, not dataclasses: only the UI reads these, so they must stay plain JSON-ready dicts.
class ParameterDefinition(TypedDict):
    """One build parameter of a Jenkins job, as imported for the UI."""

    name: str
    type: ParameterType
    default: str
    dropdown_options: list[str]


class JobDefinition(TypedDict):
    """One Jenkins job's metadata, as imported for the UI."""

    parameters: list[ParameterDefinition]
    unsupported_parameters: list[str]
    promotions: list[str]


# =============================== DOMAIN MODELS ===============================

# --- Request ---

@dataclass
class JobRequest:
    """One job's resolved request data for one ticket - already resolved by
    the UI/API layer before core/ ever sees it.

    :ivar job_name: Jenkins job name to trigger.
    :ivar parameters: Every parameter sent to this job, name -> value.
    :ivar unsupported_parameters: Names of the job's other parameters, never
        sent - Jenkins uses their defaults.
    :ivar promotions: Names of the Jenkins promotion processes to run for
        this job once its build succeeds.
    """

    job_name: str
    parameters: dict[str, str]
    unsupported_parameters: list[str]
    promotions: list[str]


@dataclass
class TicketEnvRequest:
    """One user-entered request: build and promote a set of jobs for one
    ticket. One application run is a list of these.

    :ivar ticket_id: The external tracking system's ticket ID this request
        is for, e.g. 'ID-001'.
    :ivar jobs: One entry per job selected for this ticket, each already
        carrying its own resolved parameters/promotions.
    """

    ticket_id: str
    jobs: list[JobRequest]


# --- Run Results ---

@dataclass
class PromotionResult:
    """Outcome of running one promotion process on one already-built job.

    :ivar promotion_name: Name of the Jenkins promotion process that was run.
    :ivar status: Current state of the promotion attempt.
    :ivar retry_count: Number of retries attempted so far (0 on the first
        attempt).
    """

    promotion_name: str
    status: PromotionStatus = PromotionStatus.PENDING
    retry_count: int = 0


@dataclass
class JobRunResult:
    """Outcome of building one job for one ticket, plus the promotion result
    for each promotion that was run on that build.

    :ivar ticket_id: The TicketEnvRequest.ticket_id this build belongs to.
    :ivar job_name: Jenkins job name that was built.
    :ivar build_number: Resolved Jenkins build number, or None before the
        queue item resolves or if triggering the build failed outright.
    :ivar status: Current state of the build.
    :ivar retry_count: Number of retries attempted so far (0 on the first
        attempt).
    :ivar promotions: One entry per promotion selected for this job; each
        stays PENDING unless the build itself succeeds.
    """

    ticket_id: str
    job_name: str
    build_number: int | None = None
    status: BuildStatus = BuildStatus.PENDING
    retry_count: int = 0
    promotions: list[PromotionResult] = field(default_factory=list)

    @property
    def tag(self) -> str:
        """Log-line identity for this job: job_name, plus the build number
        once one's been resolved."""
        return f"{self.job_name} - #{self.build_number}" if self.build_number is not None else self.job_name


@dataclass
class TicketRunResult:
    """One submitted ticket's results, updated in place while it runs.

    :ivar ticket_id: The TicketEnvRequest.ticket_id it was submitted as.
    :ivar jobs: One entry per job of the ticket.
    :ivar is_finished: True once every job and promotion of it has stopped.
    """

    ticket_id: str
    jobs: list[JobRunResult]
    is_finished: bool = False


# --- Run Status ---

# TypedDicts, not dataclasses: they go to the UI as plain JSON-ready dicts.
class PromotionRunStatus(TypedDict):
    """One promotion's current state in a run, as sent to the UI."""

    status: PromotionStatus
    attempt: int


class JobRunStatus(TypedDict):
    """One job's current state in a run, as sent to the UI."""

    status: BuildStatus
    build_number: int | None
    attempt: int
    promotions: dict[str, PromotionRunStatus]  # by promotion name


class TicketRunStatus(TypedDict):
    """One submitted ticket's current state, as sent to the UI."""

    is_finished: bool
    jobs: dict[str, JobRunStatus]  # by job name


class RunStatus(TypedDict):
    """Every submitted ticket's current state, as sent to the UI."""

    max_attempts: int
    tickets: dict[str, TicketRunStatus]  # by run UID


# --- Validation ---

@dataclass
class ValidationResult:
    """Result of pre-run validation - collects every failure instead of
    stopping at the first one, so the UI can surface them all at once.

    :ivar errors: Human-readable validation failure messages.
    :ivar token_missing: True if no Jenkins API token is saved in keyring -
        kept separate from `errors` so the UI can point the user straight to
        Settings.
    """

    errors: list[str] = field(default_factory=list)
    token_missing: bool = False

    @property
    def passed(self) -> bool:
        return not self.errors and not self.token_missing
