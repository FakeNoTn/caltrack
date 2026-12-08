import React, { useState, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { analyzeFood } from '../services/geminiService';
import { crossReferenceNutrition } from '../services/usdaService';
import { useLogStore } from '../store/logStore';
import { useToastStore } from '../store/toastStore';
import type { LoggedFoodItem, MealType } from '../types';
import { nanoid } from '../utils/nanoid';
import ConfirmFoodModal from '../components/ConfirmFoodModal';
import './PhotoLog.css';

function guessMealType(): MealType {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 14) return 'lunch';
  if (h < 19) return 'dinner';
  return 'snack';
}

type Step = 'capture' | 'analyzing' | 'confirm' | 'rate_limit' | 'api_error' | 'no_food';

export default function PhotoLog() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addMeal } = useLogStore();
  const { showToast } = useToastStore();
  
  const [step, setStep] = useState<Step>('capture');
  const [imageData, setImageData] = useState<{ url: string; mime: string; b64: string } | null>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [apiErrorMessage, setApiErrorMessage] = useState<string>('');
  const [retrySecs, setRetrySecs] = useState(0);
  
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const processImage = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file', 'error');
      return;
    }

    const url = URL.createObjectURL(file);
    const mime = file.type;
    
    // Convert to base64 for Gemini
    const reader = new FileReader();
    reader.onload = async (e) => {
      const b64Full = e.target?.result as string;
      const b64 = b64Full.split(',')[1];
      setImageData({ url, mime, b64 });
      
      setStep('analyzing');
      try {
        const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
        const result = await analyzeFood(b64, mime, apiKey);

        if (result.error) {
          if (result.error.includes('Rate limit')) {
            setStep('rate_limit');
            setRetrySecs(5);
            const iv = setInterval(() => {
              setRetrySecs((s) => {
                if (s <= 1) {
                  clearInterval(iv);
                  setStep('capture');
                  showToast('Rate limit passed, please try again.', 'info');
                  return 0;
                }
                return s - 1;
              });
            }, 1000);
          } else {
            setApiErrorMessage(result.error);
            setStep('api_error');
            showToast('AI analysis failed', 'error');
          }
          return;
        }

        if (!result.foods || result.foods.length === 0) {
          setStep('no_food');
          return;
        }

        setAnalysisResult(result);
        setStep('confirm');
      } catch (err: any) {
        setApiErrorMessage(err.message || 'Failed to analyze image');
        setStep('api_error');
      }
    };
    reader.readAsDataURL(file);
  }, [showToast]);

  const handleCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImage(file);
  };

  const handleConfirm = useCallback(async (foods: any[]) => {
    if (!imageData) return;

    showToast('Cross-referencing USDA database...', 'info', 2000);
    
    // Cross-reference each item
    const logItems: LoggedFoodItem[] = await Promise.all(
      foods.map(async (food) => {
        const nutrition = await crossReferenceNutrition(
          food.name,
          food.estimatedGrams,
          { calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat }
        );
        return {
          foodId:   nanoid(),
          name:     food.name,
          quantity: 1,
          grams:    food.estimatedGrams,
          confidence: food.confidence,
          ...nutrition,
        } as LoggedFoodItem;
      })
    );

    addMeal(logItems, guessMealType(), imageData.url, 'photo');
    showToast('Meal logged!', 'success');
    navigate(`/dashboard`);
  }, [imageData, addMeal, navigate, showToast]);

  return (
    <div className="photo-log animate-fade-up">
      {/* Mode Switcher Tabs */}
      <div className="log-mode-switcher">
        <button
          className={`mode-btn ${location.pathname === '/log/photo' ? 'active' : ''}`}
          onClick={() => navigate('/log/photo')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
            <circle cx="12" cy="13" r="4"/>
          </svg>
          <span>AI Photo Snap</span>
        </button>
        <button
          className={`mode-btn ${location.pathname === '/log/manual' ? 'active' : ''}`}
          onClick={() => navigate('/log/manual')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <span>Search & Select</span>
        </button>
      </div>

      {step === 'capture' && (
        <div className="capture-view">
          <div className="capture-header">
            <h1 className="page-title">Snap a meal</h1>
            <p className="page-sub">Gemini will estimate portions and macros.</p>
          </div>
          
          <div className="capture-actions">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              ref={cameraInputRef}
              onChange={handleCapture}
              style={{ display: 'none' }}
            />
            <input
              type="file"
              accept="image/*"
              ref={galleryInputRef}
              onChange={handleCapture}
              style={{ display: 'none' }}
            />
            
            <button className="btn-capture-action" onClick={() => cameraInputRef.current?.click()}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="28" height="28">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
              <span>Take Photo</span>
            </button>

            <button className="btn-capture-action secondary" onClick={() => galleryInputRef.current?.click()}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="28" height="28">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
              <span>Gallery</span>
            </button>
          </div>
          <div className="capture-hint">Use an image clearly showing your food</div>
        </div>
      )}

      {step === 'analyzing' && imageData && (
        <div className="analyzing-view">
          <div className="image-preview-wrap">
            <img src={imageData.url} alt="Meal preview" className="image-preview" />
            <div className="scan-line" />
          </div>
          <div className="analyzing-text">
            <div className="spinner" />
            <span>Analyzing food with Gemini AI...</span>
          </div>
        </div>
      )}

      {step === 'api_error' && (
        <div className="error-state-container card">
          <h2 className="error-title">AI Analysis Error</h2>
          <p className="error-msg">{apiErrorMessage}</p>
          <div className="error-actions" style={{ marginTop: '16px', display: 'flex', gap: '12px' }}>
            <button className="btn btn-primary" onClick={() => setStep('capture')}>
              Try Another Photo
            </button>
            <button className="btn btn-ghost" onClick={() => navigate('/log/manual')}>
              Log Manually
            </button>
          </div>
        </div>
      )}

      {step === 'no_food' && imageData && (
        <div className="no-food-container card">
          <div className="confirm-thumbnail-wrap" style={{ marginBottom: '16px' }}>
            <img src={imageData.url} alt="Uploaded meal" className="confirm-thumbnail" style={{ borderRadius: '12px', maxHeight: '200px', objectFit: 'cover' }} />
          </div>
          <h2 className="no-food-title">No Food Detected</h2>
          <p className="no-food-desc">Gemini AI could not identify clear food items in this photo.</p>
          <div className="no-food-actions" style={{ marginTop: '16px', display: 'flex', gap: '12px' }}>
            <button className="btn btn-primary" onClick={() => setStep('capture')}>
              Retake Photo
            </button>
            <button className="btn btn-ghost" onClick={() => navigate('/log/manual')}>
              Log Manually
            </button>
          </div>
        </div>
      )}

      {step === 'rate_limit' && imageData && (
        <div className="analyzing-view error-state">
          <img src={imageData.url} alt="Meal preview" className="image-preview dimmed" />
          <div className="error-card card">
            <h3>API Rate Limit</h3>
            <p>We're hitting the Gemini API too fast.</p>
            <div className="countdown">{retrySecs}s</div>
            <p className="hint">Retrying automatically...</p>
          </div>
        </div>
      )}

      {step === 'confirm' && analysisResult && imageData && (
        <ConfirmFoodModal
          foods={analysisResult.foods}
          confidence={analysisResult.confidence}
          imageUrl={imageData.url}
          onConfirm={handleConfirm}
          onCancel={() => {
            setStep('capture');
            setImageData(null);
            setAnalysisResult(null);
          }}
        />
      )}
    </div>
  );
}
