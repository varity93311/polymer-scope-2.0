"""Persistent Job lifecycle service. No Worker is started by this module."""
from __future__ import annotations
import json
from datetime import datetime, timezone
from typing import Any
from sqlalchemy import or_, select, update
from sqlalchemy.orm import Session
from .models import JOB_STATES, Job, JobEvent

ALLOWED_TRANSITIONS = {
    "pending": {"queued", "cancelled"},
    "queued": {"running", "cancelled", "failed"},
    "running": {"succeeded", "failed", "cancelled"},
    "succeeded": set(),
    "failed": {"queued"},  # explicit retry of the same logical Job; history is in JobEvent
    "cancelled": set(),
}

class InvalidJobTransition(ValueError):
    pass

class InvalidJobTransitionParameters(ValueError):
    pass

def utcnow() -> datetime:
    return datetime.now(timezone.utc)

def json_load(value: str | None, default: Any = None) -> Any:
    if value is None: return default
    try: return json.loads(value)
    except (TypeError, json.JSONDecodeError): return default

def create_job(db: Session, *, job_type: str, input_data: dict[str, Any], request_id: str | None) -> Job:
    job = Job(job_type=job_type, status="pending", progress=None,
              input_json=json.dumps(input_data, ensure_ascii=False, separators=(",", ":"), default=str),
              request_id=request_id)
    db.add(job); db.flush()
    db.add(JobEvent(job_id=job.id, from_status=None, to_status="pending", message="Job persisted; no worker auto-start"))
    db.commit(); db.refresh(job)
    return job

def transition_job(db: Session, job: Job, target: str, *, message: str | None = None,
                   error_code: str | None = None, error_message: str | None = None,
                   error_details: dict[str, Any] | None = None,
                   result: dict[str, Any] | None = None,
                   progress: int | None = None) -> Job:
    """Validate all transition parameters before mutating ORM state or committing."""
    if target not in JOB_STATES:
        raise InvalidJobTransition(f"Unknown job status: {target}")
    current = job.status
    if target not in ALLOWED_TRANSITIONS.get(current, set()):
        raise InvalidJobTransition(f"Transition {current!r} -> {target!r} is not allowed")

    # Validate before any field changes: callers may safely catch errors and reuse db/job.
    if target == "failed" and (not error_code or not error_message):
        raise InvalidJobTransitionParameters("failed jobs require non-empty error_code and error_message")
    if target == "succeeded" and result is None:
        raise InvalidJobTransitionParameters("succeeded jobs require result (an empty object is valid)")
    if target == "running" and progress not in (None, 0):
        raise InvalidJobTransitionParameters("a newly running job must start at progress 0")
    if progress is not None and (isinstance(progress, bool) or not isinstance(progress, int) or not 0 <= progress <= 100):
        raise InvalidJobTransitionParameters("progress must be an integer between 0 and 100")
    if progress is not None and target != "running":
        raise InvalidJobTransitionParameters("progress can only be set while transitioning to running")

    now = utcnow()
    job.status = target
    job.updated_at = now
    if target == "running":
        job.started_at = now
        job.finished_at = None
        job.progress = 0
        job.error_code = job.error_message = job.error_details_json = None
        job.result_json = None
    elif target == "queued":
        # Retry starts a new execution attempt without rewriting creation time.
        job.started_at = None
        job.finished_at = None
        job.progress = None
        job.error_code = job.error_message = job.error_details_json = None
        job.result_json = None
    elif target == "failed":
        job.finished_at = now
        job.error_code = error_code
        job.error_message = error_message
        job.error_details_json = json.dumps(error_details or {}, ensure_ascii=False, default=str)
        job.result_json = None
    elif target == "succeeded":
        job.finished_at = now
        job.progress = 100
        job.result_json = json.dumps(result, ensure_ascii=False, default=str)
        job.error_code = job.error_message = job.error_details_json = None
    elif target == "cancelled":
        job.finished_at = now
        # Cancellation is terminal; preserve an optional diagnostic reason as error details.
        job.error_code = error_code or "JOB_CANCELLED"
        job.error_message = error_message or "Job was cancelled"
        job.error_details_json = json.dumps(error_details or {}, ensure_ascii=False, default=str)
        job.result_json = None

    db.add(JobEvent(job_id=job.id, from_status=current, to_status=target, message=message))
    db.commit(); db.refresh(job)
    return job

def recover_interrupted_jobs(db: Session) -> int:
    """Mark orphaned running jobs failed; never claim they resumed."""
    rows = list(db.scalars(select(Job).where(Job.status == "running")))
    for job in rows:
        transition_job(db, job, "failed", message="Startup recovery: execution was not resumed",
                       error_code="WORKER_INTERRUPTED",
                       error_message="Service restarted while this job was running; no automatic replay occurred.",
                       error_details={"recovery": "mark_failed", "automatic_retry": False})
    return len(rows)

# Explicit Worker service boundary. These are internal service functions, not public HTTP routes.
def worker_start_job(db: Session, job: Job) -> Job:
    return transition_job(db, job, "running", message="Worker claimed job")

def worker_report_progress(db: Session, job: Job, progress: int) -> Job:
    if job.status != "running":
        raise InvalidJobTransition("progress can only be reported for a running job")
    if isinstance(progress, bool) or not isinstance(progress, int) or not 0 <= progress < 100:
        raise InvalidJobTransitionParameters("running progress must be an integer from 0 to 99")
    # Use a conditional UPDATE so stale Worker sessions cannot move persisted progress backwards.
    # The predicate also rechecks status at write time, not only against the caller's ORM snapshot.
    now = utcnow()
    result = db.execute(
        update(Job)
        .where(
            Job.id == job.id,
            Job.status == "running",
            or_(Job.progress.is_(None), Job.progress <= progress),
        )
        .values(progress=progress, updated_at=now)
        .execution_options(synchronize_session="fetch")
    )
    if result.rowcount != 1:
        db.rollback()
        db.refresh(job)
        if job.status != "running":
            raise InvalidJobTransition("progress can only be reported for a running job")
        raise InvalidJobTransitionParameters("running progress cannot decrease or update lost a race")
    db.commit(); db.refresh(job)
    return job

def worker_complete_job(db: Session, job: Job, result: dict[str, Any]) -> Job:
    return transition_job(db, job, "succeeded", result=result, message="Worker completed job")

def worker_fail_job(db: Session, job: Job, code: str, message: str,
                    details: dict[str, Any] | None = None) -> Job:
    return transition_job(db, job, "failed", error_code=code, error_message=message,
                          error_details=details, message="Worker reported failure")

def worker_cancel_job(db: Session, job: Job, reason: str | None = None) -> Job:
    return transition_job(db, job, "cancelled", error_message=reason,
                          message="Cancellation requested")
