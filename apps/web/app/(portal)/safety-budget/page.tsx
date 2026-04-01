import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { PrintButton } from "@/components/print-button";
import { createSafetyBudget, getSafetyBudget, getSafetyBudgetSummary, getSites, updateSafetyBudget } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function SafetyBudgetPage({
  searchParams
}: {
  searchParams?: Promise<{ month?: string; status?: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const sites = await getSites(token);
  const siteId = sites[0]?.id ?? "";
  const [items, summary, search] = await Promise.all([getSafetyBudget(token, siteId), getSafetyBudgetSummary(token, siteId), searchParams]);
  const filteredItems = items.filter((item) => {
    if (search?.month && item.month !== search.month) return false;
    if (search?.status && item.status !== search.status) return false;
    return true;
  });
  const selected = filteredItems[0] ?? null;

  async function handleCreate(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await createSafetyBudget(token, {
      site_id: String(formData.get("site_id") ?? ""),
      month: String(formData.get("month") ?? ""),
      category: String(formData.get("category") ?? ""),
      status: String(formData.get("status") ?? "active"),
      budget_amount: Number(formData.get("budget_amount") ?? 0),
      spent_amount: Number(formData.get("spent_amount") ?? 0),
      note: String(formData.get("note") ?? "")
    });
    redirect("/safety-budget");
  }

  async function handleUpdate(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await updateSafetyBudget(token, String(formData.get("budget_id") ?? ""), {
      month: String(formData.get("month") ?? ""),
      category: String(formData.get("category") ?? ""),
      status: String(formData.get("status") ?? ""),
      budget_amount: Number(formData.get("budget_amount") ?? 0),
      spent_amount: Number(formData.get("spent_amount") ?? 0),
      note: String(formData.get("note") ?? "")
    });
    redirect("/safety-budget");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">산업안전보건관리비</p>
          <h2>예산 및 집행 현황</h2>
          <p className="muted">월별/항목별 운영판으로 먼저 관리하고, 정산 양식은 다음 단계에서 확장합니다.</p>
        </div>
        <PrintButton />
      </section>

      <section className="metrics-grid compact">
        <article className="metric-card">
          <span>총 예산</span>
          <strong>{summary.total_budget.toLocaleString()}원</strong>
        </article>
        <article className="metric-card">
          <span>총 집행</span>
          <strong>{summary.total_spent.toLocaleString()}원</strong>
        </article>
        <article className="metric-card">
          <span>잔액</span>
          <strong>{summary.total_remaining.toLocaleString()}원</strong>
        </article>
        <article className="metric-card">
          <span>활성 항목</span>
          <strong>{summary.active_items}건</strong>
        </article>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>비용 항목 등록</h3>
          </div>
          <form action={handleCreate} className="form-stack">
            <input type="hidden" name="site_id" value={siteId} />
            <div className="form-grid">
              <label className="field">
                <span>월</span>
                <input name="month" type="month" required />
              </label>
              <label className="field">
                <span>항목</span>
                <input name="category" placeholder="보호구" required />
              </label>
              <label className="field">
                <span>상태</span>
                <select name="status" defaultValue="active">
                  <option value="active">active</option>
                  <option value="closed">closed</option>
                  <option value="planned">planned</option>
                </select>
              </label>
              <label className="field">
                <span>예산</span>
                <input name="budget_amount" type="number" min="0" required />
              </label>
              <label className="field">
                <span>집행</span>
                <input name="spent_amount" type="number" min="0" required />
              </label>
              <label className="field field-full">
                <span>메모</span>
                <textarea name="note" rows={3} />
              </label>
            </div>
            <div className="row-actions">
              <button className="primary-button" type="submit">
                비용 등록
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3>항목 목록</h3>
          </div>
          <form className="filter-bar" action="/safety-budget">
            <input name="month" type="month" defaultValue={search?.month ?? ""} />
            <select name="status" defaultValue={search?.status ?? ""}>
              <option value="">전체 상태</option>
              <option value="active">active</option>
              <option value="closed">closed</option>
              <option value="planned">planned</option>
            </select>
            <button type="submit" className="secondary-button">
              필터 적용
            </button>
          </form>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>월</th>
                  <th>항목</th>
                  <th>상태</th>
                  <th>예산</th>
                  <th>집행</th>
                  <th>잔액</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td>{item.month}</td>
                    <td>{item.category}</td>
                    <td>{item.status}</td>
                    <td>{item.budget_amount.toLocaleString()}</td>
                    <td>{item.spent_amount.toLocaleString()}</td>
                    <td>{(item.budget_amount - item.spent_amount).toLocaleString()}</td>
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
            <input type="hidden" name="budget_id" value={selected.id} />
            <div className="form-grid">
              <label className="field">
                <span>월</span>
                <input name="month" type="month" defaultValue={selected.month} required />
              </label>
              <label className="field">
                <span>항목</span>
                <input name="category" defaultValue={selected.category} required />
              </label>
              <label className="field">
                <span>상태</span>
                <select name="status" defaultValue={selected.status}>
                  <option value="active">active</option>
                  <option value="closed">closed</option>
                  <option value="planned">planned</option>
                </select>
              </label>
              <label className="field">
                <span>예산</span>
                <input name="budget_amount" type="number" min="0" defaultValue={selected.budget_amount} required />
              </label>
              <label className="field">
                <span>집행</span>
                <input name="spent_amount" type="number" min="0" defaultValue={selected.spent_amount} required />
              </label>
              <label className="field field-full">
                <span>메모</span>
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
