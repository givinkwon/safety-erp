import { cookies } from "next/headers";

import { PrintButton } from "@/components/print-button";
import { getSites, getStatisticsSummaryFiltered } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function StatisticsPage({
  searchParams
}: {
  searchParams?: Promise<{ site_id?: string; date_from?: string; date_to?: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const sites = await getSites(token);
  const currentSiteId = sites[0]?.id ?? "";
  const search = await searchParams;
  const params = new URLSearchParams();
  params.set("site_id", search?.site_id ?? currentSiteId);
  if (search?.date_from) params.set("date_from", search.date_from);
  if (search?.date_to) params.set("date_to", search.date_to);
  const summary = await getStatisticsSummaryFiltered(token, params);

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">통계</p>
          <h2>안전 활동 통계</h2>
          <p className="muted">TBM, 교육, 공지 확인, 점검 활동, 위험신고를 현장 운영 기준으로 집계합니다.</p>
        </div>
        <PrintButton />
      </section>

      <form className="panel filter-bar" action="/statistics">
        <select name="site_id" defaultValue={search?.site_id ?? currentSiteId}>
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>
        <input type="date" name="date_from" defaultValue={search?.date_from ?? ""} />
        <input type="date" name="date_to" defaultValue={search?.date_to ?? ""} />
        <button type="submit" className="secondary-button">
          집계 갱신
        </button>
      </form>

      <section className="metrics-grid">
        <article className="metric-card">
          <span>TBM 서명률</span>
          <strong>{summary.tbm_signed_rate}%</strong>
        </article>
        <article className="metric-card">
          <span>교육 완료율</span>
          <strong>{summary.education_completion_rate}%</strong>
        </article>
        <article className="metric-card">
          <span>공지 확인율</span>
          <strong>{summary.notice_ack_rate}%</strong>
        </article>
        <article className="metric-card">
          <span>미해결 위험신고</span>
          <strong>{summary.unresolved_hazard_reports}건</strong>
        </article>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>현장 요약</h3>
          </div>
          <ul className="plain-list">
            <li>총 등록 근로자: {summary.workers_total}명</li>
            <li>금일 출역: {summary.attendance_today}명</li>
            <li>전체 문서: {summary.documents_total}건</li>
            <li>결재 대기 문서: {summary.documents_pending}건</li>
          </ul>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3>기록 현황</h3>
          </div>
          <ul className="plain-list">
            <li>금일 안전 점검 일지: {summary.inspection_logs_today}건</li>
            <li>금일 순회 점검 일지: {summary.patrol_logs_today}건</li>
          </ul>
        </section>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>출역 인원 추이</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>일자</th>
                <th>출역 인원</th>
              </tr>
            </thead>
            <tbody>
              {summary.attendance_trend.map((entry) => (
                <tr key={entry.date}>
                  <td>{entry.date}</td>
                  <td>{entry.count}명</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
