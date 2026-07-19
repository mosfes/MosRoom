import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { Role } from "@prisma/client";

const secretKey = process.env.JWT_SECRET || "replace-with-a-long-random-secret";
const key = new TextEncoder().encode(secretKey);

export interface SessionPayload {
  userId: string;
  role: Role;
  email: string;
}

export async function encrypt(payload: SessionPayload, expires: string | number | Date = "1d") {
  return await new SignJWT(payload as any)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(key);
}

export async function decrypt(input: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(input, key, {
      algorithms: ["HS256"],
    });
    return payload as unknown as SessionPayload;
  } catch (error) {
    return null;
  }
}

export async function getSession() {
  const session = cookies().get("mosroom_session")?.value;
  if (!session) return null;
  return await decrypt(session);
}

export async function createSession(payload: SessionPayload) {
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 1 day
  const session = await encrypt(payload, expires);
  
  cookies().set("mosroom_session", session, {
    expires,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

export function destroySession() {
  cookies().set("mosroom_session", "", {
    expires: new Date(0),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}
