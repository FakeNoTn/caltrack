import { format } from 'date-fns';
import { useLogStore } from '../store/logStore';
import { useProfileStore } from '../store/profileStore';
import MacroRing from '../components/MacroRing';
import TrendChart from '../components/TrendChart';
import MealTimeline from '../components/MealTimeline';
import './Dashboard.css';

export default function Dashboard() {
  const { profile } = useProfileStore();
  const { getDailySummary, getWeeklySummary, removeMeal } = useLogStore();

  if (!profile) return null;

  const today = format(new Date(), 'yyyy-MM-dd');
  const todaySummary = getDailySummary(today);
  const weekData = getWeeklySummary(7);

  const { calories, protein, carbs, fat, fiber, meals } = todaySummary;
  const goals = profile.goals;

  // Derive simple stats
  const daysLogged = weekData.filter((d) => d.calories > 0).length;
  const avgCals = Math.round(
    weekData.reduce((sum, d) => sum + d.calories, 0) / (daysLogged || 1)
  );

  return (
    <div className="dashboard animate-fade-up">
      {/* Top Hero Ring */}
      <section className="dash-hero">
        <div className="ring-container">
          <MacroRing
            calories={calories}
            protein={protein}
            carbs={carbs}
            fat={fat}
            goal={goals.calories}
          />
        </div>
      </section>

      {/* Mini Macros Row */}
      <section className="macro-row">
        {[
          { label: 'Protein', val: protein, max: goals.protein, color: 'var(--color-protein)' },
          { label: 'Carbs',   val: carbs,   max: goals.carbs,   color: 'var(--color-carbs)' },
          { label: 'Fat',     val: fat,     max: goals.fat,     color: 'var(--color-fat)' },
          { label: 'Fiber',   val: fiber,   max: goals.fiber,   color: 'var(--color-fiber)' },
        ].map((m) => {
          const pct = Math.min((m.val / m.max) * 100, 100);
          return (
            <div key={m.label} className="macro-chip">
              <div className="macro-chip-header">
                <span className="mc-label">{m.label}</span>
                <span className="mc-val">
                  <span className="mc-current" style={{ color: m.color }}>{m.val}</span>
                  <span className="mc-max">/{m.max}g</span>
                </span>
              </div>
              <div className="mc-track">
                <div className="mc-fill" style={{ width: `${pct}%`, background: m.color }} />
              </div>
            </div>
          );
        })}
      </section>

      {/* Stats & Weekly Trend Grid */}
      <div className="dash-grid">
        {/* Quick Stats */}
        <section className="card stats-card">
          <div className="stat-item">
            <span className="stat-val">{daysLogged}<span className="stat-unit">/7</span></span>
            <span className="stat-label">Days logged</span>
          </div>
          <div className="stat-item">
            <span className="stat-val">{avgCals}</span>
            <span className="stat-label">7d Avg Kcal</span>
          </div>
        </section>

        {/* 7-Day Trend Chart */}
        <section className="card chart-section">
          <div className="card-header">
            <h3 className="card-title">This Week</h3>
          </div>
          <TrendChart data={weekData} goal={goals.calories} compact />
        </section>
      </div>

      {/* Meal Timeline */}
      <section className="timeline-section">
        <div className="section-header">
          <h2 className="section-title">Today's Log</h2>
          <span className="section-sub">{meals.length} meal{meals.length !== 1 ? 's' : ''}</span>
        </div>
        
        {meals.length > 0 ? (
          <MealTimeline meals={meals} onRemove={(id) => removeMeal(id, today)} />
        ) : (
          <div className="empty-state">
            <div className="empty-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="24" height="24">
                <path d="M18 2v10M14 2v6a4 4 0 0 0 8 0V2M6 2v20M3 2v6a3 3 0 0 0 6 0V2"/>
              </svg>
            </div>
            <h3 className="empty-title">Nothing Logged Yet Today</h3>
            <p className="empty-sub">Snap a meal photo or add ingredients manually to track your calories.</p>
          </div>
        )}
      </section>
    </div>
  );
}
