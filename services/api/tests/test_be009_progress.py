import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.database import Base
from app.models import Job
from app.jobs import (worker_report_progress, InvalidJobTransition,
                      InvalidJobTransitionParameters)

@pytest.fixture
def session_factory():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    yield factory
    Base.metadata.drop_all(engine)
    engine.dispose()

def make_running_job(factory, progress=10):
    with factory() as db:
        job = Job(job_type="analysis", status="running", input_json="{}", progress=progress)
        db.add(job); db.commit(); db.refresh(job)
        return job.id

def read_job(factory, job_id):
    with factory() as db:
        job = db.get(Job, job_id)
        return job.status, job.progress, job.updated_at

@pytest.mark.parametrize("value", [0, 10, 11, 99])
def test_running_progress_accepts_valid_non_decreasing_integers(session_factory, value):
    factory = session_factory
    job_id = make_running_job(factory, progress=0)
    with factory() as db:
        job = db.get(Job, job_id)
        updated = worker_report_progress(db, job, value)
        assert updated.progress == value
        assert updated.status == "running"

@pytest.mark.parametrize("value", [True, False, 1.5, "20", -1, 100, 101, None])
def test_invalid_progress_does_not_mutate_memory_or_database(session_factory, value):
    factory = session_factory
    job_id = make_running_job(factory, progress=10)
    with factory() as db:
        job = db.get(Job, job_id)
        before = (job.status, job.progress, job.updated_at)
        with pytest.raises(InvalidJobTransitionParameters):
            worker_report_progress(db, job, value)
        assert (job.status, job.progress, job.updated_at) == before
    assert read_job(factory, job_id) == before

def test_null_initial_progress_is_treated_as_zero(session_factory):
    factory = session_factory
    job_id = make_running_job(factory, progress=None)
    with factory() as db:
        job = db.get(Job, job_id)
        updated = worker_report_progress(db, job, 0)
        assert updated.status == "running"
        assert updated.progress == 0

def test_decreasing_progress_is_rejected_without_mutation(session_factory):
    factory = session_factory
    job_id = make_running_job(factory, progress=35)
    with factory() as db:
        job = db.get(Job, job_id)
        before = (job.status, job.progress, job.updated_at)
        with pytest.raises(InvalidJobTransitionParameters, match="cannot decrease"):
            worker_report_progress(db, job, 34)
        assert (job.status, job.progress, job.updated_at) == before
    assert read_job(factory, job_id) == before

def test_progress_is_only_reported_for_running_jobs(session_factory):
    factory = session_factory
    with factory() as db:
        job = Job(job_type="analysis", status="queued", input_json="{}", progress=None)
        db.add(job); db.commit(); db.refresh(job)
        before = (job.status, job.progress, job.updated_at)
        with pytest.raises(InvalidJobTransition):
            worker_report_progress(db, job, 5)
        assert (job.status, job.progress, job.updated_at) == before
    assert read_job(factory, job.id) == before

def test_stale_worker_session_cannot_overwrite_newer_progress(session_factory):
    factory = session_factory
    job_id = make_running_job(factory, progress=10)
    first = factory()
    second = factory()
    try:
        first_job = first.get(Job, job_id)
        stale_job = second.get(Job, job_id)
        worker_report_progress(first, first_job, 50)
        with pytest.raises(InvalidJobTransitionParameters, match="cannot decrease"):
            worker_report_progress(second, stale_job, 40)
        assert read_job(factory, job_id)[1] == 50
    finally:
        first.close()
        second.close()
