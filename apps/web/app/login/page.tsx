import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/brand-mark";
import { login } from "@/lib/api";
import { BRAND } from "@/lib/brand";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  async function handleLogin(formData: FormData) {
    "use server";

    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    try {
      const response = await login(email, password);
      (await cookies()).set(SESSION_COOKIE_NAME, response.access_token, {
        path: "/",
        sameSite: "lax",
        httpOnly: true
      });
    } catch {
      redirect("/login?error=1");
    }

    redirect("/dashboard");
  }

  return (
    <div className="login-shell">
      <form action={handleLogin} className="login-card">
        <BrandMark subtitle="현장 안전관리 포털" />
        <p className="eyebrow">{BRAND.organizationName}</p>
        <h1>{BRAND.loginTitle}</h1>
        <p className="muted">{BRAND.loginDescription}</p>
        <label className="field">
          <span>이메일</span>
          <input type="email" name="email" placeholder="관리자 이메일" required />
        </label>
        <label className="field">
          <span>비밀번호</span>
          <input type="password" name="password" placeholder="비밀번호" required />
        </label>
        {params.error ? (
          <p className="error-text">로그인에 실패했습니다. 계정을 다시 확인해 주세요.</p>
        ) : null}
        <button type="submit" className="primary-button">
          로그인
        </button>
        <p className="muted" style={{ marginTop: "0.75rem", textAlign: "center" }}>
          촬영과 시연에 바로 사용할 수 있도록 정리된 관리자 접속 화면입니다.
        </p>
      </form>
    </div>
  );
}
