import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { PrintButton } from "@/components/print-button";
import { createBaseDocument, getBaseDocumentSummary, getBaseDocuments, getSites, updateBaseDocument } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function AdminDocsPage({
  searchParams
}: {
  searchParams?: Promise<{ status?: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const sites = await getSites(token);
  const siteId = sites[0]?.id ?? "";
  const [documents, summary, search] = await Promise.all([getBaseDocuments(token, siteId), getBaseDocumentSummary(token, siteId), searchParams]);
  const filteredDocuments = documents.filter((item) => !search?.status || item.status === search.status);
  const selected = filteredDocuments[0] ?? null;

  async function handleCreate(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await createBaseDocument(token, {
      site_id: String(formData.get("site_id") ?? ""),
      title: String(formData.get("title") ?? ""),
      status: String(formData.get("status") ?? "ready"),
      owner_name: String(formData.get("owner_name") ?? ""),
      note: String(formData.get("note") ?? "")
    });
    redirect("/admin-docs");
  }

  async function handleUpdate(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await updateBaseDocument(token, String(formData.get("document_id") ?? ""), {
      title: String(formData.get("title") ?? ""),
      status: String(formData.get("status") ?? ""),
      owner_name: String(formData.get("owner_name") ?? ""),
      note: String(formData.get("note") ?? "")
    });
    redirect("/admin-docs");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">안전 기본 서류</p>
          <h2>기본 서류 현황 보드</h2>
          <p className="muted">보유 여부, 최근 업데이트일, 담당자, 비고를 기준으로 기본 서류를 관리합니다.</p>
        </div>
        <PrintButton />
      </section>

      <section className="metrics-grid compact">
        <article className="metric-card">
          <span>정상</span>
          <strong>{summary.ready}건</strong>
        </article>
        <article className="metric-card">
          <span>갱신 필요</span>
          <strong>{summary.needs_update}건</strong>
        </article>
        <article className="metric-card">
          <span>누락</span>
          <strong>{summary.missing}건</strong>
        </article>
        <article className="metric-card">
          <span>전체</span>
          <strong>{summary.total}건</strong>
        </article>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>서류 항목 등록</h3>
          </div>
          <form action={handleCreate} className="form-stack">
            <input type="hidden" name="site_id" value={siteId} />
            <div className="form-grid">
              <label className="field">
                <span>서류명</span>
                <input name="title" placeholder="비상연락망" required />
              </label>
              <label className="field">
                <span>상태</span>
                <select name="status" defaultValue="ready">
                  <option value="ready">ready</option>
                  <option value="needs_update">needs_update</option>
                  <option value="missing">missing</option>
                </select>
              </label>
              <label className="field">
                <span>담당자</span>
                <input name="owner_name" placeholder="이윤범" required />
              </label>
              <label className="field field-full">
                <span>비고</span>
                <textarea name="note" rows={3} />
              </label>
            </div>
            <div className="row-actions">
              <button className="primary-button" type="submit">
                항목 등록
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3>현재 현황</h3>
          </div>
          <form className="filter-bar" action="/admin-docs">
            <select name="status" defaultValue={search?.status ?? ""}>
              <option value="">전체 상태</option>
              <option value="ready">ready</option>
              <option value="needs_update">needs_update</option>
              <option value="missing">missing</option>
            </select>
            <button type="submit" className="secondary-button">
              필터 적용
            </button>
          </form>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>서류명</th>
                  <th>상태</th>
                  <th>업데이트일</th>
                  <th>담당자</th>
                  <th>비고</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocuments.map((item) => (
                  <tr key={item.id}>
                    <td>{item.title}</td>
                    <td>{item.status}</td>
                    <td>{item.updated_at}</td>
                    <td>{item.owner_name}</td>
                    <td>{item.note ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </section>

      {selected ? (
        <section className="panel">
          <div className="panel-header">
            <h3>선택 항목 수정</h3>
          </div>
          <form action={handleUpdate} className="form-stack">
            <input type="hidden" name="document_id" value={selected.id} />
            <div className="form-grid">
              <label className="field">
                <span>서류명</span>
                <input name="title" defaultValue={selected.title} required />
              </label>
              <label className="field">
                <span>상태</span>
                <select name="status" defaultValue={selected.status}>
                  <option value="ready">ready</option>
                  <option value="needs_update">needs_update</option>
                  <option value="missing">missing</option>
                </select>
              </label>
              <label className="field">
                <span>담당자</span>
                <input name="owner_name" defaultValue={selected.owner_name} required />
              </label>
              <label className="field field-full">
                <span>비고</span>
                <textarea name="note" rows={3} defaultValue={selected.note ?? ""} />
              </label>
            </div>
            <div className="row-actions">
              <button className="primary-button" type="submit">
                수정 저장
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
