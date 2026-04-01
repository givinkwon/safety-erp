import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getChecklistExecutions, getChecklistTemplate, updateChecklistTemplate } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function ChecklistTemplateDetailPage({
  params
}: {
  params: Promise<{ templateId: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const { templateId } = await params;
  const [template, executions] = await Promise.all([getChecklistTemplate(token, templateId), getChecklistExecutions(token)]);
  const relatedExecutions = executions.filter((item) => item.template_id === templateId);

  async function handleSave(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await updateChecklistTemplate(token, templateId, {
      title: String(formData.get("title") ?? ""),
      category: String(formData.get("category") ?? ""),
      checklist_items: String(formData.get("checklist_items") ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      note: String(formData.get("note") ?? "")
    });
    redirect(`/safety/checklists/templates/${templateId}`);
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">체크리스트 템플릿</p>
          <h2>{template.title}</h2>
          <p className="muted">{template.category}</p>
        </div>
        <Link href="/safety/new/checklist" className="secondary-button">
          체크리스트 운영
        </Link>
      </section>

      <section className="panel-grid">
        <form action={handleSave} className="panel form-stack">
          <div className="panel-header">
            <h3>템플릿 수정</h3>
          </div>
          <div className="form-grid">
            <label className="field">
              <span>템플릿명</span>
              <input name="title" defaultValue={template.title} required />
            </label>
            <label className="field">
              <span>분류</span>
              <input name="category" defaultValue={template.category} required />
            </label>
            <label className="field field-full">
              <span>체크 항목</span>
              <textarea name="checklist_items" rows={10} defaultValue={template.checklist_items.join("\n")} required />
            </label>
            <label className="field field-full">
              <span>메모</span>
              <textarea name="note" rows={3} defaultValue={template.note ?? ""} />
            </label>
          </div>
          <div className="row-actions">
            <button className="primary-button" type="submit">
              저장
            </button>
          </div>
        </form>

        <section className="panel">
          <div className="panel-header">
            <h3>최근 실행 기록</h3>
          </div>
          <div className="list-stack">
            {relatedExecutions.length > 0 ? (
              relatedExecutions.map((item) => (
                <div key={item.id} className="task-row">
                  <div>
                    <strong>
                      <Link href={`/safety/checklists/executions/${item.id}`}>{item.title}</Link>
                    </strong>
                    <p>{item.work_date} / {item.inspector_name}</p>
                    <p>{item.summary ?? "-"}</p>
                  </div>
                  <div className="badge badge-neutral">{item.items.filter((entry) => entry.status === "issue").length}건 지적</div>
                </div>
              ))
            ) : (
              <p className="muted">실행 기록이 없습니다.</p>
            )}
          </div>
        </section>
      </section>
    </div>
  );
}
