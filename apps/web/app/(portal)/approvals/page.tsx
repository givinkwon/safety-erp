import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { approveDocument, getApprovals, rejectDocument } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function ApprovalsPage() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const approvals = await getApprovals(token);

  async function handleApprove(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await approveDocument(token, String(formData.get("approval_id") ?? ""));
    redirect("/approvals");
  }

  async function handleReject(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await rejectDocument(token, String(formData.get("approval_id") ?? ""));
    redirect("/approvals");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">결재함</p>
          <h2>제출된 문서 승인/반려</h2>
        </div>
      </section>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>문서명</th>
                <th>유형</th>
                <th>요청자</th>
                <th>요청일시</th>
                <th>상태</th>
                <th>처리</th>
              </tr>
            </thead>
            <tbody>
              {approvals.map((approval) => (
                <tr key={approval.id}>
                  <td>{approval.title}</td>
                  <td>{approval.document_type}</td>
                  <td>{approval.requester_name}</td>
                  <td>{approval.requested_at}</td>
                  <td>
                    <span className={`badge badge-${approval.status}`}>{approval.status}</span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <form action={handleReject}>
                        <input type="hidden" name="approval_id" value={approval.id} />
                        <button className="secondary-button" type="submit" disabled={approval.status !== "submitted"}>
                          반려
                        </button>
                      </form>
                      <form action={handleApprove}>
                        <input type="hidden" name="approval_id" value={approval.id} />
                        <button className="primary-button" type="submit" disabled={approval.status !== "submitted"}>
                          승인
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

