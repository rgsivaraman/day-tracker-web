import { NextRequest } from "next/server";
import { sql, initDb } from "@/app/lib/db";
import { hashPassword, createToken, setAuthCookie } from "@/app/lib/auth";

export async function POST(request: NextRequest) {
  try {
    await initDb();

    const { email, password, name } = await request.json();
    
    if (!email || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }

    if (password.length < 6) {
      return Response.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    // Check if user exists
    const existing = await sql`SELECT id FROM users WHERE email = ${email.toLowerCase().trim()}`;
    if (existing.rows.length > 0) {
      return Response.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const result = await sql`
      INSERT INTO users (email, password_hash, name)
      VALUES (${email.toLowerCase().trim()}, ${passwordHash}, ${name || ""})
      RETURNING id, email, name
    `;

    const user = result.rows[0];
    const token = await createToken(user.id, user.email);
    await setAuthCookie(token);

    return Response.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error("Register error:", error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}
