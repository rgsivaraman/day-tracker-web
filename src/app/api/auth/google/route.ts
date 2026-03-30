import { NextRequest } from "next/server";
import { OAuth2Client } from "google-auth-library";
import { sql, initDb } from "@/app/lib/db";
import { createToken, setAuthCookie } from "@/app/lib/auth";

const client = new OAuth2Client(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

export async function POST(request: NextRequest) {
  try {
    const { credential } = await request.json();

    if (!credential) {
      return Response.json({ error: "Missing Google credential" }, { status: 400 });
    }

    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return Response.json({ error: "Invalid Google token" }, { status: 400 });
    }

    const email = payload.email.toLowerCase().trim();
    const name = payload.name || "Google User";

    await initDb();

    // Check if user exists
    const result = await sql`
      SELECT id, email, name FROM users WHERE email = ${email}
    `;

    let user;

    if (result.rows.length === 0) {
      // Auto-register a new user with a dummy password hash
      const insertResult = await sql`
        INSERT INTO users (email, name, password_hash) 
        VALUES (${email}, ${name}, '*oauth*')
        RETURNING id, email, name
      `;
      user = insertResult.rows[0];
    } else {
      // User exists
      user = result.rows[0];
    }

    // Create session cookie
    const token = await createToken(user.id, user.email);
    await setAuthCookie(token);

    return Response.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error("Google login error:", error);
    return Response.json({ error: "Failed to authenticate with Google" }, { status: 500 });
  }
}
