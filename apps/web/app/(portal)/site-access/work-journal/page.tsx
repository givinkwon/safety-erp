import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { cloneWorkJournal, getSites, getWorkJournalsFiltered } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function SiteAccessWorkJournalPage({
  searchParams
}: {
  searchParams?: Promise<{ work_date_from?: string; work_date_to?: string; trade?: string; partner_company?: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const sites = await getSites(token);
  const siteId = sites[0]?.id ?? "";
  const search = await searchParams;
  const params = new URLSearchParams();
  if (siteId) params.set("site_id", siteId);
  if (search?.work_date_from) params.set("work_date_from", search.work_date_from);
  if (search?.work_date_to) params.set("work_date_to", search.work_date_to);
  if (search?.trade) params.set("trade", search.trade);
  if (search?.partner_company) params.set("partner_company", search.partner_company);
  const entries = await getWorkJournalsFiltered(token, params);
  const selected = entries[0] ?? null;

  async function handleClone(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await cloneWorkJournal(token, String(formData.get("entry_id") ?? ""));
    redirect("/site-access/work-journal");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">작업일보</p>
          <h2>목록 및 상세 운영</h2>
          <p className="muted">날짜, 공정, 협력사 기준으로 조회하고 기존 기록을 복사해 재작성할 수 있습니다.</p>
        </div>
      </section>

      <section className="panel">
        <form className="filter-bar" action="/site-access/work-journal">
          <input type="date" name="work_date_from" defaultValue={search?.work_date_from ?? ""} />
          <input type="date" name="work_date_to" defaultValue={search?.work_date_to ?? ""} />
          <input name="trade" placeholder="공정" defaultValue={search?.trade ?? ""} />
          <input name="partner_company" placeholder="협력사" defaultValue={search?.partner_company ?? ""} />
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
                      <Link href={`/site-access/work-journal/${item.id}`}>{item.trade} / {item.work_date}</Link>
                    </strong>
                    <p>{item.zone || "구역 미입력"} / {item.partner_company || "협력사 미입력"}</p>
                    <p>{item.issue_notes}</p>
                  </div>
                  <div className="action-stack">
                    <div className="badge badge-neutral">{item.workforce_count}명</div>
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
                    <h3>{selected.trade}</h3>
                    <span>{selected.work_date}</span>
                  </div>
                  <Link href={`/site-access/work-journal/${selected.id}`} className="primary-button">
                    상세 편집
                  </Link>
                </div>
                <ul className="plain-list">
                  <li>층/구역: {selected.zone || "-"}</li>
                  <li>협력사: {selected.partner_company || "-"}</li>
                  <li>장비: {selected.equipment}</li>
                  <li>작업내용: {selected.work_details || "-"}</li>
                  <li>위험요소: {selected.hazard_notes || "-"}</li>
                  <li>조치결과: {selected.action_notes}</li>
                </ul>
              </>
            ) : (
              <p className="muted">조회된 작업일보가 없습니다.</p>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
