import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { 
  ShoppingCart, 
  Trash2, 
  Search, 
  Tag, 
  Filter, 
  XCircle, 
  ShoppingBag, 
  ArrowUpDown, 
  RotateCcw, 
  Grid, 
  SlidersHorizontal,
  Layers
} from 'lucide-react';

import SmartCartModal from '../components/SmartCartModal.jsx';
import Toast from '../components/Toast';

// const API_BASE_URL = 'https://groceryapi-wclu.onrender.com/api/products';
// const API_CATEGORIES_URL = 'https://groceryapi-wclu.onrender.com/api/categories';
// const API_BRANDS_URL = 'https://groceryapi-wclu.onrender.com/api/brands';

import API_BASE_URL_main from '../config';

const API_BASE_URL = `${API_BASE_URL_main}/api/products`
const API_CATEGORIES_URL = `${API_BASE_URL_main}/api/products/categories`;
const API_BRANDS_URL = `${API_BASE_URL_main}/api/products/brands`;

import GroceryAssistant from '../components/GroceryAssistant.jsx';

const STORE_COLORS = {
  TAKEALOT: 'bg-blue-500',
  CHECKERS: 'bg-teal-500',
  PICKNPAY: 'bg-red-500',
  WOOLWORTHS: 'bg-black',
  SHOPRITE: 'bg-yellow-500',
};

export default function ProductComparisonPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL query parameters
  const queryParam = searchParams.get('q') || '';
  const sourceParam = searchParams.get('source') || '';
  const categoryParam = searchParams.get('category') || '';
  const subCategoryParam = searchParams.get('subCategory') || '';
  const brandParam = searchParams.get('brand') || '';
  const minPriceParam = searchParams.get('minPrice') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '';
  const onSaleParam = searchParams.get('onSale') === 'true';
  const sortByParam = searchParams.get('sortBy') || 'price_asc';
  const pageParam = parseInt(searchParams.get('page') || '1', 10);

  // Controlled form state
  const [searchInput, setSearchInput] = useState(queryParam);
  const [categoryInput, setCategoryInput] = useState(categoryParam);
  const [subCategoryInput, setSubCategoryInput] = useState(subCategoryParam);
  const [brandInput, setBrandInput] = useState(brandParam);
  const [minPriceInput, setMinPriceInput] = useState(minPriceParam);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPriceParam);

  // Data & UI State
  const [products, setProducts] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [availableBrands, setAvailableBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [userCartMap, setUserCartMap] = useState(new Map());
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Sync inputs with URL when URL changes
  useEffect(() => {
    setSearchInput(queryParam);
    setCategoryInput(categoryParam);
    setSubCategoryInput(subCategoryParam);
    setBrandInput(brandParam);
    setMinPriceInput(minPriceParam);
    setMaxPriceInput(maxPriceParam);
  }, [queryParam, categoryParam, subCategoryParam, brandParam, minPriceParam, maxPriceParam]);

  // Fetch Categories Taxonomy from API
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch(API_CATEGORIES_URL);
        if (res.ok) {
          const data = await res.json();
          setAvailableCategories(data || []);
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCategories();
  }, []);

  // Fetch Brands list from API
  useEffect(() => {
    const fetchBrands = async () => {
      try {
        const res = await fetch(API_BRANDS_URL);
        if (res.ok) {
          const data = await res.json();
          setAvailableBrands(data || []);
        }
      } catch (err) {
        console.error('Failed to load brands:', err);
      }
    };
    fetchBrands();
  }, []);

  // Fetch products from API
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);

      try {
        const apiParams = new URLSearchParams({
          pageNumber: pageParam.toString(),
          pageSize: '12',
          sortBy: sortByParam,
        });

        if (queryParam) apiParams.append('query', queryParam);
        if (sourceParam) apiParams.append('source', sourceParam);
        if (categoryParam) apiParams.append('category', categoryParam);
        if (subCategoryParam) apiParams.append('subCategory', subCategoryParam);
        if (brandParam) apiParams.append('brand', brandParam);
        if (minPriceParam) apiParams.append('minPrice', minPriceParam);
        if (maxPriceParam) apiParams.append('maxPrice', maxPriceParam);
        if (onSaleParam) apiParams.append('onSale', 'true');

        const response = await fetch(`${API_BASE_URL}?${apiParams.toString()}`);
        if (!response.ok) {
          throw new Error(`API Error: ${response.statusText}`);
        }

        const data = await response.json();
        setProducts(data.items || []);
        setTotalPages(data.totalPages || 1);
        setTotalRecords(data.totalRecords || 0);
      } catch (err) {
        setError(err.message || 'Failed to connect to Products API');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [
    queryParam, 
    sourceParam, 
    categoryParam, 
    subCategoryParam,
    brandParam, 
    minPriceParam, 
    maxPriceParam, 
    onSaleParam, 
    sortByParam, 
    pageParam
  ]);

  // Update URL search parameters
  const updateParams = (newParams) => {
    const updated = new URLSearchParams(searchParams);

    Object.entries(newParams).forEach(([key, value]) => {
      if (value === null || value === '' || value === false) {
        updated.delete(key);
      } else {
        updated.set(key, value.toString());
      }
    });

    setSearchParams(updated);
  };

  // Submit filters
  const handleFilterSubmit = (e) => {
    e.preventDefault();
    updateParams({
      q: searchInput.trim(),
      category: categoryInput.trim(),
      subCategory: subCategoryInput.trim(),
      brand: brandInput.trim(),
      minPrice: minPriceInput,
      maxPrice: maxPriceInput,
      page: 1,
    });
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearchInput('');
    setCategoryInput('');
    setSubCategoryInput('');
    setBrandInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams({});
  };

  const showToast = (message, type = 'success') => setToast({ message, type });
  const hideToast = () => setToast({ message: '', type: 'success' });

  // Fetch current user cart
  const fetchUserCart = async () => {
    const userToken = localStorage.getItem('token');
    if (!userToken) {
      setUserCartMap(new Map());
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL_main}/api/cart`, {
        headers: { Authorization: `Bearer ${userToken}` }
      });

      if (res.ok) {
        const data = await res.json();
        const map = new Map();
        data.items.forEach(item => {
          map.set(item.masterProductId, item.cartItemId);
        });
        setUserCartMap(map);
      }
    } catch (err) {
      console.error('Failed to fetch user cart state', err);
    }
  };

  useEffect(() => {
    fetchUserCart();
  }, []);

  const handleToggleCart = async (e, masterProduct) => {
    e.preventDefault();
    e.stopPropagation();

    const userToken = localStorage.getItem('token');
    if (!userToken) {
      showToast('Please log in to manage your watchlist!', 'warning');
      return;
    }

    const existingCartItemId = userCartMap.get(masterProduct.id);

    if (existingCartItemId) {
      try {
        const res = await fetch(`${API_BASE_URL_main}/api/cart/${existingCartItemId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${userToken}` }
        });

        if (res.ok) {
          const updatedMap = new Map(userCartMap);
          updatedMap.delete(masterProduct.id);
          setUserCartMap(updatedMap);
          showToast('Removed from Watchlist Cart', 'success');
        } else {
          showToast('Failed to remove item from cart.', 'warning');
        }
      } catch (err) {
        showToast('Network error while removing item.', 'warning');
      }
    } else {
      try {
        const res = await fetch(`${API_BASE_URL_main}/api/cart/add`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userToken}`
          },
          body: JSON.stringify({ masterProductId: masterProduct.id })
        });

        const data = await res.json();
        if (res.ok) {
          fetchUserCart();
          showToast(data.message || 'Added to Watchlist Cart!', 'success');
        } else {
          showToast(data.message || 'Failed to add item to cart.', 'warning');
        }
      } catch (err) {
        showToast('Network error while adding item to cart.', 'warning');
      }
    }
  };

  // Get active subcategories based on selected Department
  const currentCategoryData = availableCategories.find(
    (c) => c.category.toLowerCase() === categoryInput.toLowerCase()
  );
  const activeSubCategories = currentCategoryData?.subCategories || [];

  const hasActiveFilters = queryParam || sourceParam || categoryParam || subCategoryParam || brandParam || minPriceParam || maxPriceParam || onSaleParam;

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 bg-gray-50 min-h-screen">
      <SmartCartModal />

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <ShoppingBag className="w-8 h-8 text-indigo-600" />
          Grocery Price Comparison
        </h1>
        <p className="text-gray-600 mt-1">
          Compare live prices across Takealot, Checkers, Shoprite, Pick n Pay, and Woolworths.
        </p>

        <GroceryAssistant productSearch={searchInput} />
      </div>

      {/* Filter Panel */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-6">
        <form onSubmit={handleFilterSubmit} className="space-y-4">
          
          {/* Main Search Row */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search product name or keyword (e.g., Nescafé, Milk, Sugar)..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
              />
            </div>

            {/* Retailer Selector */}
            <div className="w-full md:w-48">
              <select
                value={sourceParam}
                onChange={(e) => updateParams({ source: e.target.value, page: 1 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-gray-700"
              >
                <option value="">All Retailers</option>
                <option value="takealot">Takealot</option>
                <option value="checkers">Checkers</option>
                <option value="shoprite">Shoprite</option>
                <option value="picknpay">Pick n Pay</option>
                <option value="woolworths">Woolworths</option>
              </select>
            </div>

            {/* Submit & Reset Buttons */}
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition flex items-center justify-center gap-2"
              >
                <Filter className="w-4 h-4" /> Filter
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition flex items-center gap-1.5"
                  title="Clear all filters"
                >
                  <RotateCcw className="w-4 h-4" /> Reset
                </button>
              )}
            </div>
          </div>

          {/* Secondary Filters Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-gray-100">
            
            {/* Department / Category Filter */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1 flex items-center gap-1">
                <Grid className="w-3.5 h-3.5" /> Department
              </label>
              <select
                value={categoryInput}
                onChange={(e) => {
                  setCategoryInput(e.target.value);
                  setSubCategoryInput('');
                }}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-gray-700"
              >
                <option value="">All Departments</option>
                {availableCategories.map((cat) => (
                  <option key={cat.category} value={cat.category}>
                    {cat.category} ({cat.productCount})
                  </option>
                ))}
              </select>
            </div>

            {/* SubCategory Filter */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" /> Subcategory
              </label>
              <select
                disabled={!categoryInput || activeSubCategories.length === 0}
                value={subCategoryInput}
                onChange={(e) => setSubCategoryInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-gray-700 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">All Subcategories</option>
                {activeSubCategories.map((sub, idx) => (
                  <option key={idx} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            {/* Dynamic Brand Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1 flex items-center gap-1">
                <SlidersHorizontal className="w-3.5 h-3.5" /> Brand
              </label>
              <select
                value={brandInput}
                onChange={(e) => setBrandInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-gray-700"
              >
                <option value="">All Brands</option>
                {availableBrands.map((b) => (
                  <option key={b.brand} value={b.brand}>
                    {b.brand} ({b.productCount})
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range Filter */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Price Range (R)</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <span className="text-gray-400">-</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            {/* Sort & On Sale Controls */}
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-gray-500 mb-1 flex items-center gap-1">
                  <ArrowUpDown className="w-3.5 h-3.5" /> Sort By
                </label>
                <select
                  value={sortByParam}
                  onChange={(e) => updateParams({ sortBy: e.target.value, page: 1 })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-gray-700"
                >
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Name: A to Z</option>
                  <option value="name_desc">Name: Z to A</option>
                </select>
              </div>

              <label className="flex items-center gap-1.5 cursor-pointer select-none px-2 py-2 bg-gray-50 border border-gray-200 rounded-lg h-[38px] transition hover:bg-gray-100">
                <input
                  type="checkbox"
                  checked={onSaleParam}
                  onChange={(e) => updateParams({ onSale: e.target.checked, page: 1 })}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <span className="text-xs font-medium text-gray-700 flex items-center gap-1 whitespace-nowrap">
                  <Tag className="w-3.5 h-3.5 text-red-500" /> Sale
                </span>
              </label>
            </div>
          </div>
        </form>

        {/* Active Filter Badges */}
        {hasActiveFilters && (
          <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-gray-500 font-medium">Active Filters:</span>
            {queryParam && (
              <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full flex items-center gap-1 border border-indigo-100">
                Keyword: "{queryParam}"
                <XCircle className="w-3.5 h-3.5 cursor-pointer" onClick={() => { setSearchInput(''); updateParams({ q: '' }); }} />
              </span>
            )}
            {sourceParam && (
              <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full flex items-center gap-1 border border-blue-100 capitalize">
                Retailer: {sourceParam}
                <XCircle className="w-3.5 h-3.5 cursor-pointer" onClick={() => updateParams({ source: '' })} />
              </span>
            )}
            {categoryParam && (
              <span className="bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full flex items-center gap-1 border border-purple-100">
                Dept: {categoryParam}
                <XCircle className="w-3.5 h-3.5 cursor-pointer" onClick={() => { setCategoryInput(''); setSubCategoryInput(''); updateParams({ category: '', subCategory: '' }); }} />
              </span>
            )}
            {subCategoryParam && (
              <span className="bg-violet-50 text-violet-700 px-2.5 py-1 rounded-full flex items-center gap-1 border border-violet-100">
                Subcategory: {subCategoryParam}
                <XCircle className="w-3.5 h-3.5 cursor-pointer" onClick={() => { setSubCategoryInput(''); updateParams({ subCategory: '' }); }} />
              </span>
            )}
            {brandParam && (
              <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full flex items-center gap-1 border border-emerald-100">
                Brand: {brandParam}
                <XCircle className="w-3.5 h-3.5 cursor-pointer" onClick={() => { setBrandInput(''); updateParams({ brand: '' }); }} />
              </span>
            )}
            {(minPriceParam || maxPriceParam) && (
              <span className="bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-100">
                Price: R{minPriceParam || '0'} - R{maxPriceParam || '∞'}
                <XCircle className="w-3.5 h-3.5 cursor-pointer" onClick={() => { setMinPriceInput(''); setMaxPriceInput(''); updateParams({ minPrice: '', maxPrice: '' }); }} />
              </span>
            )}
            {onSaleParam && (
              <span className="bg-rose-50 text-rose-700 px-2.5 py-1 rounded-full flex items-center gap-1 border border-rose-100">
                On Sale Only
                <XCircle className="w-3.5 h-3.5 cursor-pointer" onClick={() => updateParams({ onSale: false })} />
              </span>
            )}
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 flex items-center gap-2">
          <XCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Content Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-4 border border-gray-200 animate-pulse space-y-3">
              <div className="bg-gray-200 h-40 rounded-lg w-full"></div>
              <div className="bg-gray-200 h-4 rounded w-3/4"></div>
              <div className="bg-gray-200 h-4 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-200">
          <p className="text-gray-500 text-lg">No products found matching your search criteria.</p>
        </div>
      ) : (
        <>
          {/* Results Summary */}
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm text-gray-600">
              Showing {products.length} of {totalRecords} products
            </span>
            <span className="text-sm text-gray-500 flex items-center gap-1">
              <ArrowUpDown className="w-4 h-4" /> 
              {sortByParam === 'price_desc' && 'Ordered by highest price'}
              {sortByParam === 'name_asc' && 'Ordered A to Z'}
              {sortByParam === 'name_desc' && 'Ordered Z to A'}
              {sortByParam === 'price_asc' && 'Ordered by lowest price'}
            </span>
          </div>

          {/* Master Products Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {products.map((masterProduct) => {
              const isInCart = userCartMap.has(masterProduct.id);

              const validOffers = masterProduct.offers || [];
              const cheapestOffer = validOffers.length > 0
                ? validOffers.reduce((min, offer) => offer.price < min.price ? offer : min, validOffers[0])
                : null;

              let imageUrl = masterProduct.imageUrl || 'https://via.placeholder.com/300x200?text=No+Image';
              if (imageUrl.includes('{size}')) {
                imageUrl = imageUrl.replace('{size}', 'xlpreview');
              }

              return (
                <Link
                  key={masterProduct.id}
                  to={`/products/${masterProduct.id}`}
                  className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow flex flex-col overflow-hidden group"
                >
                  {/* Image Container */}
                  <div className="relative bg-gray-50 h-48 flex items-center justify-center p-4">
                    <img
                      src={imageUrl}
                      alt={masterProduct.name}
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/300x200?text=No+Image';
                      }}
                    />

                    {cheapestOffer?.originalPrice && cheapestOffer.originalPrice > cheapestOffer.price && (
                      <span className="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-md flex items-center gap-1 shadow-sm">
                        <Tag className="w-3 h-3" /> SALE
                      </span>
                    )}
                  </div>

                  {/* Details Container */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      {masterProduct.brand && (
                        <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wide block">
                          {masterProduct.brand}
                        </span>
                      )}
                      <h3 className="text-sm font-semibold text-gray-900 group-hover:text-indigo-600 line-clamp-2 mt-0.5 mb-2 transition-colors" title={masterProduct.name}>
                        {masterProduct.name}
                      </h3>

                      {/* Unit Size & Category Badges */}
                      <div className="flex flex-wrap gap-1 items-center">
                        {(masterProduct.unitQuantity && masterProduct.unitType) && (
                          <span className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded font-medium">
                            {masterProduct.unitQuantity}{masterProduct.unitType}
                          </span>
                        )}
                        {masterProduct.category && (
                          <span className="inline-block bg-indigo-50 text-indigo-700 text-[10px] px-2 py-0.5 rounded font-medium">
                            {masterProduct.category}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <div className="flex items-end justify-between mb-4">
                        {/* Price Display */}
                        <div>
                          {cheapestOffer ? (
                            <>
                              <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-0.5">Starting From</p>
                              <div className="flex items-baseline gap-2">
                                <span className="text-xl font-bold text-gray-900">
                                  R{cheapestOffer.price.toFixed(2)}
                                </span>
                                {cheapestOffer.originalPrice && cheapestOffer.originalPrice > cheapestOffer.price && (
                                  <span className="text-sm text-gray-400 line-through">
                                    R{cheapestOffer.originalPrice.toFixed(2)}
                                  </span>
                                )}
                              </div>
                            </>
                          ) : (
                            <span className="text-sm text-gray-400 font-medium">Currently Unavailable</span>
                          )}
                        </div>

                        {/* Retailer Availability Dots */}
                        {validOffers.length > 0 && (
                          <div className="flex items-center gap-1" title={`Available at ${validOffers.map(o => o.storeName).join(', ')}`}>
                            {validOffers.map(offer => {
                              const storeColor = STORE_COLORS[offer.storeName.toUpperCase()] || 'bg-gray-400';
                              return (
                                <span key={offer.id} className={`w-3 h-3 rounded-full border border-white shadow-sm ${storeColor}`} />
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Add/Remove Watchlist Cart Button */}
                      <button
                        onClick={(e) => handleToggleCart(e, masterProduct)}
                        className={`w-full font-semibold py-2 px-3 rounded-lg text-xs flex items-center justify-center gap-2 transition-colors duration-150 ${
                          isInCart
                            ? 'bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200'
                            : 'bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white'
                        }`}
                      >
                        {isInCart ? (
                          <>
                            <Trash2 className="w-4 h-4" /> Remove from Cart
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-4 h-4" /> Add to Smart Cart
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 py-4">
              <button
                disabled={pageParam <= 1}
                onClick={() => updateParams({ page: Math.max(1, pageParam - 1) })}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600 font-medium">
                Page {pageParam} of {totalPages}
              </span>
              <button
                disabled={pageParam >= totalPages}
                onClick={() => updateParams({ page: Math.min(totalPages, pageParam + 1) })}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Floating Toast Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={hideToast}
        duration={3000}
      />
    </div>
  );
}
