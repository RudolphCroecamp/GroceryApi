
import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  TrendingDown,
  Store,
  Truck,
  Tag,
  ArrowRight,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';

import API_BASE_URL_main from '../config';

const API_BASE_URL = `${API_BASE_URL_main}/api/basket/optimize`;

// Retailer accent themes
const STORE_STYLES = {
  CHECKERS: {
    bg: 'bg-teal-50',
    border: 'border-teal-200',
    badge: 'bg-teal-700 text-white',
    text: 'text-teal-800',
    accent: 'bg-teal-600',
  },
  TAKEALOT: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    badge: 'bg-blue-600 text-white',
    text: 'text-blue-800',
    accent: 'bg-blue-600',
  },
  PICKNPAY: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    badge: 'bg-red-600 text-white',
    text: 'text-red-800',
    accent: 'bg-red-600',
  },
  WOOLWORTHS: {
    bg: 'bg-stone-100',
    border: 'border-stone-300',
    badge: 'bg-black text-white',
    text: 'text-stone-900',
    accent: 'bg-black',
  },
  SHOPRITE: {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    badge: 'bg-yellow-600 text-white',
    text: 'text-yellow-800',
    accent: 'bg-yellow-600',
  },
};

export default function BasketOptimizerView({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deliveryFee, setDeliveryFee] = useState('35.00');

  // State to control Single Store Breakdown Modal
  const [showSingleStoreModal, setShowSingleStoreModal] = useState(false);

  const fetchOptimization = async () => {
    setLoading(true);
    setError(null);

    // Check if pickup option (R0.00) is selected
    const isPickup = deliveryFee === '0.00';

    try {
      const res = await fetch(
        `${API_BASE_URL}?deliveryFee=${deliveryFee}&isPickup=${isPickup}`,
        {
          headers: {
            Authorization: `Bearer ${token || localStorage.getItem('token')}`,
          },
        }
      );

      if (!res.ok) {
        throw new Error('Failed to fetch basket optimization data.');
      }

      const result = await res.json();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptimization();
  }, [deliveryFee]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center animate-pulse space-y-4">
        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
          <Sparkles className="w-6 h-6 animate-spin" />
        </div>

        <h3 className="text-lg font-bold text-slate-800">
          Calculating Cheapest Multi-Store Split...
        </h3>

        <p className="text-xs text-slate-500">
          Cross-referencing Takealot, Checkers, Pick n Pay, Shoprite, and Woolworths
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl flex items-center gap-3">
        <AlertCircle className="w-5 h-5 flex-shrink-0" />
        <span className="text-sm font-medium">{error}</span>
      </div>
    );
  }

  if (!data || data.totalItemsCount === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center">
        <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />

        <h3 className="text-base font-bold text-slate-800">
          Your Watchlist Cart is Empty
        </h3>

        <p className="text-xs text-slate-500 mt-1">
          Add items to your cart to generate an automated multi-store savings split.
        </p>
      </div>
    );
  }

  const bestStoreStyle =
    STORE_STYLES[data.bestSingleStore?.storeName?.toUpperCase()] ||
    STORE_STYLES.CHECKERS;

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* 1. TOP SAVINGS HERO BANNER */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center pr-8 pointer-events-none">
          <TrendingDown className="w-64 h-64 text-emerald-400" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              AI Basket Optimizer
            </span>

            <h2 className="text-2xl font-black tracking-tight">
              Multi-Store Basket Split Strategy
            </h2>

            <p className="text-sm text-indigo-200 mt-1">
              Optimized across {data.storeSplits.length} stores for{' '}
              {data.totalItemsCount} items in your watchlist.
            </p>
          </div>

          {/* Savings Highlight Badge */}
          {data.totalSavings > 0 && (
            <div className="bg-emerald-500 text-slate-950 px-5 py-3 rounded-xl shadow-lg font-black text-right border border-emerald-400">
              <span className="text-xs uppercase tracking-wider block text-emerald-950/70">
                Total Savings
              </span>

              <span className="text-2xl">
                R{data.totalSavings.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {/* Cost Summary Pills */}
        <div className="mt-6 pt-4 border-t border-indigo-700/50 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-medium">
          <div className="bg-white/10 backdrop-blur-sm p-3 rounded-lg flex justify-between items-center">
            <span className="text-indigo-200">
              Optimized Split Total:
            </span>

            <span className="text-base font-bold text-white">
              R{data.optimizedTotalCost.toFixed(2)}
            </span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm p-3 rounded-lg flex justify-between items-center">
            <span className="text-indigo-200">
              Single-Store Baseline:
            </span>

            <span className="text-base font-bold text-slate-300 line-through">
              R{data.baselineSingleStoreCost.toFixed(2)}
            </span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm p-3 rounded-lg flex justify-between items-center">
            <span className="text-indigo-200">
              Best Single-Store Option:
            </span>

            <span className="text-base font-bold text-emerald-300">
              {data.bestSingleStore?.storeName || 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. DELIVERY FEE ADJUSTER & REFRESH BAR */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-indigo-600" />

          <span className="font-semibold">
            Est. Delivery Fee per store:
          </span>

          <select
            value={deliveryFee}
            onChange={(e) => setDeliveryFee(e.target.value)}
            className="border border-slate-300 rounded-md px-2 py-1 font-bold bg-slate-50 focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="0.00">
              R0.00 (In-Store Pickup / Pass)
            </option>

            <option value="35.00">
              R35.00 (Standard Delivery)
            </option>

            <option value="50.00">
              R50.00 (Express Delivery)
            </option>
          </select>
        </div>

        <button
          onClick={fetchOptimization}
          className="flex items-center gap-1.5 text-indigo-600 font-semibold hover:text-indigo-800 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Re-calculate Strategy
        </button>
      </div>

      {/* 3. MULTI-STORE BREAKDOWN CARDS */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Store className="w-5 h-5 text-indigo-600" />
          Recommended Store Split Breakdown
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.storeSplits.map((split) => {
            const style =
              STORE_STYLES[split.storeName.toUpperCase()] ||
              STORE_STYLES.CHECKERS;

            return (
              <div
                key={split.storeName}
                className={`rounded-2xl border ${style.border} ${style.bg} p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition`}
              >
                <div>
                  {/* Store Card Header */}
                  <div className="flex justify-between items-center mb-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${style.badge}`}>
                      {split.storeName}
                    </span>

                    <span className="text-xs font-medium text-slate-500">
                      {split.itemsToBuy.length}{' '}
                      {split.itemsToBuy.length === 1 ? 'Item' : 'Items'}
                    </span>
                  </div>

                  {/* Item List */}
                  <div className="space-y-2.5 mb-4">
                    {split.itemsToBuy.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex-1 line-clamp-1">
                          {item.brand && (
                            <span className="font-bold text-slate-400 uppercase mr-1.5">
                              {item.brand}
                            </span>
                          )}

                          <span className="font-semibold text-slate-800">
                            {item.name}
                          </span>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <span className="font-bold text-slate-900 block">
                            R{item.price.toFixed(2)}
                          </span>

                          {item.onSale && (
                            <span className="text-[10px] font-bold text-rose-600 flex items-center gap-0.5 justify-end">
                              <Tag className="w-2.5 h-2.5" />
                              SALE
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Updated Store Cost Summary */}
                <div className="border-t border-slate-200/80 pt-4 mt-2 space-y-2.5">

                  {/* Products Total */}
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600">
                      Products Total
                    </span>

                    <span className="font-semibold text-slate-900">
                      R{split.subtotal.toFixed(2)}
                    </span>
                  </div>

                  {/* Delivery Cost */}
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-slate-400" />
                      Delivery Cost
                    </span>

                    <span className="font-semibold text-slate-700">
                      {split.estimatedDeliveryFee > 0
                        ? `+ R${split.estimatedDeliveryFee.toFixed(2)}`
                        : 'R0.00'}
                    </span>
                  </div>

                  {/* Total Including Delivery */}
                  <div className="flex justify-between items-center pt-3 mt-2 border-t border-slate-200">
                    <span className="text-sm font-bold text-slate-900">
                      Total Including Delivery
                    </span>

                    <span className={`text-xl font-black ${style.text}`}>
                      R{split.total.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>



      {/* 4. SINGLE-STORE ALTERNATIVE SUMMARY CARD */}
      {data.bestSingleStore && (
        <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800">

          {/* Store Information */}
          <div className="w-full">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />

              <h4 className="font-bold text-sm">
                Prefer a single store trip?
              </h4>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Buy everything at{' '}
              <span className="font-bold text-white">
                {data.bestSingleStore.storeName}
              </span>.
            </p>

            {/* Single Store Cost Breakdown */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-2.5">

              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-300">
                  Products Total
                </span>

                <span className="font-semibold text-white">
                  R{(
                    data.bestSingleStore.totalCost -
                    (data.bestSingleStore.estimatedDeliveryFee ?? 0)
                  ).toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-slate-400" />
                  Delivery Cost
                </span>

                <span className="font-semibold text-slate-300">
                  {(data.bestSingleStore.estimatedDeliveryFee ?? 0) > 0
                    ? `+ R${data.bestSingleStore.estimatedDeliveryFee.toFixed(2)}`
                    : 'R0.00'}
                </span>
              </div>

              <div className="flex justify-between items-center pt-3 mt-2 border-t border-white/10">
                <span className="text-sm font-bold text-white">
                  Total Including Delivery
                </span>

                <span className="text-xl font-black text-emerald-400">
                  R{data.bestSingleStore.totalCost.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Button - explicitly placed below the breakdown */}
          <button
            onClick={() => setShowSingleStoreModal(true)}
            className="mt-4 w-full sm:w-fit px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-md"
          >
            View Single Store Breakdown
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

        </div>
      )}



      {/* 5. SINGLE STORE BREAKDOWN MODAL */}
      {showSingleStoreModal && data.bestSingleStore && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowSingleStoreModal(false)}
        >
          <div
            className="bg-white w-full max-w-xl max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${bestStoreStyle.badge}`}>
                  {data.bestSingleStore.storeName}
                </span>

                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  Single-Store Basket Breakdown
                </h3>
              </div>

              <button
                onClick={() => setShowSingleStoreModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl text-xs space-y-1 text-indigo-950">
                <div className="flex justify-between font-medium">
                  <span>
                    Single Store Total ({data.bestSingleStore.storeName}):
                  </span>

                  <span className="font-bold">
                    R{data.bestSingleStore.totalCost.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between font-medium text-emerald-700">
                  <span>Multi-Store Split Total:</span>

                  <span className="font-bold">
                    R{data.optimizedTotalCost.toFixed(2)}
                  </span>
                </div>

                {data.bestSingleStore.totalCost > data.optimizedTotalCost ? (
                  <div className="flex justify-between font-bold text-indigo-700 pt-1 border-t border-indigo-200/60">
                    <span>Convenience Premium (Extra Cost):</span>

                    <span>
                      + R{(
                        data.bestSingleStore.totalCost -
                        data.optimizedTotalCost
                      ).toFixed(2)}
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between font-bold text-emerald-700 pt-1 border-t border-indigo-200/60">
                    <span>
                      Single Store Savings vs Multi-Store Split:
                    </span>

                    <span>
                      R{(
                        data.optimizedTotalCost -
                        data.bestSingleStore.totalCost
                      ).toFixed(2)}{' '}
                      cheaper!
                    </span>
                  </div>
                )}
              </div>

              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Itemized Single-Store Prices
              </h4>

              <div className="space-y-2">
                {data.bestSingleStore.items &&
                  data.bestSingleStore.items.length > 0 ? (
                  data.bestSingleStore.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 flex justify-between items-center text-xs"
                    >
                      <div>
                        {item.brand && (
                          <span className="font-bold text-slate-400 mr-1">
                            {item.brand}
                          </span>
                        )}

                        <span className="font-semibold text-slate-800">
                          {item.name}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="font-bold text-slate-900 block">
                          R{item.price.toFixed(2)}
                        </span>

                        {item.onSale && (
                          <span className="text-[10px] font-bold text-rose-600">
                            ON SALE
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    No itemized breakdown available for this store.
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setShowSingleStoreModal(false)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition"
              >
                Close Breakdown
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
