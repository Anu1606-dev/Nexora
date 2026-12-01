from pydantic import BaseModel, Field


class IncidentAnalysisRequest(BaseModel):
    incident_id: str = Field(min_length=1, max_length=100)
    scenario: str = Field(min_length=1, max_length=100)
    severity: str = Field(min_length=1, max_length=30)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=1000)
    evidence: list[str] = Field(default_factory=list, max_length=20)


class GeminiAnalysisResponse(BaseModel):
    summary: str
    observed_facts: list[str]
    possible_root_causes: list[str]
    recommended_checks: list[str]
    safety_notes: list[str]
    advisory_only: bool = True


class RunbookReference(BaseModel):
    source: str
    section: str
    relevance_score: float
    excerpt: str


class IncidentAnalysisResponse(GeminiAnalysisResponse):
    runbook_references: list[RunbookReference] = Field(default_factory=list)
