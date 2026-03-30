"use client";

import { pad } from "./types";

interface TimePickerProps {
  label: string;
  hour: number;
  minute: number;
  onChangeHour: (h: number) => void;
  onChangeMinute: (m: number) => void;
  onToggleAmPm?: () => void;
}

export default function TimePicker({ label, hour, minute, onChangeHour, onChangeMinute, onToggleAmPm }: TimePickerProps) {
  const incHour = () => onChangeHour((hour + 1) % 24);
  const decHour = () => onChangeHour((hour - 1 + 24) % 24);
  const incMin = () => {
    const next = minute + 15;
    if (next >= 60) { onChangeMinute(0); onChangeHour((hour + 1) % 24); }
    else onChangeMinute(next);
  };
  const decMin = () => {
    const next = minute - 15;
    if (next < 0) { onChangeMinute(45); onChangeHour((hour - 1 + 24) % 24); }
    else onChangeMinute(next);
  };

  const handleAmPmToggle = () => {
    onChangeHour((hour + 12) % 24);
    onToggleAmPm?.();
  };

  return (
    <div className="flex flex-col items-center gap-1.5 sm:gap-2">
      <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-gray-500">{label}</span>
      <div className="flex items-center gap-0.5 sm:gap-1">
        {/* Hour */}
        <div className="flex flex-col items-center">
          <button onClick={incHour} className="p-1.5 sm:p-2 min-w-[36px] sm:min-w-[44px] min-h-[36px] sm:min-h-[44px] flex items-center justify-center text-primary-light hover:text-primary active:text-primary transition-colors cursor-pointer text-sm sm:text-base">▲</button>
          <div className="bg-[#0a0a1a] border border-border rounded-xl px-2.5 sm:px-4 py-1.5 sm:py-2">
            <span className="text-lg sm:text-2xl font-extrabold tabular-nums">{pad(hour % 12 || 12)}</span>
          </div>
          <button onClick={decHour} className="p-1.5 sm:p-2 min-w-[36px] sm:min-w-[44px] min-h-[36px] sm:min-h-[44px] flex items-center justify-center text-primary-light hover:text-primary active:text-primary transition-colors cursor-pointer text-sm sm:text-base">▼</button>
        </div>

        <span className="text-lg sm:text-2xl font-extrabold text-gray-600 mx-0 sm:mx-1">:</span>

        {/* Minute */}
        <div className="flex flex-col items-center">
          <button onClick={incMin} className="p-1.5 sm:p-2 min-w-[36px] sm:min-w-[44px] min-h-[36px] sm:min-h-[44px] flex items-center justify-center text-primary-light hover:text-primary active:text-primary transition-colors cursor-pointer text-sm sm:text-base">▲</button>
          <div className="bg-[#0a0a1a] border border-border rounded-xl px-2.5 sm:px-4 py-1.5 sm:py-2">
            <span className="text-lg sm:text-2xl font-extrabold tabular-nums">{pad(minute)}</span>
          </div>
          <button onClick={decMin} className="p-1.5 sm:p-2 min-w-[36px] sm:min-w-[44px] min-h-[36px] sm:min-h-[44px] flex items-center justify-center text-primary-light hover:text-primary active:text-primary transition-colors cursor-pointer text-sm sm:text-base">▼</button>
        </div>

        {/* AM/PM */}
        <button
          onClick={handleAmPmToggle}
          className="ml-0.5 sm:ml-2 bg-primary hover:bg-primary/80 active:bg-primary/70 text-white font-bold text-xs sm:text-sm px-2 sm:px-3 py-2 sm:py-2.5 min-h-[36px] sm:min-h-[44px] rounded-xl transition-all cursor-pointer"
        >
          {hour >= 12 ? "PM" : "AM"}
        </button>
      </div>
    </div>
  );
}
