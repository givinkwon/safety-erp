import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getWorkJournal, updateWorkJournal } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function WorkJournalDetailPage({
  params
}: {
  params: Promise<{ entryId: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const { entryId } = await params;
  const entry = await getWorkJournal(token, entryId);

  async function handleSave(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await updateWorkJournal(token, entryId, {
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
    redirect(`/site-access/work-journal/${entryId}`);
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">작업일보 상세</p>
          <h2>{entry.trade}</h2>
          <p className="muted">{entry.work_date} / {entry.zone ?? "구역 미입력"}</p>
        </div>
        <Link href="/site-access/work-journal" className="secondary-button">
          목록으로
        </Link>
      </section>

      <form action={handleSave} className="panel form-stack">
        <div className="form-grid">
          <label className="field">
            <span>작업일</span>
            <input name="work_date" type="date" defaultValue={entry.work_date} required />
          </label>
          <label className="field">
            <span>공정</span>
            <input name="trade" defaultValue={entry.trade} required />
          </label>
          <label className="field">
            <span>층/구역</span>
            <input name="zone" defaultValue={entry.zone ?? ""} />
          </label>
          <label className="field">
            <span>인원</span>
            <input name="workforce_count" type="number" min="0" defaultValue={entry.workforce_count} required />
          </label>
          <label className="field">
            <span>협력사</span>
            <input name="partner_company" defaultValue={entry.partner_company ?? ""} />
          </label>
          <label className="field field-full">
            <span>장비</span>
            <textarea name="equipment" rows={2} defaultValue={entry.equipment} required />
          </label>
          <label className="field field-full">
            <span>작업내용</span>
            <textarea name="work_details" rows={3} defaultValue={entry.work_details ?? ""} />
          </label>
          <label className="field field-full">
            <span>위험요소</span>
            <textarea name="hazard_notes" rows={3} defaultValue={entry.hazard_notes ?? ""} />
          </label>
          <label className="field field-full">
            <span>이슈</span>
            <textarea name="issue_notes" rows={3} defaultValue={entry.issue_notes} required />
          </label>
          <label className="field field-full">
            <span>특이사항</span>
            <textarea name="special_notes" rows={3} defaultValue={entry.special_notes ?? ""} />
          </label>
          <label className="field field-full">
            <span>조치결과</span>
            <textarea name="action_notes" rows={3} defaultValue={entry.action_notes} required />
          </label>
        </div>
        <div className="row-actions">
          <button className="primary-button" type="submit">
            저장
          </button>
        </div>
      </form>
    </div>
  );
}
