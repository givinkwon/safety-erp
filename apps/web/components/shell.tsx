import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/brand-mark";
import { BRAND } from "@/lib/brand";

type ShellProps = {
  children: ReactNode;
  currentUserName: string;
  currentSiteName: string;
};

const navSections = [
  {
    title: "대시보드",
    items: [{ href: "/dashboard", label: "현장 대시보드" }]
  },
  {
    title: "안전관리",
    items: [
      { href: "/safety", label: "안전문서 현황" },
      { href: "/safety/tbm", label: "TBM 게시판" },
      { href: "/safety/educations", label: "안전교육 게시판" },
      { href: "/safety/notices", label: "유해·위험 공지 게시판" },
      { href: "/safety/work-logs", label: "안전 업무일지 게시판" },
      { href: "/safety/inspection-logs", label: "안전 점검일지 게시판" },
      { href: "/safety/patrol-logs", label: "순회 점검일지 게시판" },
      { href: "/safety/work-instructions", label: "작업지시서 게시판" },
      { href: "/safety/risk-assessments", label: "위험성평가 게시판" },
      { href: "/safety/work-permits", label: "작업허가서 게시판" },
      { href: "/safety/work-plans", label: "작업계획서 게시판" },
      { href: "/safety/new/checklist", label: "체크리스트 운영" }
    ]
  },
  {
    title: "출입자/현장관리",
    items: [
      { href: "/site-access", label: "출입자 및 출역" },
      { href: "/site-access/messages", label: "문자 발송" },
      { href: "/site-access/ppe", label: "보호구 지급" },
      { href: "/site-access/permissions", label: "특별권한" },
      { href: "/site-access/work-journal", label: "작업일보" },
      { href: "/site-access/common-tasks", label: "공통업무" },
      { href: "/hazard-reports", label: "위험신고" },
      { href: "/statistics", label: "안전 활동 통계" }
    ]
  },
  {
    title: "결재",
    items: [{ href: "/approvals", label: "문서 승인함" }]
  },
  {
    title: "계획/행정",
    items: [
      { href: "/statistics/grade", label: "안전 활동 등급" },
      { href: "/safety-budget", label: "산업안전보건관리비" },
      { href: "/admin-docs", label: "안전 기본 서류" }
    ]
  },
  {
    title: "근로자 모바일",
    items: [{ href: "/m", label: "모바일 진입" }]
  }
];

export function Shell({ children, currentUserName, currentSiteName }: ShellProps) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">{BRAND.systemName}</p>
          <h1>{BRAND.portalName}</h1>
        </div>
        <div className="topbar-actions">
          <div className="site-chip">
            <span>현재 현장</span>
            <strong>{currentSiteName}</strong>
          </div>
          <div className="user-chip">
            <span>로그인 사용자</span>
            <strong>{currentUserName}</strong>
          </div>
        </div>
      </header>
      <div className="workspace">
        <aside className="sidebar">
          <div className="brand-panel">
            <BrandMark subtitle={BRAND.portalDescription} size="sm" />
          </div>
          {navSections.map((section) => (
            <section key={section.title} className="nav-section">
              <p>{section.title}</p>
              {section.items.map((item) => (
                <Link key={item.href} href={item.href} className="nav-link">
                  {item.label}
                </Link>
              ))}
            </section>
          ))}
        </aside>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
