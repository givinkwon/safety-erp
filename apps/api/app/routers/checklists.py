from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query

from app.dependencies import get_current_user
from app.repository import (
    create_checklist_execution,
    create_checklist_template,
    get_checklist_execution_by_id,
    get_checklist_template_by_id,
    list_checklist_executions,
    list_checklist_templates,
    update_checklist_execution,
    update_checklist_template,
)
from app.schemas import (
    ChecklistExecutionCreateRequest,
    ChecklistExecutionRecord,
    ChecklistExecutionUpdateRequest,
    ChecklistTemplateCreateRequest,
    ChecklistTemplateRecord,
    ChecklistTemplateUpdateRequest,
)

router = APIRouter(prefix="/api/checklists", tags=["checklists"], dependencies=[Depends(get_current_user)])


@router.get("/templates", response_model=list[ChecklistTemplateRecord])
def get_templates() -> list[ChecklistTemplateRecord]:
    return list_checklist_templates()


@router.post("/templates", response_model=ChecklistTemplateRecord)
def post_template(payload: ChecklistTemplateCreateRequest) -> ChecklistTemplateRecord:
    return create_checklist_template(payload.model_dump(mode="json"))


@router.get("/templates/{template_id}", response_model=ChecklistTemplateRecord)
def get_template(template_id: str) -> ChecklistTemplateRecord:
    template = get_checklist_template_by_id(template_id)
    if template is None:
        raise HTTPException(status_code=404, detail="Checklist template not found")
    return template


@router.patch("/templates/{template_id}", response_model=ChecklistTemplateRecord)
def patch_template(template_id: str, payload: ChecklistTemplateUpdateRequest) -> ChecklistTemplateRecord:
    template = update_checklist_template(template_id, payload.model_dump(mode="json", exclude_unset=True))
    if template is None:
        raise HTTPException(status_code=404, detail="Checklist template not found")
    return template


@router.get("/executions", response_model=list[ChecklistExecutionRecord])
def get_executions(site_id: str | None = Query(default=None)) -> list[ChecklistExecutionRecord]:
    return list_checklist_executions(site_id)


@router.get("/executions/{execution_id}", response_model=ChecklistExecutionRecord)
def get_execution(execution_id: str) -> ChecklistExecutionRecord:
    execution = get_checklist_execution_by_id(execution_id)
    if execution is None:
        raise HTTPException(status_code=404, detail="Checklist execution not found")
    return execution


@router.post("/executions", response_model=ChecklistExecutionRecord)
def post_execution(payload: ChecklistExecutionCreateRequest) -> ChecklistExecutionRecord:
    execution = create_checklist_execution(payload.model_dump(mode="json"))
    if execution is None:
        raise HTTPException(status_code=404, detail="Checklist template not found")
    return execution


@router.patch("/executions/{execution_id}", response_model=ChecklistExecutionRecord)
def patch_execution(execution_id: str, payload: ChecklistExecutionUpdateRequest) -> ChecklistExecutionRecord:
    execution = update_checklist_execution(execution_id, payload.model_dump(mode="json", exclude_unset=True))
    if execution is None:
        raise HTTPException(status_code=404, detail="Checklist execution not found")
    return execution
