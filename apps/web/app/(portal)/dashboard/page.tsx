import Link from "next/link";
import { cookies } from "next/headers";

import { getDashboard } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function DashboardPage() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const dashboard = await getDashboard(token);

  return (
    <div className="page-stack">
      <section className="hero-card">
        <div>
          <p className="eyebrow">현장 운영 현황</p>
          <h2>{dashboard.site.name}</h2>
          <p className="muted">
            금일 출역, 결재 대기, 문서 처리와 위험 이슈를 한 화면에서 확인합니다.
          </p>
        </div>
        <div className="hero-status">
          <span>위치</span>
          <strong>{dashboard.site.location}</strong>
          <span>상태</span>
          <strong>{dashboard.site.status}</strong>
        </div>
      </section>

      <section className="metrics-grid">
        <Link href="/site-access" className="metric-card metric-link-card">
          <span>오늘 출역</span>
          <strong>{dashboard.stats.today_workers}명</strong>
        </Link>
        <Link href="/approvals" className="metric-card metric-link-card">
          <span>미결재 문서</span>
          <strong>{dashboard.stats.pending_approvals}건</strong>
        </Link>
        <Link href="/safety?status=draft" className="metric-card metric-link-card">
          <span>작성중 문서</span>
          <strong>{dashboard.stats.draft_documents}건</strong>
        </Link>
        <Link href="/hazard-reports" className="metric-card metric-link-card">
          <span>위험 알림</span>
          <strong>{dashboard.stats.hazard_alerts}건</strong>
        </Link>
        <Link href="/safety/notices?delivery_status=pending" className="metric-card metric-link-card">
          <span>공지 미확인</span>
          <strong>{dashboard.stats.unacknowledged_notices}건</strong>
        </Link>
        <Link href="/safety/tbm?delivery_status=pending" className="metric-card metric-link-card">
          <span>TBM 미서명</span>
          <strong>{dashboard.stats.unsigned_tbm}건</strong>
        </Link>
        <Link href="/safety/educations?delivery_status=pending" className="metric-card metric-link-card">
          <span>교육 미이수</span>
          <strong>{dashboard.stats.incomplete_education}건</strong>
        </Link>
        <Link href="/statistics" className="metric-card metric-link-card">
          <span>안전 활동 통계</span>
          <strong>바로가기</strong>
        </Link>
      </section>

      <section className="panel-grid">
        <article className="panel">
          <div className="panel-header">
            <h3>금일 작업 요약</h3>
            <span>등록된 문서 기준 현장 작업 현황</span>
          </div>
          <div className="list-stack">
            {dashboard.today_tasks.map((task) => (
              <div key={`${task.team}-${task.zone}`} className="task-row">
                <div>
                  <strong>{task.team}</strong>
                  <p>{task.summary}</p>
                </div>
                <div className={`badge badge-${task.risk_level}`}>{task.zone}</div>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <h3>최근 공지</h3>
            <span>최근 등록된 현장 및 본사 공지</span>
          </div>
          <div className="list-stack">
            {dashboard.recent_announcements.map((announcement) => (
              <div key={announcement.id} className="task-row">
                <div>
                  <strong>{announcement.title}</strong>
                  <p>{announcement.created_at}</p>
                </div>
                <div className="badge badge-neutral">
                  {announcement.scope === "site" ? "현장" : "본사"}
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
