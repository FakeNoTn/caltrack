import React, { useState } from 'react';
import type { LoggedMeal } from '../types';
import './MealTimeline.css';

interface Props {
  meals:     LoggedMeal[];
  onRemove?: (mealId: string) => void;
  readOnly?: boolean;
}

const MEAL_ICONS: Record<string, string> = {
  breakfast: '🌅',
  lunch:     '☀️',
  dinner:    '🌙',
  snack:     '🍎',
};

export default function MealTimeline({ meals, onRemove, readOnly = false }: Props) {
  const sorted = [...meals].sort((a, b) => a.time.localeCompare(b.time));
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="meal-timeline">
      {sorted.map((meal) => {
        const totalCal = meal.items.reduce((s, i) => s + i.calories, 0);
        const isExpanded = expandedId === meal.id;
        const hasPhoto = !!meal.photoUrl;

        return (
          <div
            key={meal.id}
            className={`meal-entry ${isExpanded ? 'expanded' : ''}`}
            id={`meal-${meal.id}`}
          >
            {/* Timeline dot */}
            <div className="timeline-dot" />

            <button
              className="meal-summary"
              onClick={() => setExpandedId(isExpanded ? null : meal.id)}
              aria-expanded={isExpanded}
              aria-label={`${meal.mealType} at ${meal.time}`}
            >
              <div className="meal-summary-left">
                <span className="meal-icon" aria-hidden="true">{MEAL_ICONS[meal.mealType]}</span>
                <div className="meal-info">
                  <div className="meal-type-label">
                    {meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1)}
                    {hasPhoto && (
                      <span className="meal-photo-badge" title="Logged from photo">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="11" height="11">
                          <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                          <circle cx="12" cy="13" r="4"/>
                        </svg>
                      </span>
                    )}
                  </div>
                  <div className="meal-time">{meal.time} · {meal.items.length} item{meal.items.length !== 1 ? 's' : ''}</div>
                </div>
              </div>
              <div className="meal-summary-right">
                <span className="meal-cal">{totalCal}</span>
                <span className="meal-cal-unit">kcal</span>
                <svg
                  className="meal-expand-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  width="14" height="14"
                  style={{ transform: isExpanded ? 'rotate(180deg)' : 'none', transition: '0.2s' }}
                >
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </div>
            </button>

            {/* Expanded detail */}
            {isExpanded && (
              <div className="meal-detail animate-fade-in">
                {hasPhoto && (
                  <img
                    src={meal.photoUrl}
                    alt="Meal photo"
                    className="meal-photo"
                  />
                )}
                <div className="meal-items-list">
                  {meal.items.map((item, i) => (
                    <div key={i} className="meal-item-row">
                      <div className="meal-item-name">
                        {item.name}
                        {item.source === 'ai' && (
                          <span className="item-source-badge ai">AI est.</span>
                        )}
                        {item.source === 'usda' && (
                          <span className="item-source-badge usda">USDA</span>
                        )}
                      </div>
                      <div className="meal-item-meta">
                        <span className="item-grams">{item.grams}g</span>
                        <span className="item-cal">{item.calories} kcal</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="meal-detail-macros">
                  <span style={{ color: 'var(--color-protein)' }}>P {meal.items.reduce((s,i) => s+i.protein, 0).toFixed(0)}g</span>
                  <span style={{ color: 'var(--color-carbs)' }}>C {meal.items.reduce((s,i) => s+i.carbs, 0).toFixed(0)}g</span>
                  <span style={{ color: 'var(--color-fat)' }}>F {meal.items.reduce((s,i) => s+i.fat, 0).toFixed(0)}g</span>
                </div>
                {!readOnly && onRemove && (
                  <button
                    className="btn btn-ghost btn-sm meal-delete-btn"
                    onClick={() => { onRemove(meal.id); setExpandedId(null); }}
                    id={`delete-meal-${meal.id}`}
                  >
                    Remove meal
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
