import React, { useState, useEffect } from 'react';
import { ShoppingCart, X, Trash2, ArrowRight, AlertCircle } from 'lucide-react';
import Toast from './Toast';

// const API_BASE_URL = 'https://groceryapi-wclu.onrender.com/api/cart';

import API_BASE_URL from '../config';

export default function SmartCartModal({ isOpen, onClose, token }) {
  const [cartData, setCartData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const authToken = token || localStorage.getItem('token');

  const fetchCart = async () => {
    if (!authToken) {
      setToast({ message: 'Please log in to view your Smart Cart.', type: 'warning' });
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/cart`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });

      if (!res.ok) throw new Error('Failed to load smart cart');

      const data = await res.json();
      setCartData(data);
    } catch (err) {
      setError(err.message);
      setToast({ message: 'Error loading cart data.', type: 'warning' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchCart();
    }
  }, [isOpen]);

  const handleRemove = async (cartItemId) => {
    if (!authToken) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/cart/${cartItemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });

      if (res.ok) {
        setToast({ message: 'Item removed from cart.', type: 'success' });
        fetchCart();
      }
    } catch (err) {
      setToast({ message: 'Failed to remove item.', type: 'warning' });
    }
  };

  const items = cartData?.items || [];

  if (!isOpen) return null;

  return (
    <>
      {/* --- CENTERED MODAL OVERLAY --- */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-opacity"
        onClick={onClose}
      >
        <div 
          className="bg-white w-full max-w-lg max-h-[85vh] rounded-2xl shadow-2xl flex flex-col p-6 overflow-hidden animate-scale-up"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex justify-between items-center pb-4 border-b">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-indigo-600" /> Your Smart Cart
            </h2>
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-lg transition"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Body Content (Scrollable list) */}
          <div className="flex-1 py-4 overflow-y-auto space-y-3">
            {loading ? (
              <div className="space-y-4 animate-pulse">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-16 bg-gray-100 rounded-lg"></div>
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-12 text-rose-500 flex flex-col items-center gap-2">
                <AlertCircle className="w-8 h-8" />
                <p>{error}</p>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="font-medium text-gray-600">Your watchlist cart is empty.</p>
                <p className="text-sm text-gray-400 mt-1">Add items from the catalog page to compare prices.</p>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.cartItemId} className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex gap-3 items-center justify-between">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <img 
                      src={item.imageUrl || 'https://via.placeholder.com/150'} 
                      alt={item.name} 
                      className="w-12 h-12 object-contain bg-white rounded-lg border p-1 flex-shrink-0"
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/150'; }}
                    />
                    <div className="truncate">
                      <h4 className="text-xs font-semibold text-gray-900 truncate">{item.name}</h4>
                      <p className="text-xs text-indigo-600 font-bold mt-0.5">
                        R{item.cheapestPrice.toFixed(2)} <span className="text-gray-400 font-normal">at {item.cheapestStore.toUpperCase()}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRemove(item.cartItemId)}
                    className="text-gray-400 hover:text-rose-600 p-2 transition"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer Summary */}
          {items.length > 0 && (
            <div className="pt-4 border-t mt-auto">
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm text-gray-600 font-medium">Optimized Subtotal:</span>
                <span className="text-2xl font-bold text-gray-900">
                  R{cartData?.optimizedTotal?.toFixed(2) || '0.00'}
                </span>
              </div>
              <button 
                onClick={() => alert('Proceeding to full multi-store checkout optimizer...')}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
              >
                Optimize Basket Split <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

        </div>
      </div>

      {/* Local Toast Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
        duration={3000}
      />
    </>
  );
}