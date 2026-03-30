"use client";

import { Task, formatTime12, timeToMinutes, getToday } from "./types";

interface TaskCardProps {
  task: Task;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

export default function TaskCard({ task, onToggle, onEdit, onDelete }: TaskCardProps) {
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const isActive =
    task.date === getToday() &&
    !task.completed &&
    nowMins >= timeToMinutes(task.startHour, task.startMin) &&
    nowMins < timeToMinutes(task.endHour, task.endMin);

  const durationMins =
    timeToMinutes(task.endHour, task.endMin) - timeToMinutes(task.startHour, task.startMin);
  const durationStr =
    durationMins >= 60
      ? `${Math.floor(durationMins / 60)}h${durationMins % 60 ? ` ${durationMins % 60}m` : ""}`
      : `${durationMins}m`;

  // Get first meaningful line from notes as preview
  const notesPreview = (() => {
    if (!task.notes) return null;
    const lines = task.notes.split("\n").map(l => l.trim()).filter(Boolean);
    // Find first bullet or content line (skip headings)
    for (const line of lines) {
      if (line.match(/^\*\*(.+?)\*\*$/) || line.match(/^##\s/)) continue;
      const clean = line.replace(/^[-*•]\s+/, "").trim();
      if (clean.length > 2) return clean.length > 50 ? clean.slice(0, 50) + "…" : clean;
    }
    return null;
  })();

  return (
    <div
      className={`group flex gap-3 p-4 rounded-2xl border transition-all duration-300 animate-fade-in cursor-pointer
        ${isActive ? "border-primary bg-primary/5 animate-pulse-glow" : "border-border bg-surface hover:border-surface-light hover:bg-surface/80"}
        ${task.completed ? "opacity-50" : ""}`}
      onClick={() => onEdit(task)}
    >
      {/* Time Column */}
      <div className="flex flex-col items-center w-16 shrink-0 pt-0.5">
        <span className={`text-xs font-bold ${isActive ? "text-primary" : "text-gray-300"}`}>
          {formatTime12(task.startHour, task.startMin)}
        </span>
        <div className="w-0.5 flex-1 my-1 rounded-full" style={{ backgroundColor: task.color }} />
        <span className="text-xs font-semibold text-gray-500">
          {formatTime12(task.endHour, task.endMin)}
        </span>
      </div>

      {/* Color Bar */}
      <div className="w-1 rounded-full shrink-0" style={{ backgroundColor: task.color }} />

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-3 mb-2">
          {/* Checkbox */}
          <button
            onClick={(e) => { e.stopPropagation(); onToggle(task.id); }}
            className="w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all cursor-pointer hover:scale-110"
            style={{ borderColor: task.color }}
          >
            {task.completed && (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M3 7L6 10L11 4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </button>

          <div className="min-w-0">
            <span className={`text-[15px] font-medium leading-snug ${task.completed ? "line-through text-gray-500" : "text-gray-100"}`}>
              {task.text}
            </span>
            {notesPreview && (
              <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                📝 {notesPreview}
              </p>
            )}
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-1.5 ml-9">
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold"
            style={{ backgroundColor: task.color + "20", color: task.color }}
          >
            {task.icon} {task.category}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-primary/10 text-primary-light">
            ⏱ {durationStr}
          </span>
          {isActive && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-primary/20 text-primary">
              ● NOW
            </span>
          )}
        </div>
      </div>

      {/* Delete */}
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 self-center p-2 rounded-xl hover:bg-danger/20 active:bg-danger/20 text-danger transition-all cursor-pointer"
        title="Delete"
      >
        ✕
      </button>
    </div>
  );
}
