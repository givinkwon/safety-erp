import { cookies } from "next/headers";

import { PrintButton } from "@/components/print-button";
import { getSites, getStatisticsGradeFiltered, getStatisticsSummaryFiltered } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function StatisticsGradePage({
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
  const [summary, grade] = await Promise.all([getStatisticsSummaryFiltered(token, params), getStatisticsGradeFiltered(token, params)]);

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">안전 활동 등급</p>
          <h2>{grade.grade} 등급</h2>
          <p className="muted">현재 통계 수치를 기준으로 자동 산출한 운영 등급입니다.</p>
        </div>
        <PrintButton />
      </section>

      <form className="panel filter-bar" action="/statistics/grade">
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
          등급 재계산
        </button>
      </form>

      <section className="metrics-grid">
        <article className="metric-card">
          <span>총점</span>
          <strong>{grade.score}</strong>
        </article>
        <article className="metric-card">
          <span>TBM 서명률</span>
          <strong>{grade.tbm_signed_rate}%</strong>
        </article>
        <article className="metric-card">
          <span>교육 완료율</span>
          <strong>{grade.education_completion_rate}%</strong>
        </article>
        <article className="metric-card">
          <span>공지 확인율</span>
          <strong>{grade.notice_ack_rate}%</strong>
        </article>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>감점/유지 요소</h3>
          </div>
          <ul className="plain-list">
            <li>미해결 위험신고: {grade.unresolved_hazard_reports}건</li>
            <li>점검 기록률: {grade.inspection_record_rate}%</li>
            <li>총 등록 근로자: {summary.workers_total}명</li>
            <li>금일 출역 인원: {summary.attendance_today}명</li>
          </ul>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3>운영 해석</h3>
          </div>
          <ul className="plain-list">
            <li>{grade.score >= 90 ? "현장 운영이 매우 안정적입니다." : "핵심 문서와 확인 흐름 보강이 필요합니다."}</li>
            <li>TBM, 교육, 공지 확인율은 등급 핵심 지표로 사용됩니다.</li>
            <li>위험신고 미해결 건은 즉시 등급에 반영됩니다.</li>
          </ul>
        </section>
      </section>
    </div>
  );
}
