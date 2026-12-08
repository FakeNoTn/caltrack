import React from 'react';

interface Props {
  calories: number;
  protein:  number;
  carbs:    number;
  fat:      number;
  goal:     number;
}

const VIEW_SIZE = 220;
const STROKE = 14;
const R = 90; // Circle radius centered at 110, 110
const CIRCUM = 2 * Math.PI * R;

export default function MacroRing({ calories, protein, carbs, fat, goal }: Props) {
  const totalCal = protein * 4 + carbs * 4 + fat * 9 || 1;
  const pProtein = (protein * 4) / totalCal;
  const pCarbs   = (carbs   * 4) / totalCal;
  const pFat     = (fat     * 9) / totalCal;

  // Outer ring = calorie progress
  const calPct = Math.min(calories / goal, 1);
  const isOver  = calories > goal;

  // Inner arcs = macro split (only if calories > 0)
  const showMacros = calories > 0;

  const cx = VIEW_SIZE / 2, cy = VIEW_SIZE / 2;

  return (
    <svg
      viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
      width="100%"
      height="100%"
      style={{ display: 'block', margin: '0 auto', maxWidth: '220px', maxHeight: '220px' }}
      role="img"
      aria-label={`${calories} of ${goal} calories`}
    >
      {/* Background track */}
      <circle
        cx={cx} cy={cy} r={R}
        fill="none"
        stroke="var(--color-surface-3)"
        strokeWidth={STROKE}
      />

      {/* Calorie progress arc - only rendered when calories > 0 */}
      {calPct > 0 && (
        <circle
          cx={cx} cy={cy} r={R}
          fill="none"
          stroke={isOver ? 'var(--color-danger)' : 'var(--color-primary)'}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${calPct * CIRCUM} ${CIRCUM}`}
          strokeDashoffset={CIRCUM / 4}
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)' }}
        />
      )}

      {/* Inner macro arcs */}
      {showMacros && (() => {
        const innerR = R - STROKE - 6;
        const innerC = 2 * Math.PI * innerR;
        let offset = 0;

        return [
          { pct: pProtein, color: 'var(--color-protein)' },
          { pct: pCarbs,   color: 'var(--color-carbs)' },
          { pct: pFat,     color: 'var(--color-fat)' },
        ].map(({ pct, color }, i) => {
          const segment = (
            <circle
              key={i}
              cx={cx} cy={cy} r={innerR}
              fill="none"
              stroke={color}
              strokeWidth={STROKE * 0.6}
              strokeLinecap="butt"
              strokeDasharray={`${pct * innerC - 2} ${innerC}`}
              strokeDashoffset={-(offset * innerC) + (innerC / 4)}
              transform={`rotate(-90 ${cx} ${cy})`}
              style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)' }}
            />
          );
          offset += pct;
          return segment;
        });
      })()}

      {/* Center text — calories */}
      <text
        x={cx} y={cy - 8}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="var(--color-text)"
        fontSize="34"
        fontWeight="800"
        fontFamily="var(--font-display)"
      >
        {calories > 0 ? calories.toLocaleString() : '0'}
      </text>
      <text
        x={cx} y={cy + 20}
        textAnchor="middle"
        fill="var(--color-text-3)"
        fontSize="11"
        fontFamily="var(--font-data)"
        letterSpacing="0.08em"
      >
        KCAL
      </text>
    </svg>
  );
}
