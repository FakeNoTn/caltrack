import React, { useState, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { searchFoods } from '../services/usdaService';
import { useLogStore } from '../store/logStore';
import { useToastStore } from '../store/toastStore';
import type { FoodSearchResult, LoggedFoodItem, MealType } from '../types';
import './ManualLog.css';

interface CartItem {
  food:     FoodSearchResult;
  quantity: number; // multiplier on serving
}

// Pre-populated common staple foods for instant logging
const STAPLE_FOODS: FoodSearchResult[] = [
  { id: 'staple-1', name: 'Chicken Breast (Cooked)', calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, servingSize: 100, servingLabel: '100g', source: 'recent' },
  { id: 'staple-2', name: 'Large Whole Egg', calories: 72, protein: 6.3, carbs: 0.4, fat: 4.8, fiber: 0, servingSize: 50, servingLabel: '1 egg (50g)', source: 'recent' },
  { id: 'staple-3', name: 'Cooked White Rice', calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, servingSize: 100, servingLabel: '100g', source: 'recent' },
  { id: 'staple-4', name: 'Oatmeal (Rolled Oats)', calories: 190, protein: 6.5, carbs: 34, fat: 3.5, fiber: 5, servingSize: 50, servingLabel: '50g dry', source: 'recent' },
  { id: 'staple-5', name: 'Greek Yogurt (Plain 0%)', calories: 90, protein: 16, carbs: 6, fat: 0, fiber: 0, servingSize: 150, servingLabel: '150g cup', source: 'recent' },
  { id: 'staple-6', name: 'Baked Salmon', calories: 206, protein: 22, carbs: 0, fat: 13, fiber: 0, servingSize: 100, servingLabel: '100g', source: 'recent' },
  { id: 'staple-7', name: 'Medium Banana', calories: 105, protein: 1.3, carbs: 27, fat: 0.3, fiber: 3, servingSize: 118, servingLabel: '1 medium (118g)', source: 'recent' },
  { id: 'staple-8', name: 'Avocado', calories: 160, protein: 2, carbs: 8.5, fat: 15, fiber: 6.7, servingSize: 100, servingLabel: '100g', source: 'recent' },
  { id: 'staple-9', name: 'Whole Wheat Bread', calories: 100, protein: 4, carbs: 18, fat: 1.5, fiber: 3, servingSize: 40, servingLabel: '1 slice (40g)', source: 'recent' },
  { id: 'staple-10', name: 'Lean Ground Beef (90/10)', calories: 215, protein: 26, carbs: 0, fat: 11, fiber: 0, servingSize: 100, servingLabel: '100g', source: 'recent' },
];

function guessMealType(): MealType {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 14) return 'lunch';
  if (h < 19) return 'dinner';
  return 'snack';
}

export default function ManualLog() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addMeal, getRecentFoods } = useLogStore();
  const { showToast } = useToastStore();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FoodSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [mealType, setMealType] = useState<MealType>(guessMealType());
  const [showCartDrawer, setShowCartDrawer] = useState(false);

  // Custom Food Form Modal State
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCal, setCustomCal] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const rawRecentFoods = getRecentFoods();
  const recentFoods: FoodSearchResult[] = rawRecentFoods.map((item) => ({
    id:           item.foodId,
    name:         item.name,
    calories:     item.calories,
    protein:      item.protein,
    carbs:        item.carbs,
    fat:          item.fat,
    fiber:        item.fiber,
    servingSize:  item.grams,
    servingLabel: `${item.grams}g`,
    source:       'recent' as const,
  }));

  const latestQueryRef = useRef(query);

  const handleSearch = useCallback((val: string) => {
    setQuery(val);
    latestQueryRef.current = val;
    clearTimeout(debounceRef.current);
    
    if (!val.trim()) { 
      setResults([]); 
      setIsSearching(false);
      return; 
    }
    
    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      const r = await searchFoods(val);
      if (latestQueryRef.current === val) {
        setResults(r);
        setIsSearching(false);
      }
    }, 400);
  }, []);

  const toggleCart = (food: FoodSearchResult) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.food.id === food.id);
      if (exists) return prev.filter((i) => i.food.id !== food.id);
      return [...prev, { food, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) => prev.map((item) => {
      if (item.food.id === id) {
        const nextQty = Math.max(0.5, item.quantity + delta);
        return { ...item, quantity: Number(nextQty.toFixed(1)) };
      }
      return item;
    }));
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !customCal) {
      showToast('Please provide a name and calorie count', 'warning');
      return;
    }

    const cals = parseInt(customCal) || 0;
    const p = parseFloat(customProtein) || 0;
    const c = parseFloat(customCarbs) || 0;
    const f = parseFloat(customFat) || 0;

    const customFood: FoodSearchResult = {
      id:           `custom-${Date.now()}`,
      name:         customName.trim(),
      calories:     cals,
      protein:      p,
      carbs:        c,
      fat:          f,
      fiber:        0,
      servingSize:  100,
      servingLabel: '1 portion',
      source:       'recent',
    };

    setCart((prev) => [...prev, { food: customFood, quantity: 1 }]);
    showToast(`Added "${customFood.name}" to meal`, 'success');

    // Reset & Close Modal
    setCustomName('');
    setCustomCal('');
    setCustomProtein('');
    setCustomCarbs('');
    setCustomFat('');
    setShowCustomModal(false);
  };

  const handleLog = () => {
    if (cart.length === 0) return;
    
    const items: LoggedFoodItem[] = cart.map((c) => ({
      foodId:   c.food.id,
      name:     c.food.name,
      quantity: c.quantity,
      grams:    Math.round(c.food.servingSize * c.quantity),
      calories: Math.round(c.food.calories * c.quantity),
      protein:  Math.round(c.food.protein * c.quantity),
      carbs:    Math.round(c.food.carbs * c.quantity),
      fat:      Math.round(c.food.fat * c.quantity),
      fiber:    Math.round(c.food.fiber * c.quantity),
      source:   'manual',
    }));

    addMeal(items, mealType, undefined, 'manual');
    showToast(`Logged ${items.length} items for ${mealType}`, 'success');
    navigate(`/dashboard`);
  };

  // Determine list display: searched results OR recent + staples fallback
  const displayList = query.trim()
    ? results
    : [...recentFoods, ...STAPLE_FOODS.filter((s) => !recentFoods.some((r) => r.name.toLowerCase() === s.name.toLowerCase()))];

  const cartCals = cart.reduce((s, c) => s + (c.food.calories * c.quantity), 0);
  const cartProtein = cart.reduce((s, c) => s + (c.food.protein * c.quantity), 0);
  const cartCarbs = cart.reduce((s, c) => s + (c.food.carbs * c.quantity), 0);
  const cartFat = cart.reduce((s, c) => s + (c.food.fat * c.quantity), 0);

  const MEAL_TYPES: { id: MealType; label: string; icon: string }[] = [
    { id: 'breakfast', label: 'Breakfast', icon: '🌅' },
    { id: 'lunch',     label: 'Lunch',     icon: '☀️' },
    { id: 'dinner',    label: 'Dinner',    icon: '🌙' },
    { id: 'snack',     label: 'Snack',     icon: '🍎' },
  ];

  return (
    <div className="manual-log animate-fade-up">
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

      {/* Meal Type Selection Row */}
      <div className="meal-type-row">
        {MEAL_TYPES.map((t) => (
          <button
            key={t.id}
            className={`meal-type-btn ${mealType === t.id ? 'active' : ''}`}
            onClick={() => setMealType(t.id)}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Search Input Bar */}
      <div className="search-wrap">
        <div className="search-inner">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            className="search-input"
            type="text"
            placeholder="Search foods (e.g. Chicken, Rice, Eggs)..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
          />
          {query && (
            <button className="search-clear" onClick={() => { setQuery(''); setResults([]); }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Action header: Custom Food button */}
      <div className="results-header">
        <span className="results-label">
          {query.trim() ? `Search Results (${displayList.length})` : 'Popular & Staples'}
        </span>
        <button className="btn-custom-add" onClick={() => setShowCustomModal(true)}>
          + Custom Item
        </button>
      </div>

      {/* Search Results / Food List */}
      <div className="search-results">
        {isSearching ? (
          <div className="search-loading">
            <div className="spinner" />
            <span>Searching USDA food database...</span>
          </div>
        ) : displayList.length > 0 ? (
          <div className="food-list">
            {displayList.map((food) => {
              const inCart = cart.find((c) => c.food.id === food.id);
              return (
                <div key={food.id} className={`food-row ${inCart ? 'in-cart' : ''}`}>
                  <div className="food-row-info" onClick={() => toggleCart(food)}>
                    <div className="food-row-name">{food.name}</div>
                    <div className="food-row-meta">
                      <span className="food-cal">{food.calories} kcal</span>
                      <span className="food-macros">
                        P: {food.protein}g · C: {food.carbs}g · F: {food.fat}g
                      </span>
                      <span className="food-serving">({food.servingLabel})</span>
                    </div>
                  </div>
                  <button
                    className={`btn btn-sm ${inCart ? 'btn-primary' : 'btn-outline'} add-btn`}
                    onClick={() => toggleCart(food)}
                    aria-label={inCart ? 'Remove food' : 'Add food'}
                  >
                    {inCart ? '✓ Added' : '+ Add'}
                  </button>
                </div>
              );
            })}
          </div>
        ) : query.trim() ? (
          <div className="empty-state">
            <p>No results found for "{query}".</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: '12px' }} onClick={() => setShowCustomModal(true)}>
              + Add "{query}" as Custom Item
            </button>
          </div>
        ) : (
          <div className="empty-state">
            <p>Search for a food item above or tap + Custom Item.</p>
          </div>
        )}
      </div>

      {/* Sticky Cart Bottom Bar */}
      {cart.length > 0 && (
        <div className="cart-bar">
          <button className="cart-bar-info" onClick={() => setShowCartDrawer(!showCartDrawer)}>
            <div className="cart-badge">{cart.length}</div>
            <div className="cart-text">
              <span className="cart-count">{cart.length} item{cart.length !== 1 ? 's' : ''}</span>
              <span className="cart-macros-preview">
                {Math.round(cartProtein)}g P · {Math.round(cartCarbs)}g C · {Math.round(cartFat)}g F
              </span>
            </div>
            <span className="cart-cal">{Math.round(cartCals)} kcal</span>
            <svg className="cart-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" style={{ transform: showCartDrawer ? 'rotate(180deg)' : 'none' }}>
              <polyline points="18 15 12 9 6 15"/>
            </svg>
          </button>

          <button className="btn btn-primary log-btn" onClick={handleLog}>
            Log {cart.length} item{cart.length !== 1 ? 's' : ''}
          </button>
        </div>
      )}

      {/* Expandable Cart Details Drawer */}
      {cart.length > 0 && showCartDrawer && (
        <div className="cart-drawer-overlay" onClick={() => setShowCartDrawer(false)}>
          <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="cart-drawer-header">
              <h3>Selected Items ({cart.length})</h3>
              <button className="close-btn" onClick={() => setShowCartDrawer(false)}>✕</button>
            </div>

            <div className="cart-items">
              {cart.map((c) => (
                <div key={c.food.id} className="cart-item">
                  <div className="cart-item-info">
                    <div className="cart-item-name">{c.food.name}</div>
                    <div className="cart-item-cal">{Math.round(c.food.calories * c.quantity)} kcal</div>
                  </div>
                  <div className="cart-item-controls">
                    <button className="qty-btn" onClick={() => updateQuantity(c.food.id, -0.5)}>−</button>
                    <span className="qty-val">{c.quantity}x</span>
                    <button className="qty-btn" onClick={() => updateQuantity(c.food.id, 0.5)}>+</button>
                    <button className="remove-item-btn" onClick={() => toggleCart(c.food)}>✕</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-totals">
              <div className="cart-macro">
                <span className="cart-macro-val" style={{ color: 'var(--color-protein)' }}>{Math.round(cartProtein)}g</span>
                <span className="cart-macro-label">Protein</span>
              </div>
              <div className="cart-macro">
                <span className="cart-macro-val" style={{ color: 'var(--color-carbs)' }}>{Math.round(cartCarbs)}g</span>
                <span className="cart-macro-label">Carbs</span>
              </div>
              <div className="cart-macro">
                <span className="cart-macro-val" style={{ color: 'var(--color-fat)' }}>{Math.round(cartFat)}g</span>
                <span className="cart-macro-label">Fat</span>
              </div>
            </div>

            <button className="btn btn-primary btn-lg full-log-btn" onClick={handleLog}>
              Log Meal ({Math.round(cartCals)} kcal)
            </button>
          </div>
        </div>
      )}

      {/* Custom Item Entry Modal */}
      {showCustomModal && (
        <div className="modal-backdrop" onClick={() => setShowCustomModal(false)}>
          <div className="modal-card card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Custom Food Item</h3>
              <button className="close-btn" onClick={() => setShowCustomModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddCustomItem} className="custom-form">
              <div className="form-group">
                <label className="form-label">Food Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Protein Shake, Pizza Slice..."
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Calories (kcal) *</label>
                <input
                  type="number"
                  className="form-input"
                  placeholder="e.g. 350"
                  value={customCal}
                  onChange={(e) => setCustomCal(e.target.value)}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Protein (g)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="0"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Carbs (g)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="0"
                    value={customCarbs}
                    onChange={(e) => setCustomCarbs(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fat (g)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="0"
                    value={customFat}
                    onChange={(e) => setCustomFat(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCustomModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add to Meal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
