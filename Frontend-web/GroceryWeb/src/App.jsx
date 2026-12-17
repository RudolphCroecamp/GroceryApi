import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import ProductComparisonPage from './pages/ProductComparisonPage';
import ProductDetailPage from './pages/ProductDetailPage';
import BasketOptimizerView from './components/BasketOptimizerView';
import AIResultsPage from './pages/AIResultsPage.jsx';

export default function App() {
  // Global Auth State
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  // Modals state
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Read stored auth session on initial load
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleAuthSuccess = (data) => {
    setToken(data.token);
    setUser({ email: data.email, fullName: data.fullName, userId: data.userId });
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setIsCartOpen(false);
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* Global Header persistent across all routes */}
        <Header
          user={user}
          token={token}
          onLogout={handleLogout}
          isAuthOpen={isAuthOpen}
          setIsAuthOpen={setIsAuthOpen}
          isCartOpen={isCartOpen}
          setIsCartOpen={setIsCartOpen}
          onAuthSuccess={handleAuthSuccess}
        />

        {/* Dynamic Route Content */}
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<ProductComparisonPage />} />
            <Route path="/optimizer" element={<BasketOptimizerView token={token} />} />
            <Route path="/products/:source/:sourceItemId" element={<ProductDetailPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
            <Route path="/ai-results" element={<AIResultsPage />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}