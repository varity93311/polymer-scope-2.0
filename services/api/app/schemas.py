from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, Field

JobStatus = Literal["pending", "queued", "running", "succeeded", "failed", "cancelled"]

class JobCreate(BaseModel):
    job_type: str = Field(min_length=1, max_length=80)
    input: dict[str, Any] = Field(default_factory=dict)

class JobError(BaseModel):
    code: str
    message: str
    details: dict[str, Any] = Field(default_factory=dict)

class JobRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    job_id: str
    job_type: str
    status: JobStatus
    progress: int | None = None
    input: dict[str, Any]
    result: dict[str, Any] | None = None
    error: JobError | None = None
    created_at: str
    updated_at: str
    started_at: str | None = None
    finished_at: str | None = None

class AnalysisRunCreate(BaseModel):
    job_id: str | None = None
    input_dataset_ids: list[str] = Field(default_factory=list)
    source_file_ids: list[str] = Field(default_factory=list)
    algorithm_name: str = Field(min_length=1)
    algorithm_version: str = Field(min_length=1)
    software_version: str = Field(min_length=1)
    parameters: dict[str, Any] = Field(default_factory=dict)
    output_uri: str | None = None

class ArtifactCreate(BaseModel):
    analysis_run_id: str = Field(min_length=1)
    job_id: str | None = None
    artifact_type: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=240)
    uri: str = Field(min_length=1)
    checksum_sha256: str | None = Field(default=None, min_length=64, max_length=64)
    schema_version: str = Field(default="1.0", min_length=1, max_length=40)
    metadata: dict[str, Any] = Field(default_factory=dict)
