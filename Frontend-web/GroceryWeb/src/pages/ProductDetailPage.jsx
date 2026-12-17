import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  CheckCircle, 
  XCircle, 
  Tag, 
  ShoppingCart, 
  Store, 
  TrendingDown, 
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import Toast from '../components/Toast';

// const API_BASE_URL = 'https://groceryapi-wclu.onrender.com/api/products';
// const CART_API_URL = 'https://groceryapi-wclu.onrender.com/api/cart';

import API_BASE_URL_main from '../config';

const API_BASE_URL = `${API_BASE_URL_main}/api/products`
const CART_API_URL = `${API_BASE_URL_main}/api/cart`

import GroceryAssistant from '../components/GroceryAssistant.jsx';

// Retailer badge colors
const STORE_COLORS = {
  takealot: 'bg-blue-600 text-white',
  checkers: 'bg-teal-700 text-white',
  picknpay: 'bg-red-600 text-white',
  woolworths: 'bg-black text-white',
  shoprite: 'bg-yellow-600 text-white',
};

// Helper to extract source/product URL regardless of camelCase or snake_case
function getOfferUrl(offer) {
  if (!offer) return null;
  return offer.sourceUrl || offer.productUrl || offer.source_url || offer.product_url || null;
}

// Helper to sanitize image URLs
function sanitizeImageUrl(rawUrl) {
  if (!rawUrl) return 'https://via.placeholder.com/400x300?text=No+Image';

  let url = rawUrl;
  if (typeof url === 'string' && url.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(url);
      if (Array.isArray(parsed) && parsed.length > 0) url = parsed[0];
    } catch {
      const match = url.match(/https?:\/\/[^\s"'\],]+/);
      if (match) url = match[0];
    }
  }

  if (Array.isArray(url)) url = url[0] || '';
  if (typeof url !== 'string' || !url.trim()) return 'https://via.placeholder.com/400x300?text=No+Image';

  url = url.trim();
  if (url.includes('{size}')) url = url.replace('{size}', 'xlpreview');
  if (url.startsWith('//')) url = `https:${url}`;

  return url;
}

export default function ProductDetailPage() {
  const { id } = useParams(); // Master Product ID
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isInCart, setIsInCart] = useState(false);
  const [cartItemId, setCartItemId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Fetch Master Product details
  useEffect(() => {
    const fetchProductDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_BASE_URL}/${id}`);
        if (!res.ok) throw new Error('Product not found or has been removed.');
        const data = await res.json();
        setProduct(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProductDetails();
    }
  }, [id]);

  // Check if item is already in user's cart
  useEffect(() => {
    const checkCartState = async () => {
      const token = localStorage.getItem('token');
      if (!token || !id) return;

      try {
        const res = await fetch(CART_API_URL, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const found = (data.items || []).find(item => item.masterProductId === id);
          if (found) {
            setIsInCart(true);
            setCartItemId(found.cartItemId);
          } else {
            setIsInCart(false);
            setCartItemId(null);
          }
        }
      } catch (err) {
        console.error('Cart check failed', err);
      }
    };

    checkCartState();
  }, [id]);

  const handleToggleCart = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setToast({ message: 'Please log in to manage your watchlist!', type: 'warning' });
      return;
    }

    if (isInCart && cartItemId) {
      try {
        const res = await fetch(`${CART_API_URL}/${cartItemId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          setIsInCart(false);
          setCartItemId(null);
          setToast({ message: 'Removed from Watchlist Cart', type: 'success' });
        }
      } catch {
        setToast({ message: 'Failed to remove from cart', type: 'warning' });
      }
    } else {
      try {
        const res = await fetch(`${CART_API_URL}/add`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ masterProductId: id })
        });
        const data = await res.json();
        if (res.ok) {
          setIsInCart(true);
          setToast({ message: 'Added to Watchlist Cart!', type: 'success' });
        } else {
          setToast({ message: data.message || 'Failed to add item', type: 'warning' });
        }
      } catch {
        setToast({ message: 'Network error adding item', type: 'warning' });
      }
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6 text-center py-20 animate-pulse">
        <div className="w-16 h-16 bg-indigo-100 rounded-full mx-auto mb-4 flex items-center justify-center text-indigo-600">
          <ShoppingCart className="w-8 h-8 animate-bounce" />
        </div>
        <p className="text-gray-500 font-medium">Loading product comparison details...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl text-center">
          <AlertCircle className="w-10 h-10 mx-auto mb-2 text-red-500" />
          <h3 className="text-lg font-bold">{error || 'Product Not Found'}</h3>
          <Link to="/" className="text-indigo-600 font-semibold underline mt-4 inline-block">
            Return to Product Catalog
          </Link>
        </div>
      </div>
    );
  }

  const offers = product.offers || [];
  const cheapestOffer = offers.length > 0 
    ? offers.reduce((min, offer) => (offer.price < min.price ? offer : min), offers[0]) 
    : null;

  const cheapestOfferUrl = getOfferUrl(cheapestOffer);
  const imageUrl = sanitizeImageUrl(product.imageUrl);

  console.log(offers);

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      {/* Back Navigation */}
      <Link to="/" className="inline-flex items-center gap-2 text-indigo-600 font-semibold text-sm hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </Link>

      {/* Main Details Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Left: Product Image */}
        <div className="bg-gray-50 rounded-xl p-8 flex items-center justify-center min-h-[320px] relative">
          <img
            src={imageUrl}
            alt={product.name}
            className="max-h-80 object-contain mix-blend-multiply"
            onError={(e) => { e.target.src = 'https://via.placeholder.com/400x300?text=No+Image'; }}
          />

          {cheapestOffer?.originalPrice && cheapestOffer.originalPrice > cheapestOffer.price && (
            <span className="absolute top-4 right-4 bg-rose-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow">
              <Tag className="w-3.5 h-3.5" /> ON SALE
            </span>
          )}
        </div>

        {/* Right: Product Meta & Main Price */}
        <div className="flex flex-col justify-between">
          <div>
            {product.brand && (
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-1">
                {product.brand}
              </span>
            )}
            <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
            
            {(product.unitQuantity && product.unitType) && (
              <span className="inline-block bg-gray-100 text-gray-600 text-xs px-2.5 py-1 rounded-md font-medium mt-2">
                Size: {product.unitQuantity}{product.unitType}
              </span>
            )}

            {/* Starting Price Header */}
            <div className="mt-6 p-4 bg-indigo-50/60 rounded-xl border border-indigo-100">
              <span className="text-xs uppercase font-bold text-indigo-600 tracking-wider block mb-1">
                Cheapest Available Price
              </span>
              {cheapestOffer ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl font-extrabold text-gray-900">
                        R{cheapestOffer.price.toFixed(2)}
                      </span>
                      <span className="text-xs font-semibold text-indigo-700 uppercase">
                        at {cheapestOffer.storeName}
                      </span>
                    </div>
                  </div>

                  {cheapestOfferUrl && (
                    <a
                      href={cheapestOfferUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold rounded-lg transition shadow-sm self-start sm:self-auto"
                    >
                      <span>Visit Store</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <span className="text-sm text-gray-400 font-medium">Currently unavailable across all stores</span>
              )}
            </div>
          </div>

          {/* Add to Smart Cart Action */}
          <div className="mt-6 pt-4 border-t border-gray-100">
            <button
              onClick={handleToggleCart}
              className={`w-full py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition ${
                isInCart
                  ? 'bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md'
              }`}
            >
              <ShoppingCart className="w-5 h-5" />
              {isInCart ? 'Remove from Smart Cart' : 'Add to Smart Cart'}
            </button>
          </div>
        </div>
      </div>

      {/* Cross-Retailer Price Comparison Matrix */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <Store className="w-5 h-5 text-indigo-600" /> Live Retailer Price Comparison
        </h2>

        {offers.length === 0 ? (
          <p className="text-sm text-gray-500 italic">No store pricing currently recorded for this item.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {offers.map((offer) => {
              const badgeStyle = STORE_COLORS[offer.storeName.toLowerCase()] || 'bg-gray-800 text-white';
              const isCheapest = cheapestOffer && offer.id === cheapestOffer.id;
              const sourceUrl = getOfferUrl(offer);

              return (
                <div key={offer.id} className="py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${badgeStyle}`}>
                      {offer.storeName}
                    </span>
                    {isCheapest && (
                      <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
                        <TrendingDown className="w-3 h-3" /> CHEAPEST
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 sm:gap-6 w-full sm:w-auto justify-between sm:justify-end">
                    {/* Stock Status */}
                    <div className="text-xs font-medium">
                      {offer.inStock ? (
                        <span className="text-emerald-600 flex items-center gap-1">
                          <CheckCircle className="w-4 h-4" /> In Stock
                        </span>
                      ) : (
                        <span className="text-rose-500 flex items-center gap-1">
                          <XCircle className="w-4 h-4" /> Out of Stock
                        </span>
                      )}
                    </div>

                    {/* Price */}
                    <div className="text-right">
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-extrabold text-gray-900">
                          R{offer.price.toFixed(2)}
                        </span>
                        {offer.originalPrice && offer.originalPrice > offer.price && (
                          <span className="text-xs text-gray-400 line-through">
                            R{offer.originalPrice.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Store External Link Action */}
                    <div>
                      {sourceUrl ? (
                        <a
                          href={sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-indigo-50 text-gray-700 hover:text-indigo-600 text-xs font-semibold rounded-lg border border-gray-200 hover:border-indigo-200 transition"
                          title={`View item on ${offer.storeName}`}
                        >
                          <span>Visit Store</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-gray-400 italic">Link unavailable</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Grocery AI Assistant */}
      <GroceryAssistant productSearch={product.name} />

      {/* Toast Notifications */}
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
        duration={3000}
      />
    </div>
  );
}