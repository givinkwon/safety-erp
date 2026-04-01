import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createSpecialPermission, getSpecialPermissions, getWorkers } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function SiteAccessPermissionsPage() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const [workers, permissions] = await Promise.all([getWorkers(token), getSpecialPermissions(token)]);
  const selected = permissions[0] ?? null;

  async function handleCreatePermission(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await createSpecialPermission(token, {
      worker_id: String(formData.get("worker_id") ?? ""),
      permission_type: String(formData.get("permission_type") ?? ""),
      starts_on: String(formData.get("starts_on") ?? ""),
      ends_on: String(formData.get("ends_on") ?? ""),
      approval_status: String(formData.get("approval_status") ?? ""),
      note: String(formData.get("note") ?? ""),
    });
    redirect("/site-access/permissions");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">특별권한</p>
          <h2>특별 출입 및 작업 권한 관리</h2>
          <p className="muted">근로자별 특별권한의 기간과 승인 상태를 관리하고 근로자 상세 이력과 연결합니다.</p>
        </div>
        <div className="row-actions">
          <Link href="/site-access" className="secondary-button">
            출입자 및 출역
          </Link>
        </div>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>특별권한 등록</h3>
              <span>기간과 승인 상태를 입력합니다.</span>
            </div>
          </div>
          <form action={handleCreatePermission} className="form-grid">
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
              <span>승인상태</span>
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
            <div className="row-actions">
              <button type="submit" className="primary-button">
                권한 등록
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>권한 이력</h3>
              <span>{permissions.length}건</span>
            </div>
          </div>
          <div className="panel-grid">
            <section className="panel nested-panel">
              <div className="list-stack">
                {permissions.map((permission) => (
                  <div key={permission.id} className="task-row">
                    <div>
                      <strong>
                        <Link href={`/site-access/${permission.worker_id}`}>{permission.worker_name}</Link>
                      </strong>
                      <p>{permission.permission_type}</p>
                      <p>{permission.starts_on} ~ {permission.ends_on}</p>
                    </div>
                    <span className={`badge ${permission.approval_status === "approved" ? "badge-approved" : permission.approval_status === "pending" ? "badge-submitted" : "badge-rejected"}`}>
                      {permission.approval_status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel nested-panel detail-panel">
              {selected ? (
                <>
                  <div className="panel-header">
                    <div>
                      <h3>{selected.worker_name}</h3>
                      <span>{selected.permission_type}</span>
                    </div>
                    <Link href={`/site-access/${selected.worker_id}`} className="primary-button">
                      근로자 상세
                    </Link>
                  </div>
                  <ul className="plain-list">
                    <li>권한 종류: {selected.permission_type}</li>
                    <li>적용기간: {selected.starts_on} ~ {selected.ends_on}</li>
                    <li>승인상태: {selected.approval_status}</li>
                    <li>비고: {selected.note ?? "-"}</li>
                  </ul>
                </>
              ) : (
                <p className="muted">등록된 특별권한 이력이 없습니다.</p>
              )}
            </section>
          </div>
        </section>
      </section>
    </div>
  );
}
