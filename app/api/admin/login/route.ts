import { NextRequest, NextResponse } from "next/server";
import { LOGIN_LOCKED_MESSAGE, limitLogin } from "@/lib/login-rate-limit";

export const dynamic = "force-dynamic";

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "1234";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const pw = body?.password;
  const result = limitLogin(req.headers, typeof pw === "string" && pw !== "", pw === ADMIN_PASSWORD);
  if (result === "ok") return NextResponse.json({ ok: true });
  if (result === "locked") return NextResponse.json({ error: LOGIN_LOCKED_MESSAGE }, { status: 429 });
  return NextResponse.json({ error: "비밀번호가 올바르지 않습니다." }, { status: 401 });
}
