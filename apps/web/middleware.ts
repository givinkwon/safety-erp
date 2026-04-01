import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  MOBILE_CHALLENGE_COOKIE_NAME,
  MOBILE_SESSION_COOKIE_NAME,
  SESSION_COOKIE_NAME
} from "@/lib/session";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";
const protectedPrefixes = ["/dashboard", "/safety", "/site-access", "/approvals", "/statistics", "/safety-budget", "/admin-docs"];

function expireCookie(response: NextResponse, name: string, path: string) {
  response.cookies.set(name, "", {
    path,
    expires: new Date(0),
  });
}

async function hasValidSession(token: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function hasValidMobileSession(token: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/mobile/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}

function redirectToLogin(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login", request.url));
  expireCookie(response, SESSION_COOKIE_NAME, "/");
  return response;
}

function redirectToMobileLogin(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/m?error=session", request.url));
  expireCookie(response, MOBILE_SESSION_COOKIE_NAME, "/m");
  expireCookie(response, MOBILE_CHALLENGE_COOKIE_NAME, "/m");
  return response;
}

export async function middleware(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const mobileToken = request.cookies.get(MOBILE_SESSION_COOKIE_NAME)?.value;
  const { pathname } = request.nextUrl;
  const isProtected = protectedPrefixes.some((prefix) => pathname.startsWith(prefix));

  if (pathname === "/") {
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    const isValid = await hasValidSession(token);
    return isValid ? NextResponse.redirect(new URL("/dashboard", request.url)) : redirectToLogin(request);
  }

  if (pathname === "/login" && token) {
    const isValid = await hasValidSession(token);
    return isValid ? NextResponse.redirect(new URL("/dashboard", request.url)) : redirectToLogin(request);
  }

  if (pathname.startsWith("/m") && mobileToken) {
    const isValid = await hasValidMobileSession(mobileToken);
    if (!isValid) {
      return redirectToMobileLogin(request);
    }
  }

  if (isProtected && !token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isProtected && token) {
    const isValid = await hasValidSession(token);
    if (!isValid) {
      return redirectToLogin(request);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/m",
    "/dashboard/:path*",
    "/safety/:path*",
    "/site-access/:path*",
    "/approvals/:path*",
    "/statistics/:path*",
    "/safety-budget/:path*",
    "/admin-docs/:path*"
  ]
};
