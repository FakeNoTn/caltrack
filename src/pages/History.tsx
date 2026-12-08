import { useState, useMemo } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay
} from 'date-fns';
import { useLogStore } from '../store/logStore';
import { useProfileStore } from '../store/profileStore';
import TrendChart from '../components/TrendChart';
import MealTimeline from '../components/MealTimeline';
import './History.css';

export default function History() {
  const { profile } = useProfileStore();
  const { getWeeklySummary, getDailySummary, removeMeal } = useLogStore();

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState<Date>(today);
  const [selectedDate, setSelectedDate] = useState<Date>(today);

  // Month days range (Sunday of first week to Saturday of last week)
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = useMemo(() => {
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [startDate, endDate]);

  // Fetch summary data for streak and 30-day stats
  const historyData = useMemo(() => getWeeklySummary(30), [getWeeklySummary]);

  if (!profile) return null;
  const goal = profile.goals.calories;

  // Selected day detail
  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  const selectedSummary = getDailySummary(selectedDateStr);
  const isTodayDate = isSameDay(selectedDate, today);

  // Summary stats (30d)
  const daysLogged = historyData.filter((d) => d.calories > 0).length;
  let currentStreak = 0;
  for (let i = historyData.length - 1; i >= 0; i--) {
    if (historyData[i].calories > 0) currentStreak++;
    else if (i !== historyData.length - 1) break;
  }
  const avgCals = Math.round(
    historyData.reduce((sum, d) => sum + d.calories, 0) / (daysLogged || 1)
  );

  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="history animate-fade-up">
      <div className="history-header">
        <h1 className="page-title">History</h1>
      </div>

      {/* Summary stats */}
      <div className="history-stats">
        <div className="hstat-card">
          <div className="hstat-val">{currentStreak}</div>
          <div className="hstat-label">Day Streak</div>
        </div>
        <div className="hstat-card">
          <div className="hstat-val">{daysLogged}</div>
          <div className="hstat-label">Days Logged</div>
        </div>
        <div className="hstat-card">
          <div className="hstat-val">{avgCals}</div>
          <div className="hstat-label">30d Avg Kcal</div>
        </div>
      </div>

      {/* Real 7-Day Month Calendar */}
      <section className="section">
        <div className="calendar-card card">
          {/* Month Header Navigation */}
          <div className="calendar-month-header">
            <button
              className="btn btn-ghost btn-sm btn-icon"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              aria-label="Previous Month"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <h2 className="calendar-month-title">{format(currentMonth, 'MMMM yyyy')}</h2>
            <button
              className="btn btn-ghost btn-sm btn-icon"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              aria-label="Next Month"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          {/* Weekday Headers (7 columns) */}
          <div className="weekday-row">
            {WEEKDAYS.map((day) => (
              <span key={day} className="weekday-label">{day}</span>
            ))}
          </div>

          {/* 7-Column Date Grid */}
          <div className="calendar-month-grid">
            {calendarDays.map((dayObj) => {
              const dayStr = format(dayObj, 'yyyy-MM-dd');
              const summary = getDailySummary(dayStr);
              const isSel = isSameDay(dayObj, selectedDate);
              const isTod = isSameDay(dayObj, today);
              const isCurrMonth = isSameMonth(dayObj, currentMonth);

              const intensity = summary.calories > 0 ? Math.min(summary.calories / goal, 1.2) : 0;

              return (
                <button
                  key={dayStr}
                  className={`cal-day-cell ${!isCurrMonth ? 'other-month' : ''} ${isSel ? 'selected' : ''} ${isTod ? 'today' : ''}`}
                  onClick={() => {
                    setSelectedDate(dayObj);
                    if (!isCurrMonth) setCurrentMonth(dayObj);
                  }}
                  style={{ '--intensity': intensity } as React.CSSProperties}
                  aria-label={`${format(dayObj, 'MMM d, yyyy')}: ${summary.calories} kcal`}
                >
                  <span className="cal-day-num">{format(dayObj, 'd')}</span>
                  {summary.calories > 0 && <span className="cal-day-dot" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trend chart */}
      <section className="section">
        <div className="chart-card card">
          <TrendChart data={historyData} goal={goal} />
        </div>
      </section>

      {/* Selected Day Detail */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">
            {isTodayDate ? 'Today' : format(selectedDate, 'EEEE, MMM d')}
          </h2>
          <span className="section-sub">{selectedSummary.calories} / {goal} kcal</span>
        </div>

        <div className="day-macros card-sm" style={{ marginBottom: '16px' }}>
          <div className="day-macro-item" style={{ color: 'var(--color-protein)' }}>
            <span className="day-macro-val">{selectedSummary.protein}g</span>
            <span className="day-macro-label">Protein</span>
          </div>
          <div className="day-macro-item" style={{ color: 'var(--color-carbs)' }}>
            <span className="day-macro-val">{selectedSummary.carbs}g</span>
            <span className="day-macro-label">Carbs</span>
          </div>
          <div className="day-macro-item" style={{ color: 'var(--color-fat)' }}>
            <span className="day-macro-val">{selectedSummary.fat}g</span>
            <span className="day-macro-label">Fat</span>
          </div>
        </div>

        {selectedSummary.meals.length > 0 ? (
          <MealTimeline
            meals={selectedSummary.meals}
            onRemove={isTodayDate ? (id) => removeMeal(id, selectedDateStr) : undefined}
            readOnly={!isTodayDate}
          />
        ) : (
          <div className="empty-state">
            <div className="empty-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="24" height="24">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <h3 className="empty-title">No Meals Logged</h3>
            <p className="empty-sub">No food entries were recorded for {format(selectedDate, 'MMMM d, yyyy')}.</p>
          </div>
        )}
      </section>
    </div>
  );
}
