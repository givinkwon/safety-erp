import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE_NAME } from "@/lib/session";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

export async function POST(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const payload = await request.json();
  const documentType = String(payload.document_type ?? "");

  const response = await fetch(`${API_BASE_URL}/api/ai/documents/${documentType}/draft`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      site_id: payload.site_id,
      partner_company_id: payload.partner_company_id,
      work_date: payload.work_date,
      title: payload.title,
      summary: payload.summary,
      payload: payload.payload ?? {},
      source_document_id: payload.source_document_id,
    }),
    cache: "no-store",
  });

  const body = await response.text();
  return new NextResponse(body, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/json",
    },
  });
}
