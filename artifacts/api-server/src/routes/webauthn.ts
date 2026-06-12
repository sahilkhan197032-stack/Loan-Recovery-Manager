import { Router, type IRouter } from "express";
import { db, webauthnCredentialsTable, usersTable, agentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";

const router: IRouter = Router();

const registrationChallenges = new Map<string, { challenge: string; expires: number }>();
const authChallenges = new Map<string, { challenge: string; expires: number; userId?: number }>();

function getOriginAndRpId(req: any): { origin: string; rpID: string } {
  const origin = req.headers.origin as string | undefined;
  if (origin) {
    try {
      return { origin, rpID: new URL(origin).hostname };
    } catch {}
  }
  const host = req.headers.host as string;
  const proto = req.headers["x-forwarded-proto"] ?? "https";
  const o = `${proto}://${host}`;
  return { origin: o, rpID: host.split(":")[0] };
}

function cleanExpired(map: Map<string, any>) {
  const now = Date.now();
  for (const [k, v] of map) {
    if (v.expires < now) map.delete(k);
  }
}

// ── Registration begin ──────────────────────────────────────

router.post("/auth/webauthn/register/begin", async (req, res): Promise<void> => {
  const userId = req.cookies?.session_user_id ? parseInt(req.cookies.session_user_id, 10) : null;
  if (!userId || isNaN(userId)) { res.status(401).json({ error: "Unauthorized" }); return; }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user || user.role !== "admin") { res.status(403).json({ error: "Admin only" }); return; }

  const { rpID } = getOriginAndRpId(req);

  const existingCreds = await db
    .select({ credentialId: webauthnCredentialsTable.credentialId })
    .from(webauthnCredentialsTable)
    .where(eq(webauthnCredentialsTable.userId, userId));

  const options = await generateRegistrationOptions({
    rpName: "Ayij Microfinance",
    rpID,
    userName: user.username,
    userDisplayName: user.name,
    attestationType: "none",
    authenticatorSelection: {
      authenticatorAttachment: "platform",
      userVerification: "required",
      residentKey: "preferred",
    },
    excludeCredentials: existingCreds.map((c) => ({
      id: c.credentialId,
      type: "public-key" as const,
    })),
  });

  cleanExpired(registrationChallenges);
  registrationChallenges.set(String(userId), {
    challenge: options.challenge,
    expires: Date.now() + 5 * 60 * 1000,
  });

  res.json(options);
});

// ── Registration finish ─────────────────────────────────────

router.post("/auth/webauthn/register/finish", async (req, res): Promise<void> => {
  const userId = req.cookies?.session_user_id ? parseInt(req.cookies.session_user_id, 10) : null;
  if (!userId || isNaN(userId)) { res.status(401).json({ error: "Unauthorized" }); return; }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user || user.role !== "admin") { res.status(403).json({ error: "Admin only" }); return; }

  const stored = registrationChallenges.get(String(userId));
  if (!stored || stored.expires < Date.now()) {
    res.status(400).json({ error: "Registration challenge expired or missing" });
    return;
  }

  const { origin, rpID } = getOriginAndRpId(req);
  const { credential, deviceName } = req.body ?? {};

  try {
    const verification = await verifyRegistrationResponse({
      response: credential,
      expectedChallenge: stored.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    if (!verification.verified || !verification.registrationInfo) {
      res.status(400).json({ error: "Verification failed" });
      return;
    }

    const { credential: cred } = verification.registrationInfo;

    await db.insert(webauthnCredentialsTable).values({
      userId,
      credentialId: cred.id,
      publicKey: isoBase64URL.fromBuffer(cred.publicKey),
      counter: cred.counter,
      deviceName: typeof deviceName === "string" && deviceName.trim() ? deviceName.trim() : null,
    });

    registrationChallenges.delete(String(userId));
    res.json({ success: true });
  } catch (e: any) {
    req.log.error({ err: e }, "WebAuthn registration verify failed");
    res.status(400).json({ error: e.message ?? "Verification failed" });
  }
});

// ── List credentials ────────────────────────────────────────

router.get("/auth/webauthn/credentials", async (req, res): Promise<void> => {
  const userId = req.cookies?.session_user_id ? parseInt(req.cookies.session_user_id, 10) : null;
  if (!userId || isNaN(userId)) { res.status(401).json({ error: "Unauthorized" }); return; }

  const creds = await db
    .select({
      id: webauthnCredentialsTable.id,
      deviceName: webauthnCredentialsTable.deviceName,
      createdAt: webauthnCredentialsTable.createdAt,
    })
    .from(webauthnCredentialsTable)
    .where(eq(webauthnCredentialsTable.userId, userId));

  res.json(creds);
});

// ── Delete credential ───────────────────────────────────────

router.delete("/auth/webauthn/credentials/:id", async (req, res): Promise<void> => {
  const userId = req.cookies?.session_user_id ? parseInt(req.cookies.session_user_id, 10) : null;
  if (!userId || isNaN(userId)) { res.status(401).json({ error: "Unauthorized" }); return; }

  const credId = parseInt(req.params.id, 10);
  if (isNaN(credId)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db
    .delete(webauthnCredentialsTable)
    .where(
      and(
        eq(webauthnCredentialsTable.id, credId),
        eq(webauthnCredentialsTable.userId, userId),
      ),
    );

  res.json({ success: true });
});

// ── Auth begin ──────────────────────────────────────────────

router.post("/auth/webauthn/login/begin", async (req, res): Promise<void> => {
  const { username } = req.body ?? {};
  const { rpID } = getOriginAndRpId(req);

  let allowCredentials: { id: string; type: "public-key" }[] = [];
  let userId: number | undefined;

  if (username && typeof username === "string") {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
    if (user && user.isActive) {
      userId = user.id;
      const creds = await db
        .select({ credentialId: webauthnCredentialsTable.credentialId })
        .from(webauthnCredentialsTable)
        .where(eq(webauthnCredentialsTable.userId, user.id));
      allowCredentials = creds.map((c) => ({ id: c.credentialId, type: "public-key" as const }));
    }
  }

  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials,
    userVerification: "required",
  });

  const sessionKey = Math.random().toString(36).slice(2) + Date.now().toString(36);
  cleanExpired(authChallenges);
  authChallenges.set(sessionKey, {
    challenge: options.challenge,
    expires: Date.now() + 5 * 60 * 1000,
    userId,
  });

  res.cookie("webauthn_session", sessionKey, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 5 * 60 * 1000,
  });
  res.json(options);
});

// ── Auth finish ─────────────────────────────────────────────

router.post("/auth/webauthn/login/finish", async (req, res): Promise<void> => {
  const sessionKey = req.cookies?.webauthn_session;
  if (!sessionKey) { res.status(400).json({ error: "No WebAuthn session cookie" }); return; }

  const stored = authChallenges.get(sessionKey);
  if (!stored || stored.expires < Date.now()) {
    res.status(400).json({ error: "Challenge expired" });
    return;
  }

  const { origin, rpID } = getOriginAndRpId(req);
  const { credential } = req.body ?? {};

  try {
    const [dbCred] = await db
      .select()
      .from(webauthnCredentialsTable)
      .where(eq(webauthnCredentialsTable.credentialId, credential.id));

    if (!dbCred) { res.status(400).json({ error: "Credential not registered" }); return; }

    const verification = await verifyAuthenticationResponse({
      response: credential,
      expectedChallenge: stored.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: dbCred.credentialId,
        publicKey: isoBase64URL.toBuffer(dbCred.publicKey),
        counter: dbCred.counter,
      },
    });

    if (!verification.verified) { res.status(401).json({ error: "Verification failed" }); return; }

    await db
      .update(webauthnCredentialsTable)
      .set({ counter: verification.authenticationInfo.newCounter })
      .where(eq(webauthnCredentialsTable.id, dbCred.id));

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, dbCred.userId));
    if (!user || !user.isActive) { res.status(401).json({ error: "Account inactive" }); return; }

    res.cookie("session_user_id", user.id.toString(), { httpOnly: true, sameSite: "lax" });
    res.cookie("session_user_role", user.role, { httpOnly: true, sameSite: "lax" });
    res.clearCookie("webauthn_session");
    authChallenges.delete(sessionKey);

    let agentId: number | null = null;
    if (user.role === "agent") {
      const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.userId, user.id));
      agentId = agent?.id ?? null;
    }

    res.json({
      user: { id: user.id, username: user.username, role: user.role, name: user.name, agentId },
      token: Buffer.from(`${user.id}:${user.role}`).toString("base64"),
    });
  } catch (e: any) {
    req.log.error({ err: e }, "WebAuthn auth verify failed");
    res.status(400).json({ error: e.message ?? "Verification failed" });
  }
});

export default router;
