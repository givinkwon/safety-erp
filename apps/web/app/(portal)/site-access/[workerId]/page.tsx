import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { checkOutWorkerAttendance, getWorker, getWorkerActivity } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function WorkerDetailPage({
  params
}: {
  params: Promise<{ workerId: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const { workerId } = await params;
  const worker = await getWorker(token, workerId);
  const activity = await getWorkerActivity(token, workerId);

  async function handleCheckOut() {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await checkOutWorkerAttendance(token, workerId);
    redirect(`/site-access/${workerId}`);
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">출입자 상세</p>
          <h2>{worker.name}</h2>
          <p className="muted">
            {worker.company} / {worker.trade} / {worker.role_label}
          </p>
        </div>
        <div className="row-actions">
          <Link href="/site-access" className="secondary-button">
            목록으로
          </Link>
          <Link href={`/site-access/messages?worker_id=${worker.id}`} className="primary-button">
            문자 발송
          </Link>
          {worker.attendance_today ? (
            <form action={handleCheckOut}>
              <button className="secondary-button" type="submit">
                출역 처리
              </button>
            </form>
          ) : null}
        </div>
      </section>

      <section className="metrics-grid compact">
        <article className="metric-card">
          <span>모바일</span>
          <strong>{worker.mobile_access_enabled ? "활성" : "비활성"}</strong>
        </article>
        <article className="metric-card">
          <span>오늘 근무상태</span>
          <strong>{worker.attendance_today ? "근무중" : worker.today_checked_out_at ? "출역완료" : "미출근"}</strong>
        </article>
        <article className="metric-card">
          <span>TBM</span>
          <strong>{worker.tbm_signed_today ? "서명" : "대기"}</strong>
        </article>
        <article className="metric-card">
          <span>교육</span>
          <strong>{worker.education_signed_today ? "완료" : "대기"}</strong>
        </article>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>기본 정보</h3>
          </div>
          <ul className="plain-list">
            <li>연락처: {worker.phone}</li>
            <li>최초 방문일: {worker.first_visit_at}</li>
            <li>최근 인증: {worker.phone_verified_at ?? "-"}</li>
            <li>오늘 출근 시각: {worker.today_checked_in_at ?? "-"}</li>
            <li>오늘 출역 시각: {worker.today_checked_out_at ?? "-"}</li>
            <li>활성 링크 만료: {worker.active_entry_expires_at ?? "-"}</li>
            <li>미해결 위험신고: {worker.hazard_report_open_count}건</li>
          </ul>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3>최근 활동</h3>
          </div>
          <div className="list-stack">
            {activity.attendance.length > 0 ? (
              activity.attendance.map((entry) => (
                <div key={`${entry.category}-${entry.recorded_at}`} className="task-row">
                  <div>
                    <strong>{entry.label}</strong>
                    <p>{entry.value}</p>
                  </div>
                  <div className="badge badge-neutral">{entry.recorded_at}</div>
                </div>
              ))
            ) : (
              <p className="muted">기록이 없습니다.</p>
            )}
          </div>
        </section>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>보호구 지급</h3>
          </div>
          <ul className="plain-list">
            {activity.ppe_issues.length > 0 ? (
              activity.ppe_issues.map((item) => (
                <li key={item.id}>
                  {item.issue_date} / {item.item_name} {item.quantity}개 / {item.issuer_name}
                </li>
              ))
            ) : (
              <li>지급 이력이 없습니다.</li>
            )}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3>특별권한</h3>
          </div>
          <ul className="plain-list">
            {activity.permissions.length > 0 ? (
              activity.permissions.map((item) => (
                <li key={item.id}>
                  {item.permission_type} / {item.starts_on} ~ {item.ends_on} / {item.approval_status}
                </li>
              ))
            ) : (
              <li>특별권한 기록이 없습니다.</li>
            )}
          </ul>
        </section>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>위험신고</h3>
          </div>
          <ul className="plain-list">
            {activity.hazard_reports.length > 0 ? (
              activity.hazard_reports.map((item) => (
                <li key={item.id}>
                  {item.created_at} / {item.title} / {item.status}
                </li>
              ))
            ) : (
              <li>신고 이력이 없습니다.</li>
            )}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3>문자 발송 이력</h3>
          </div>
          <ul className="plain-list">
            {activity.messages.length > 0 ? (
              activity.messages.map((item) => (
                <li key={item.id}>
                  {item.sent_at} / {item.message_type} / {item.status}
                </li>
              ))
            ) : (
              <li>발송 이력이 없습니다.</li>
            )}
          </ul>
        </section>
      </section>
    </div>
  );
}
