import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createPpeIssue, getPpeIssues, getWorkers } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function SiteAccessPpePage() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const [workers, issues] = await Promise.all([getWorkers(token), getPpeIssues(token)]);
  const selected = issues[0] ?? null;

  async function handleCreatePpe(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await createPpeIssue(token, {
      worker_id: String(formData.get("worker_id") ?? ""),
      item_name: String(formData.get("item_name") ?? ""),
      quantity: Number(formData.get("quantity") ?? 1),
      issue_date: String(formData.get("issue_date") ?? ""),
      issuer_name: String(formData.get("issuer_name") ?? ""),
      note: String(formData.get("note") ?? ""),
    });
    redirect("/site-access/ppe");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">보호구 지급</p>
          <h2>지급 이력 및 신규 등록</h2>
          <p className="muted">근로자별 보호구 지급 이력을 확인하고 신규 지급 내역을 바로 등록합니다.</p>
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
              <h3>신규 지급 등록</h3>
              <span>지급 대상, 품목, 수량을 입력합니다.</span>
            </div>
          </div>
          <form action={handleCreatePpe} className="form-grid">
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
              <span>지급품목</span>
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
            <div className="row-actions">
              <button type="submit" className="primary-button">
                지급 등록
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>지급 이력</h3>
              <span>{issues.length}건</span>
            </div>
          </div>
          <div className="panel-grid">
            <section className="panel nested-panel">
              <div className="list-stack">
                {issues.map((issue) => (
                  <div key={issue.id} className="task-row">
                    <div>
                      <strong>
                        <Link href={`/site-access/${issue.worker_id}`}>{issue.worker_name}</Link>
                      </strong>
                      <p>{issue.item_name} / {issue.quantity}개 / {issue.issue_date}</p>
                      <p>{issue.note ?? "-"}</p>
                    </div>
                    <span className="badge badge-neutral">{issue.issuer_name}</span>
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
                      <span>{selected.item_name}</span>
                    </div>
                    <Link href={`/site-access/${selected.worker_id}`} className="primary-button">
                      근로자 상세
                    </Link>
                  </div>
                  <ul className="plain-list">
                    <li>지급품목: {selected.item_name}</li>
                    <li>수량: {selected.quantity}</li>
                    <li>지급일: {selected.issue_date}</li>
                    <li>지급자: {selected.issuer_name}</li>
                    <li>비고: {selected.note ?? "-"}</li>
                  </ul>
                </>
              ) : (
                <p className="muted">등록된 지급 이력이 없습니다.</p>
              )}
            </section>
          </div>
        </section>
      </section>
    </div>
  );
}
