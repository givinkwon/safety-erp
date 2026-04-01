from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query

from app.dependencies import get_current_user
from app.repository import build_base_document_summary, create_base_document, list_base_documents, update_base_document
from app.schemas import BaseDocumentCreateRequest, BaseDocumentRecord, BaseDocumentSummaryResponse, BaseDocumentUpdateRequest

router = APIRouter(prefix="/api/admin-docs", tags=["admin-docs"], dependencies=[Depends(get_current_user)])


@router.get("/base-documents", response_model=list[BaseDocumentRecord])
def get_base_documents(site_id: str | None = Query(default=None)) -> list[BaseDocumentRecord]:
    return list_base_documents(site_id)


@router.get("/base-documents/summary", response_model=BaseDocumentSummaryResponse)
def get_base_documents_summary(site_id: str | None = Query(default=None)) -> BaseDocumentSummaryResponse:
    return build_base_document_summary(site_id)


@router.post("/base-documents", response_model=BaseDocumentRecord)
def post_base_document(payload: BaseDocumentCreateRequest) -> BaseDocumentRecord:
    return create_base_document(payload.model_dump(mode="json"))


@router.patch("/base-documents/{document_id}", response_model=BaseDocumentRecord)
def patch_base_document(document_id: str, payload: BaseDocumentUpdateRequest) -> BaseDocumentRecord:
    document = update_base_document(document_id, payload.model_dump(mode="json", exclude_unset=True))
    if document is None:
        raise HTTPException(status_code=404, detail="Base document not found")
    return document
