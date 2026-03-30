import { getCurrentUser } from "@/app/lib/auth";
import { sql, initDb } from "@/app/lib/db";

export async function GET() {
  try {
    const auth = await getCurrentUser();
    if (!auth) {
      return Response.json({ user: null }, { status: 401 });
    }

    await initDb();
    const result = await sql`SELECT id, email, name FROM users WHERE id = ${auth.userId}`;
    if (result.rows.length === 0) {
      return Response.json({ user: null }, { status: 401 });
    }

    const user = result.rows[0];
    return Response.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch {
    return Response.json({ user: null }, { status: 401 });
  }
}
