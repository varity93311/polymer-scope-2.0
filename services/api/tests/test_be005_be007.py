import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.database import Base, get_db
import app.main as main_module
from app.models import AnalysisRun, Job
from app.jobs import transition_job, InvalidJobTransition, InvalidJobTransitionParameters

@pytest.fixture()
def client(monkeypatch):
    test_engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    factory = sessionmaker(bind=test_engine, autoflush=False, expire_on_commit=False)
    Base.metadata.create_all(bind=test_engine)
    monkeypatch.setattr(main_module, "engine", test_engine)
    monkeypatch.setattr(main_module, "SessionLocal", factory)
    def override():
        db=factory()
        try: yield db
        finally: db.close()
    main_module.app.dependency_overrides[get_db]=override
    with TestClient(main_module.app) as c: yield c, factory
    main_module.app.dependency_overrides.clear(); Base.metadata.drop_all(bind=test_engine); test_engine.dispose()

def succeeded_chain(factory):
    with factory() as db:
        job=Job(job_type="analysis",status="succeeded",input_json="{}",progress=100,result_json="{}")
        db.add(job); db.flush()
        run=AnalysisRun(job_id=job.id,input_dataset_ids_json="[]",source_file_ids_json="[]",algorithm_name="test",algorithm_version="1",software_version="2",parameters_json="{}",status="succeeded")
        db.add(run); db.commit(); return job.id,run.id

def test_artifact_inherits_run_job_and_is_queryable_by_both(client):
    c,factory=client; job_id,run_id=succeeded_chain(factory)
    response=c.post("/api/v1/artifacts",json={"analysis_run_id":run_id,"artifact_type":"mask","name":"mask.png","uri":"artifact://mask"})
    assert response.status_code==201
    artifact=response.json()["data"]
    assert artifact["job_id"]==job_id
    assert c.get(f"/api/v1/jobs/{job_id}/artifacts").json()["data"][0]["id"]==artifact["id"]
    assert c.get(f"/api/v1/analysis-runs/{run_id}/artifacts").json()["data"][0]["id"]==artifact["id"]

def test_artifact_accepts_matching_explicit_job_id(client):
    c,factory=client; job_id,run_id=succeeded_chain(factory)
    response=c.post("/api/v1/artifacts",json={"analysis_run_id":run_id,"job_id":job_id,"artifact_type":"mask","name":"mask.png","uri":"artifact://mask"})
    assert response.status_code==201
    assert response.json()["data"]["job_id"]==job_id

def test_artifact_rejects_mismatched_job_id(client):
    c,factory=client; _,run_id=succeeded_chain(factory)
    response=c.post("/api/v1/artifacts",json={"analysis_run_id":run_id,"job_id":"job_wrong","artifact_type":"mask","name":"m.png","uri":"artifact://m"})
    assert response.status_code==409

def test_job_contract_exact_fields_and_progress_null_without_executor(client):
    c,_=client
    response=c.post("/api/v1/jobs",json={"job_type":"predict","input":{"dataset_id":"ds1"}})
    assert response.status_code==201
    body=response.json()["data"]
    assert set(body)=={"job_id","job_type","status","progress","input","result","error","created_at","updated_at","started_at","finished_at"}
    assert body["status"]=="pending" and body["progress"] is None
    assert c.get(f"/api/v1/jobs/{body['job_id']}").json()["data"]==body

def test_transition_invalid_and_missing_failure_fields_do_not_mutate():
    engine=create_engine("sqlite://",connect_args={"check_same_thread":False},poolclass=StaticPool)
    Base.metadata.create_all(engine); factory=sessionmaker(bind=engine,expire_on_commit=False)
    with factory() as db:
        job=Job(job_type="x",status="running",input_json="{}")
        db.add(job);db.commit(); before=(job.status,job.started_at,job.finished_at,job.updated_at)
        with pytest.raises(InvalidJobTransitionParameters): transition_job(db,job,"failed",error_code="ERR")
        assert (job.status,job.started_at,job.finished_at,job.updated_at)==before
        with pytest.raises(InvalidJobTransition): transition_job(db,job,"pending")
        assert job.status=="running"
    Base.metadata.drop_all(engine);engine.dispose()

def test_failed_retry_resets_attempt_timestamps_and_keeps_created_at():
    engine=create_engine("sqlite://",connect_args={"check_same_thread":False},poolclass=StaticPool)
    Base.metadata.create_all(engine); factory=sessionmaker(bind=engine,expire_on_commit=False)
    with factory() as db:
        job=Job(job_type="x",status="running",input_json="{}")
        db.add(job);db.commit(); created=job.created_at
        transition_job(db,job,"failed",error_code="E_TEST",error_message="failed")
        assert job.finished_at is not None
        transition_job(db,job,"queued",message="retry")
        assert job.created_at.replace(tzinfo=None)==created.replace(tzinfo=None) and job.started_at is None and job.finished_at is None
        assert job.progress is None and job.error_code is None and job.result_json is None
        transition_job(db,job,"running")
        assert job.started_at is not None
        transition_job(db,job,"succeeded",result={"ok":True})
        assert job.finished_at is not None and job.progress==100
        with pytest.raises(InvalidJobTransition): transition_job(db,job,"queued")
    Base.metadata.drop_all(engine);engine.dispose()

def test_cancelled_is_terminal(client):
    c,factory=client
    with factory() as db:
        job=Job(job_type="x",status="pending",input_json="{}")
        db.add(job);db.commit(); jid=job.id
        transition_job(db,job,"cancelled")
        with pytest.raises(InvalidJobTransition): transition_job(db,job,"queued")
    payload=c.get(f"/api/v1/jobs/{jid}").json()["data"]
    assert payload["status"]=="cancelled" and payload["finished_at"] is not None
