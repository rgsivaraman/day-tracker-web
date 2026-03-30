import { NextRequest } from "next/server";
import { sql, initDb } from "@/app/lib/db";
import { verifyPassword, createToken, setAuthCookie } from "@/app/lib/auth";

export async function POST(request: NextRequest) {
  try {
    await initDb();

    const { email, password } = await request.json();

    if (!email || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }

    const result = await sql`
      SELECT id, email, name, password_hash FROM users WHERE email = ${email.toLowerCase().trim()}
    `;

    if (result.rows.length === 0) {
      return Response.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const user = result.rows[0];
    const valid = await verifyPassword(password, user.password_hash);

    if (!valid) {
      return Response.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const token = await createToken(user.id, user.email);
    await setAuthCookie(token);

    return Response.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error("Login error:", error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}
