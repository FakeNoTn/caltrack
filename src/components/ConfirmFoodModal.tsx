import React, { useState } from 'react';
import type { AIDetectedFood } from '../types';
import './ConfirmFoodModal.css';

interface Props {
  foods:      AIDetectedFood[];
  confidence: number;
  imageUrl?:  string;
  onConfirm:  (foods: AIDetectedFood[]) => void;
  onCancel:   () => void;
}

export default function ConfirmFoodModal({ foods, confidence, imageUrl, onConfirm, onCancel }: Props) {
  const [editedFoods, setEditedFoods] = useState<AIDetectedFood[]>(foods);

  function updateFood(index: number, updates: Partial<AIDetectedFood>) {
    setEditedFoods((prev) => prev.map((f, i) => i === index ? { ...f, ...updates } : f));
  }

  function removeFood(index: number) {
    setEditedFoods((prev) => prev.filter((_, i) => i !== index));
  }

  function addFood() {
    setEditedFoods((prev) => [
      ...prev,
      {
        name: 'Extra Item',
        portionDesc: '1 serving',
        estimatedGrams: 100,
        confidence: 1.0,
        calories: 150,
        protein: 10,
        carbs: 15,
        fat: 5,
      },
    ]);
  }

  const isLowConfidence = confidence < 0.5;
  const totalCal = editedFoods.reduce((s, f) => s + (f.calories ?? 0), 0);

  return (
    <div className="confirm-modal animate-scale-in">
      {/* Confidence banner */}
      {isLowConfidence && (
        <div className="confidence-warning">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          <span>Low confidence — please review and adjust before logging.</span>
        </div>
      )}

      {/* Preview thumbnail */}
      {imageUrl && (
        <div className="confirm-thumbnail-wrap">
          <img src={imageUrl} alt="Food" className="confirm-thumbnail" />
          <div className="confidence-badge">
            <span className="confidence-label">AI Confidence</span>
            <span className="confidence-value" style={{ color: confidence > 0.7 ? 'var(--color-success)' : confidence > 0.4 ? 'var(--color-warning)' : 'var(--color-danger)' }}>
              {Math.round(confidence * 100)}%
            </span>
          </div>
        </div>
      )}

      <h2 className="confirm-title">Review Detection</h2>
      <p className="confirm-sub">AI identified {foods.length} item{foods.length !== 1 ? 's' : ''}. Edit anything that looks off.</p>

      {/* Food list */}
      <div className="confirm-food-list">
        {editedFoods.map((food, i) => (
          <div key={i} className="confirm-food-item" id={`confirm-item-${i}`}>
            <div className="food-item-header">
              <div className="food-item-conf-dot" style={{
                background: food.confidence > 0.7 ? 'var(--color-success)' : food.confidence > 0.4 ? 'var(--color-warning)' : 'var(--color-danger)'
              }} title={`${Math.round(food.confidence * 100)}% confidence`} />
              <input
                className="food-item-name-input input"
                value={food.name}
                onChange={(e) => updateFood(i, { name: e.target.value })}
                aria-label={`Food name ${i + 1}`}
                id={`food-name-${i}`}
              />
              <button
                className="btn btn-ghost btn-sm btn-icon food-remove-btn"
                onClick={() => removeFood(i)}
                aria-label={`Remove ${food.name}`}
                id={`remove-item-${i}`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            <div className="food-item-details">
              <label className="food-detail-group">
                <span className="food-detail-label">Portion</span>
                <input
                  className="food-detail-input input"
                  value={food.portionDesc}
                  onChange={(e) => updateFood(i, { portionDesc: e.target.value })}
                  id={`food-portion-${i}`}
                />
              </label>
              <label className="food-detail-group">
                <span className="food-detail-label">Grams</span>
                <input
                  type="number"
                  className="food-detail-input input"
                  value={food.estimatedGrams}
                  min={1}
                  onChange={(e) => updateFood(i, { estimatedGrams: Number(e.target.value) })}
                  id={`food-grams-${i}`}
                />
              </label>
              <label className="food-detail-group">
                <span className="food-detail-label">Calories</span>
                <input
                  type="number"
                  className="food-detail-input input"
                  value={food.calories ?? 0}
                  min={0}
                  onChange={(e) => updateFood(i, { calories: Number(e.target.value) })}
                  id={`food-calories-${i}`}
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      <button className="btn btn-ghost btn-sm" onClick={addFood} style={{ marginBottom: '16px', fontSize: '12px' }}>
        + Add another item
      </button>

      {/* Total */}
      <div className="confirm-total">
        <span className="total-label">Estimated Total</span>
        <span className="total-value">{totalCal} <span className="total-unit">kcal</span></span>
      </div>

      {/* Actions */}
      <div className="confirm-actions">
        <button className="btn btn-ghost" onClick={onCancel} id="confirm-cancel-btn">Cancel</button>
        <button
          className="btn btn-primary"
          onClick={() => onConfirm(editedFoods)}
          disabled={editedFoods.length === 0}
          id="confirm-log-btn"
        >
          Log Meal
        </button>
      </div>
    </div>
  );
}
