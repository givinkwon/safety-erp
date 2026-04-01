import { cookies } from "next/headers";

import { DocumentBoardPage } from "@/components/document-board-page";
import { boardConfigs } from "@/lib/document-boards";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function SafetyInspectionLogBoardPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  return <DocumentBoardPage token={token} config={boardConfigs.safety_inspection_log} params={await searchParams} />;
}
