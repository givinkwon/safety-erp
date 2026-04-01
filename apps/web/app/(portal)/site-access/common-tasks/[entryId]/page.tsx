import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getCommonTask, updateCommonTask } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function CommonTaskDetailPage({
  params
}: {
  params: Promise<{ entryId: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const { entryId } = await params;
  const entry = await getCommonTask(token, entryId);

  async function handleSave(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await updateCommonTask(token, entryId, {
      task_date: String(formData.get("task_date") ?? ""),
      category: String(formData.get("category") ?? ""),
      title: String(formData.get("title") ?? ""),
      notes: String(formData.get("notes") ?? ""),
      owner_name: String(formData.get("owner_name") ?? ""),
      due_date: String(formData.get("due_date") ?? ""),
      status: String(formData.get("status") ?? "open")
    });
    redirect(`/site-access/common-tasks/${entryId}`);
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">공통업무 상세</p>
          <h2>{entry.title}</h2>
          <p className="muted">{entry.category} / {entry.status ?? "open"}</p>
        </div>
        <Link href="/site-access" className="secondary-button">
          현장관리로
        </Link>
      </section>

      <form action={handleSave} className="panel form-stack">
        <div className="form-grid">
          <label className="field">
            <span>일자</span>
            <input name="task_date" type="date" defaultValue={entry.task_date} required />
          </label>
          <label className="field">
            <span>업무분류</span>
            <input name="category" defaultValue={entry.category} required />
          </label>
          <label className="field">
            <span>담당자</span>
            <input name="owner_name" defaultValue={entry.owner_name} required />
          </label>
          <label className="field">
            <span>마감일</span>
            <input name="due_date" type="date" defaultValue={entry.due_date ?? ""} />
          </label>
          <label className="field">
            <span>처리상태</span>
            <select name="status" defaultValue={entry.status ?? "open"}>
              <option value="open">open</option>
              <option value="in_progress">in_progress</option>
              <option value="done">done</option>
            </select>
          </label>
          <label className="field field-full">
            <span>제목</span>
            <input name="title" defaultValue={entry.title} required />
          </label>
          <label className="field field-full">
            <span>본문</span>
            <textarea name="notes" rows={6} defaultValue={entry.notes} required />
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
