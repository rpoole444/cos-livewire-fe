import dayjs, { Dayjs } from "dayjs";
import React, { useMemo, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { generateDate, months } from "../util/calendar";
import { CustomEvent } from "@/interfaces/interfaces";
import { parseLocalDayjs } from "@/util/dateHelper";

interface CalendarProps {
  currentDate: Dayjs;
  onDateSelect: (date: Dayjs) => void;
  events: CustomEvent[];
  today?: Dayjs;
  showEventCounts?: boolean;
}

export default function Calendar({
  currentDate, onDateSelect, events, today = dayjs().startOf("day"), showEventCounts = true,
}: CalendarProps) {
  const days = ["S", "M", "T", "W", "T", "F", "S"];
  const [viewDate, setViewDate] = useState(currentDate);
  const [showMonth, setShowMonth] = useState(false);
  const currentKey = currentDate.format("YYYY-MM-DD");
  useEffect(() => { setViewDate(dayjs(currentKey)); }, [currentKey]);

  const eventDayMap = useMemo(() => {
    const days = new Map<string, string[]>();
    events.forEach(event => {
      const day = parseLocalDayjs(event.date);
      if (!day.isValid()) return;
      const key = day.format("YYYY-MM-DD");
      days.set(key, [...(days.get(key) || []), event.title]);
    });
    return days;
  }, [events]);

  const move = (direction: number, units: 'month' | 'week') => setViewDate(previous => previous.add(direction, units));

  const buttonForDate = (date: Dayjs, inMonth = true, compact = false) => {
    const key = date.format("YYYY-MM-DD");
    const titles = eventDayMap.get(key) || [];
    const hasEvents = showEventCounts && titles.length > 0;
    const selected = currentDate.isSame(date, 'day');
    const isToday = today.isSame(date, 'day');
    const name = hasEvents ? `Events on ${date.format("MMM D")}: ${titles.join(", ")}`
      : `${date.format("ddd, MMM D, YYYY")}${showEventCounts ? "; no scheduled events" : ""}`;
    return (
      <button type="button" key={key} onClick={() => onDateSelect(date)}
        aria-label={name} aria-pressed={selected} aria-current={isToday ? 'date' : undefined}
        title={hasEvents ? titles.join(", ") : undefined}
        className={`relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg border text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${compact ? "py-2" : ""} ${selected ? "border-accent bg-accent text-accent-contrast" : inMonth ? "border-transparent text-foreground hover:bg-subtle" : "border-transparent text-muted hover:bg-subtle"} ${isToday && !selected ? "border-line" : ""}`}>
        {compact && <span className="text-[10px] font-medium">{date.format("ddd")}</span>}
        <span>{date.date()}</span>
        <span className={`h-1.5 w-1.5 rounded-full ${hasEvents ? selected ? "bg-accent-contrast" : "bg-accent" : "bg-transparent"}`} aria-hidden="true" />
      </button>
    );
  };

  return (
    <div className="min-w-0 text-foreground">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="agg-display text-lg font-semibold">{months[viewDate.month()]} {viewDate.year()}</h2>
        <div className="flex items-center gap-1">
          {[-1, 1].map(direction => {
            const Icon = direction === -1 ? ChevronLeft : ChevronRight;
            return <button key={direction} type="button" aria-label={direction === -1 ? 'Previous month' : 'Next month'}
              onClick={() => move(direction, 'month')}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-accent hover:bg-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </button>;
          })}
        </div>
      </div>
      <div className="lg:hidden">
        <div className="mb-2 grid grid-cols-7 gap-1">
          {Array.from({ length: 7 }, (_, i) => buttonForDate(viewDate.startOf("week").add(i, 'day'), true, true))}
        </div>
        <div className="flex items-center justify-between">
          <button aria-label="Previous week" onClick={() => move(-1, 'week')} className="h-11 min-w-11 rounded-lg text-accent hover:bg-subtle"><ChevronLeft className="mx-auto h-5 w-5" aria-hidden="true" /></button>
          <button type="button" aria-expanded={showMonth} onClick={() => setShowMonth(value => !value)} className="min-h-11 text-xs font-bold text-accent hover:underline">
            {showMonth ? "Hide month" : "Show full month"}
          </button>
          <button aria-label="Next week" onClick={() => move(1, 'week')} className="h-11 min-w-11 rounded-lg text-accent hover:bg-subtle"><ChevronRight className="mx-auto h-5 w-5" aria-hidden="true" /></button>
        </div>
      </div>
      <div className={showMonth ? "block" : "hidden lg:block"}>
        <div aria-hidden="true" className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-muted">
          {days.map((day, i) => <div key={i}>{day}</div>)}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1">{generateDate(viewDate.month(), viewDate.year()).map(({ date, currentMonth }) => buttonForDate(date, currentMonth))}</div>
      </div>
      {showEventCounts && <p className="mt-3 flex items-center gap-2 text-xs text-muted"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" /> Shows scheduled</p>}
    </div>
  );
}
