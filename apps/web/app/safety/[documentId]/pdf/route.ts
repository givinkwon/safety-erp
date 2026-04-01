import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME } from "@/lib/session";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

export async function GET(_: Request, { params }: { params: Promise<{ documentId: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const { documentId } = await params;
  const response = await fetch(`${API_BASE_URL}/api/safety-documents/${documentId}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });

  if (!response.ok) {
    return new Response("PDF를 내려받지 못했습니다.", { status: response.status });
  }

  return new Response(response.body, {
    status: 200,
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/pdf",
      "Content-Disposition": response.headers.get("Content-Disposition") ?? `attachment; filename="${documentId}.pdf"`
    }
  });
}
