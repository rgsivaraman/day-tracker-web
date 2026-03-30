"use client";

import { useState, useMemo } from "react";
import { Task, CATEGORIES, timeToMinutes } from "./types";

export default function MonthlyReport({ tasks }: { tasks: Task[] }) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const changeMonth = (offset: number) => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  };

  const formatMonth = (d: Date) => d.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const monthTasks = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth() + 1;
    const prefix = `${year}-${month.toString().padStart(2, "0")}`;
    
    // We only aggregate completed tasks to show "what is achieved"
    return tasks.filter((t) => t.date.startsWith(prefix) && t.completed);
  }, [tasks, currentMonth]);

  const categoryStats = useMemo(() => {
    const stats: Record<string, number> = {};
    CATEGORIES.forEach((c) => {
      if (c.label !== "All") stats[c.label] = 0;
    });

    monthTasks.forEach((t) => {
      const durationMins = timeToMinutes(t.endHour, t.endMin) - timeToMinutes(t.startHour, t.startMin);
      if (durationMins > 0 && stats[t.category] !== undefined) {
        stats[t.category] += durationMins;
      }
    });

    return Object.entries(stats)
      .filter(([_, mins]) => mins > 0)
      .sort((a, b) => b[1] - a[1]) // Sort highest hours first
      .map(([label, mins]) => {
        const cat = CATEGORIES.find((c) => c.label === label)!;
        return { label, mins, color: cat.color, icon: cat.icon };
      });
  }, [monthTasks]);

  const totalMinutes = categoryStats.reduce((sum, s) => sum + s.mins, 0);
  const totalHours = totalMinutes / 60;

  return (
    <div className="flex flex-col flex-1 animate-fade-in w-full pb-8">
      {/* Month Navigator */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={() => changeMonth(-1)}
          className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center hover:bg-surface-light transition-colors text-xl text-primary-light cursor-pointer shadow-sm"
        >
          ‹
        </button>
        <div className="text-center">
          <div className="text-xl font-bold">{formatMonth(currentMonth)}</div>
          <div className="text-xs text-gray-500 uppercase tracking-widest font-semibold mt-1">Monthly Report</div>
        </div>
        <button
          onClick={() => changeMonth(1)}
          className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center hover:bg-surface-light transition-colors text-xl text-primary-light cursor-pointer shadow-sm"
        >
          ›
        </button>
      </div>

      {/* Main Stat Card */}
      <div className="bg-gradient-to-br from-surface to-[#16162a] border border-border/70 rounded-3xl p-6 sm:p-8 mb-8 text-center shadow-2xl relative overflow-hidden group">
        <div className="absolute -inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-2 relative z-10">Total Time Achieved</h2>
        <div className="text-5xl sm:text-7xl font-black text-white tracking-tighter relative z-10 mb-1">
          {totalHours.toFixed(1)} <span className="text-2xl sm:text-3xl text-primary-light font-bold">hrs</span>
        </div>
        <p className="text-xs font-medium text-success relative z-10 mt-2">
          Productive hours logged in {formatMonth(currentMonth)}
        </p>
      </div>

      {/* Breakdown Header */}
      <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-5 pl-2">Category Breakdown</h3>

      {/* Categories Grid/List */}
      {categoryStats.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center bg-surface/40 rounded-3xl border border-border/50 border-dashed animate-fade-in">
          <span className="text-5xl mb-4 opacity-70">📉</span>
          <p className="text-gray-400 text-sm font-medium px-6">No completed tasks yet for this month. Start tracking your time!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {categoryStats.map((stat, i) => {
            const percentage = Math.round((stat.mins / totalMinutes) * 100);
            const hours = (stat.mins / 60).toFixed(1);
            return (
              <div 
                key={stat.label} 
                className="bg-surface border border-border/50 rounded-2xl p-4 sm:p-5 shadow-sm hover:border-border transition-colors animate-fade-in"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl bg-[#0a0a1a] shadow-inner" style={{ borderBottom: `2px solid ${stat.color}` }}>
                      {stat.icon}
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-base">{stat.label}</h4>
                      <div className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider mt-0.5">{percentage}% of total</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-extrabold" style={{ color: stat.color }}>{hours}h</div>
                  </div>
                </div>
                {/* Progress Bar */}
                <div className="h-3 w-full bg-[#0a0a1a] rounded-full overflow-hidden shadow-inner">
                  <div
                    className="h-full rounded-full transition-all duration-1000 ease-out relative"
                    style={{ width: `${percentage}%`, backgroundColor: stat.color }}
                  >
                    <div className="absolute inset-0 w-full h-full bg-white/20" style={{ maskImage: 'linear-gradient(90deg, transparent, black)' }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
