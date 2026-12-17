
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Send, Loader2, AlertCircle } from 'lucide-react';
import API_BASE_URL from '../config';
// const API_BASE_URL = 'https://groceryapi-wclu.onrender.com';

export default function GroceryAssistant({ productSearch = '' }) {
  const navigate = useNavigate();

  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    const question = prompt.trim();

    if (!question || loading) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/ai/grocery-assistant`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            prompt: question,
            productSearch: productSearch.trim() || null,
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
          `Grocery assistant request failed (${response.status})`
        );
      }

      // Navigate only after the AI request has completed successfully.
      navigate('/ai-results', {
        state: {
          answer: data.answer,
          products: data.databaseProducts || [],
          priceComparisons: data.priceComparisons || [],
          prompt: question,
          productSearch: data.productSearch || productSearch,
          dataSource: data.dataSource,
        },
      });
    } catch (err) {
      setError(
        err.message ||
        'Unable to connect to the grocery assistant.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 md:p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="bg-indigo-100 text-indigo-600 rounded-xl p-3">
          <Bot className="w-6 h-6" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Grocery AI Assistant
          </h2>
          <p className="text-sm text-gray-500">
            Ask questions about grocery prices and products.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            productSearch
              ? `Ask about ${productSearch}...`
              : 'Ask about grocery prices or products...'
          }
          disabled={loading}
          className="flex-1 px-4 py-3 border border-gray-300 rounded-xl
                     focus:ring-2 focus:ring-indigo-500 outline-none
                     disabled:bg-gray-100"
        />

        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="px-5 py-3 bg-indigo-600 text-white rounded-xl
                     font-semibold flex items-center justify-center gap-2
                     hover:bg-indigo-700 transition
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Searching...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Ask AI
            </>
          )}
        </button>
      </form>

      {loading && (
        <p className="text-sm text-gray-500 mt-3">
          Searching your grocery database and generating an answer.
          This may take a moment.
        </p>
      )}

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200
                        text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
