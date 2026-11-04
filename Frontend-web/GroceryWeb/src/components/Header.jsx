import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  ShoppingBag, 
  Sparkles, 
  ShoppingCart, 
  LogIn, 
  LogOut, 
  User as UserIcon 
} from 'lucide-react';
import AuthModal from './AuthModal';
import SmartCartModal from './SmartCartModal';

export default function Header({ 
  user, 
  token, 
  onLogout, 
  isAuthOpen, 
  setIsAuthOpen, 
  isCartOpen, 
  setIsCartOpen, 
  onAuthSuccess 
}) {
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        
        {/* Brand Logo */}
        <NavLink 
          to="/" 
          className="flex items-center gap-2.5 font-black text-xl text-indigo-400 select-none flex-shrink-0"
        >
          <div className="w-9 h-9 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <span className="hidden sm:inline text-white">Grocery<span className="text-indigo-400">Saver</span></span>
        </NavLink>

        {/* Router NavLink Tabs */}
        <nav className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs font-semibold">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`
            }
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Product Catalog</span>
          </NavLink>

          <NavLink
            to="/optimizer"
            className={({ isActive }) =>
              `flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`
            }
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Basket Optimizer</span>
          </NavLink>
        </nav>

        {/* User Account & Cart Controls */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              {/* Header Cart Button */}
              <button
                onClick={() => setIsCartOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-indigo-300 rounded-xl font-medium text-xs transition"
                title="View Smart Cart"
              >
                <ShoppingCart className="w-4 h-4 text-indigo-400" />
                <span className="hidden md:inline">Cart</span>
              </button>

              {/* User Profile & Logout */}
              <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
                <span className="text-xs font-medium text-slate-300 hidden lg:flex items-center gap-1.5">
                  <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                  {user.fullName || user.email}
                </span>
                <button
                  onClick={onLogout}
                  title="Log Out"
                  className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <button
              onClick={() => setIsAuthOpen(true)}
              className="flex items-center gap-2 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-xs transition shadow-md shadow-indigo-600/20"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>

      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={onAuthSuccess}
      />

      {/* Smart Cart Modal (Controlled Component) */}
      <SmartCartModal
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        token={token}
      />
    </header>
  );
}