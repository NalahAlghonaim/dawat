import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  const chosen = request.nextUrl.searchParams.get("lang");
  const language = chosen === "en" || chosen === "ar" ? chosen : request.cookies.get("dawat-language")?.value === "en" ? "en" : "ar";
  headers.set("x-dawat-language", language);
  const response = NextResponse.next({ request: { headers } });
  if (chosen === "en" || chosen === "ar") response.cookies.set("dawat-language", chosen, { path: "/", sameSite: "lax", maxAge: 31536000 });
  return response;
}
// Skip the API and every file with an extension (fonts, stickers, icons, robots.txt) so assets never run this.
export const config = { matcher: ["/((?!api|_next|.+\\.[\\w]+$).*)"] };
