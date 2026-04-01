"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import type { CoreDocumentType } from "@/lib/document-meta";
import {
  applySectionValues,
  buildPartnerOptions,
  coreDocumentConfigs,
  createEmptyCoreDocumentState,
  documentToCoreFormState,
  historyItemToCoreFormState,
  type CoreDocumentFormState,
} from "@/lib/core-document-config";
import type { DocumentAIDraftResponse, DocumentHistoryItem, DocumentSectionSuggestion, PartnerCompany, SafetyDocument, Site } from "@/lib/types";

type CoreDocumentEditorProps = {
  documentType: CoreDocumentType;
  sites: Site[];
  partners: PartnerCompany[];
  initialDocument?: SafetyDocument | null;
  sourceDocumentId?: string | null;
  aiEnabled: boolean;
  submitAction: (formData: FormData) => void | Promise<void>;
  mode: "create" | "edit";
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let detail = "요청을 처리하지 못했습니다.";
    try {
      const payload = (await response.json()) as { detail?: string };
      detail = payload.detail ?? detail;
    } catch {
      detail = response.statusText || detail;
    }
    throw new Error(detail);
  }
  return (await response.json()) as T;
}

export function CoreDocumentEditor({
  documentType,
  sites,
  partners,
  initialDocument = null,
  sourceDocumentId = null,
  aiEnabled,
  submitAction,
  mode,
}: CoreDocumentEditorProps) {
  const [formState, setFormState] = useState<CoreDocumentFormState>(() =>
    documentToCoreFormState(documentType, initialDocument, sites[0]?.id ?? ""),
  );
  const [historyItems, setHistoryItems] = useState<DocumentHistoryItem[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(sourceDocumentId);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [aiDraft, setAiDraft] = useState<DocumentAIDraftResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [sectionError, setSectionError] = useState<string | null>(null);
  const [applyingSectionId, setApplyingSectionId] = useState<string | null>(null);

  const config = coreDocumentConfigs[documentType];
  const selectedHistory = historyItems.find((item) => item.id === selectedHistoryId) ?? null;

  useEffect(() => {
    let active = true;
    const siteId = String(formState.site_id || "");
    const partnerCompanyId = String(formState.partner_company_id || "");

    async function loadHistory() {
      setLoadingHistory(true);
      setHistoryError(null);

      try {
        const search = new URLSearchParams({
          type: documentType,
          limit: "8",
        });
        if (siteId) {
          search.set("site_id", siteId);
        }
        if (partnerCompanyId) {
          search.set("partner_company_id", partnerCompanyId);
        }
        if (sourceDocumentId) {
          search.set("source_document_id", sourceDocumentId);
        }

        const response = await fetch(`/api/document-assist/history?${search.toString()}`, { cache: "no-store" });
        const items = await readJson<DocumentHistoryItem[]>(response);
        if (!active) {
          return;
        }
        setHistoryItems(items);
        if (sourceDocumentId && items.some((item) => item.id === sourceDocumentId)) {
          setSelectedHistoryId(sourceDocumentId);
        } else if (items[0]) {
          setSelectedHistoryId((current) => current ?? items[0].id);
        } else {
          setSelectedHistoryId(null);
        }
      } catch (error) {
        if (!active) {
          return;
        }
        setHistoryError(error instanceof Error ? error.message : "최근 문서를 불러오지 못했습니다.");
        setHistoryItems([]);
        setSelectedHistoryId(null);
      } finally {
        if (active) {
          setLoadingHistory(false);
        }
      }
    }

    loadHistory();
    return () => {
      active = false;
    };
  }, [documentType, formState.site_id, formState.partner_company_id, sourceDocumentId]);

  function updateField(name: string, value: string | boolean) {
    setFormState((current) => ({ ...current, [name]: value }));
  }

  function handleCopyWholeDocument() {
    if (!selectedHistory) {
      return;
    }
    setFormState((current) => historyItemToCoreFormState(documentType, selectedHistory, current));
    setAiDraft(null);
    setSectionError(null);
  }

  async function handleApplySection(sectionId: string) {
    if (!selectedHistory) {
      return;
    }
    setApplyingSectionId(sectionId);
    setSectionError(null);
    try {
      const response = await fetch(`/api/document-assist/sections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document_type: documentType,
          source_document_id: selectedHistory.id,
          sections: [sectionId],
        }),
      });
      const suggestions = await readJson<DocumentSectionSuggestion[]>(response);
      if (suggestions[0]) {
        setFormState((current) => applySectionValues(current, suggestions[0].values));
      }
    } catch (error) {
      setSectionError(error instanceof Error ? error.message : "섹션 불러오기에 실패했습니다.");
    } finally {
      setApplyingSectionId(null);
    }
  }

  async function handleGenerateAiDraft() {
    setLoadingAi(true);
    setAiError(null);
    try {
      const response = await fetch(`/api/document-assist/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document_type: documentType,
          site_id: formState.site_id,
          partner_company_id: formState.partner_company_id || null,
          work_date: formState.work_date || null,
          title: formState.title || null,
          summary: formState.summary || null,
          payload: Object.fromEntries(
            Object.keys(config.fields)
              .filter((fieldName) => !["title", "site_id", "partner_company_id", "work_date", "summary"].includes(fieldName))
              .map((fieldName) => [fieldName, formState[fieldName]])
          ),
          source_document_id: selectedHistory?.id ?? null,
        }),
      });
      const draft = await readJson<DocumentAIDraftResponse>(response);
      setAiDraft(draft);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "AI 초안 생성에 실패했습니다.");
      setAiDraft(null);
    } finally {
      setLoadingAi(false);
    }
  }

  function handleApplyAiDraft() {
    if (!aiDraft) {
      return;
    }
    setFormState((current) =>
      applySectionValues(
        {
          ...current,
          title: aiDraft.title,
          summary: aiDraft.summary,
        },
        aiDraft.payload,
      ),
    );
  }

  function handleResetBlank() {
    setFormState(createEmptyCoreDocumentState(documentType, sites[0]?.id ?? ""));
    setAiDraft(null);
    setSectionError(null);
  }

  function renderField(fieldName: string) {
    const field = config.fields[fieldName];
    const currentValue = formState[fieldName];
    if (!field) {
      return null;
    }

    if (field.type === "checkbox") {
      return (
        <label key={field.name} className="field checkbox-field">
          <span>{field.label}</span>
          <input
            type="checkbox"
            name={field.name}
            checked={Boolean(currentValue)}
            onChange={(event) => updateField(field.name, event.target.checked)}
          />
        </label>
      );
    }

    if (field.type === "select" && field.name === "site_id") {
      return (
        <label key={field.name} className="field">
          <span>{field.label}</span>
          <select
            name={field.name}
            value={String(currentValue ?? "")}
            onChange={(event) => updateField(field.name, event.target.value)}
            required={field.required}
          >
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
              </option>
            ))}
          </select>
        </label>
      );
    }

    if (field.type === "select" && field.name === "partner_company_id") {
      return (
        <label key={field.name} className="field">
          <span>{field.label}</span>
          <select
            name={field.name}
            value={String(currentValue ?? "")}
            onChange={(event) => updateField(field.name, event.target.value)}
          >
            {buildPartnerOptions(partners).map((option) => (
              <option key={option.value || "empty"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      );
    }

    if (field.type === "textarea") {
      return (
        <label key={field.name} className={`field ${field.name === "summary" ? "field-full" : "field-full"}`}>
          <span>{field.label}</span>
          <textarea
            name={field.name}
            rows={field.rows ?? 4}
            value={String(currentValue ?? "")}
            onChange={(event) => updateField(field.name, event.target.value)}
            required={field.required}
            placeholder={field.placeholder}
          />
        </label>
      );
    }

    return (
      <label
        key={field.name}
        className={`field ${["title", "summary"].includes(field.name) ? "field-full" : ""}`}
      >
        <span>{field.label}</span>
        <input
          name={field.name}
          type={field.type === "number" ? "number" : field.type}
          value={String(currentValue ?? "")}
          min={field.min}
          onChange={(event) => updateField(field.name, event.target.value)}
          required={field.required}
          placeholder={field.placeholder}
        />
      </label>
    );
  }

  return (
    <div className="editor-layout">
      <form action={submitAction} className="panel form-stack editor-main-panel">
        <div className="page-stack">
          {config.sections.map((section) => (
            <section key={section.id} className="panel nested-panel document-section">
              <div className="panel-header">
                <div>
                  <h3>{section.title}</h3>
                  <span>{section.description}</span>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => handleApplySection(section.id)}
                  disabled={!selectedHistory || applyingSectionId === section.id}
                >
                  {applyingSectionId === section.id ? "불러오는 중" : `${section.title} 불러오기`}
                </button>
              </div>
              <div className="form-grid">
                {section.fieldNames.map((fieldName) => renderField(fieldName))}
              </div>
            </section>
          ))}
        </div>

        <div className="row-actions">
          <button type="submit" name="intent" value="save" className="secondary-button">
            임시저장
          </button>
          <button type="submit" name="intent" value="submit" className="primary-button">
            저장 후 제출
          </button>
          <button type="button" className="secondary-button" onClick={handleResetBlank}>
            빈 양식으로 초기화
          </button>
        </div>
      </form>

      <aside className="panel assist-panel">
        <div className="panel-header">
          <div>
            <h3>작성 보조</h3>
            <span>최근 문서 복사, 섹션 불러오기, AI 초안을 한 곳에서 관리합니다.</span>
          </div>
        </div>

        <section className="assist-section">
          <div className="panel-header">
            <div>
              <h3>AI 초안</h3>
              <span>{aiEnabled ? "Gemini 2.5 Flash 기반" : "AI 설정 필요"}</span>
            </div>
            <button type="button" className="primary-button" onClick={handleGenerateAiDraft} disabled={!aiEnabled || loadingAi}>
              {loadingAi ? "생성 중" : "AI 초안 생성"}
            </button>
          </div>
          {!aiEnabled ? <p className="muted">GEMINI_API_KEY가 설정되어야 AI 초안 생성이 가능합니다.</p> : null}
          {aiError ? <p className="error-text">{aiError}</p> : null}
          {aiDraft ? (
            <div className="assist-preview">
              <strong>{aiDraft.title}</strong>
              <p>{aiDraft.summary}</p>
              <p className="muted">{aiDraft.generation_note}</p>
              {aiDraft.source_documents.length > 0 ? (
                <ul className="plain-list">
                  {aiDraft.source_documents.map((item) => (
                    <li key={item.id}>
                      {item.title} / {item.work_date}
                    </li>
                  ))}
                </ul>
              ) : null}
              <button type="button" className="secondary-button" onClick={handleApplyAiDraft}>
                AI 초안 전체 적용
              </button>
            </div>
          ) : null}
        </section>

        <section className="assist-section">
          <div className="panel-header">
            <div>
              <h3>최근 문서</h3>
              <span>같은 현장, 같은 문서 유형, 같은 협력사를 우선 표시합니다.</span>
            </div>
            {selectedHistory ? (
              <button type="button" className="secondary-button" onClick={handleCopyWholeDocument}>
                문서 전체 복사
              </button>
            ) : null}
          </div>
          {loadingHistory ? <p className="muted">최근 문서를 불러오는 중입니다.</p> : null}
          {historyError ? <p className="error-text">{historyError}</p> : null}
          {!loadingHistory && historyItems.length === 0 ? (
            <p className="muted">비교할 최근 문서가 아직 없습니다. 빈 양식으로 바로 작성할 수 있습니다.</p>
          ) : null}
          <div className="list-stack">
            {historyItems.map((item) => (
              <div key={item.id} className={`assist-history-item ${selectedHistoryId === item.id ? "is-selected" : ""}`}>
                <button type="button" className="assist-history-button" onClick={() => setSelectedHistoryId(item.id)}>
                  <strong>{item.title}</strong>
                  <span>
                    {item.work_date} / {item.partner_company ?? "협력사 미지정"} / {item.status}
                  </span>
                </button>
                {selectedHistoryId === item.id ? (
                  <div className="assist-history-actions">
                    <div className="chip-row">
                      {config.sections.map((section) => (
                        <button
                          key={`${item.id}-${section.id}`}
                          type="button"
                          className="secondary-button section-chip"
                          onClick={() => handleApplySection(section.id)}
                          disabled={applyingSectionId === section.id}
                        >
                          {section.title}
                        </button>
                      ))}
                    </div>
                    <p className="muted">{item.summary}</p>
                    <Link href={`/safety/${item.id}`} className="nav-link">
                      원본 문서 보기
                    </Link>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          {sectionError ? <p className="error-text">{sectionError}</p> : null}
          {mode === "edit" && initialDocument ? (
            <Link href={`/safety/new/${documentType}?source_document_id=${initialDocument.id}`} className="nav-link">
              이 문서 기준 새로 작성
            </Link>
          ) : null}
        </section>
      </aside>
    </div>
  );
}
