import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  acknowledgeMobileNotice,
  createMobileHazardReport,
  getMyTodayAttendance,
  getMobileMe,
  getMobileNotices,
  getMobileTodayBrief,
  mobileCheckIn,
  mobileCheckOut,
  mobileEducationSignWithSignature,
  mobileTbmSignWithSignature,
  requestMobileAuth,
  verifyMobileEntry,
  verifyMobileAuth
} from "@/lib/api";
import { BrandMark } from "@/components/brand-mark";
import { MobileEntryAutoSubmit } from "@/components/mobile-entry-auto-submit";
import { MobileSignForm } from "@/components/mobile-sign-form";
import { BRAND } from "@/lib/brand";
import { MOBILE_CHALLENGE_COOKIE_NAME, MOBILE_SESSION_COOKIE_NAME } from "@/lib/session";

export const dynamic = "force-dynamic";

function clearMobileCookies(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  cookieStore.set(MOBILE_SESSION_COOKIE_NAME, "", {
    path: "/m",
    sameSite: "lax",
    httpOnly: true,
    expires: new Date(0)
  });
  cookieStore.set(MOBILE_CHALLENGE_COOKIE_NAME, "", {
    path: "/m",
    sameSite: "lax",
    httpOnly: true,
    expires: new Date(0)
  });
}

export default async function MobilePage({
  searchParams
}: {
  searchParams: Promise<{ error?: string; entry?: string; message?: string }>;
}) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const mobileToken = cookieStore.get(MOBILE_SESSION_COOKIE_NAME)?.value;
  const challengeToken = cookieStore.get(MOBILE_CHALLENGE_COOKIE_NAME)?.value;

  async function handleRequestAuth(formData: FormData) {
    "use server";

    const phone = String(formData.get("phone") ?? "");
    try {
      const challenge = await requestMobileAuth(phone);
      const cookieStore = await cookies();
      cookieStore.set(MOBILE_CHALLENGE_COOKIE_NAME, challenge.challenge_token, {
        path: "/m",
        sameSite: "lax",
        httpOnly: true
      });
      redirect("/m");
    } catch {
      redirect("/m?error=request");
    }
  }

  async function handleVerifyAuth(formData: FormData) {
    "use server";

    const verificationCode = String(formData.get("verification_code") ?? "");
    const cookieStore = await cookies();
    const challengeToken = cookieStore.get(MOBILE_CHALLENGE_COOKIE_NAME)?.value ?? "";

    try {
      const verified = await verifyMobileAuth(challengeToken, verificationCode);
      cookieStore.set(MOBILE_SESSION_COOKIE_NAME, verified.access_token, {
        path: "/m",
        sameSite: "lax",
        httpOnly: true
      });
      cookieStore.set(MOBILE_CHALLENGE_COOKIE_NAME, "", {
        path: "/m",
        sameSite: "lax",
        httpOnly: true,
        expires: new Date(0)
      });
      redirect("/m");
    } catch {
      redirect("/m?error=verify");
    }
  }

  async function handleEntryAuth(formData: FormData) {
    "use server";

    const entryToken = String(formData.get("entry_token") ?? "");
    const cookieStore = await cookies();

    try {
      const verified = await verifyMobileEntry(entryToken);
      cookieStore.set(MOBILE_SESSION_COOKIE_NAME, verified.access_token, {
        path: "/m",
        sameSite: "lax",
        httpOnly: true
      });
      cookieStore.set(MOBILE_CHALLENGE_COOKIE_NAME, "", {
        path: "/m",
        sameSite: "lax",
        httpOnly: true,
        expires: new Date(0)
      });
      redirect("/m");
    } catch {
      redirect("/m?error=entry");
    }
  }

  async function handleCheckIn() {
    "use server";

    const token = (await cookies()).get(MOBILE_SESSION_COOKIE_NAME)?.value ?? "";
    try {
      await mobileCheckIn(token);
    } catch (error) {
      const message = error instanceof Error ? error.message : "현재는 출근 체크를 진행할 수 없습니다.";
      redirect(`/m?error=checkin&message=${encodeURIComponent(message)}`);
    }
    redirect("/m");
  }

  async function handleCheckOut() {
    "use server";

    const token = (await cookies()).get(MOBILE_SESSION_COOKIE_NAME)?.value ?? "";
    try {
      await mobileCheckOut(token);
    } catch (error) {
      const message = error instanceof Error ? error.message : "현재는 출역 체크를 진행할 수 없습니다.";
      redirect(`/m?error=checkout&message=${encodeURIComponent(message)}`);
    }
    redirect("/m");
  }

  async function handleEducationSign(formData: FormData) {
    "use server";

    const token = (await cookies()).get(MOBILE_SESSION_COOKIE_NAME)?.value ?? "";
    const documentId = String(formData.get("document_id") ?? "");
    await mobileEducationSignWithSignature(token, {
      document_id: documentId,
      signature_name: String(formData.get("signature_name") ?? ""),
      signature_data_url: String(formData.get("signature_data_url") ?? ""),
      note: String(formData.get("note") ?? "")
    });
    redirect("/m");
  }

  async function handleTbmSign(formData: FormData) {
    "use server";

    const token = (await cookies()).get(MOBILE_SESSION_COOKIE_NAME)?.value ?? "";
    const documentId = String(formData.get("document_id") ?? "");
    await mobileTbmSignWithSignature(token, {
      document_id: documentId,
      signature_name: String(formData.get("signature_name") ?? ""),
      signature_data_url: String(formData.get("signature_data_url") ?? ""),
      note: String(formData.get("note") ?? "")
    });
    redirect("/m");
  }

  async function handleHazardReport(formData: FormData) {
    "use server";

    const token = (await cookies()).get(MOBILE_SESSION_COOKIE_NAME)?.value ?? "";
    await createMobileHazardReport(token, {
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      photo_urls: String(formData.get("photo_urls") ?? "")
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean)
    });
    redirect("/m");
  }

  async function handleAcknowledgeNotice(formData: FormData) {
    "use server";

    const token = (await cookies()).get(MOBILE_SESSION_COOKIE_NAME)?.value ?? "";
    const documentId = String(formData.get("document_id") ?? "");
    await acknowledgeMobileNotice(token, documentId);
    redirect("/m");
  }

  async function handleLogout() {
    "use server";
    const cookieStore = await cookies();
    clearMobileCookies(cookieStore);
    redirect("/m");
  }

  if (!mobileToken && !challengeToken) {
    if (params.entry) {
      return (
        <div className="mobile-shell">
          <section className="mobile-hero">
            <BrandMark subtitle="근로자 현장모바일" size="sm" />
            <h1>진입 링크 확인</h1>
            <p>발급된 링크로 자동 로그인 중입니다.</p>
          </section>
          <MobileEntryAutoSubmit entryToken={params.entry} action={handleEntryAuth} />
          {params.error === "entry" ? <p className="error-text">유효하지 않거나 만료된 진입 링크입니다.</p> : null}
        </div>
      );
    }

    return (
      <div className="mobile-shell">
        <section className="mobile-hero">
          <BrandMark subtitle="근로자 현장모바일" size="sm" />
          <h1>본인 확인</h1>
          <p>{BRAND.mobileName}에 접속합니다.</p>
        </section>
        <form action={handleRequestAuth} className="mobile-card">
          <span>휴대폰 번호</span>
          <input name="phone" placeholder="010-0000-0000" required />
          {params.error === "request" ? <p className="error-text">등록된 근로자를 찾지 못했습니다.</p> : null}
          {params.error === "session" ? (
            <p className="error-text">모바일 로그인 정보가 만료되었습니다. 다시 본인 확인을 진행해 주세요.</p>
          ) : null}
          <button className="primary-button" type="submit">
            인증 요청
          </button>
        </form>
      </div>
    );
  }

  if (!mobileToken && challengeToken) {
    return (
      <div className="mobile-shell">
        <section className="mobile-hero">
          <BrandMark subtitle="근로자 현장모바일" size="sm" />
          <h1>휴대폰 확인</h1>
          <p>휴대폰 끝 4자리를 입력해 로그인하세요.</p>
        </section>
        <form action={handleVerifyAuth} className="mobile-card">
          <span>인증번호</span>
          <input name="verification_code" placeholder="휴대폰 끝 4자리" required />
          {params.error === "verify" ? <p className="error-text">인증번호가 일치하지 않습니다.</p> : null}
          <button className="primary-button" type="submit">
            로그인
          </button>
        </form>
      </div>
    );
  }

  let identity;
  let brief;
  let notices;
  let attendance;
  try {
    identity = await getMobileMe(mobileToken ?? "");
    brief = await getMobileTodayBrief(mobileToken ?? "");
    notices = await getMobileNotices(mobileToken ?? "");
    attendance = await getMyTodayAttendance(mobileToken ?? "");
  } catch {
    clearMobileCookies(cookieStore);
    redirect("/m?error=session");
  }
  const hasSiteIssue = identity.site_name === "현장 미확인";
  const canCheckIn = !hasSiteIssue && brief.check_in_allowed;
  const hasActiveAttendance = Boolean(attendance && !attendance.checked_out_at);
  const hasCheckedOutAttendance = Boolean(attendance?.checked_out_at);

  return (
    <div className="mobile-shell">
      <section className="mobile-hero">
        <BrandMark subtitle="근로자 현장모바일" size="sm" />
        <h1>{identity.site_name}</h1>
        <p>
          {identity.worker_name} / {identity.company} / {identity.trade}
        </p>
      </section>

      <section className="mobile-card accent">
        <span>오늘 작업 요약</span>
        <strong>{brief.summary}</strong>
      </section>

      {hasSiteIssue ? (
        <section className="mobile-card">
          <span>현장 정보 확인 필요</span>
          <strong>현재 계정의 현장 정보가 연결되지 않았습니다.</strong>
          <p className="error-text">관리자에게 근로자 현장 배정을 확인해 달라고 요청해 주세요.</p>
        </section>
      ) : null}

      <section className="mobile-card">
        <span>오늘 체크 상태</span>
        <ul className="plain-list">
          <li>출근: {attendance?.checked_in_at ? "완료" : "미완료"}</li>
          <li>출역: {attendance?.checked_out_at ? "완료" : "미완료"}</li>
          <li>TBM 서명: {identity.tbm_signed_today ? "완료" : "필요"}</li>
          <li>교육 확인: {identity.education_signed_today ? "완료" : "필요"}</li>
        </ul>
        {attendance?.checked_in_at ? <p className="muted">출근 시각 {attendance.checked_in_at}</p> : null}
        {attendance?.checked_out_at ? <p className="muted">출역 시각 {attendance.checked_out_at}</p> : null}
      </section>

      {brief.pending_acknowledgements.length > 0 ? (
        <section className="mobile-card">
          <span>오늘 확인할 문서</span>
          <ul className="plain-list">
            {brief.pending_acknowledgements.map((item) => (
              <li key={item.document_id}>
                <strong>{item.document_type === "work_instruction" ? "작업지시 확인" : "오늘 공지 확인"}</strong>
                <p>{item.title}</p>
                <form action={handleAcknowledgeNotice} className="inline-form">
                  <input type="hidden" name="document_id" value={item.document_id} />
                  <button className="secondary-button" type="submit">
                    확인
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!identity.tbm_signed_today && brief.today_tbm_id ? (
        <MobileSignForm
          documentId={brief.today_tbm_id}
          action={handleTbmSign}
          title="TBM 확인"
          description="오늘 작업 전 TBM 내용을 확인하고 직접 서명해 주세요."
        />
      ) : null}

      {!identity.education_signed_today && brief.today_education_id ? (
        <MobileSignForm
          documentId={brief.today_education_id}
          action={handleEducationSign}
          title="안전교육 확인"
          description="오늘 위험성 전파 교육을 확인하고 직접 서명해 주세요."
        />
      ) : null}

      <form action={handleCheckIn} className="mobile-card">
        <span>출근 체크</span>
        {canCheckIn ? (
          <strong>필수 확인이 끝났습니다. 이제 출근 체크가 가능합니다.</strong>
        ) : (
          <>
            <strong>출근 전 확인이 더 필요합니다.</strong>
            <ul className="plain-list">
              {brief.reasons_blocking.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </>
        )}
        <button className="primary-button" type="submit" disabled={!canCheckIn || hasActiveAttendance || hasCheckedOutAttendance}>
          {hasCheckedOutAttendance ? "출역 완료" : hasActiveAttendance ? "출근 완료" : "출근 체크"}
        </button>
        {params.error === "checkin" ? (
          <p className="error-text">{params.message ?? "현재는 출근 체크를 진행할 수 없습니다."}</p>
        ) : null}
      </form>

      {hasActiveAttendance ? (
        <form action={handleCheckOut} className="mobile-card">
          <span>출역 체크</span>
          <strong>오늘 작업이 종료되면 출역 체크를 진행해 주세요.</strong>
          <button className="secondary-button" type="submit">
            출역 체크
          </button>
          {params.error === "checkout" ? (
            <p className="error-text">{params.message ?? "현재는 출역 체크를 진행할 수 없습니다."}</p>
          ) : null}
        </form>
      ) : null}

      <section className="mobile-card">
        <span>오늘의 안전 알림</span>
        <ul className="plain-list">
          {notices.map((notice) => (
            <li key={notice.id}>
              <strong>{notice.title}</strong>
              <p>
                {notice.document_type === "work_instruction"
                  ? "작업지시"
                  : notice.document_type === "hazard_notice"
                    ? "유해·위험 공지"
                    : "일반 공지"}
              </p>
              {notice.requires_acknowledgement ? (
                <form action={handleAcknowledgeNotice} className="inline-form">
                  <input type="hidden" name="document_id" value={notice.document_id ?? ""} />
                  <button className="secondary-button" type="submit" disabled={notice.acknowledged}>
                    {notice.acknowledged ? "확인 완료" : "확인"}
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <form action={handleHazardReport} className="mobile-card">
        <span>위험신고</span>
        <input name="title" placeholder="신고 제목" required />
        <textarea name="description" rows={4} placeholder="위험 상황을 간단히 적어주세요." required />
        <textarea name="photo_urls" rows={3} placeholder="사진 URL이 있으면 한 줄에 하나씩 입력" />
        <button className="primary-button" type="submit">
          위험신고 제출
        </button>
      </form>

      <form action={handleLogout} className="mobile-card">
        <button className="secondary-button" type="submit">
          로그아웃
        </button>
      </form>
    </div>
  );
}
