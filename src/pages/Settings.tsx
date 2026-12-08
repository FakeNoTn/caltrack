import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProfileStore } from '../store/profileStore';
import { useToastStore } from '../store/toastStore';
import type { MacroGoals, Theme } from '../types';
import './Settings.css';

const THEMES: { id: Theme; label: string; desc: string; preview: string }[] = [
  {
    id:      'signal',
    label:   'Dark Signal',
    desc:    'Dark + electric amber',
    preview: '#F5A623',
  },
  {
    id:      'bloom',
    label:   'Warm Bloom',
    desc:    'Warm cream + dusty rose',
    preview: '#C97B6B',
  },
];

export default function Settings() {
  const navigate = useNavigate();
  const { profile, updateGoals, setTheme, updateProfile, resetOnboarding } = useProfileStore();
  const { showToast } = useToastStore();

  if (!profile) return null;

  const [goals, setGoals] = useState<MacroGoals>(profile.goals);
  const [saved, setSaved] = useState(false);
  const [activeTheme, setActiveTheme] = useState<Theme>(profile.theme);

  // Sync state if profile changes from elsewhere
  useEffect(() => {
    setGoals(profile.goals);
    setActiveTheme(profile.theme);
  }, [profile.goals, profile.theme]);

  function handleChange(key: keyof MacroGoals, value: number) {
    setGoals((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  function handleSave() {
    updateGoals(goals);
    setSaved(true);
    showToast('Goals saved!', 'success');
  }

  function handleThemeSelect(theme: Theme) {
    setActiveTheme(theme);
    setTheme(theme);
    showToast(`${theme.charAt(0).toUpperCase() + theme.slice(1)} theme applied`, 'success', 1500);
  }

  function handleReset() {
    if (window.confirm("Are you sure you want to completely reset your profile and goals? Your food logs will be kept.")) {
      resetOnboarding();
      navigate('/onboarding');
    }
  }

  const macros: { key: keyof MacroGoals; label: string; unit: string; min: number; max: number; step: number; color: string }[] = [
    { key: 'calories', label: 'Daily Calories', unit: 'kcal', min: 800,  max: 5000, step: 50,  color: 'var(--color-primary)' },
    { key: 'protein',  label: 'Protein',        unit: 'g',    min: 20,   max: 400,  step: 5,   color: 'var(--color-protein)' },
    { key: 'carbs',    label: 'Carbohydrates',  unit: 'g',    min: 20,   max: 600,  step: 5,   color: 'var(--color-carbs)' },
    { key: 'fat',      label: 'Fat',            unit: 'g',    min: 10,   max: 300,  step: 5,   color: 'var(--color-fat)' },
    { key: 'fiber',    label: 'Fiber',          unit: 'g',    min: 5,    max: 100,  step: 1,   color: 'var(--color-fiber)' },
  ];

  return (
    <div className="settings animate-fade-up">
      <div className="settings-header">
        <h1 className="page-title">Settings</h1>
      </div>

      {/* Profile card */}
      <div className="profile-card card">
        <div className="profile-avatar">{profile.name.slice(0, 2).toUpperCase()}</div>
        <div className="profile-info">
          <div className="profile-name">{profile.name}</div>
          <div className="profile-sub">
            {profile.age}y {profile.sex} · TDEE: {profile.tdee} kcal
          </div>
        </div>
      </div>

      {/* Theme selector */}
      <div className="settings-section">
        <div className="settings-section-label">Theme</div>
        <div className="theme-grid">
          {THEMES.map((t) => (
            <button
              key={t.id}
              className={`theme-option ${activeTheme === t.id ? 'selected' : ''}`}
              onClick={() => handleThemeSelect(t.id)}
              id={`theme-${t.id}`}
              aria-label={`Select ${t.label} theme`}
              aria-pressed={activeTheme === t.id}
            >
              <div className="theme-swatch" style={{ background: t.preview }} />
              <div className="theme-option-info">
                <span className="theme-option-label">{t.label}</span>
                <span className="theme-option-desc">{t.desc}</span>
              </div>
              {activeTheme === t.id && (
                <div className="theme-check">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="14" height="14">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Goals */}
      <div className="settings-section">
        <div className="settings-section-label">Daily Goals</div>
        <div className="goals-list">
          {macros.map(({ key, label, unit, min, max, step, color }) => {
            const value = goals[key];
            const pct   = ((value - min) / (max - min)) * 100;
            return (
              <div key={key} className="goal-item card-sm" id={`goal-${key}`}>
                <div className="goal-header">
                  <label className="goal-label" htmlFor={`slider-${key}`}>{label}</label>
                  <div className="goal-value-wrap">
                    <input
                      type="number"
                      className="goal-number-input"
                      value={value}
                      min={min}
                      max={max}
                      step={step}
                      onChange={(e) => handleChange(key, Number(e.target.value))}
                      id={`input-${key}`}
                      aria-label={`${label} value`}
                    />
                    <span className="goal-unit">{unit}</span>
                  </div>
                </div>
                <div className="goal-slider-wrap">
                  <input
                    type="range"
                    id={`slider-${key}`}
                    className="goal-slider"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    onChange={(e) => handleChange(key, Number(e.target.value))}
                    style={{ '--pct': `${pct}%`, '--accent': color } as React.CSSProperties}
                    aria-label={label}
                  />
                </div>
                <div className="goal-range-labels">
                  <span>{min}{unit}</span>
                  <span>{max}{unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Macro ratio */}
      <div className="macro-ratio-bar card-sm">
        <div className="ratio-label">Macro ratio</div>
        <div className="ratio-bar">
          {(() => {
            const totalCal = goals.protein * 4 + goals.carbs * 4 + goals.fat * 9;
            return [
              { label: 'P', pct: (goals.protein * 4 / totalCal) * 100, color: 'var(--color-protein)' },
              { label: 'C', pct: (goals.carbs   * 4 / totalCal) * 100, color: 'var(--color-carbs)' },
              { label: 'F', pct: (goals.fat     * 9 / totalCal) * 100, color: 'var(--color-fat)' },
            ].map((m) => (
              <div key={m.label} className="ratio-segment" style={{ width: `${m.pct}%`, background: m.color }}>
                {m.pct > 12 && <span className="ratio-seg-label">{m.label} {m.pct.toFixed(0)}%</span>}
              </div>
            ));
          })()}
        </div>
      </div>

      {/* Save */}
      <button
        className={`btn btn-primary btn-lg save-btn ${saved ? 'saved' : ''}`}
        onClick={handleSave}
        id="save-goals-btn"
        disabled={saved}
      >
        {saved ? '✓ Saved' : 'Save Goals'}
      </button>

      {/* Reset Profile */}
      <div className="settings-section" style={{ marginTop: 'var(--space-2xl)' }}>
        <button className="btn btn-ghost" style={{ width: '100%', color: 'var(--color-danger)' }} onClick={handleReset}>
          Reset Profile & Goals
        </button>
      </div>
    </div>
  );
}
