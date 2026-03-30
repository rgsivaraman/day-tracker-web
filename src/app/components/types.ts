export interface Task {
  id: string;
  text: string;
  completed: boolean;
  category: string;
  color: string;
  icon: string;
  priority: "Low" | "Medium" | "High";
  priorityColor: string;
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  date: string;
  notes?: string;
}

export interface Category {
  label: string;
  icon: string;
  color: string;
}

export interface Priority {
  label: "Low" | "Medium" | "High";
  color: string;
  icon: string;
}

export const CATEGORIES: Category[] = [
  { label: "All", icon: "📋", color: "#A29BFE" },
  { label: "Personal", icon: "🏠", color: "#6C5CE7" },
  { label: "Work", icon: "💼", color: "#00B894" },
  { label: "Health", icon: "💪", color: "#E17055" },
  { label: "Study", icon: "📚", color: "#0984E3" },
  { label: "Other", icon: "📌", color: "#636E72" },
];

export const PRIORITIES: Priority[] = [
  { label: "Low", color: "#00B894", icon: "🟢" },
  { label: "Medium", color: "#FDCB6E", icon: "🟡" },
  { label: "High", color: "#E17055", icon: "🔴" },
];

// Convert DB row to frontend Task
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rowToTask(row: any): Task {
  return {
    id: row.id,
    text: row.text,
    completed: row.completed === 1 || row.completed === true,
    category: row.category,
    color: row.color,
    icon: row.icon,
    priority: row.priority,
    priorityColor: row.priority_color ?? row.priorityColor,
    startHour: row.start_hour ?? row.startHour,
    startMin: row.start_min ?? row.startMin,
    endHour: row.end_hour ?? row.endHour,
    endMin: row.end_min ?? row.endMin,
    date: row.date,
    notes: row.notes ?? "",
  };
}

export interface ParsedTopic {
  heading: string;
  items: string[];
}

/**
 * Parse notes into heading → topics structure.
 * Supports:
 *   **Heading** or ## Heading lines as group headers
 *   - item or * item as bullet points under the current heading
 *   Plain lines become items under the current or "General" heading
 */
export function parseNotes(notes: string): ParsedTopic[] {
  if (!notes || !notes.trim()) return [];

  const lines = notes.split("\n");
  const groups: ParsedTopic[] = [];
  let current: ParsedTopic | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    // Check for heading: **Heading** or ## Heading
    const headingMatch = line.match(/^\*\*(.+?)\*\*$/) || line.match(/^##\s*(.+)$/);
    if (headingMatch) {
      current = { heading: headingMatch[1].trim(), items: [] };
      groups.push(current);
      continue;
    }

    // Check for bullet: - item or * item or • item
    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (!current) {
        current = { heading: "General", items: [] };
        groups.push(current);
      }
      const item = bulletMatch[1].trim();
      if (item.length > 2) current.items.push(item);
      continue;
    }

    // Plain line — treat as an item under current heading or "General"
    if (line.length > 3) {
      if (!current) {
        current = { heading: "General", items: [] };
        groups.push(current);
      }
      current.items.push(line);
    }
  }

  // Filter out headings with no items
  return groups.filter((g) => g.items.length > 0);
}

export const pad = (n: number) => String(n).padStart(2, "0");

export const formatTime12 = (h: number, m: number) => {
  const ampm = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${hour12}:${pad(m)} ${ampm}`;
};

export const timeToMinutes = (h: number, m: number) => h * 60 + m;

export const getToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const formatDateFull = (dateStr: string) => {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

export const formatDateShort = (dateStr: string) => {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};
