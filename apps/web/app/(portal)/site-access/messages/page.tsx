import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getMessages, getWorkers, sendMessages } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function MessagesPage({
  searchParams
}: {
  searchParams?: Promise<{ worker_id?: string; message_type?: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const workers = await getWorkers(token);
  const search = await searchParams;
  const params = new URLSearchParams();
  if (search?.worker_id) params.set("worker_id", search.worker_id);
  if (search?.message_type) params.set("message_type", search.message_type);
  const logs = await getMessages(token, params);

  async function handleSend(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    const workerIds = formData.getAll("worker_ids").map(String).filter(Boolean);
    await sendMessages(token, {
      worker_ids: workerIds,
      message_type: String(formData.get("message_type") ?? "mobile_entry"),
      body: String(formData.get("body") ?? "")
    });
    redirect("/site-access/messages");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">문자 발송</p>
          <h2>근로자 안내 발송</h2>
          <p className="muted">모바일 진입, TBM/교육 요청, 공지 확인 요청을 현재 SMS 인프라로 보냅니다.</p>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>단건/다중 발송</h3>
          <span>대상자를 선택하고 발송 유형을 지정합니다.</span>
        </div>
        <form action={handleSend} className="form-stack">
          <div className="form-grid">
            <label className="field">
              <span>발송 유형</span>
              <select name="message_type" defaultValue={search?.message_type ?? "mobile_entry"}>
                <option value="mobile_entry">mobile_entry</option>
                <option value="signature_request">signature_request</option>
                <option value="notice_ack">notice_ack</option>
              </select>
            </label>
            <label className="field field-full">
              <span>메시지 본문</span>
              <textarea name="body" rows={3} placeholder="기본 템플릿 대신 직접 입력할 내용을 적습니다." />
            </label>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>선택</th>
                  <th>이름</th>
                  <th>연락처</th>
                  <th>소속</th>
                  <th>상세</th>
                </tr>
              </thead>
              <tbody>
                {workers.map((worker) => (
                  <tr key={worker.id}>
                    <td>
                      <input type="checkbox" name="worker_ids" value={worker.id} defaultChecked={search?.worker_id === worker.id} />
                    </td>
                    <td>{worker.name}</td>
                    <td>{worker.phone}</td>
                    <td>{worker.company}</td>
                    <td>
                      <Link href={`/site-access/${worker.id}`} className="nav-link">
                        상세 보기
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row-actions">
            <button className="primary-button" type="submit">
              선택 대상 발송
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>최근 발송 로그</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>시각</th>
                <th>근로자</th>
                <th>유형</th>
                <th>상태</th>
                <th>응답</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const worker = workers.find((item) => item.id === log.worker_id);
                return (
                  <tr key={log.id}>
                    <td>{log.sent_at}</td>
                    <td>{worker?.name ?? log.worker_id}</td>
                    <td>{log.message_type}</td>
                    <td>{log.status}</td>
                    <td>{log.provider_response ?? "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
