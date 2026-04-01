import type { ReactNode } from "react";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { Shell } from "@/components/shell";
import { getCurrentUser, getSites } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    redirect("/login");
  }

  let currentUserName = "관리자";
  let currentSiteName = "현장 미지정";
  try {
    const { user } = await getCurrentUser(token);
    const sites = await getSites(token);
    currentUserName = user.name;
    currentSiteName = sites[0]?.name ?? currentSiteName;
  } catch {
    redirect("/login");
  }

  return (
    <Shell currentUserName={currentUserName} currentSiteName={currentSiteName}>
      {children}
    </Shell>
  );
}
