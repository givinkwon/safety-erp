from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query

from app.dependencies import get_current_user
from app.repository import (
    clone_common_task,
    clone_work_journal,
    create_common_task,
    create_ppe_issue,
    create_special_permission,
    create_work_journal,
    get_common_task_by_id,
    get_work_journal_by_id,
    list_common_tasks,
    list_ppe_issues,
    list_special_permissions,
    list_work_journals,
    update_common_task,
    update_work_journal,
)
from app.schemas import (
    CommonTaskCreateRequest,
    CommonTaskEntry,
    CommonTaskUpdateRequest,
    PPEIssueCreateRequest,
    PPEIssueRecord,
    SpecialPermissionCreateRequest,
    SpecialPermissionRecord,
    WorkJournalCreateRequest,
    WorkJournalEntry,
    WorkJournalUpdateRequest,
)

router = APIRouter(prefix="/api/site-operations", tags=["site-operations"], dependencies=[Depends(get_current_user)])


@router.get("/ppe-issues", response_model=list[PPEIssueRecord])
def get_ppe_issues() -> list[PPEIssueRecord]:
    return list_ppe_issues()


@router.post("/ppe-issues", response_model=PPEIssueRecord)
def post_ppe_issue(payload: PPEIssueCreateRequest) -> PPEIssueRecord:
    record = create_ppe_issue(payload.model_dump(mode="json"))
    if record is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return record


@router.get("/special-permissions", response_model=list[SpecialPermissionRecord])
def get_special_permissions() -> list[SpecialPermissionRecord]:
    return list_special_permissions()


@router.post("/special-permissions", response_model=SpecialPermissionRecord)
def post_special_permission(payload: SpecialPermissionCreateRequest) -> SpecialPermissionRecord:
    record = create_special_permission(payload.model_dump(mode="json"))
    if record is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return record


@router.get("/work-journals", response_model=list[WorkJournalEntry])
def get_work_journals(
    site_id: str | None = Query(default=None),
    work_date_from: str | None = Query(default=None),
    work_date_to: str | None = Query(default=None),
    trade: str | None = Query(default=None),
    partner_company: str | None = Query(default=None),
) -> list[WorkJournalEntry]:
    return list_work_journals(site_id, work_date_from, work_date_to, trade, partner_company)


@router.post("/work-journals", response_model=WorkJournalEntry)
def post_work_journal(payload: WorkJournalCreateRequest) -> WorkJournalEntry:
    return create_work_journal(payload.model_dump(mode="json"))


@router.get("/work-journals/{entry_id}", response_model=WorkJournalEntry)
def get_work_journal(entry_id: str) -> WorkJournalEntry:
    entry = get_work_journal_by_id(entry_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="Work journal not found")
    return entry


@router.patch("/work-journals/{entry_id}", response_model=WorkJournalEntry)
def patch_work_journal(entry_id: str, payload: WorkJournalUpdateRequest) -> WorkJournalEntry:
    entry = update_work_journal(entry_id, payload.model_dump(mode="json", exclude_unset=True))
    if entry is None:
        raise HTTPException(status_code=404, detail="Work journal not found")
    return entry


@router.post("/work-journals/{entry_id}/clone", response_model=WorkJournalEntry)
def post_work_journal_clone(entry_id: str) -> WorkJournalEntry:
    entry = clone_work_journal(entry_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="Work journal not found")
    return entry


@router.get("/common-tasks", response_model=list[CommonTaskEntry])
def get_common_tasks(
    site_id: str | None = Query(default=None),
    task_date_from: str | None = Query(default=None),
    task_date_to: str | None = Query(default=None),
    status: str | None = Query(default=None),
    category: str | None = Query(default=None),
) -> list[CommonTaskEntry]:
    return list_common_tasks(site_id, task_date_from, task_date_to, status, category)


@router.post("/common-tasks", response_model=CommonTaskEntry)
def post_common_task(payload: CommonTaskCreateRequest) -> CommonTaskEntry:
    return create_common_task(payload.model_dump(mode="json"))


@router.get("/common-tasks/{entry_id}", response_model=CommonTaskEntry)
def get_common_task(entry_id: str) -> CommonTaskEntry:
    entry = get_common_task_by_id(entry_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="Common task not found")
    return entry


@router.patch("/common-tasks/{entry_id}", response_model=CommonTaskEntry)
def patch_common_task(entry_id: str, payload: CommonTaskUpdateRequest) -> CommonTaskEntry:
    entry = update_common_task(entry_id, payload.model_dump(mode="json", exclude_unset=True))
    if entry is None:
        raise HTTPException(status_code=404, detail="Common task not found")
    return entry


@router.post("/common-tasks/{entry_id}/clone", response_model=CommonTaskEntry)
def post_common_task_clone(entry_id: str) -> CommonTaskEntry:
    entry = clone_common_task(entry_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="Common task not found")
    return entry
