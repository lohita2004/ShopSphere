import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  ShoppingCart,
  Search,
  LogOut,
  Package,
  ShieldCheck,
  Menu,
  X,
  User,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useCart } from '../context/useCart';

function Navbar({ searchValue = '', onSearchChange }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cartCount, setCartOpen, showToast } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchValue);
  const location = useLocation();
  const navigate = useNavigate();

  const isHomePage = location.pathname === '/';

  const handleSearchInput = (value) => {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setLocalSearch(value);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!isHomePage) {
      navigate(`/?search=${encodeURIComponent(localSearch.trim())}`);
      setMobileMenuOpen(false);
    } else {
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    showToast('Logged out successfully!');
    if (location.pathname.startsWith('/admin') || location.pathname === '/checkout') {
      navigate('/');
    }
  };

  return (
    <>
      <div className="topbar">
        Free shipping on orders above ₹999 • Fast delivery across India
      </div>

      <header className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="logo">
            <ShoppingBag size={24} className="logo-icon" />
            <span>
              Shop<span>Sphere.</span>
            </span>
          </Link>

          <form className="nav-search" onSubmit={handleSearchSubmit}>
            <Search size={17} className="search-icon" />
            <input
              type="text"
              placeholder="Search products by name..."
              value={onSearchChange ? searchValue : localSearch}
              onChange={(e) => handleSearchInput(e.target.value)}
            />
          </form>

          <nav className={`nav-links ${mobileMenuOpen ? 'open' : ''}`}>
            <Link to="/" onClick={() => setMobileMenuOpen(false)}>
              Store
            </Link>

            {isAuthenticated && (
              <Link to="/orders" onClick={() => setMobileMenuOpen(false)}>
                <Package size={16} />
                My Orders
              </Link>
            )}

            {isAdmin && (
              <Link
                to="/admin"
                className="admin-nav-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                <ShieldCheck size={16} />
                Admin
              </Link>
            )}

            {isAuthenticated ? (
              <div className="user-pill">
                <User size={15} />
                <span>{user?.name?.split(' ')[0]}</span>
                <button
                  type="button"
                  className="icon-logout-btn"
                  onClick={handleLogout}
                  title="Logout"
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="auth-links">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  Login
                </Link>
                <Link
                  to="/register"
                  className="register-pill"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Register
                </Link>
              </div>
            )}
          </nav>

          <div className="navbar-right-controls">
            <button
              type="button"
              className="cart-trigger"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingCart size={18} />
              <span>Cart</span>
              <span className="cart-badge">{cartCount}</span>
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}

export default Navbar;
