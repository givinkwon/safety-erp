import Link from "next/link";
import { cookies } from "next/headers";

import { getSafetyDocuments } from "@/lib/api";
import { boardConfigs, boardOrder } from "@/lib/document-boards";
import { documentTypeLabels } from "@/lib/document-meta";
import { SESSION_COOKIE_NAME } from "@/lib/session";

const createLinks: Array<{ href: string; label: string }> = [
  { href: "/safety/new/tbm", label: "TBM 작성" },
  { href: "/safety/new/hazard_notice", label: "유해·위험 공지" },
  { href: "/safety/new/safety_education", label: "안전 교육 서류" },
  { href: "/safety/new/safety_work_log", label: "안전 업무 일지" },
  { href: "/safety/new/safety_inspection_log", label: "안전 점검 일지" },
  { href: "/safety/new/patrol_inspection_log", label: "순회 점검 일지" },
  { href: "/safety/new/risk_assessment", label: "위험성평가 작성" },
  { href: "/safety/new/work_permit", label: "작업허가서 작성" },
  { href: "/safety/new/work_plan", label: "작업계획서 작성" },
  { href: "/safety/new/work_instruction", label: "작업지시서 작성" },
  { href: "/safety/new/checklist", label: "체크리스트 운영" }
];

export default async function SafetyPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const params = await searchParams;
  const search = new URLSearchParams();
  if (params.status) search.set("status", params.status);

  const documents = (await getSafetyDocuments(token, search)).filter((document) => document.document_type !== "checklist");
  const boardCounts = Object.fromEntries(boardOrder.map((type) => [type, documents.filter((document) => document.document_type === type).length]));
  const totalManagedDocuments = boardOrder.reduce((count, type) => count + (boardCounts[type] ?? 0), 0);

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">안전문서</p>
          <h2>안전문서 현황</h2>
          <p className="muted">
            문서별 게시판으로 이동해 목록, 상세, 이행현황을 관리하고 이 화면에서는 전체 현황만 확인합니다.
          </p>
        </div>
        <div className="action-stack">
          {createLinks.slice(0, 10).map((item, index) => (
            <Link key={item.href} href={item.href} className={index === 0 ? "primary-button" : "secondary-button"}>
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="metrics-grid compact">
          <article className="metric-card">
            <span>관리 문서 수</span>
            <strong>{totalManagedDocuments}건</strong>
          </article>
          {boardOrder.map((type) => (
            <Link key={type} href={boardConfigs[type].href} className="metric-card metric-link-card">
              <span>{documentTypeLabels[type]}</span>
              <strong>{boardCounts[type]}건</strong>
            </Link>
          ))}
        </div>
        <form className="filter-bar" action="/safety">
          <select name="status" defaultValue={params.status ?? ""}>
            <option value="">전체 상태</option>
            <option value="draft">작성중</option>
            <option value="submitted">제출</option>
            <option value="approved">승인</option>
            <option value="rejected">반려</option>
          </select>
          <button type="submit" className="secondary-button">
            필터 적용
          </button>
        </form>
        <div className="panel-grid">
          <div className="panel nested-panel">
            <div className="panel-header">
              <h3>문서별 게시판</h3>
              <span>레거시 운영 흐름에 맞춘 분리형 목록</span>
            </div>
            <div className="list-stack">
              {boardOrder.map((type) => (
                <Link key={type} href={boardConfigs[type].href} className="task-row">
                  <div>
                    <strong>{boardConfigs[type].title}</strong>
                    <p>{boardConfigs[type].description}</p>
                  </div>
                  <div className="badge badge-neutral">{boardCounts[type]}건</div>
                </Link>
              ))}
            </div>
          </div>
          <div className="panel nested-panel detail-panel">
            <div className="panel-header">
              <h3>최근 등록 문서</h3>
              <span>상태 필터 기준 최근 문서</span>
            </div>
            <div className="list-stack">
              {documents.slice(0, 8).map((document) => (
                <Link key={document.id} href={`/safety/${document.id}`} className="task-row">
                  <div>
                    <strong>{document.title}</strong>
                    <p>
                      {documentTypeLabels[document.document_type]} / {document.work_date}
                    </p>
                  </div>
                  <div className="badge badge-neutral">{document.author_name}</div>
                </Link>
              ))}
              {documents.length === 0 ? <p className="muted">조건에 맞는 문서가 없습니다.</p> : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
