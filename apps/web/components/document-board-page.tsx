import Link from "next/link";

import { getSafetyDocument, getSafetyDocumentBoard } from "@/lib/api";
import type { BoardConfig } from "@/lib/document-boards";
import { documentStatusLabels, documentTypeLabels } from "@/lib/document-meta";

type DocumentBoardPageProps = {
  token: string;
  config: BoardConfig;
  params: {
    status?: string;
    delivery_status?: string;
    approval_status?: string;
    partner_company?: string;
    date_from?: string;
    date_to?: string;
    education_category?: string;
    q?: string;
    selected?: string;
  };
};

function getBoardColumns(config: BoardConfig, document: Awaited<ReturnType<typeof getSafetyDocumentBoard>>[number]) {
  const payload = document.payload as Record<string, unknown>;

  if (config.type === "tbm") {
    return [
      document.work_date,
      String(payload.work_summary ?? document.summary),
      document.partner_company ?? "미지정",
      documentStatusLabels[document.status],
      `${document.delivery_summary?.completion_rate ?? 0}%`
    ];
  }

  if (config.type === "safety_education") {
    return [
      String(payload.education_category ?? "-"),
      document.work_date,
      `${document.delivery_summary?.eligible_count ?? 0}명`,
      `${document.delivery_summary?.completion_rate ?? 0}%`,
      documentStatusLabels[document.status]
    ];
  }

  if (config.type === "hazard_notice") {
    return [
      document.title,
      String(payload.work_zone ?? "-"),
      `${document.delivery_summary?.eligible_count ?? 0}명`,
      `${document.delivery_summary?.completion_rate ?? 0}%`,
      documentStatusLabels[document.status]
    ];
  }

  if (config.type === "work_instruction") {
    return [
      String(payload.process_name ?? "-"),
      document.partner_company ?? String(payload.partner_company_name ?? "-"),
      String(payload.supervisor_name ?? "-"),
      `${document.delivery_summary?.completion_rate ?? 0}%`,
      documentStatusLabels[document.status]
    ];
  }

  if (config.type === "risk_assessment") {
    return [
      String(payload.trade ?? "-"),
      String(payload.work_type ?? "-"),
      String(payload.assessment_period ?? "-"),
      documentStatusLabels[document.status]
    ];
  }

  if (config.type === "work_plan") {
    return [
      String(payload.trade ?? "-"),
      String(payload.work_period ?? "-"),
      document.partner_company ?? "-",
      documentStatusLabels[document.status]
    ];
  }

  if (config.type === "safety_work_log") {
    return [
      document.work_date,
      String(payload.main_tasks ?? document.summary ?? "-"),
      String(payload.action_notes ?? "-"),
      documentStatusLabels[document.status]
    ];
  }

  if (config.type === "safety_inspection_log") {
    return [
      document.work_date,
      String(payload.inspection_zone ?? "-"),
      payload.action_taken ? "조치 완료" : "조치 필요",
      documentStatusLabels[document.status]
    ];
  }

  if (config.type === "patrol_inspection_log") {
    return [
      document.work_date,
      String(payload.patrol_zone ?? "-"),
      payload.improvement_actions ? "조치 완료" : "조치 필요",
      documentStatusLabels[document.status]
    ];
  }

  return [
    String(payload.work_name ?? document.title),
    String(payload.work_zone ?? "-"),
    String(payload.work_time ?? "-"),
    documentStatusLabels[document.status]
  ];
}

function getBoardHeaders(config: BoardConfig) {
  switch (config.type) {
    case "tbm":
      return ["작업일", "작업명", "협력사", "상태", "서명률"];
    case "safety_education":
      return ["교육구분", "교육일", "대상자 수", "완료율", "상태"];
    case "hazard_notice":
      return ["제목", "작업구역", "대상자 수", "확인율", "상태"];
    case "work_instruction":
      return ["공정", "협력사", "담당자", "확인율", "상태"];
    case "risk_assessment":
      return ["공종", "세부작업", "기간", "상태"];
    case "work_permit":
      return ["작업명", "구역", "시간", "승인상태"];
    case "work_plan":
      return ["공종", "작업기간", "협력사", "상태"];
    case "safety_work_log":
      return ["작업일", "주요 업무", "조치 내용", "상태"];
    case "safety_inspection_log":
      return ["작업일", "점검 구역", "조치 여부", "상태"];
    case "patrol_inspection_log":
      return ["작업일", "순회 구역", "조치 여부", "상태"];
  }
}

export async function DocumentBoardPage({ token, config, params }: DocumentBoardPageProps) {
  const search = new URLSearchParams({ type: config.type });
  if (params.status) search.set("status", params.status);
  if (params.delivery_status && config.filterMode === "delivery") search.set("delivery_status", params.delivery_status);
  if (params.approval_status && config.filterMode === "approval") search.set("approval_status", params.approval_status);
  if (params.partner_company && config.filterMode === "approval") search.set("partner_company", params.partner_company);
  if (params.date_from && (config.filterMode === "approval" || config.filterMode === "record")) search.set("date_from", params.date_from);
  if (params.date_to && (config.filterMode === "approval" || config.filterMode === "record")) search.set("date_to", params.date_to);
  if (params.education_category && config.type === "safety_education") search.set("education_category", params.education_category);
  if (params.q) search.set("q", params.q);

  const documents = await getSafetyDocumentBoard(token, search);
  const selectedBoardRow = params.selected ? documents.find((item) => item.id === params.selected) ?? null : documents[0] ?? null;
  const selectedDocument = selectedBoardRow ? await getSafetyDocument(token, selectedBoardRow.id) : null;
  const headers = getBoardHeaders(config);
  const hasFilters = Boolean(
    params.status ||
      params.delivery_status ||
      params.approval_status ||
      params.partner_company ||
      params.date_from ||
      params.date_to ||
      params.education_category ||
      params.q
  );

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">문서 게시판</p>
          <h2>{config.title}</h2>
          <p className="muted">{config.description}</p>
        </div>
        <div className="row-actions">
          <Link href={config.createHref} className="primary-button">
            {config.createLabel}
          </Link>
          <Link href="/safety" className="secondary-button">
            안전문서 현황
          </Link>
        </div>
      </section>

      <section className="panel">
        <form action={config.href} className="filter-bar">
          <select name="status" defaultValue={params.status ?? ""}>
            <option value="">전체 상태</option>
            <option value="draft">작성중</option>
            <option value="submitted">제출</option>
            <option value="approved">승인</option>
            <option value="rejected">반려</option>
          </select>
          {config.filterMode === "delivery" ? (
            <>
              <select name="delivery_status" defaultValue={params.delivery_status ?? ""}>
                <option value="">전체 이행상태</option>
                <option value="pending">미완료 있음</option>
                <option value="completed">전원 완료</option>
              </select>
              {config.type === "safety_education" ? (
                <select name="education_category" defaultValue={params.education_category ?? ""}>
                  <option value="">전체 교육구분</option>
                  <option value="신규채용">신규채용</option>
                  <option value="정기교육">정기교육</option>
                  <option value="MSDS">MSDS</option>
                  <option value="특별교육">특별교육</option>
                </select>
              ) : null}
            </>
          ) : null}
          {config.filterMode === "approval" ? (
            <>
              <input name="partner_company" placeholder="협력사명" defaultValue={params.partner_company ?? ""} />
              <input name="date_from" type="date" defaultValue={params.date_from ?? ""} />
              <input name="date_to" type="date" defaultValue={params.date_to ?? ""} />
            </>
          ) : null}
          {config.filterMode === "record" ? (
            <>
              <input name="date_from" type="date" defaultValue={params.date_from ?? ""} />
              <input name="date_to" type="date" defaultValue={params.date_to ?? ""} />
            </>
          ) : null}
          <input name="q" placeholder="제목, 요약, 협력사 검색" defaultValue={params.q ?? ""} />
          <button type="submit" className="secondary-button">
            필터 적용
          </button>
          {hasFilters ? (
            <Link href={config.href} className="nav-link">
              필터 초기화
            </Link>
          ) : null}
        </form>

        <div className="panel-grid">
          <div className="panel nested-panel">
            {documents.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {headers.map((header) => (
                        <th key={header}>{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map((document) => {
                      const columns = getBoardColumns(config, document);
                      const rowSearch = new URLSearchParams();
                      if (params.status) rowSearch.set("status", params.status);
                      if (params.delivery_status) rowSearch.set("delivery_status", params.delivery_status);
                      if (params.approval_status) rowSearch.set("approval_status", params.approval_status);
                      if (params.partner_company) rowSearch.set("partner_company", params.partner_company);
                      if (params.date_from) rowSearch.set("date_from", params.date_from);
                      if (params.date_to) rowSearch.set("date_to", params.date_to);
                      rowSearch.set("selected", document.id);
                      return (
                        <tr key={document.id}>
                          {columns.map((value, index) => (
                            <td key={`${document.id}-${index}`}>
                              {index === 0 ? (
                                <Link href={`${config.href}?${rowSearch.toString()}`}>
                                  <strong>{String(value)}</strong>
                                </Link>
                              ) : (
                                value
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <strong>등록된 문서가 없습니다.</strong>
                <p className="muted">기능이 비어 있는 것이 아니라, 아직 문서가 없거나 현재 필터와 맞는 데이터가 없습니다.</p>
                <div className="row-actions">
                  <Link href={config.createHref} className="primary-button">
                    {config.createLabel}
                  </Link>
                  {hasFilters ? (
                    <Link href={config.href} className="secondary-button">
                      필터 초기화
                    </Link>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          <div className="panel nested-panel detail-panel">
            {selectedDocument ? (
              <>
                <div className="panel-header">
                  <div>
                    <h3>{selectedDocument.title}</h3>
                    <span>
                      {documentTypeLabels[selectedDocument.document_type]} / {documentStatusLabels[selectedDocument.status]}
                    </span>
                  </div>
                  <div className="action-stack">
                    <Link href={`/safety/${selectedDocument.id}`} className="primary-button">
                      상세 보기
                    </Link>
                    <Link href={`/safety/new/${selectedDocument.document_type}?source_document_id=${selectedDocument.id}`} className="secondary-button">
                      이 문서 기준 새로 작성
                    </Link>
                  </div>
                </div>
                <ul className="plain-list">
                  <li>작업일: {selectedDocument.work_date}</li>
                  <li>협력사: {selectedDocument.partner_company ?? "미지정"}</li>
                  <li>작성자: {selectedDocument.author_name}</li>
                  <li>요약: {selectedDocument.summary}</li>
                </ul>
                {selectedBoardRow?.delivery_summary ? (
                  <div className="metrics-grid compact">
                    <article className="metric-card">
                      <span>대상자</span>
                      <strong>{selectedBoardRow.delivery_summary.eligible_count}명</strong>
                    </article>
                    <article className="metric-card">
                      <span>완료율</span>
                      <strong>{selectedBoardRow.delivery_summary.completion_rate}%</strong>
                    </article>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="empty-state">
                <strong>상세로 볼 문서가 없습니다.</strong>
                <p className="muted">목록에서 문서를 선택하거나 새 문서를 등록해 주세요.</p>
                <div className="row-actions">
                  <Link href={config.createHref} className="primary-button">
                    {config.createLabel}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
