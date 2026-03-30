import { sql } from "@vercel/postgres";

export async function initDb() {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      completed BOOLEAN DEFAULT FALSE,
      category TEXT DEFAULT 'Personal',
      color TEXT DEFAULT '#6C5CE7',
      icon TEXT DEFAULT '🏠',
      priority TEXT DEFAULT 'Medium',
      priority_color TEXT DEFAULT '#FDCB6E',
      start_hour INTEGER DEFAULT 9,
      start_min INTEGER DEFAULT 0,
      end_hour INTEGER DEFAULT 10,
      end_min INTEGER DEFAULT 0,
      date TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_tasks_user_date ON tasks(user_id, date)
  `;

  // Add notes column if it doesn't exist
  try {
    await sql`ALTER TABLE tasks ADD COLUMN notes TEXT DEFAULT ''`;
  } catch {
    // Column already exists — ignore
  }
}

// Typed query helpers
export { sql };
