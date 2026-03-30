"use client";

import { useState, useMemo } from "react";
import { Task, CATEGORIES, parseNotes } from "./types";

type ViewMode = "week" | "month";

interface GroupedEntry {
  date: string;
  taskName: string;
  items: string[];
}

interface SubGroup {
  heading: string;
  entries: GroupedEntry[];
}

interface CategoryGroup {
  category: string;
  icon: string;
  color: string;
  subGroups: SubGroup[];
  totalItems: number;
}

function getWeekRange(refDate: Date): [Date, Date] {
  const d = new Date(refDate);
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1; // Monday start
  const start = new Date(d);
  start.setDate(d.getDate() - diff);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return [start, end];
}

function getMonthRange(refDate: Date): [Date, Date] {
  const start = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
  const end = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0, 23, 59, 59, 999);
  return [start, end];
}

function formatDateLabel(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function formatWeekLabel(start: Date, end: Date): string {
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${fmt(start)} – ${fmt(end)}`;
}

function formatMonthLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export default function ActivityTracker({ tasks }: { tasks: Task[] }) {
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [refDate, setRefDate] = useState(() => new Date());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [expandedSubs, setExpandedSubs] = useState<Set<string>>(new Set());

  const [rangeStart, rangeEnd] = useMemo(() => {
    return viewMode === "week" ? getWeekRange(refDate) : getMonthRange(refDate);
  }, [viewMode, refDate]);

  const navigate = (offset: number) => {
    setRefDate((prev) => {
      const d = new Date(prev);
      if (viewMode === "week") d.setDate(d.getDate() + offset * 7);
      else d.setMonth(d.getMonth() + offset);
      return d;
    });
  };

  const goToToday = () => setRefDate(new Date());

  // Filter tasks in the date range that have notes
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (!t.notes || !t.notes.trim()) return false;
      const taskDate = new Date(t.date + "T00:00:00");
      return taskDate >= rangeStart && taskDate <= rangeEnd;
    });
  }, [tasks, rangeStart, rangeEnd]);

  // Build two-level grouping: Category → SubHeading → entries
  const categoryGroups: CategoryGroup[] = useMemo(() => {
    const catMap = new Map<string, Map<string, GroupedEntry[]>>();

    for (const task of filteredTasks) {
      const parsed = parseNotes(task.notes || "");
      if (parsed.length === 0) continue;

      const catKey = task.category;
      if (!catMap.has(catKey)) catMap.set(catKey, new Map());
      const subMap = catMap.get(catKey)!;

      for (const group of parsed) {
        if (!subMap.has(group.heading)) subMap.set(group.heading, []);
        subMap.get(group.heading)!.push({
          date: task.date,
          taskName: task.text,
          items: group.items,
        });
      }
    }

    const result: CategoryGroup[] = [];
    for (const [catLabel, subMap] of catMap) {
      const catInfo = CATEGORIES.find((c) => c.label === catLabel);
      const subGroups: SubGroup[] = [];
      let totalItems = 0;
      for (const [heading, entries] of subMap) {
        // Sort entries by date
        entries.sort((a, b) => a.date.localeCompare(b.date));
        totalItems += entries.reduce((sum, e) => sum + e.items.length, 0);
        subGroups.push({ heading, entries });
      }
      // Sort sub-groups alphabetically
      subGroups.sort((a, b) => a.heading.localeCompare(b.heading));

      result.push({
        category: catLabel,
        icon: catInfo?.icon || "📌",
        color: catInfo?.color || "#636E72",
        subGroups,
        totalItems,
      });
    }

    // Sort categories by total items descending
    result.sort((a, b) => b.totalItems - a.totalItems);
    return result;
  }, [filteredTasks]);

  const totalTopics = categoryGroups.reduce((sum, g) => sum + g.totalItems, 0);

  const toggleCategory = (cat: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const toggleSub = (key: string) => {
    setExpandedSubs((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const rangeLabel = viewMode === "week"
    ? formatWeekLabel(rangeStart, rangeEnd)
    : formatMonthLabel(rangeStart);

  // Check if the current range includes today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isCurrentRange = today >= rangeStart && today <= rangeEnd;

  return (
    <div className="flex flex-col flex-1 animate-fade-in w-full pb-8">
      {/* View Mode Toggle */}
      <div className="flex bg-[#0a0a1a] rounded-2xl p-1 mb-5 border border-border">
        {(["week", "month"] as const).map((mode) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer
              ${viewMode === mode ? "bg-primary text-white shadow-md" : "text-gray-500 hover:text-gray-300"}`}
          >
            {mode === "week" ? "📅 Week" : "📆 Month"}
          </button>
        ))}
      </div>

      {/* Date Range Navigator */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center hover:bg-surface-light transition-colors text-xl text-primary-light cursor-pointer shadow-sm"
        >
          ‹
        </button>
        <button
          onClick={goToToday}
          className="text-center cursor-pointer hover:opacity-80 transition-opacity"
        >
          <div className="text-lg font-bold">{isCurrentRange ? (viewMode === "week" ? "📍 This Week" : "📍 This Month") : rangeLabel}</div>
          {isCurrentRange && <div className="text-xs text-gray-500">{rangeLabel}</div>}
        </button>
        <button
          onClick={() => navigate(1)}
          className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center hover:bg-surface-light transition-colors text-xl text-primary-light cursor-pointer shadow-sm"
        >
          ›
        </button>
      </div>

      {/* Summary Card */}
      <div className="bg-gradient-to-br from-surface to-[#16162a] border border-border/70 rounded-3xl p-5 sm:p-8 mb-6 text-center shadow-2xl relative overflow-hidden group">
        <div className="absolute -inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-2 relative z-10">Topics Covered</h2>
        <div className="text-4xl sm:text-6xl font-black text-white tracking-tighter relative z-10 mb-1">
          {totalTopics} <span className="text-xl sm:text-2xl text-primary-light font-bold">topics</span>
        </div>
        <p className="text-xs font-medium text-gray-500 relative z-10 mt-2">
          Across {categoryGroups.length} {categoryGroups.length === 1 ? "category" : "categories"} • {filteredTasks.length} {filteredTasks.length === 1 ? "entry" : "entries"}
        </p>
      </div>

      {/* Category Groups */}
      {categoryGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center bg-surface/40 rounded-3xl border border-border/50 border-dashed animate-fade-in">
          <span className="text-5xl mb-4 opacity-70">📝</span>
          <h3 className="text-lg font-bold mb-1 text-gray-300">No notes yet</h3>
          <p className="text-gray-500 text-sm font-medium px-6">
            Add notes to your tasks using **Heading** and - bullet points to track your learning topics here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {categoryGroups.map((catGroup, ci) => {
            const isCatExpanded = expandedCategories.has(catGroup.category);
            return (
              <div
                key={catGroup.category}
                className="bg-surface border border-border/50 rounded-2xl overflow-hidden shadow-sm animate-fade-in"
                style={{ animationDelay: `${ci * 80}ms` }}
              >
                {/* Category Header */}
                <button
                  onClick={() => toggleCategory(catGroup.category)}
                  className="w-full flex items-center gap-3 p-4 sm:p-5 hover:bg-surface-light/50 transition-colors cursor-pointer"
                >
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl bg-[#0a0a1a] shadow-inner shrink-0"
                    style={{ borderBottom: `2px solid ${catGroup.color}` }}
                  >
                    {catGroup.icon}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <h4 className="font-bold text-white text-base">{catGroup.category}</h4>
                    <div className="text-[11px] text-gray-500 font-semibold mt-0.5">
                      {catGroup.subGroups.length} {catGroup.subGroups.length === 1 ? "topic" : "topics"} • {catGroup.totalItems} {catGroup.totalItems === 1 ? "item" : "items"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-extrabold" style={{ color: catGroup.color }}>
                      {catGroup.totalItems}
                    </span>
                    <span className={`text-gray-500 transition-transform duration-200 ${isCatExpanded ? "rotate-180" : ""}`}>
                      ▼
                    </span>
                  </div>
                </button>

                {/* Expanded Sub-groups */}
                {isCatExpanded && (
                  <div className="border-t border-border/30 px-3 sm:px-4 pb-3 sm:pb-4">
                    {catGroup.subGroups.map((sub) => {
                      const subKey = `${catGroup.category}::${sub.heading}`;
                      const isSubExpanded = expandedSubs.has(subKey);
                      const itemCount = sub.entries.reduce((s, e) => s + e.items.length, 0);
                      return (
                        <div key={subKey} className="mt-2">
                          {/* Sub-heading */}
                          <button
                            onClick={() => toggleSub(subKey)}
                            className="w-full flex items-center gap-2.5 py-2.5 px-3 rounded-xl hover:bg-[#0a0a1a]/60 transition-colors cursor-pointer"
                          >
                            <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: catGroup.color }} />
                            <span className="font-semibold text-sm text-gray-200 flex-1 text-left">{sub.heading}</span>
                            <span className="text-xs text-gray-500 font-semibold">{itemCount}</span>
                            <span className={`text-[10px] text-gray-600 transition-transform duration-200 ${isSubExpanded ? "rotate-180" : ""}`}>
                              ▼
                            </span>
                          </button>

                          {/* Expanded items */}
                          {isSubExpanded && (
                            <div className="ml-5 pl-3 border-l-2 border-border/40 mt-1 mb-2">
                              {sub.entries.map((entry, ei) => (
                                <div key={`${entry.date}-${ei}`} className="mb-2 last:mb-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary-light font-semibold">
                                      {formatDateLabel(entry.date)}
                                    </span>
                                    <span className="text-[10px] text-gray-600 truncate">{entry.taskName}</span>
                                  </div>
                                  {entry.items.map((item, ii) => (
                                    <div
                                      key={ii}
                                      className="flex items-start gap-2 py-1 pl-1 text-sm text-gray-300"
                                    >
                                      <span className="text-primary/60 mt-1 text-[8px]">●</span>
                                      <span className="leading-snug">{item}</span>
                                    </div>
                                  ))}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
