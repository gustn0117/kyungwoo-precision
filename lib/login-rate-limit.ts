/**
 * 관리자 로그인 시도 제한 (메모리, 방문자 IP 기준)
 * - 사이트가 Cloudflare 터널 뒤에 있어서 실제 방문자 IP는 CF-Connecting-IP 헤더로 본다.
 *   소켓 IP나 x-forwarded-for는 모든 방문자가 같은 값으로 보일 수 있어 쓰지 않는다.
 * - 같은 IP가 15분 안에 10번 틀리면 그 IP만 15분 동안 막는다. 맞히면 기록을 지운다.
 * - 비밀번호를 아예 보내지 않은 요청은 실패로 세지 않는다.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;

type Attempt = { fails: number; first: number; lockedUntil: number };

const holder = globalThis as unknown as { __adminLoginAttempts?: Map<string, Attempt> };
const attempts = (holder.__adminLoginAttempts ??= new Map<string, Attempt>());

export const LOGIN_LOCKED_MESSAGE =
  "로그인 시도가 너무 많습니다. 15분 후에 다시 시도해 주세요.";

export function getClientIp(headers: Headers): string {
  return (
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

export function isLoginLocked(ip: string): boolean {
  const a = attempts.get(ip);
  return !!a && a.lockedUntil > Date.now();
}

export function recordLoginFailure(ip: string): void {
  const now = Date.now();
  let a = attempts.get(ip);
  if (!a || now - a.first > WINDOW_MS) a = { fails: 0, first: now, lockedUntil: 0 };
  a.fails += 1;
  if (a.fails >= MAX_FAILS) a.lockedUntil = now + WINDOW_MS;
  attempts.set(ip, a);
  if (attempts.size > 10000) {
    attempts.forEach((v, k) => {
      if (v.lockedUntil <= now && now - v.first > WINDOW_MS) attempts.delete(k);
    });
  }
}

export function recordLoginSuccess(ip: string): void {
  attempts.delete(ip);
}

/**
 * 비밀번호 확인 결과에 시도 제한을 적용한다.
 * attempted: 비밀번호를 실제로 보냈는지, correct: 맞았는지
 */
export function limitLogin(
  headers: Headers,
  attempted: boolean,
  correct: boolean,
): "ok" | "wrong" | "locked" {
  const ip = getClientIp(headers);
  if (isLoginLocked(ip)) return "locked";
  if (correct) {
    recordLoginSuccess(ip);
    return "ok";
  }
  if (attempted) recordLoginFailure(ip);
  return "wrong";
}
