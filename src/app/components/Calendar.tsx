"use client";

import { useState, useMemo } from "react";
import { Task, formatTime12, timeToMinutes, getToday, formatDateFull, pad } from "./types";

interface CalendarProps {
  tasks: Task[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onToggleTask: (id: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function Calendar({ tasks, selectedDate, onSelectDate, onToggleTask }: CalendarProps) {
  const today = getToday();
  const [viewDate, setViewDate] = useState(selectedDate);
  const [year, month] = viewDate.split("-").map(Number);
  const [pickedDate, setPickedDate] = useState(selectedDate);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const prevMonthDays = new Date(year, month - 1, 0).getDate();

    const days: { date: string; day: number; isCurrentMonth: boolean }[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const m = month - 1 < 1 ? 12 : month - 1;
      const y = month - 1 < 1 ? year - 1 : year;
      days.push({ date: `${y}-${pad(m)}-${pad(d)}`, day: d, isCurrentMonth: false });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      days.push({ date: `${year}-${pad(month)}-${pad(d)}`, day: d, isCurrentMonth: true });
    }

    const remaining = 42 - days.length;
    for (let d = 1; d <= remaining; d++) {
      const m = month + 1 > 12 ? 1 : month + 1;
      const y = month + 1 > 12 ? year + 1 : year;
      days.push({ date: `${y}-${pad(m)}-${pad(d)}`, day: d, isCurrentMonth: false });
    }

    return days;
  }, [year, month]);

  const tasksByDate = useMemo(() => {
    const map: Record<string, Task[]> = {};
    tasks.forEach((t) => {
      if (!map[t.date]) map[t.date] = [];
      map[t.date].push(t);
    });
    Object.values(map).forEach((arr) =>
      arr.sort((a, b) => a.startHour * 60 + a.startMin - (b.startHour * 60 + b.startMin))
    );
    return map;
  }, [tasks]);

  const changeMonth = (offset: number) => {
    let newMonth = month + offset;
    let newYear = year;
    if (newMonth < 1) { newMonth = 12; newYear--; }
    if (newMonth > 12) { newMonth = 1; newYear++; }
    setViewDate(`${newYear}-${pad(newMonth)}-01`);
  };

  const handleDayClick = (date: string) => {
    setPickedDate(date);
    onSelectDate(date);
  };

  // Tasks for the picked date
  const pickedTasks = tasksByDate[pickedDate] || [];

  // Month stats
  const monthPrefix = `${year}-${pad(month)}`;
  const monthTasks = tasks.filter((t) => t.date.startsWith(monthPrefix));
  const activeDays = new Set(monthTasks.map((t) => t.date)).size;

  return (
    <div className="animate-fade-in">
      {/* Month Header */}
      <div className="flex items-center justify-between mb-6 px-2">
        <button onClick={() => changeMonth(-1)} className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center hover:bg-surface-light transition-colors cursor-pointer">
          <span className="text-primary-light text-lg">‹</span>
        </button>
        <div className="text-center">
          <h2 className="text-xl font-extrabold">{MONTH_NAMES[month - 1]} {year}</h2>
        </div>
        <button onClick={() => changeMonth(1)} className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center hover:bg-surface-light transition-colors cursor-pointer">
          <span className="text-primary-light text-lg">›</span>
        </button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-center text-xs font-bold text-primary-light py-2 uppercase tracking-wider">{d}</div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map(({ date, day, isCurrentMonth }, i) => {
          const dayTasks = tasksByDate[date] || [];
          const isSelected = date === pickedDate;
          const isToday = date === today;
          const hasCompletedAll = dayTasks.length > 0 && dayTasks.every((t) => t.completed);

          return (
            <button
              key={i}
              onClick={() => handleDayClick(date)}
              className={`relative rounded-xl sm:rounded-2xl p-1 sm:p-1.5 min-h-[56px] sm:min-h-[100px] flex flex-col items-stretch transition-all duration-200 cursor-pointer border
                ${!isCurrentMonth ? "opacity-30" : ""}
                ${isSelected ? "bg-primary/15 border-primary shadow-lg shadow-primary/10" : "bg-surface/50 border-transparent hover:bg-surface hover:border-border"}
              `}
            >
              <div className="flex items-center justify-between mb-1 px-1">
                <span className={`text-xs sm:text-sm font-bold w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md sm:rounded-lg
                  ${isToday ? "bg-primary text-white" : isSelected ? "text-primary" : "text-gray-400"}`}>
                  {day}
                </span>
                {hasCompletedAll && <span className="text-xs">✅</span>}
              </div>

              {/* Task previews: hidden on mobile, visible on sm+ */}
              <div className="hidden sm:flex flex-col gap-0.5 flex-1 overflow-hidden">
                {dayTasks.slice(0, 3).map((task) => (
                  <div
                    key={task.id}
                    className={`text-[10px] leading-tight font-medium px-1.5 py-0.5 rounded-md truncate ${task.completed ? "line-through opacity-50" : ""}`}
                    style={{ backgroundColor: task.color + "25", color: task.color }}
                    title={`${formatTime12(task.startHour, task.startMin)} - ${task.text}`}
                  >
                    {formatTime12(task.startHour, task.startMin).replace(/ (AM|PM)/, "")} {task.text}
                  </div>
                ))}
                {dayTasks.length > 3 && (
                  <span className="text-[10px] text-gray-500 font-semibold pl-1.5">+{dayTasks.length - 3} more</span>
                )}
              </div>

              {/* Mobile: show dots + count */}
              {dayTasks.length > 0 && (
                <div className="flex sm:hidden flex-col items-center gap-0.5 mt-auto">
                  <div className="flex gap-0.5 justify-center">
                    {[...new Set(dayTasks.map((t) => t.color))].slice(0, 3).map((color, idx) => (
                      <div key={idx} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
                    ))}
                  </div>
                  {dayTasks.length > 0 && <span className="text-[9px] text-gray-500 font-semibold">{dayTasks.length}</span>}
                </div>
              )}
              {/* Desktop: show dots */}
              {dayTasks.length > 0 && (
                <div className="hidden sm:flex gap-0.5 justify-center mt-1">
                  {[...new Set(dayTasks.map((t) => t.color))].slice(0, 4).map((color, idx) => (
                    <div key={idx} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* ─── Selected Date Task Panel ─── */}
      <div className="mt-6 bg-surface border border-border rounded-2xl p-5 animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold">{formatDateFull(pickedDate)}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {pickedTasks.length} {pickedTasks.length === 1 ? "entry" : "entries"}
              {pickedTasks.length > 0 && ` · ${(pickedTasks.reduce((s, t) => s + timeToMinutes(t.endHour, t.endMin) - timeToMinutes(t.startHour, t.startMin), 0) / 60).toFixed(1)}h tracked`}
            </p>
          </div>
          {pickedDate === today && (
            <span className="text-xs font-bold text-primary bg-primary/15 px-2.5 py-1 rounded-lg">Today</span>
          )}
        </div>

        {pickedTasks.length === 0 ? (
          <div className="text-center py-8">
            <span className="text-4xl block mb-2">📭</span>
            <p className="text-gray-500 text-sm">No tasks logged for this day</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {pickedTasks.map((task) => {
              const durationMins = timeToMinutes(task.endHour, task.endMin) - timeToMinutes(task.startHour, task.startMin);
              return (
                <div
                  key={task.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${task.completed ? "opacity-50 border-border" : "border-border hover:border-surface-light"}`}
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => onToggleTask(task.id)}
                    className="w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer hover:scale-110"
                    style={{ borderColor: task.color }}
                  >
                    {task.completed && (
                      <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                        <path d="M3 7L6 10L11 4" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </button>

                  {/* Color dot */}
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: task.color }} />

                  {/* Time */}
                  <div className="text-[11px] sm:text-xs text-gray-400 font-semibold w-20 sm:w-24 shrink-0">
                    {formatTime12(task.startHour, task.startMin)}
                    <span className="text-gray-600 mx-1">–</span>
                    {formatTime12(task.endHour, task.endMin)}
                  </div>

                  {/* Task text */}
                  <span className={`flex-1 text-sm font-medium truncate ${task.completed ? "line-through text-gray-500" : "text-gray-200"}`}>
                    {task.text}
                  </span>

                  {/* Badges */}
                  <span
                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0 hidden sm:inline"
                    style={{ backgroundColor: task.color + "20", color: task.color }}
                  >
                    {task.icon} {task.category}
                  </span>
                  <span className="text-[10px] text-gray-500 font-medium shrink-0">
                    {durationMins >= 60 ? `${Math.floor(durationMins / 60)}h${durationMins % 60 ? ` ${durationMins % 60}m` : ""}` : `${durationMins}m`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Monthly Stats */}
      {(() => {
        const totalHours = monthTasks.reduce((sum, t) => {
          return sum + (timeToMinutes(t.endHour, t.endMin) - timeToMinutes(t.startHour, t.startMin));
        }, 0) / 60;
        const avgEntriesPerDay = activeDays > 0 ? (monthTasks.length / activeDays).toFixed(1) : "0";

        return (
          <div className="mt-4 bg-surface border border-border rounded-2xl p-5">
            <h3 className="text-base font-bold mb-4">📊 Monthly Overview</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-extrabold text-primary-light">{monthTasks.length}</div>
                <div className="text-xs text-gray-500 mt-1">Entries</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-extrabold text-success">{totalHours.toFixed(1)}h</div>
                <div className="text-xs text-gray-500 mt-1">Hours Tracked</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-extrabold text-primary-light">{activeDays}</div>
                <div className="text-xs text-gray-500 mt-1">Active Days</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-extrabold text-warning">{avgEntriesPerDay}</div>
                <div className="text-xs text-gray-500 mt-1">Avg/Day</div>
              </div>
            </div>
            <div className="text-xs text-gray-500">
              Productivity is based on number of productive entries logged each day.
            </div>
          </div>
        );
      })()}
    </div>
  );
}
