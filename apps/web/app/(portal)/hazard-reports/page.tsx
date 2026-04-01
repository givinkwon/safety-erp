import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getHazardReport, getHazardReports, updateHazardReport } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

const statusLabels: Record<string, string> = {
  received: "접수",
  reviewing: "검토중",
  resolved: "조치완료"
};

export default async function HazardReportsPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string; selected?: string; worker_id?: string; q?: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const params = await searchParams;
  const search = new URLSearchParams();

  if (params.status) search.set("status", params.status);
  if (params.worker_id) search.set("worker_id", params.worker_id);
  if (params.q) search.set("q", params.q);

  const reports = await getHazardReports(token, search);
  const selectedReport = params.selected
    ? await getHazardReport(token, params.selected).catch(() => null)
    : reports[0] ?? null;

  async function handleStatusUpdate(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    const reportId = String(formData.get("report_id") ?? "");
    const status = String(formData.get("status") ?? "") as "received" | "reviewing" | "resolved";
    const reviewNote = String(formData.get("review_note") ?? "").trim();

    await updateHazardReport(token, reportId, {
      status,
      review_note: reviewNote || null
    });

    const nextSearch = new URLSearchParams();
    if (params.status) nextSearch.set("status", params.status);
    if (params.worker_id) nextSearch.set("worker_id", params.worker_id);
    if (params.q) nextSearch.set("q", params.q);
    nextSearch.set("selected", reportId);
    redirect(`/hazard-reports?${nextSearch.toString()}`);
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">위험신고</p>
          <h2>현장 위험신고 접수 및 처리</h2>
          <p className="muted">
            모바일에서 접수된 위험신고를 조회하고 검토중 또는 조치완료 상태로 운영합니다.
          </p>
        </div>
      </section>

      <section className="panel">
        <form className="filter-bar" action="/hazard-reports">
          <select name="status" defaultValue={params.status ?? ""}>
            <option value="">전체 상태</option>
            <option value="received">접수</option>
            <option value="reviewing">검토중</option>
            <option value="resolved">조치완료</option>
          </select>
          <input name="worker_id" placeholder="근로자 ID 필터" defaultValue={params.worker_id ?? ""} />
          <input name="q" placeholder="제목/내용/신고자 검색" defaultValue={params.q ?? ""} />
          <button type="submit" className="secondary-button">
            필터 적용
          </button>
        </form>

        <div className="split-panel">
          <div className="panel nested-panel">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>상태</th>
                    <th>제목</th>
                    <th>신고자</th>
                    <th>등록시각</th>
                    <th>최근 처리</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <span className={`badge badge-${report.status === "resolved" ? "approved" : report.status === "reviewing" ? "submitted" : "rejected"}`}>
                          {statusLabels[report.status] ?? report.status}
                        </span>
                      </td>
                      <td>
                        <Link href={`/hazard-reports?${new URLSearchParams({
                          ...(params.status ? { status: params.status } : {}),
                          ...(params.worker_id ? { worker_id: params.worker_id } : {}),
                          ...(params.q ? { q: params.q } : {}),
                          selected: report.id
                        }).toString()}`}>
                          <strong>{report.title}</strong>
                        </Link>
                        <p>{report.description}</p>
                      </td>
                      <td>{report.worker_name}</td>
                      <td>{report.created_at}</td>
                      <td>{report.reviewed_at ?? report.resolved_at ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel nested-panel detail-panel">
            {selectedReport ? (
              <>
                <div className="panel-header">
                  <div>
                    <h3>{selectedReport.title}</h3>
                    <span>{statusLabels[selectedReport.status] ?? selectedReport.status}</span>
                  </div>
                </div>

                <div className="detail-meta">
                  <div>
                    <strong>신고 내용</strong>
                    <p className="muted">{selectedReport.description}</p>
                  </div>
                  <div>
                    <strong>신고 정보</strong>
                    <ul className="plain-list">
                      <li>신고자: {selectedReport.worker_name}</li>
                      <li>근로자 ID: {selectedReport.worker_id}</li>
                      <li>현장 ID: {selectedReport.site_id}</li>
                      <li>등록시각: {selectedReport.created_at}</li>
                    </ul>
                  </div>
                  <div>
                    <strong>첨부 사진 URL</strong>
                    {selectedReport.photo_urls.length > 0 ? (
                      <div className="chip-row">
                        {selectedReport.photo_urls.map((url) => (
                          <a key={url} href={url} target="_blank" rel="noreferrer" className="secondary-button">
                            사진 열기
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="muted">첨부된 사진이 없습니다.</p>
                    )}
                  </div>
                  <div>
                    <strong>최근 처리</strong>
                    <ul className="plain-list">
                      <li>처리자: {selectedReport.reviewed_by ?? "미처리"}</li>
                      <li>처리시각: {selectedReport.reviewed_at ?? "-"}</li>
                      <li>완료시각: {selectedReport.resolved_at ?? "-"}</li>
                      <li>메모: {selectedReport.review_note ?? "없음"}</li>
                    </ul>
                  </div>
                </div>

                <form action={handleStatusUpdate} className="form-stack">
                  <input type="hidden" name="report_id" value={selectedReport.id} />
                  <div className="field">
                    <span>처리 메모</span>
                    <textarea
                      name="review_note"
                      rows={5}
                      placeholder="확인 내용이나 조치 계획을 입력하세요."
                      defaultValue={selectedReport.review_note ?? ""}
                    />
                  </div>
                  <div className="row-actions">
                    <button type="submit" name="status" value="reviewing" className="secondary-button">
                      검토중으로 변경
                    </button>
                    <button type="submit" name="status" value="resolved" className="primary-button">
                      조치완료 처리
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <p className="muted">선택된 위험신고가 없습니다.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
