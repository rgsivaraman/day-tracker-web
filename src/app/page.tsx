"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import TaskCard from "./components/TaskCard";
import TaskModal from "./components/TaskModal";
import Calendar from "./components/Calendar";
import AuthScreen from "./components/AuthScreen";
import ActivityTracker from "./components/ActivityTracker";
import {
  Task, CATEGORIES, Category,
  getToday, formatDateFull, formatDateShort, timeToMinutes,
} from "./components/types";

const MAX_DAILY_ENTRIES = 8;

interface User {
  id: number;
  email: string;
  name: string;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [activeTab, setActiveTab] = useState<"tasks" | "calendar" | "activity">("tasks");
  const [filterCategory, setFilterCategory] = useState<Category>(CATEGORIES[0]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Check auth on mount
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) setUser(data.user);
      })
      .catch(() => {})
      .finally(() => setAuthChecked(true));
  }, []);

  // Load tasks when user is set
  useEffect(() => {
    if (!user) return;
    setSyncing(true);
    fetch("/api/tasks")
      .then((res) => res.json())
      .then((data) => {
        if (data.tasks) setTasks(data.tasks);
      })
      .catch(console.error)
      .finally(() => setSyncing(false));
  }, [user]);

  const addOrUpdateTask = useCallback(async (partial: Partial<Task>) => {
    if (editingTask) {
      // Optimistic update
      setTasks((prev) => prev.map((t) => (t.id === editingTask.id ? { ...t, ...partial } : t)));
      setEditingTask(null);
      // Sync to API
      try {
        await fetch(`/api/tasks/${editingTask.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(partial),
        });
      } catch (err) {
        console.error("Failed to update task:", err);
      }
    } else {
      const newTask: Task = {
        id: Date.now().toString(),
        text: partial.text || "",
        completed: false,
        category: partial.category || "Personal",
        color: partial.color || "#6C5CE7",
        icon: partial.icon || "🏠",
        priority: partial.priority || "Medium",
        priorityColor: partial.priorityColor || "#FDCB6E",
        startHour: partial.startHour ?? 9,
        startMin: partial.startMin ?? 0,
        endHour: partial.endHour ?? 10,
        endMin: partial.endMin ?? 0,
        date: selectedDate,
        notes: partial.notes || "",
      };
      // Optimistic add
      setTasks((prev) => [...prev, newTask]);
      setEditingTask(null);
      // Sync to API
      try {
        await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newTask),
        });
      } catch (err) {
        console.error("Failed to create task:", err);
      }
    }
  }, [editingTask, selectedDate]);

  const toggleTask = useCallback(async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const newCompleted = !task.completed;
    // Optimistic
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: newCompleted } : t)));
    try {
      await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: newCompleted }),
      });
    } catch (err) {
      console.error("Failed to toggle task:", err);
    }
  }, [tasks]);

  const deleteTask = useCallback(async (id: string) => {
    // Optimistic
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setDeleteConfirm(null);
    try {
      await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setTasks([]);
  };

  const changeDate = (offset: number) => {
    const d = new Date(selectedDate + "T00:00:00");
    d.setDate(d.getDate() + offset);
    setSelectedDate(d.toISOString().split("T")[0]);
  };

  const dayTasks = useMemo(() => {
    let filtered = tasks.filter((t) => t.date === selectedDate);
    if (filterCategory.label !== "All") {
      filtered = filtered.filter((t) => t.category === filterCategory.label);
    }
    return filtered.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return timeToMinutes(a.startHour, a.startMin) - timeToMinutes(b.startHour, b.startMin);
    });
  }, [tasks, selectedDate, filterCategory]);

  const completedCount = dayTasks.filter((t) => t.completed).length;
  const totalCount = dayTasks.length;
  const allDayTasks = tasks.filter((t) => t.date === selectedDate);
  const productivityScore = Math.min(allDayTasks.length / MAX_DAILY_ENTRIES, 1);

  const totalHoursTracked = useMemo(() => {
    return allDayTasks.reduce((sum, t) => {
      return sum + (timeToMinutes(t.endHour, t.endMin) - timeToMinutes(t.startHour, t.startMin));
    }, 0) / 60;
  }, [allDayTasks]);

  const isToday = selectedDate === getToday();

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "☀️ Good Morning";
    if (h < 18) return "🌤️ Good Afternoon";
    return "🌙 Good Evening";
  })();

  // Loading spinner
  if (!authChecked) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Auth screen
  if (!user) {
    return <AuthScreen onAuth={(u) => setUser(u)} />;
  }

  return (
    <div className="flex flex-col flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 pt-4 sm:pt-6 pb-24 sm:pb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 animate-fade-in">
        <div>
          <p className="text-sm font-medium text-primary-light">
            {greeting}{user.name ? `, ${user.name}` : ""}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Day Tracker</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleLogout}
            className="px-3 py-2 rounded-xl bg-surface text-gray-400 text-xs font-semibold hover:bg-surface-light hover:text-gray-200 transition-all cursor-pointer"
            title="Logout"
          >
            Logout
          </button>
          <button
            onClick={() => { setEditingTask(null); setModalOpen(true); }}
            className="hidden sm:flex w-12 h-12 rounded-2xl bg-primary items-center justify-center text-2xl text-white shadow-lg shadow-primary/30 hover:bg-primary/80 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            ＋
          </button>
        </div>
      </div>

      {/* Sync indicator */}
      {syncing && (
        <div className="flex items-center justify-center gap-2 mb-3 text-xs text-gray-500">
          <span className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          Syncing...
        </div>
      )}

      {/* Tab Bar */}
      <div className="flex bg-surface rounded-2xl p-1 mb-6">
        {(["tasks", "calendar", "activity"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer
              ${activeTab === tab ? "bg-primary text-white shadow-md" : "text-gray-500 hover:text-gray-300"}`}
          >
            {tab === "tasks" ? "📝 Tasks" : tab === "calendar" ? "📅 Calendar" : "📊 Activity"}
          </button>
        ))}
      </div>

      {activeTab === "tasks" ? (
        <div className="flex flex-col flex-1 animate-fade-in">
          {/* Date Navigator */}
          <div className="flex items-center justify-between mb-5">
            <button onClick={() => changeDate(-1)} className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center hover:bg-surface-light transition-colors text-xl text-primary-light cursor-pointer">‹</button>
            <button onClick={() => setSelectedDate(getToday())} className="text-center cursor-pointer hover:opacity-80 transition-opacity">
              <div className="text-lg font-bold">{isToday ? "📍 Today" : formatDateShort(selectedDate)}</div>
              <div className="text-xs text-gray-500">{formatDateFull(selectedDate)}</div>
            </button>
            <button onClick={() => changeDate(1)} className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center hover:bg-surface-light transition-colors text-xl text-primary-light cursor-pointer">›</button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mb-4">
            <div className="bg-primary/10 rounded-2xl py-3 text-center">
              <div className="text-xl font-extrabold text-primary-light">{totalCount}</div>
              <div className="text-[11px] text-gray-500 mt-0.5 font-medium">Entries</div>
            </div>
            <div className="bg-success/10 rounded-2xl py-3 text-center">
              <div className="text-xl font-extrabold text-success">{totalHoursTracked.toFixed(1)}h</div>
              <div className="text-[11px] text-gray-500 mt-0.5 font-medium">Tracked</div>
            </div>
            <div className="bg-warning/10 rounded-2xl py-3 text-center">
              <div className="text-xl font-extrabold text-warning">{completedCount}</div>
              <div className="text-[11px] text-gray-500 mt-0.5 font-medium">Done</div>
            </div>
            <div className="bg-info/10 rounded-2xl py-3 text-center">
              <div className="text-xl font-extrabold text-info">{Math.round(productivityScore * 100)}%</div>
              <div className="text-[11px] text-gray-500 mt-0.5 font-medium">Productive</div>
            </div>
          </div>

          {/* Productivity Bar */}
          <div className="mb-1">
            <div className="flex justify-between text-[11px] text-gray-500 mb-1">
              <span>Productivity ({allDayTasks.length}/{MAX_DAILY_ENTRIES} entries)</span>
              <span>{Math.round(productivityScore * 100)}%</span>
            </div>
            <div className="h-2 bg-surface rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${productivityScore * 100}%`,
                  background: productivityScore >= 0.75
                    ? "linear-gradient(90deg, #00B894, #00D2A0)"
                    : productivityScore >= 0.5
                    ? "linear-gradient(90deg, #0984E3, #6C5CE7)"
                    : productivityScore >= 0.25
                    ? "linear-gradient(90deg, #FDCB6E, #F0932B)"
                    : "linear-gradient(90deg, #E17055, #D63031)",
                }}
              />
            </div>
          </div>
          <p className="text-[11px] text-gray-600 mb-5 italic">
            {productivityScore >= 0.75 ? "🔥 Incredible day! Keep it up!" :
             productivityScore >= 0.5 ? "💪 Solid progress! Add more to hit your goal." :
             productivityScore >= 0.25 ? "🌱 Good start. Try scheduling a few more tasks." :
             "📝 Start logging your productive hours!"}
          </p>

          {/* Category Filter */}
          <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.label}
                onClick={() => setFilterCategory(cat)}
                className="flex items-center gap-1 px-3.5 py-2 rounded-full border text-xs font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer"
                style={{
                  backgroundColor: filterCategory.label === cat.label ? cat.color : "transparent",
                  borderColor: filterCategory.label === cat.label ? cat.color : "#2a2a40",
                  color: filterCategory.label === cat.label ? "#fff" : "#888",
                }}
              >
                {cat.icon} {cat.label}
              </button>
            ))}
          </div>

          {/* Task List */}
          {dayTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 py-20 animate-fade-in">
              <span className="text-6xl mb-4">🎯</span>
              <h3 className="text-xl font-bold mb-1">No tasks yet</h3>
              <p className="text-gray-500 text-sm">Tap ＋ to log your productive hours</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {dayTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={toggleTask}
                  onEdit={(t) => { setEditingTask(t); setModalOpen(true); }}
                  onDelete={(id) => setDeleteConfirm(id)}
                />
              ))}
            </div>
          )}
        </div>
      ) : activeTab === "calendar" ? (
        <Calendar
          tasks={tasks}
          selectedDate={selectedDate}
          onSelectDate={(date) => setSelectedDate(date)}
          onToggleTask={toggleTask}
        />
      ) : (
        <ActivityTracker tasks={tasks} />
      )}

      {/* Task Modal */}
      <TaskModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTask(null); }}
        onSave={addOrUpdateTask}
        selectedDate={selectedDate}
        editingTask={editingTask}
        existingTasks={allDayTasks}
      />

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)}>
          <div className="bg-surface border border-border rounded-2xl p-6 w-80 animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-2">Delete Task</h3>
            <p className="text-gray-400 text-sm mb-5">Remove this task permanently?</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-2.5 rounded-xl bg-surface-light text-gray-400 font-semibold hover:bg-border transition-colors cursor-pointer">Cancel</button>
              <button onClick={() => deleteTask(deleteConfirm)} className="flex-1 py-2.5 rounded-xl bg-danger text-white font-bold hover:bg-danger/80 transition-colors cursor-pointer">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile FAB */}
      <button
        onClick={() => { setEditingTask(null); setModalOpen(true); }}
        className="sm:hidden fixed bottom-6 right-5 z-40 w-14 h-14 rounded-full bg-primary flex items-center justify-center text-2xl text-white shadow-xl shadow-primary/40 active:scale-90 transition-transform cursor-pointer"
        style={{ bottom: 'max(1.5rem, calc(env(safe-area-inset-bottom) + 0.75rem))' }}
      >
        ＋
      </button>
    </div>
  );
}
