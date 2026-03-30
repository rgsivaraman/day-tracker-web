"use client";

import { useState, useEffect, useRef } from "react";
import TimePicker from "./TimePicker";
import {
  Task, CATEGORIES, Category,
  formatTime12, formatDateFull, timeToMinutes,
} from "./types";

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (task: Partial<Task>) => void;
  selectedDate: string;
  editingTask?: Task | null;
  existingTasks: Task[];
}

export default function TaskModal({ open, onClose, onSave, selectedDate, editingTask, existingTasks }: TaskModalProps) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category>(CATEGORIES[1]);
  const [notes, setNotes] = useState("");
  const [startHour, setStartHour] = useState(9);
  const [startMin, setStartMin] = useState(0);
  const [endHour, setEndHour] = useState(10);
  const [endMin, setEndMin] = useState(0);
  const [error, setError] = useState("");
  // Track whether the user has manually toggled the end AM/PM
  const endAmPmManuallySet = useRef(false);

  useEffect(() => {
    endAmPmManuallySet.current = false;
    if (editingTask) {
      setText(editingTask.text);
      setCategory(CATEGORIES.find((c) => c.label === editingTask.category) || CATEGORIES[1]);
      setNotes(editingTask.notes || "");
      setStartHour(editingTask.startHour);
      setStartMin(editingTask.startMin);
      setEndHour(editingTask.endHour);
      setEndMin(editingTask.endMin);
    } else {
      setText("");
      setCategory(CATEGORIES[1]);
      setNotes("");

      const now = new Date();
      const currentH = now.getHours();
      const nextH = currentH + 1 > 23 ? 23 : currentH + 1;
      const nextM = currentH + 1 > 23 ? 59 : 0;

      setStartHour(currentH);
      setStartMin(0);
      setEndHour(nextH);
      setEndMin(nextM);
    }
    setError("");
  }, [editingTask, open]);

  if (!open) return null;

  // When start time's AM/PM is toggled, sync end time to same AM/PM
  const handleStartAmPmToggle = () => {
    if (!endAmPmManuallySet.current) {
      // The start hour was just toggled by +12 inside TimePicker.
      // We need to apply the same +12 shift to end hour.
      setEndHour((prev) => (prev + 12) % 24);
    }
  };

  const handleEndAmPmToggle = () => {
    endAmPmManuallySet.current = true;
  };

  // Wrapper for setStartHour that also syncs end AM/PM when hour crosses 12 boundary
  const handleStartHourChange = (newHour: number) => {
    const wasAm = startHour < 12;
    const isAm = newHour < 12;
    setStartHour(newHour);

    // If AM/PM boundary was crossed by incrementing/decrementing (not by toggle button)
    if (wasAm !== isAm && !endAmPmManuallySet.current) {
      // Flip end hour's AM/PM to match
      const endIsAm = endHour < 12;
      if (endIsAm !== isAm) {
        setEndHour((prev) => (prev + 12) % 24);
      }
    }
  };

  const handleSave = () => {
    if (!text.trim()) { setError("Please enter a task name."); return; }

    const newStart = timeToMinutes(startHour, startMin);
    const newEnd = timeToMinutes(endHour, endMin);

    if (newEnd <= newStart) {
      setError("End time must be after start time.");
      return;
    }

    const hasOverlap = existingTasks.some(t => {
      if (editingTask && t.id === editingTask.id) return false;
      const tStart = timeToMinutes(t.startHour, t.startMin);
      const tEnd = timeToMinutes(t.endHour, t.endMin);
      return newStart < tEnd && newEnd > tStart;
    });

    if (hasOverlap) {
      setError("This time slot overlaps with an existing task.");
      return;
    }

    onSave({
      text: text.trim(),
      category: category.label,
      color: category.color,
      icon: category.icon,
      priority: "Medium",
      priorityColor: "#FDCB6E",
      startHour, startMin, endHour, endMin,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-surface rounded-t-3xl p-4 sm:p-6 animate-slide-up max-h-[90vh] overflow-y-auto"
        style={{ paddingBottom: 'max(2rem, calc(env(safe-area-inset-bottom) + 1.5rem))' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="w-10 h-1 bg-gray-600 rounded-full mx-auto mb-4 sm:mb-5" />

        <h2 className="text-xl sm:text-2xl font-extrabold mb-1">
          {editingTask ? "✏️ Edit Task" : "✨ New Task"}
        </h2>
        <p className="text-sm text-gray-500 mb-4 sm:mb-5">{formatDateFull(selectedDate)}</p>

        {/* Task Input */}
        <input
          type="text"
          value={text}
          onChange={(e) => { setText(e.target.value); setError(""); }}
          placeholder="What did you work on?"
          autoFocus
          className="w-full bg-[#0a0a1a] border border-border rounded-2xl px-4 sm:px-5 py-3 sm:py-3.5 text-white text-base outline-none focus:border-primary transition-colors mb-2"
        />
        {error && <p className="text-danger text-sm mb-3">{error}</p>}

        {/* Time Slot */}
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mt-3 sm:mt-4 mb-2 sm:mb-3">Time Slot</h3>
        <div className="flex items-center justify-center gap-1 sm:gap-4 bg-[#0a0a1a] border border-border rounded-2xl p-2 sm:p-4 mb-2">
          <TimePicker
            label="Start"
            hour={startHour}
            minute={startMin}
            onChangeHour={handleStartHourChange}
            onChangeMinute={setStartMin}
            onToggleAmPm={handleStartAmPmToggle}
          />
          <span className="text-lg sm:text-xl font-bold text-primary">→</span>
          <TimePicker
            label="End"
            hour={endHour}
            minute={endMin}
            onChangeHour={setEndHour}
            onChangeMinute={setEndMin}
            onToggleAmPm={handleEndAmPmToggle}
          />
        </div>
        <p className="text-center text-primary-light text-sm font-semibold mb-4 sm:mb-5">
          {formatTime12(startHour, startMin)} – {formatTime12(endHour, endMin)}
        </p>

        {/* Category */}
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 sm:mb-3">Category</h3>
        <div className="flex flex-wrap gap-2 mb-4 sm:mb-5">
          {CATEGORIES.filter((c) => c.label !== "All").map((cat) => (
            <button
              key={cat.label}
              onClick={() => setCategory(cat)}
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: category.label === cat.label ? cat.color : "transparent",
                borderColor: category.label === cat.label ? cat.color : "#2a2a40",
                color: category.label === cat.label ? "#fff" : "#888",
              }}
            >
              <span>{cat.icon}</span> {cat.label}
            </button>
          ))}
        </div>

        {/* Notes / Topics Learned */}
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 sm:mb-3">📝 Notes / Topics Learned</h3>
        <div className="relative mb-1">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={"**React**\n- Learned useState hook\n- Built a component\n\n**JavaScript**\n- Arrow functions\n- Closures"}
            rows={5}
            className="w-full bg-[#0a0a1a] border border-border rounded-2xl px-4 sm:px-5 py-3 sm:py-3.5 text-white text-sm outline-none focus:border-primary transition-colors resize-none font-mono leading-relaxed"
          />
        </div>
        <p className="text-[11px] text-gray-600 mb-5 italic">
          Use **Heading** for topics, then - bullet points for items
        </p>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 sm:py-3.5 rounded-2xl bg-surface-light text-gray-400 font-semibold hover:bg-border transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-3 sm:py-3.5 rounded-2xl bg-primary text-white font-bold hover:bg-primary/80 transition-colors shadow-lg shadow-primary/30 cursor-pointer"
          >
            {editingTask ? "Save Changes" : "Add Task"}
          </button>
        </div>
      </div>
    </div>
  );
}
