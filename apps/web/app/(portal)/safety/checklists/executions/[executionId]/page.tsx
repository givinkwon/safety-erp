import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { PrintButton } from "@/components/print-button";
import { getChecklistExecution, updateChecklistExecution } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function ChecklistExecutionDetailPage({
  params
}: {
  params: Promise<{ executionId: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const { executionId } = await params;
  const execution = await getChecklistExecution(token, executionId);

  async function handleSave(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    const items = execution.items.map((item, index) => ({
      label: item.label,
      status: String(formData.get(`status_${index}`) ?? item.status) as "ok" | "n/a" | "issue",
      note: String(formData.get(`note_${index}`) ?? ""),
      action_note: String(formData.get(`action_note_${index}`) ?? ""),
      photo_urls: String(formData.get(`photo_urls_${index}`) ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
    }));
    await updateChecklistExecution(token, executionId, {
      title: String(formData.get("title") ?? ""),
      work_date: String(formData.get("work_date") ?? ""),
      inspector_name: String(formData.get("inspector_name") ?? ""),
      summary: String(formData.get("summary") ?? ""),
      items
    });
    redirect(`/safety/checklists/executions/${executionId}`);
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">체크리스트 실행</p>
          <h2>{execution.title}</h2>
          <p className="muted">{execution.template_title} / {execution.work_date}</p>
        </div>
        <div className="row-actions">
          <PrintButton />
          <Link href="/safety/new/checklist" className="secondary-button">
            체크리스트 운영
          </Link>
        </div>
      </section>

      <form action={handleSave} className="panel form-stack">
        <div className="form-grid">
          <label className="field">
            <span>기록명</span>
            <input name="title" defaultValue={execution.title} required />
          </label>
          <label className="field">
            <span>점검일</span>
            <input name="work_date" type="date" defaultValue={execution.work_date} required />
          </label>
          <label className="field">
            <span>점검자</span>
            <input name="inspector_name" defaultValue={execution.inspector_name} required />
          </label>
          <label className="field field-full">
            <span>요약</span>
            <textarea name="summary" rows={3} defaultValue={execution.summary ?? ""} />
          </label>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>항목</th>
                <th>상태</th>
                <th>실행 메모</th>
                <th>조치 메모</th>
                <th>사진 URL</th>
              </tr>
            </thead>
            <tbody>
              {execution.items.map((item, index) => (
                <tr key={`${item.label}-${index}`}>
                  <td>{item.label}</td>
                  <td>
                    <select name={`status_${index}`} defaultValue={item.status}>
                      <option value="ok">ok</option>
                      <option value="n/a">n/a</option>
                      <option value="issue">지적</option>
                    </select>
                  </td>
                  <td>
                    <input name={`note_${index}`} defaultValue={item.note ?? ""} />
                  </td>
                  <td>
                    <input name={`action_note_${index}`} defaultValue={item.action_note ?? ""} />
                  </td>
                  <td>
                    <textarea name={`photo_urls_${index}`} rows={2} defaultValue={item.photo_urls.join("\n")} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
