import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProfileStore, calcBMR, calcTDEE, calcTargetCalories, calcMacros, ACTIVITY_MULTIPLIERS, GOAL_ADJUSTMENTS } from '../store/profileStore';
import type { Sex, ActivityLevel, Goal, Theme } from '../types';
import './Onboarding.css';

// ─── Step definitions ─────────────────────────────────────
const TOTAL_STEPS = 8; // not counting welcome (0) and theme (final)

interface OnboardingState {
  name:          string;
  age:           string;
  sex:           Sex | null;
  heightCm:      string;
  weightKg:      string;
  heightFt:      string;
  heightIn:      string;
  weightLbs:     string;
  activityLevel: ActivityLevel | null;
  goal:          Goal | null;
  unitSystem:    'metric' | 'imperial';
}

const ACTIVITY_OPTIONS: { id: ActivityLevel; label: string; desc: string; icon: string }[] = [
  { id: 'sedentary', label: 'Sedentary',       desc: 'Desk job, little to no exercise',      icon: '🪑' },
  { id: 'light',     label: 'Lightly active',  desc: 'Light exercise 1–3 days/week',          icon: '🚶' },
  { id: 'moderate',  label: 'Moderately active',desc: 'Exercise 3–5 days/week',               icon: '🏃' },
  { id: 'active',    label: 'Very active',      desc: 'Hard exercise 6–7 days/week',           icon: '🏋️' },
  { id: 'extra',     label: 'Extra active',     desc: 'Physical job or twice-daily training',  icon: '⚡' },
];

const GOAL_OPTIONS: { id: Goal; label: string; desc: string; adj: string }[] = [
  { id: 'lose',     label: 'Lose weight',  desc: 'Gradual, sustainable fat loss',   adj: '−500 kcal/day' },
  { id: 'maintain', label: 'Stay lean',    desc: 'Maintain current body composition', adj: 'At your TDEE' },
  { id: 'gain',     label: 'Build muscle', desc: 'Lean bulk with minimal fat gain',  adj: '+300 kcal/day' },
];

const THEME_OPTIONS: { id: Theme; label: string; desc: string; bg: string; text: string; accent: string; font: string }[] = [
  {
    id:     'signal',
    label:  'Dark Signal',
    desc:   'Dark. Focused. Data-driven.',
    bg:     '#0A0A0A',
    text:   '#F0EDE8',
    accent: '#F5A623',
    font:   'Syne',
  },
  {
    id:     'bloom',
    label:  'Warm Bloom',
    desc:   'Warm. Editorial. Intentional.',
    bg:     '#FDF6EE',
    text:   '#2C1F17',
    accent: '#C97B6B',
    font:   'Fraunces',
  },
];

// ─── Component ────────────────────────────────────────────
export default function Onboarding() {
  const { completeOnboarding, setTheme } = useProfileStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<'forward' | 'back'>('forward');
  const [selectedTheme, setSelectedTheme] = useState<Theme>('signal');

  const [form, setForm] = useState<OnboardingState>({
    name: '', age: '', sex: null,
    heightCm: '', weightKg: '',
    heightFt: '', heightIn: '', weightLbs: '',
    activityLevel: null, goal: null,
    unitSystem: 'metric',
  });

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', selectedTheme);
  }, [selectedTheme]);

  function set<K extends keyof OnboardingState>(key: K, val: OnboardingState[K]) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  function goNext() {
    setDir('forward');
    setStep((s) => s + 1);
  }

  function goBack() {
    setDir('back');
    setStep((s) => s - 1);
  }

  // Derived values for results step
  const getCalcs = useCallback(() => {
    const weightKg = form.unitSystem === 'metric'
      ? parseFloat(form.weightKg)
      : parseFloat(form.weightLbs) / 2.205;
    const heightCm = form.unitSystem === 'metric'
      ? parseFloat(form.heightCm)
      : (parseFloat(form.heightFt) * 30.48) + (parseFloat(form.heightIn || '0') * 2.54);
    const age = parseInt(form.age);
    const sex = form.sex!;
    const activity = form.activityLevel!;
    const goal = form.goal!;

    const bmr    = calcBMR(sex, weightKg, heightCm, age);
    const tdee   = calcTDEE(bmr, activity);
    const target = calcTargetCalories(tdee, goal);
    const macros = calcMacros(target);
    return { bmr, tdee, target, macros, weightKg, heightCm };
  }, [form]);

  function handleFinish(theme: Theme) {
    const { weightKg, heightCm } = getCalcs();
    completeOnboarding({
      name:          form.name.trim(),
      age:           parseInt(form.age),
      sex:           form.sex!,
      heightCm,
      weightKg,
      activityLevel: form.activityLevel!,
      goal:          form.goal!,
      theme,
      unitSystem:    form.unitSystem,
    });
    navigate('/dashboard');
  }

  // ── Step validation ──
  const canProceed: Record<number, boolean> = {
    0: true,
    1: form.name.trim().length >= 1 && parseInt(form.age) >= 10 && parseInt(form.age) <= 100,
    2: form.sex !== null,
    3: form.unitSystem === 'metric'
      ? parseFloat(form.heightCm) > 0 && parseFloat(form.weightKg) > 0
      : parseFloat(form.heightFt) > 0 && parseFloat(form.weightLbs) > 0,
    4: form.activityLevel !== null,
    5: form.goal !== null,
    6: true, // results — always can proceed
    7: true, // theme — always can proceed (default to flux)
  };

  const progress = step === 0 ? 0 : Math.round(((step) / TOTAL_STEPS) * 100);

  return (
    <div className="onboarding">
      {/* Progress bar */}
      {step > 0 && step <= TOTAL_STEPS && (
        <div className="ob-progress">
          <div className="ob-progress-bar" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* Back button */}
      {step > 0 && step <= TOTAL_STEPS && (
        <button className="ob-back-btn" onClick={goBack} aria-label="Go back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
        </button>
      )}

      {/* Steps */}
      <div className={`ob-step ob-step--${dir}`} key={step}>

        {/* ── Step 0: Welcome ── */}
        {step === 0 && (
          <div className="ob-welcome">
            <div className="ob-logo">
              <svg viewBox="0 0 40 40" width="40" height="40">
                <rect width="40" height="40" rx="10" fill="var(--color-primary)" opacity="0.15"/>
                <text x="20" y="27" textAnchor="middle" fill="var(--color-primary)"
                  fontSize="20" fontWeight="800" fontFamily="var(--font-display)">C</text>
              </svg>
              <span className="ob-wordmark">CalTrack</span>
            </div>
            <h1 className="ob-welcome-headline">Your nutrition,<br/>finally understood.</h1>
            <p className="ob-welcome-sub">
              Answer a few questions and we'll calculate your exact calorie and macro targets — no generic defaults.
            </p>
            <button className="ob-cta-btn" onClick={goNext} id="start-onboarding-btn">
              Build my plan
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </button>
            <p className="ob-welcome-note">Takes about 60 seconds</p>
          </div>
        )}

        {/* ── Step 1: Name + Age ── */}
        {step === 1 && (
          <div className="ob-content">
            <div className="ob-step-num">01 / {TOTAL_STEPS}</div>
            <h2 className="ob-question">The basics</h2>
            <p className="ob-hint">We use your age to calculate a more accurate metabolic rate.</p>

            <div className="ob-field-group">
              <label className="ob-label" htmlFor="ob-name">Your name</label>
              <input
                id="ob-name"
                className="ob-input ob-input--lg"
                type="text"
                placeholder="e.g. Alex"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                autoFocus
                autoComplete="given-name"
              />
            </div>

            <div className="ob-field-group">
              <label className="ob-label" htmlFor="ob-age">Age</label>
              <div className="ob-stepper">
                <button
                  className="ob-stepper-btn"
                  onClick={() => set('age', String(Math.max(10, parseInt(form.age || '25') - 1)))}
                >−</button>
                <input
                  id="ob-age"
                  className="ob-input ob-input--center"
                  type="number"
                  placeholder="25"
                  value={form.age}
                  min={10} max={100}
                  onChange={(e) => set('age', e.target.value)}
                />
                <button
                  className="ob-stepper-btn"
                  onClick={() => set('age', String(Math.min(100, parseInt(form.age || '25') + 1)))}
                >+</button>
              </div>
            </div>

            <button className="ob-next-btn" onClick={goNext} disabled={!canProceed[1]} id="step1-next">
              Continue
            </button>
          </div>
        )}

        {/* ── Step 2: Sex ── */}
        {step === 2 && (
          <div className="ob-content">
            <div className="ob-step-num">02 / {TOTAL_STEPS}</div>
            <h2 className="ob-question">Biological sex</h2>
            <p className="ob-hint">Used only for the BMR formula — doesn't affect anything else.</p>

            <div className="ob-card-grid ob-card-grid--2">
              {([
                { id: 'male'   as Sex, label: 'Male',   icon: '♂' },
                { id: 'female' as Sex, label: 'Female', icon: '♀' },
              ]).map((opt) => (
                <button
                  key={opt.id}
                  className={`ob-card ${form.sex === opt.id ? 'selected' : ''}`}
                  onClick={() => { set('sex', opt.id); setTimeout(goNext, 200); }}
                  id={`sex-${opt.id}`}
                >
                  <span className="ob-card-icon">{opt.icon}</span>
                  <span className="ob-card-label">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Step 3: Height + Weight ── */}
        {step === 3 && (
          <div className="ob-content">
            <div className="ob-step-num">03 / {TOTAL_STEPS}</div>
            <h2 className="ob-question">Height & weight</h2>
            <p className="ob-hint">Used to calculate your basal metabolic rate.</p>

            {/* Unit toggle */}
            <div className="ob-unit-toggle">
              <button
                className={`ob-unit-btn ${form.unitSystem === 'metric' ? 'active' : ''}`}
                onClick={() => set('unitSystem', 'metric')}
                id="unit-metric"
              >Metric (cm, kg)</button>
              <button
                className={`ob-unit-btn ${form.unitSystem === 'imperial' ? 'active' : ''}`}
                onClick={() => set('unitSystem', 'imperial')}
                id="unit-imperial"
              >Imperial (ft, lbs)</button>
            </div>

            {form.unitSystem === 'metric' ? (
              <div className="ob-field-row">
                <div className="ob-field-group">
                  <label className="ob-label" htmlFor="ob-height-cm">Height</label>
                  <div className="ob-input-with-unit">
                    <input
                      id="ob-height-cm"
                      className="ob-input"
                      type="number"
                      placeholder="175"
                      value={form.heightCm}
                      onChange={(e) => set('heightCm', e.target.value)}
                    />
                    <span className="ob-unit-label">cm</span>
                  </div>
                </div>
                <div className="ob-field-group">
                  <label className="ob-label" htmlFor="ob-weight-kg">Weight</label>
                  <div className="ob-input-with-unit">
                    <input
                      id="ob-weight-kg"
                      className="ob-input"
                      type="number"
                      placeholder="70"
                      value={form.weightKg}
                      onChange={(e) => set('weightKg', e.target.value)}
                    />
                    <span className="ob-unit-label">kg</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="ob-field-row">
                <div className="ob-field-group">
                  <label className="ob-label">Height</label>
                  <div className="ob-height-imperial">
                    <div className="ob-input-with-unit">
                      <input
                        className="ob-input"
                        type="number"
                        placeholder="5"
                        value={form.heightFt}
                        onChange={(e) => set('heightFt', e.target.value)}
                        id="ob-height-ft"
                      />
                      <span className="ob-unit-label">ft</span>
                    </div>
                    <div className="ob-input-with-unit">
                      <input
                        className="ob-input"
                        type="number"
                        placeholder="10"
                        value={form.heightIn}
                        onChange={(e) => set('heightIn', e.target.value)}
                        id="ob-height-in"
                      />
                      <span className="ob-unit-label">in</span>
                    </div>
                  </div>
                </div>
                <div className="ob-field-group">
                  <label className="ob-label" htmlFor="ob-weight-lbs">Weight</label>
                  <div className="ob-input-with-unit">
                    <input
                      id="ob-weight-lbs"
                      className="ob-input"
                      type="number"
                      placeholder="154"
                      value={form.weightLbs}
                      onChange={(e) => set('weightLbs', e.target.value)}
                    />
                    <span className="ob-unit-label">lbs</span>
                  </div>
                </div>
              </div>
            )}

            <button className="ob-next-btn" onClick={goNext} disabled={!canProceed[3]} id="step3-next">
              Continue
            </button>
          </div>
        )}

        {/* ── Step 4: Activity level ── */}
        {step === 4 && (
          <div className="ob-content">
            <div className="ob-step-num">04 / {TOTAL_STEPS}</div>
            <h2 className="ob-question">How active are you?</h2>
            <p className="ob-hint">Be honest — this is the biggest variable in your calorie target.</p>

            <div className="ob-card-list">
              {ACTIVITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  className={`ob-card ob-card--row ${form.activityLevel === opt.id ? 'selected' : ''}`}
                  onClick={() => { set('activityLevel', opt.id); setTimeout(goNext, 250); }}
                  id={`activity-${opt.id}`}
                >
                  <span className="ob-card-icon-sm">{opt.icon}</span>
                  <div className="ob-card-text">
                    <span className="ob-card-label">{opt.label}</span>
                    <span className="ob-card-desc">{opt.desc}</span>
                  </div>
                  {form.activityLevel === opt.id && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2.5" width="16" height="16">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Step 5: Goal ── */}
        {step === 5 && (
          <div className="ob-content">
            <div className="ob-step-num">05 / {TOTAL_STEPS}</div>
            <h2 className="ob-question">What's your goal,<br/>{form.name.split(' ')[0] || 'there'}?</h2>
            <p className="ob-hint">This determines whether you're in a deficit, at maintenance, or a surplus.</p>

            <div className="ob-card-list">
              {GOAL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  className={`ob-card ob-card--row ${form.goal === opt.id ? 'selected' : ''}`}
                  onClick={() => { set('goal', opt.id); setTimeout(goNext, 250); }}
                  id={`goal-${opt.id}`}
                >
                  <div className="ob-card-text">
                    <span className="ob-card-label">{opt.label}</span>
                    <span className="ob-card-desc">{opt.desc}</span>
                  </div>
                  <span className="ob-card-adj">{opt.adj}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Step 6: Results ── */}
        {step === 6 && (() => {
          const { bmr, tdee, target, macros } = getCalcs();
          const goalLabel = form.goal === 'lose' ? 'Weight loss' : form.goal === 'gain' ? 'Muscle gain' : 'Maintenance';
          return (
            <div className="ob-content">
              <div className="ob-step-num">06 / {TOTAL_STEPS}</div>
              <h2 className="ob-question">Your plan is ready.</h2>
              <p className="ob-hint">Calculated using the Mifflin–St Jéor equation.</p>

              {/* Big calorie number */}
              <div className="ob-results-hero">
                <div className="ob-results-cal">{target.toLocaleString()}</div>
                <div className="ob-results-cal-label">kcal / day</div>
                <div className="ob-results-goal-tag">{goalLabel}</div>
              </div>

              {/* Breakdown */}
              <div className="ob-results-breakdown">
                <div className="ob-breakdown-row">
                  <span className="ob-breakdown-label">BMR (at rest)</span>
                  <span className="ob-breakdown-val">{bmr.toLocaleString()} kcal</span>
                </div>
                <div className="ob-breakdown-row">
                  <span className="ob-breakdown-label">
                    TDEE (×{ACTIVITY_MULTIPLIERS[form.activityLevel!]})
                  </span>
                  <span className="ob-breakdown-val">{tdee.toLocaleString()} kcal</span>
                </div>
                <div className="ob-breakdown-row ob-breakdown-row--goal">
                  <span className="ob-breakdown-label">
                    Goal adjustment ({form.goal === 'maintain' ? '±' : form.goal === 'lose' ? '' : '+'}{GOAL_ADJUSTMENTS[form.goal!]})
                  </span>
                  <span className="ob-breakdown-val highlight">{target.toLocaleString()} kcal</span>
                </div>
              </div>

              {/* Macro chips */}
              <div className="ob-macro-chips">
                {[
                  { label: 'Protein', val: macros.protein, color: 'var(--color-protein)' },
                  { label: 'Carbs',   val: macros.carbs,   color: 'var(--color-carbs)' },
                  { label: 'Fat',     val: macros.fat,     color: 'var(--color-fat)' },
                  { label: 'Fiber',   val: macros.fiber,   color: 'var(--color-fiber)' },
                ].map((m) => (
                  <div key={m.label} className="ob-macro-chip">
                    <span className="ob-macro-val" style={{ color: m.color }}>{m.val}g</span>
                    <span className="ob-macro-label">{m.label}</span>
                  </div>
                ))}
              </div>

              <button className="ob-next-btn" onClick={goNext} id="step6-next">
                Choose my theme →
              </button>
            </div>
          );
        })()}

        {/* ── Step 7: Theme ── */}
        {step === 7 && (
          <div className="ob-content ob-content--theme">
            <div className="ob-step-num">07 / {TOTAL_STEPS}</div>
            <h2 className="ob-question">Pick your experience.</h2>
            <p className="ob-hint">This changes the entire personality of the app — typography, color, motion, tone. You can change it later in Settings.</p>

            <div className="ob-theme-grid">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  className={`ob-theme-card ${selectedTheme === t.id ? 'selected' : ''}`}
                  onClick={() => setSelectedTheme(t.id)}
                  id={`theme-pick-${t.id}`}
                  style={{ '--theme-bg': t.bg, '--theme-text': t.text, '--theme-accent': t.accent } as React.CSSProperties}
                >
                  {/* Mini app preview */}
                  <div className="ob-theme-preview">
                    <div className="preview-nav">
                      <div className="preview-dot" style={{ background: t.accent }} />
                      <div className="preview-dot" style={{ background: t.accent, opacity: 0.4 }} />
                      <div className="preview-dot" style={{ background: t.accent, opacity: 0.2 }} />
                    </div>
                    <div className="preview-ring" style={{ borderColor: t.accent }}>
                      <span className="preview-ring-text" style={{ color: t.text, fontFamily: t.font }}>
                        {Math.round(getCalcs().target / 100) * 100}
                      </span>
                    </div>
                    <div className="preview-bars">
                      {[70, 45, 85, 55].map((h, i) => (
                        <div key={i} className="preview-bar"
                          style={{ height: `${h}%`, background: i === 0 ? t.accent : `${t.accent}40` }} />
                      ))}
                    </div>
                  </div>
                  <div className="ob-theme-info">
                    <span className="ob-theme-name" style={{ color: t.text, fontFamily: t.font }}>{t.label}</span>
                    <span className="ob-theme-desc" style={{ color: t.text, opacity: 0.6 }}>{t.desc}</span>
                  </div>
                  {selectedTheme === t.id && (
                    <div className="ob-theme-check" style={{ background: t.accent }}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" width="12" height="12">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </div>
                  )}
                </button>
              ))}
            </div>

            <button
              className="ob-finish-btn"
              onClick={() => handleFinish(selectedTheme)}
              id="finish-onboarding-btn"
            >
              Enter {form.name.split(' ')[0] || 'the app'}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
