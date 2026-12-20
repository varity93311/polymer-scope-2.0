from __future__ import annotations
import json, logging, os, uuid
from typing import Any
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session
from .database import Base, SessionLocal, engine, get_db
from .jobs import create_job, json_load, recover_interrupted_jobs
from .models import AnalysisRun, Artifact, Job
from .schemas import AnalysisRunCreate, ArtifactCreate, JobCreate

logger = logging.getLogger("polymerscope.api")
APP_VERSION = os.getenv("POLYMERSCOPE_VERSION", "2.0.0-dev")
app = FastAPI(title="PolymerScope AI 2.0 API", version=APP_VERSION)

@app.middleware("http")
async def request_id_middleware(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex
    request.state.request_id = request_id
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response

@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=422, content={"error": {"code": "VALIDATION_ERROR", "message": "Request validation failed", "details": {"issues": jsonable_encoder(exc.errors())}, "request_id": getattr(request.state, "request_id", None)}})

@app.exception_handler(HTTPException)
async def http_error_handler(request: Request, exc: HTTPException):
    code = {404: "NOT_FOUND", 409: "CONFLICT", 422: "VALIDATION_ERROR"}.get(exc.status_code, "HTTP_ERROR")
    details = exc.detail if isinstance(exc.detail, dict) else {}
    message = exc.detail if isinstance(exc.detail, str) else "Request failed"
    return JSONResponse(status_code=exc.status_code, content={"error": {"code": code, "message": message, "details": details, "request_id": getattr(request.state, "request_id", None)}})

@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception):
    request_id = getattr(request.state, "request_id", None)
    logger.exception("Unhandled request error request_id=%s", request_id)
    return JSONResponse(status_code=500, content={"error": {"code": "INTERNAL_ERROR", "message": "An unexpected server error occurred", "details": {}, "request_id": request_id}})

@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        recovered = recover_interrupted_jobs(db)
        if recovered: logger.warning("Marked %s interrupted jobs as failed", recovered)

@app.get("/health")
def health(): return {"data": {"status": "ok", "version": APP_VERSION}}

def _job_payload(job: Job) -> dict[str, Any]:
    error = None
    if job.status in {"failed", "cancelled"} and job.error_code:
        error = {"code": job.error_code, "message": job.error_message or "", "details": json_load(job.error_details_json, {})}
    return {
        "job_id": job.id, "job_type": job.job_type, "status": job.status,
        "progress": job.progress,
        "input": json_load(job.input_json, {}), "result": json_load(job.result_json, None),
        "error": error, "created_at": job.created_at.isoformat(),
        "updated_at": job.updated_at.isoformat(),
        "started_at": job.started_at.isoformat() if job.started_at else None,
        "finished_at": job.finished_at.isoformat() if job.finished_at else None,
    }

@app.post("/api/v1/jobs", status_code=201)
def post_job(payload: JobCreate, request: Request, db: Session = Depends(get_db)):
    # No executor is wired: persist as pending, progress=null; no automatic execution is implied.
    job = create_job(db, job_type=payload.job_type, input_data=payload.input, request_id=request.state.request_id)
    return {"data": _job_payload(job)}

@app.get("/api/v1/jobs/{job_id}")
def get_job(job_id: str, db: Session = Depends(get_db)):
    job = db.get(Job, job_id)
    if job is None: raise HTTPException(status_code=404, detail="Job not found")
    return {"data": _job_payload(job)}

@app.post("/api/v1/analysis-runs", status_code=201)
def create_analysis_run(payload: AnalysisRunCreate, db: Session = Depends(get_db)):
    if payload.job_id and db.get(Job, payload.job_id) is None: raise HTTPException(status_code=422, detail="Referenced job does not exist")
    run = AnalysisRun(job_id=payload.job_id, input_dataset_ids_json=json.dumps(payload.input_dataset_ids, ensure_ascii=False),
        source_file_ids_json=json.dumps(payload.source_file_ids, ensure_ascii=False), algorithm_name=payload.algorithm_name,
        algorithm_version=payload.algorithm_version, software_version=payload.software_version,
        parameters_json=json.dumps(payload.parameters, ensure_ascii=False, default=str), status="pending", output_uri=payload.output_uri)
    db.add(run); db.commit(); db.refresh(run)
    return {"data": {"id": run.id, "job_id": run.job_id, "input_dataset_ids": payload.input_dataset_ids,
        "source_file_ids": payload.source_file_ids, "algorithm_name": run.algorithm_name, "algorithm_version": run.algorithm_version,
        "software_version": run.software_version, "parameters": payload.parameters, "status": run.status,
        "output_uri": run.output_uri, "created_at": run.created_at.isoformat()}}

@app.get("/api/v1/analysis-runs/{run_id}")
def get_analysis_run(run_id: str, db: Session = Depends(get_db)):
    run = db.get(AnalysisRun, run_id)
    if run is None: raise HTTPException(status_code=404, detail="AnalysisRun not found")
    return {"data": {"id": run.id, "job_id": run.job_id, "input_dataset_ids": json_load(run.input_dataset_ids_json, []),
        "source_file_ids": json_load(run.source_file_ids_json, []), "algorithm_name": run.algorithm_name,
        "algorithm_version": run.algorithm_version, "software_version": run.software_version,
        "parameters": json_load(run.parameters_json, {}), "status": run.status, "output_uri": run.output_uri,
        "created_at": run.created_at.isoformat(), "started_at": run.started_at.isoformat() if run.started_at else None,
        "finished_at": run.finished_at.isoformat() if run.finished_at else None}}

def _artifact_payload(artifact: Artifact) -> dict[str, Any]:
    return {"id": artifact.id, "analysis_run_id": artifact.analysis_run_id, "job_id": artifact.job_id,
        "artifact_type": artifact.artifact_type, "name": artifact.name, "uri": artifact.uri,
        "checksum_sha256": artifact.checksum_sha256, "schema_version": artifact.schema_version,
        "metadata": json_load(artifact.metadata_json, {}), "created_at": artifact.created_at.isoformat()}

@app.get("/api/v1/analysis-runs/{run_id}/artifacts")
def list_analysis_run_artifacts(run_id: str, db: Session = Depends(get_db)):
    if db.get(AnalysisRun, run_id) is None: raise HTTPException(status_code=404, detail="AnalysisRun not found")
    rows = db.scalars(select(Artifact).where(Artifact.analysis_run_id == run_id).order_by(Artifact.created_at))
    return {"data": [_artifact_payload(item) for item in rows]}

@app.get("/api/v1/jobs/{job_id}/artifacts")
def list_job_artifacts(job_id: str, db: Session = Depends(get_db)):
    if db.get(Job, job_id) is None: raise HTTPException(status_code=404, detail="Job not found")
    rows = db.scalars(select(Artifact).where(Artifact.job_id == job_id).order_by(Artifact.created_at))
    return {"data": [_artifact_payload(item) for item in rows]}

@app.post("/api/v1/artifacts", status_code=201)
def create_artifact(payload: ArtifactCreate, db: Session = Depends(get_db)):
    run = db.get(AnalysisRun, payload.analysis_run_id)
    if run is None: raise HTTPException(status_code=404, detail="AnalysisRun not found")
    if run.status != "succeeded": raise HTTPException(status_code=409, detail="Artifacts may only be registered for a succeeded AnalysisRun")
    if run.job_id:
        linked_job = db.get(Job, run.job_id)
        if linked_job is None or linked_job.status != "succeeded": raise HTTPException(status_code=409, detail="Artifacts may only be registered for a succeeded Job")
        if payload.job_id is not None and payload.job_id != run.job_id: raise HTTPException(status_code=409, detail="Artifact job_id must match AnalysisRun job_id")
        effective_job_id = run.job_id  # inherit, even when client omitted job_id
    else:
        if payload.job_id is not None: raise HTTPException(status_code=409, detail="Artifact cannot attach a Job not linked to its AnalysisRun")
        effective_job_id = None
    artifact = Artifact(analysis_run_id=run.id, job_id=effective_job_id, artifact_type=payload.artifact_type,
        name=payload.name, uri=payload.uri, checksum_sha256=payload.checksum_sha256,
        schema_version=payload.schema_version, metadata_json=json.dumps(payload.metadata, ensure_ascii=False, default=str))
    db.add(artifact); db.commit(); db.refresh(artifact)
    return {"data": _artifact_payload(artifact)}
