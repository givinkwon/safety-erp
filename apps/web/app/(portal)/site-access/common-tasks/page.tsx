import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { cloneCommonTask, getCommonTasksFiltered, getSites } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function SiteAccessCommonTasksPage({
  searchParams
}: {
  searchParams?: Promise<{ task_date_from?: string; task_date_to?: string; status?: string; category?: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const sites = await getSites(token);
  const siteId = sites[0]?.id ?? "";
  const search = await searchParams;
  const params = new URLSearchParams();
  if (siteId) params.set("site_id", siteId);
  if (search?.task_date_from) params.set("task_date_from", search.task_date_from);
  if (search?.task_date_to) params.set("task_date_to", search.task_date_to);
  if (search?.status) params.set("status", search.status);
  if (search?.category) params.set("category", search.category);
  const entries = await getCommonTasksFiltered(token, params);
  const selected = entries[0] ?? null;

  async function handleClone(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await cloneCommonTask(token, String(formData.get("entry_id") ?? ""));
    redirect("/site-access/common-tasks");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">공통업무</p>
          <h2>현장 전달사항 운영</h2>
          <p className="muted">상태, 날짜, 업무분류 기준으로 조회하고 기존 업무를 복사해 이어서 관리합니다.</p>
        </div>
      </section>

      <section className="panel">
        <form className="filter-bar" action="/site-access/common-tasks">
          <input type="date" name="task_date_from" defaultValue={search?.task_date_from ?? ""} />
          <input type="date" name="task_date_to" defaultValue={search?.task_date_to ?? ""} />
          <select name="status" defaultValue={search?.status ?? ""}>
            <option value="">전체 상태</option>
            <option value="open">open</option>
            <option value="in_progress">in_progress</option>
            <option value="done">done</option>
          </select>
          <input name="category" placeholder="업무분류" defaultValue={search?.category ?? ""} />
          <button type="submit" className="secondary-button">
            필터 적용
          </button>
        </form>
        <div className="panel-grid">
          <section className="panel nested-panel">
            <div className="list-stack">
              {entries.map((item) => (
                <div key={item.id} className="task-row">
                  <div>
                    <strong>
                      <Link href={`/site-access/common-tasks/${item.id}`}>{item.title}</Link>
                    </strong>
                    <p>{item.category} / {item.owner_name}</p>
                    <p>{item.notes}</p>
                  </div>
                  <div className="action-stack">
                    <div className={`badge ${item.status === "done" ? "badge-approved" : item.status === "in_progress" ? "badge-submitted" : "badge-neutral"}`}>
                      {item.status ?? "open"}
                    </div>
                    <form action={handleClone}>
                      <input type="hidden" name="entry_id" value={item.id} />
                      <button type="submit" className="secondary-button">
                        복사
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className="panel nested-panel detail-panel">
            {selected ? (
              <>
                <div className="panel-header">
                  <div>
                    <h3>{selected.title}</h3>
                    <span>{selected.category} / {selected.status ?? "open"}</span>
                  </div>
                  <Link href={`/site-access/common-tasks/${selected.id}`} className="primary-button">
                    상세 편집
                  </Link>
                </div>
                <ul className="plain-list">
                  <li>일자: {selected.task_date}</li>
                  <li>담당자: {selected.owner_name}</li>
                  <li>마감일: {selected.due_date ?? "-"}</li>
                  <li>본문: {selected.notes}</li>
                </ul>
              </>
            ) : (
              <p className="muted">조회된 공통업무가 없습니다.</p>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
