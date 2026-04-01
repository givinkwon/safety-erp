import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  checkOutWorkerAttendance,
  createCommonTask,
  createPpeIssue,
  createSpecialPermission,
  createWorkJournal,
  getCommonTasks,
  getPpeIssues,
  getSites,
  getSpecialPermissions,
  getWorkJournals,
  getWorkers,
  issueWorkerMobileEntry,
  sendWorkerMobileEntry
} from "@/lib/api";
import { QrCodeImage } from "@/components/qr-code-image";
import { SESSION_COOKIE_NAME } from "@/lib/session";

const APP_BASE_URL = process.env.NEXT_PUBLIC_APP_BASE_URL ?? "http://localhost:3000";

export default async function SiteAccessPage() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const workers = await getWorkers(token);
  const sites = await getSites(token);
  const currentSite = sites[0];
  const ppeIssues = await getPpeIssues(token);
  const permissions = await getSpecialPermissions(token);
  const workJournals = await getWorkJournals(token, currentSite?.id);
  const commonTasks = await getCommonTasks(token, currentSite?.id);

  async function handleIssueEntry(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await issueWorkerMobileEntry(token, String(formData.get("worker_id") ?? ""));
    redirect("/site-access");
  }

  async function handleSendEntry(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await sendWorkerMobileEntry(token, String(formData.get("worker_id") ?? ""));
    redirect("/site-access");
  }

  async function handleCheckOut(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await checkOutWorkerAttendance(token, String(formData.get("worker_id") ?? ""));
    redirect("/site-access");
  }

  async function handleCreatePpe(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await createPpeIssue(token, {
      worker_id: String(formData.get("worker_id") ?? ""),
      item_name: String(formData.get("item_name") ?? ""),
      quantity: Number(formData.get("quantity") ?? 1),
      issue_date: String(formData.get("issue_date") ?? ""),
      issuer_name: String(formData.get("issuer_name") ?? ""),
      note: String(formData.get("note") ?? "")
    });
    redirect("/site-access");
  }

  async function handleCreatePermission(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await createSpecialPermission(token, {
      worker_id: String(formData.get("worker_id") ?? ""),
      permission_type: String(formData.get("permission_type") ?? ""),
      starts_on: String(formData.get("starts_on") ?? ""),
      ends_on: String(formData.get("ends_on") ?? ""),
      approval_status: String(formData.get("approval_status") ?? ""),
      note: String(formData.get("note") ?? "")
    });
    redirect("/site-access");
  }

  async function handleCreateJournal(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await createWorkJournal(token, {
      site_id: String(formData.get("site_id") ?? ""),
      work_date: String(formData.get("work_date") ?? ""),
      trade: String(formData.get("trade") ?? ""),
      zone: String(formData.get("zone") ?? ""),
      workforce_count: Number(formData.get("workforce_count") ?? 0),
      equipment: String(formData.get("equipment") ?? ""),
      partner_company: String(formData.get("partner_company") ?? ""),
      work_details: String(formData.get("work_details") ?? ""),
      hazard_notes: String(formData.get("hazard_notes") ?? ""),
      issue_notes: String(formData.get("issue_notes") ?? ""),
      special_notes: String(formData.get("special_notes") ?? ""),
      action_notes: String(formData.get("action_notes") ?? "")
    });
    redirect("/site-access");
  }

  async function handleCreateCommonTask(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await createCommonTask(token, {
      site_id: String(formData.get("site_id") ?? ""),
      task_date: String(formData.get("task_date") ?? ""),
      category: String(formData.get("category") ?? ""),
      title: String(formData.get("title") ?? ""),
      notes: String(formData.get("notes") ?? ""),
      owner_name: String(formData.get("owner_name") ?? ""),
      due_date: String(formData.get("due_date") ?? ""),
      status: String(formData.get("status") ?? "open")
    });
    redirect("/site-access");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">출입자/현장관리</p>
          <h2>출입자 및 현장 운영 관리</h2>
          <p className="muted">
            출입자 상태, 모바일 진입, 교육·TBM 이행, 현장 운영 기록을 함께 관리합니다.
          </p>
        </div>
        <div className="row-actions">
          <Link href="/site-access/messages" className="secondary-button">
            문자 발송 화면
          </Link>
        </div>
      </section>

      <section className="panel" id="workers">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>이름</th>
                <th>연락처</th>
                <th>직종</th>
                <th>소속</th>
                <th>모바일</th>
                <th>교육</th>
                <th>TBM</th>
                <th>근무상태</th>
                <th>신고</th>
                <th>진입 링크</th>
              </tr>
            </thead>
            <tbody>
              {workers.map((worker) => (
                <tr key={worker.id}>
                  <td>
                    <strong>
                      <Link href={`/site-access/${worker.id}`}>{worker.name}</Link>
                    </strong>
                    <p>최초 방문 {worker.first_visit_at}</p>
                  </td>
                  <td>{worker.phone}</td>
                  <td>{worker.trade}</td>
                  <td>{worker.company}</td>
                  <td>
                    <span className={`badge ${worker.mobile_access_enabled ? "badge-approved" : "badge-neutral"}`}>
                      {worker.mobile_access_enabled ? "활성" : "비활성"}
                    </span>
                    <p>{worker.phone_verified_at ? `최근 인증 ${worker.phone_verified_at}` : "미인증"}</p>
                  </td>
                  <td>
                    <span className={`badge ${worker.education_signed_today ? "badge-approved" : "badge-rejected"}`}>
                      {worker.education_signed_today ? "오늘 완료" : "미완료"}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${worker.tbm_signed_today ? "badge-approved" : "badge-rejected"}`}>
                      {worker.tbm_signed_today ? "서명 완료" : "필요"}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        worker.attendance_today
                          ? "badge-approved"
                          : worker.today_checked_out_at
                            ? "badge-submitted"
                            : "badge-neutral"
                      }`}
                    >
                      {worker.attendance_today ? "근무중" : worker.today_checked_out_at ? "출역완료" : "미출근"}
                    </span>
                    <p>
                      {worker.attendance_today && worker.today_checked_in_at
                        ? `${worker.today_check_in_source ?? "mobile"} 체크인 ${worker.today_checked_in_at}`
                        : worker.today_checked_out_at
                          ? `출역 ${worker.today_checked_out_at}`
                          : "기록 없음"}
                    </p>
                    {worker.attendance_today ? (
                      <form action={handleCheckOut}>
                        <input type="hidden" name="worker_id" value={worker.id} />
                        <button className="secondary-button" type="submit">
                          출역 처리
                        </button>
                      </form>
                    ) : null}
                  </td>
                  <td>
                    <Link href={worker.hazard_report_open_count > 0 ? `/hazard-reports?worker_id=${worker.id}` : "/hazard-reports"}>
                      <span className={`badge ${worker.hazard_report_open_count > 0 ? "badge-submitted" : "badge-neutral"}`}>
                        {worker.hazard_report_open_count > 0 ? `${worker.hazard_report_open_count}건` : "없음"}
                      </span>
                    </Link>
                  </td>
                  <td>
                    <div className="action-stack">
                      <form action={handleIssueEntry}>
                        <input type="hidden" name="worker_id" value={worker.id} />
                        <button className="secondary-button" type="submit">
                          링크 발급
                        </button>
                      </form>
                      <form action={handleSendEntry}>
                        <input type="hidden" name="worker_id" value={worker.id} />
                        <button className="primary-button" type="submit">
                          문자 발송
                        </button>
                      </form>
                      {worker.active_entry_url ? (
                        <>
                          <Link href={worker.active_entry_url} className="nav-link">
                            링크 열기
                          </Link>
                          <QrCodeImage value={`${APP_BASE_URL}${worker.active_entry_url}`} />
                          <p>만료 {worker.active_entry_expires_at ?? "-"}</p>
                        </>
                      ) : (
                        <p>활성 링크 없음</p>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel-grid">
        <section className="panel" id="ppe">
          <div className="panel-header">
            <h3>보호구 지급</h3>
            <span>출입자별 지급 이력</span>
          </div>
          <form action={handleCreatePpe} className="form-stack">
            <div className="form-grid">
              <label className="field">
                <span>근로자</span>
                <select name="worker_id" required>
                  {workers.map((worker) => (
                    <option key={worker.id} value={worker.id}>
                      {worker.name} / {worker.company}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>품목</span>
                <input name="item_name" placeholder="안전모" required />
              </label>
              <label className="field">
                <span>수량</span>
                <input name="quantity" type="number" min="1" defaultValue="1" required />
              </label>
              <label className="field">
                <span>지급일</span>
                <input name="issue_date" type="date" required />
              </label>
              <label className="field">
                <span>지급자</span>
                <input name="issuer_name" placeholder="이윤범" required />
              </label>
              <label className="field field-full">
                <span>비고</span>
                <textarea name="note" rows={3} />
              </label>
            </div>
            <div className="row-actions">
              <button className="primary-button" type="submit">지급 등록</button>
            </div>
          </form>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>근로자</th>
                  <th>품목</th>
                  <th>수량</th>
                  <th>지급일</th>
                  <th>지급자</th>
                </tr>
              </thead>
              <tbody>
                {ppeIssues.map((item) => (
                  <tr key={item.id}>
                    <td>{item.worker_name}</td>
                    <td>{item.item_name}</td>
                    <td>{item.quantity}</td>
                    <td>{item.issue_date}</td>
                    <td>{item.issuer_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel" id="permissions">
          <div className="panel-header">
            <h3>출입자 특별권한</h3>
            <span>야간 작업 등 특별 권한 관리</span>
          </div>
          <form action={handleCreatePermission} className="form-stack">
            <div className="form-grid">
              <label className="field">
                <span>근로자</span>
                <select name="worker_id" required>
                  {workers.map((worker) => (
                    <option key={worker.id} value={worker.id}>
                      {worker.name} / {worker.company}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>권한 종류</span>
                <input name="permission_type" placeholder="야간작업 출입" required />
              </label>
              <label className="field">
                <span>시작일</span>
                <input name="starts_on" type="date" required />
              </label>
              <label className="field">
                <span>종료일</span>
                <input name="ends_on" type="date" required />
              </label>
              <label className="field">
                <span>승인 상태</span>
                <select name="approval_status" defaultValue="approved">
                  <option value="approved">approved</option>
                  <option value="pending">pending</option>
                  <option value="rejected">rejected</option>
                </select>
              </label>
              <label className="field field-full">
                <span>비고</span>
                <textarea name="note" rows={3} />
              </label>
            </div>
            <div className="row-actions">
              <button className="primary-button" type="submit">권한 등록</button>
            </div>
          </form>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>근로자</th>
                  <th>권한</th>
                  <th>기간</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {permissions.map((item) => (
                  <tr key={item.id}>
                    <td>{item.worker_name}</td>
                    <td>{item.permission_type}</td>
                    <td>{item.starts_on} ~ {item.ends_on}</td>
                    <td>{item.approval_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </section>

      <section className="panel-grid">
        <section className="panel" id="work-journal">
          <div className="panel-header">
            <h3>작업일보</h3>
            <span>공정/장비/이슈 기록</span>
          </div>
          <form action={handleCreateJournal} className="form-stack">
            <input type="hidden" name="site_id" value={currentSite?.id ?? ""} />
            <div className="form-grid">
              <label className="field">
                <span>작업일</span>
                <input name="work_date" type="date" required />
              </label>
              <label className="field">
                <span>공정</span>
                <input name="trade" placeholder="설비" required />
              </label>
              <label className="field">
                <span>인원</span>
                <input name="workforce_count" type="number" min="0" defaultValue="0" required />
              </label>
              <label className="field">
                <span>층/구역</span>
                <input name="zone" placeholder="11층 복도" />
              </label>
              <label className="field">
                <span>협력사</span>
                <input name="partner_company" placeholder="한길설비" />
              </label>
              <label className="field field-full">
                <span>장비</span>
                <textarea name="equipment" rows={2} required />
              </label>
              <label className="field field-full">
                <span>작업내용</span>
                <textarea name="work_details" rows={3} />
              </label>
              <label className="field field-full">
                <span>위험요소</span>
                <textarea name="hazard_notes" rows={3} />
              </label>
              <label className="field field-full">
                <span>이슈</span>
                <textarea name="issue_notes" rows={3} required />
              </label>
              <label className="field field-full">
                <span>특이사항</span>
                <textarea name="special_notes" rows={3} />
              </label>
              <label className="field field-full">
                <span>조치</span>
                <textarea name="action_notes" rows={3} required />
              </label>
            </div>
            <div className="row-actions">
              <button className="primary-button" type="submit">작업일보 저장</button>
            </div>
          </form>
          <div className="list-stack">
            {workJournals.map((item) => (
              <div key={item.id} className="task-row">
                <div>
                  <strong>
                    <Link href={`/site-access/work-journal/${item.id}`}>{item.trade} / {item.work_date}</Link>
                  </strong>
                  <p>{item.zone ?? "구역 미입력"} / {item.partner_company ?? "협력사 미입력"}</p>
                  <p>{item.issue_notes}</p>
                </div>
                <div className="badge badge-neutral">{item.workforce_count}명</div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel" id="common-tasks">
          <div className="panel-header">
            <h3>공통업무</h3>
            <span>현장 전달사항과 공통 메모</span>
          </div>
          <form action={handleCreateCommonTask} className="form-stack">
            <input type="hidden" name="site_id" value={currentSite?.id ?? ""} />
            <div className="form-grid">
              <label className="field">
                <span>일자</span>
                <input name="task_date" type="date" required />
              </label>
              <label className="field">
                <span>분류</span>
                <input name="category" placeholder="전달사항" required />
              </label>
              <label className="field">
                <span>담당자</span>
                <input name="owner_name" placeholder="이윤범" required />
              </label>
              <label className="field">
                <span>마감일</span>
                <input name="due_date" type="date" />
              </label>
              <label className="field">
                <span>상태</span>
                <select name="status" defaultValue="open">
                  <option value="open">open</option>
                  <option value="in_progress">in_progress</option>
                  <option value="done">done</option>
                </select>
              </label>
              <label className="field field-full">
                <span>제목</span>
                <input name="title" required />
              </label>
              <label className="field field-full">
                <span>내용</span>
                <textarea name="notes" rows={4} required />
              </label>
            </div>
            <div className="row-actions">
              <button className="primary-button" type="submit">공통업무 저장</button>
            </div>
          </form>
          <div className="list-stack">
            {commonTasks.map((item) => (
              <div key={item.id} className="task-row">
                <div>
                  <strong>
                    <Link href={`/site-access/common-tasks/${item.id}`}>{item.title}</Link>
                  </strong>
                  <p>{item.notes}</p>
                </div>
                <div>
                  <div className="badge badge-neutral">{item.category}</div>
                  <p>{item.status ?? "open"}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </section>
    </div>
  );
}
