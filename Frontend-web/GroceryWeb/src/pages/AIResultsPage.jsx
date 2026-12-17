
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  ExternalLink,
  PackageSearch,
  Store,
  AlertCircle,
} from 'lucide-react';

function getValue(item, ...keys) {
  for (const key of keys) {
    const value = item?.[key];

    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return null;
}

function getProductName(product) {
  return getValue(product, 'name', 'productName', 'title') || 'Unnamed product';
}

function getProductId(product) {
  return getValue(
    product,
    'masterProductId',
    'master_product_id',
    'id',
    'productId'
  );
}

function getProductImage(product) {
  let image = getValue(product, 'imageUrl', 'image_url', 'image');

  if (Array.isArray(image)) {
    image = image[0];
  }

  if (typeof image === 'string' && image.startsWith('[')) {
    try {
      const parsed = JSON.parse(image);
      if (Array.isArray(parsed)) image = parsed[0];
    } catch {
      // Keep the original value if it isn't valid JSON.
    }
  }

  if (typeof image === 'string' && image.includes('{size}')) {
    image = image.replace('{size}', 'xlpreview');
  }

  return image || 'https://via.placeholder.com/300x200?text=No+Image';
}

function getProductOffers(product) {
  return (
    getValue(product, 'offers', 'priceComparisons', 'retailerOffers') || []
  );
}

function getOfferPrice(offer) {
  const value = getValue(offer, 'price', 'currentPrice', 'current_price');

  return value !== null && Number.isFinite(Number(value))
    ? Number(value)
    : null;
}

function getStoreName(offer) {
  return getValue(offer, 'storeName', 'retailerName', 'store', 'retailer')
    || 'Unknown retailer';
}

function getOfferUrl(offer) {
  return getValue(
    offer,
    'sourceUrl',
    'productUrl',
    'source_url',
    'product_url',
    'url'
  );
}

function formatPrice(price) {
  if (price === null || price === undefined) return 'Price unavailable';

  const numericPrice = Number(price);

  if (!Number.isFinite(numericPrice)) return 'Price unavailable';

  return `R${numericPrice.toFixed(2)}`;
}

export default function AIResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state;

  // React Router state is temporary and is lost if the page is refreshed.
  if (!state) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-amber-600" />

            <div>
              <h1 className="text-lg font-bold text-gray-900">
                No AI results available
              </h1>

              <p className="text-sm text-gray-600 mt-1">
                Please return to the product comparison page and ask the
                assistant a question.
              </p>

              <Link
                to="/"
                className="inline-flex mt-4 text-indigo-600 font-semibold
                           hover:underline"
              >
                Return to Product Comparison
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const {
    answer = '',
    products = [],
    priceComparisons = [],
    prompt = '',
    productSearch = '',
    dataSource = '',
  } = state;

  const allProducts = Array.isArray(products) ? products : [];
  const allComparisons = Array.isArray(priceComparisons)
    ? priceComparisons
    : [];

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 bg-gray-50 min-h-screen">
      {/* Back navigation */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-indigo-600
                   font-semibold text-sm hover:underline mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Page heading */}
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-100 text-indigo-600 rounded-xl p-3">
            <Bot className="w-7 h-7" />
          </div>

          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              AI Search Results
            </h1>

            <p className="text-gray-600 mt-1">
              Results from your grocery database.
            </p>
          </div>
        </div>
      </div>

      {/* Original question */}
      {prompt && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1">
            Your question
          </p>

          <p className="text-gray-800 font-medium">{prompt}</p>

          {productSearch && (
            <p className="text-sm text-gray-500 mt-2">
              Product search: {productSearch}
            </p>
          )}
        </div>
      )}

      {/* AI answer */}
      {answer && (
        <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5 mb-8">
          <h2 className="font-bold text-indigo-900 mb-2">
            Assistant's Answer
          </h2>

          <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
            {answer}
          </p>
        </div>
      )}

      {/* Product results */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center
                        justify-between gap-2 mb-4">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <PackageSearch className="w-5 h-5 text-indigo-600" />
            Matching Products
          </h2>

          <span className="text-sm text-gray-500">
            {allProducts.length} product
            {allProducts.length === 1 ? '' : 's'} found
          </span>
        </div>

        {allProducts.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
            <p className="text-gray-500">
              The database did not return any matching products.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3
                          xl:grid-cols-4 gap-6">
            {allProducts.map((product, index) => {
              const productId = getProductId(product);
              const name = getProductName(product);
              const imageUrl = getProductImage(product);
              const offers = getProductOffers(product);

              const validOffers = offers
                .map((offer) => ({
                  offer,
                  price: getOfferPrice(offer),
                }))
                .filter((item) => item.price !== null);

              const cheapest = validOffers.length
                ? validOffers.reduce((min, item) =>
                    item.price < min.price ? item : min
                  )
                : null;

              return (
                <article
                  key={productId || index}
                  className="bg-white rounded-xl border border-gray-200
                             shadow-sm hover:shadow-md transition-shadow
                             overflow-hidden flex flex-col"
                >
                  <div className="bg-gray-50 h-48 flex items-center justify-center p-4">
                    <img
                      src={imageUrl}
                      alt={name}
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => {
                        e.currentTarget.src =
                          'https://via.placeholder.com/300x200?text=No+Image';
                      }}
                    />
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex-1">
                      {getValue(product, 'brand') && (
                        <p className="text-xs font-semibold text-indigo-600
                                      uppercase mb-1">
                          {getValue(product, 'brand')}
                        </p>
                      )}

                      <h3 className="font-semibold text-gray-900 text-sm
                                     line-clamp-3">
                        {name}
                      </h3>

                      {getValue(product, 'unitQuantity', 'unit_quantity') &&
                        getValue(product, 'unitType', 'unit_type') && (
                          <p className="text-xs text-gray-500 mt-2">
                            Size: {getValue(
                              product,
                              'unitQuantity',
                              'unit_quantity'
                            )}
                            {getValue(product, 'unitType', 'unit_type')}
                          </p>
                        )}
                    </div>

                    <div className="border-t border-gray-100 mt-4 pt-4">
                      <p className="text-xs text-gray-400 uppercase font-bold">
                        Cheapest recorded price
                      </p>

                      <p className="text-xl font-extrabold text-gray-900 mt-1">
                        {cheapest
                          ? formatPrice(cheapest.price)
                          : 'Price unavailable'}
                      </p>

                      {cheapest && (
                        <p className="text-xs text-indigo-700 mt-1">
                          At {getStoreName(cheapest.offer)}
                        </p>
                      )}

                      <p className="text-xs text-gray-500 mt-2">
                        {offers.length} retailer offer
                        {offers.length === 1 ? '' : 's'}
                      </p>

                      {productId ? (
                        <Link
                          to={`/products/${productId}`}
                          className="mt-4 w-full inline-flex items-center
                                     justify-center px-3 py-2 rounded-lg
                                     bg-indigo-600 text-white text-sm
                                     font-semibold hover:bg-indigo-700"
                        >
                          View Product
                        </Link>
                      ) : (
                        <p className="text-xs text-gray-400 mt-3">
                          Product detail link unavailable
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Retailer price comparison results */}
      {allComparisons.length > 0 && (
        <section className="bg-white rounded-2xl border border-gray-200
                            shadow-sm p-5 md:p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Store className="w-5 h-5 text-indigo-600" />
            Retailer Price Comparisons
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Retailer</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Link</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {allComparisons.map((comparison, index) => {
                  const name = getValue(
                    comparison,
                    'productName',
                    'product_name',
                    'name'
                  ) || 'Product';

                  const store = getStoreName(comparison);
                  const price = getOfferPrice(comparison);
                  const url = getOfferUrl(comparison);

                  return (
                    <tr key={comparison.id || index}>
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {name}
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {store}
                      </td>

                      <td className="px-4 py-3 font-bold text-gray-900">
                        {formatPrice(price)}
                      </td>

                      <td className="px-4 py-3">
                        {url ? (
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1
                                       text-indigo-600 hover:underline"
                          >
                            Visit store
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-gray-400">
                            No link
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {dataSource && (
        <p className="text-xs text-gray-400 text-center">
          Data source: {dataSource}
        </p>
      )}
    </div>
  );
}
