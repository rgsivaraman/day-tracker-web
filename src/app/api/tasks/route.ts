import { NextRequest } from "next/server";
import { sql, initDb } from "@/app/lib/db";
import { getCurrentUser } from "@/app/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const auth = await getCurrentUser();
    if (!auth) return Response.json({ error: "Unauthorized" }, { status: 401 });

    await initDb();

    const date = request.nextUrl.searchParams.get("date");

    let result;
    if (date) {
      result = await sql`
        SELECT * FROM tasks WHERE user_id = ${auth.userId} AND date = ${date}
        ORDER BY start_hour, start_min
      `;
    } else {
      result = await sql`
        SELECT * FROM tasks WHERE user_id = ${auth.userId}
        ORDER BY date DESC, start_hour, start_min
      `;
    }

    const tasks = result.rows.map((row) => ({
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
    }));

    return Response.json({ tasks });
  } catch (error) {
    console.error("GET tasks error:", error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getCurrentUser();
    if (!auth) return Response.json({ error: "Unauthorized" }, { status: 401 });

    await initDb();

    const body = await request.json();
    const id = body.id || Date.now().toString();

    await sql`
      INSERT INTO tasks (id, user_id, text, completed, category, color, icon, priority, priority_color, start_hour, start_min, end_hour, end_min, date, notes)
      VALUES (
        ${id},
        ${auth.userId},
        ${body.text},
        ${body.completed || false},
        ${body.category || "Personal"},
        ${body.color || "#6C5CE7"},
        ${body.icon || "🏠"},
        ${body.priority || "Medium"},
        ${body.priorityColor || "#FDCB6E"},
        ${body.startHour ?? 9},
        ${body.startMin ?? 0},
        ${body.endHour ?? 10},
        ${body.endMin ?? 0},
        ${body.date},
        ${body.notes || ""}
      )
    `;

    return Response.json({
      task: {
        id,
        text: body.text,
        completed: body.completed || false,
        category: body.category || "Personal",
        color: body.color || "#6C5CE7",
        icon: body.icon || "🏠",
        priority: body.priority || "Medium",
        priorityColor: body.priorityColor || "#FDCB6E",
        startHour: body.startHour ?? 9,
        startMin: body.startMin ?? 0,
        endHour: body.endHour ?? 10,
        endMin: body.endMin ?? 0,
        date: body.date,
        notes: body.notes || "",
      },
    });
  } catch (error) {
    console.error("POST tasks error:", error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}
