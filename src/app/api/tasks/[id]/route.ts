import { NextRequest } from "next/server";
import { sql, initDb } from "@/app/lib/db";
import { getCurrentUser } from "@/app/lib/auth";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUser();
    if (!auth) return Response.json({ error: "Unauthorized" }, { status: 401 });

    await initDb();
    const { id } = await params;
    const body = await request.json();

    // Verify task belongs to user
    const check = await sql`SELECT id FROM tasks WHERE id = ${id} AND user_id = ${auth.userId}`;
    if (check.rows.length === 0) {
      return Response.json({ error: "Task not found" }, { status: 404 });
    }

    await sql`
      UPDATE tasks SET
        text = COALESCE(${body.text ?? null}, text),
        completed = COALESCE(${body.completed ?? null}, completed),
        category = COALESCE(${body.category ?? null}, category),
        color = COALESCE(${body.color ?? null}, color),
        icon = COALESCE(${body.icon ?? null}, icon),
        priority = COALESCE(${body.priority ?? null}, priority),
        priority_color = COALESCE(${body.priorityColor ?? null}, priority_color),
        start_hour = COALESCE(${body.startHour ?? null}, start_hour),
        start_min = COALESCE(${body.startMin ?? null}, start_min),
        end_hour = COALESCE(${body.endHour ?? null}, end_hour),
        end_min = COALESCE(${body.endMin ?? null}, end_min),
        notes = COALESCE(${body.notes ?? null}, notes)
      WHERE id = ${id} AND user_id = ${auth.userId}
    `;

    // Fetch updated task
    const result = await sql`SELECT * FROM tasks WHERE id = ${id}`;
    const row = result.rows[0];

    return Response.json({
      task: {
        id: row.id,
        text: row.text,
        completed: row.completed,
        category: row.category,
        color: row.color,
        icon: row.icon,
        priority: row.priority,
        priorityColor: row.priority_color,
        startHour: row.start_hour,
        startMin: row.start_min,
        endHour: row.end_hour,
        endMin: row.end_min,
        date: row.date,
        notes: row.notes || "",
      },
    });
  } catch (error) {
    console.error("PUT task error:", error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUser();
    if (!auth) return Response.json({ error: "Unauthorized" }, { status: 401 });

    await initDb();
    const { id } = await params;

    const result = await sql`DELETE FROM tasks WHERE id = ${id} AND user_id = ${auth.userId}`;

    if (result.rowCount === 0) {
      return Response.json({ error: "Task not found" }, { status: 404 });
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error("DELETE task error:", error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}
