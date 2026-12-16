import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Eye,
  X,
  Plus,
  Minus,
} from 'lucide-react';
import apiClient from './api/client';
import { useCart } from './context/useCart';
import Navbar from './components/Navbar';
import ProductImage from './components/ProductImage';
import Footer from './components/Footer';

const PRICE_PRESETS = [
  { label: 'All Prices', min: '', max: '' },
  { label: 'Under ₹1,000', min: '', max: '999' },
  { label: '₹1,000 – ₹2,500', min: '1000', max: '2500' },
  { label: 'Above ₹2,500', min: '2501', max: '' },
];

const CATEGORY_CARDS = [
  { icon: '📱', name: 'Electronics', subtitle: 'Audio, gadgets & tech' },
  { icon: '👕', name: 'Fashion', subtitle: 'Apparel & footwear' },
  { icon: '⌚', name: 'Accessories', subtitle: 'Watches & everyday gear' },
  { icon: '🏠', name: 'Lifestyle', subtitle: 'Home & travel essentials' },
];

function HomePage() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalQty, setModalQty] = useState(1);

  const { addToCart } = useCart();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data } = await apiClient.get('/products');
        setProducts(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Product loading failed:', error);
        setErrorMsg('Unable to load products. Please verify the backend server is running.');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const categories = useMemo(() => {
    const base = ['Electronics', 'Fashion', 'Accessories', 'Lifestyle'];
    const dynamic = products.map((p) => p.category).filter(Boolean);
    return ['All', ...Array.from(new Set([...base, ...dynamic]))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const searchLower = search.trim().toLowerCase();
    const min = minPrice !== '' ? Number(minPrice) : null;
    const max = maxPrice !== '' ? Number(maxPrice) : null;

    const result = products.filter((product) => {
      const searchMatch =
        !searchLower ||
        product.name.toLowerCase().includes(searchLower) ||
        (product.description && product.description.toLowerCase().includes(searchLower));

      const categoryMatch = category === 'All' || product.category === category;
      const minMatch = min === null || Number.isNaN(min) || product.price >= min;
      const maxMatch = max === null || Number.isNaN(max) || product.price <= max;

      return searchMatch && categoryMatch && minMatch && maxMatch;
    });

    if (sortBy === 'price_asc') {
      return [...result].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price_desc') {
      return [...result].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'name_asc') {
      return [...result].sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [products, search, category, minPrice, maxPrice, sortBy]);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('default');
  };

  const openProductModal = (product) => {
    setSelectedProduct(product);
    setModalQty(1);
  };

  const hasActiveFilters =
    search !== '' || category !== 'All' || minPrice !== '' || maxPrice !== '' || sortBy !== 'default';

  return (
    <div className="app">
      <Navbar searchValue={search} onSearchChange={setSearch} />

      <main className="main-content">
        {/* HERO */}
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="tagline">
              <Sparkles size={14} /> NEW COLLECTION 2026
            </p>

            <h1>
              Discover Products
              <br />
              You&apos;ll Love.
            </h1>

            <p className="hero-description">
              Explore curated electronics, fashion, accessories, and lifestyle
              essentials at transparent prices with live order tracking.
            </p>

            <div className="hero-cta-group">
              <a href="#products" className="shop-btn">
                Shop Now →
              </a>
              <a href="#categories" className="secondary-btn">
                Browse Categories
              </a>
            </div>
          </div>

          <div className="hero-art">
            <ShoppingBag size={76} strokeWidth={1.6} />
            <div>YOUR STYLE. YOUR SPHERE.</div>
          </div>
        </section>

        {/* CATEGORIES */}
        <section className="categories" id="categories">
          <div className="section-heading">
            <div>
              <p className="tagline">EXPLORE COLLECTIONS</p>
              <h2>Shop by Category</h2>
            </div>
          </div>

          <div className="category-grid">
            {CATEGORY_CARDS.map((item) => (
              <button
                type="button"
                className={`category-card ${category === item.name ? 'active-category' : ''}`}
                key={item.name}
                onClick={() => {
                  setCategory(item.name);
                  document.getElementById('products')?.scrollIntoView({
                    behavior: 'smooth',
                  });
                }}
              >
                <span className="category-emoji">{item.icon}</span>
                <h3>{item.name}</h3>
                <p>{item.subtitle}</p>
              </button>
            ))}
          </div>
        </section>

        {/* PRODUCTS */}
        <section className="products" id="products">
          <div className="section-heading">
            <div>
              <p className="tagline">HANDPICKED FOR YOU</p>
              <h2>Featured Products</h2>
            </div>
            <p className="results-count">
              Showing {filteredProducts.length} of {products.length} products
            </p>
          </div>

          {/* FILTER & PRICE BAR */}
          <div className="filter-panel">
            <div className="filter-buttons">
              {categories.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={category === item ? 'active' : ''}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="price-filter-bar">
              <div className="filter-group">
                <span className="filter-label">
                  <SlidersHorizontal size={15} /> Price:
                </span>

                <div className="price-presets">
                  {PRICE_PRESETS.map((preset) => {
                    const isSelected =
                      minPrice === preset.min && maxPrice === preset.max;
                    return (
                      <button
                        type="button"
                        key={preset.label}
                        className={`preset-chip ${isSelected ? 'active' : ''}`}
                        onClick={() => {
                          setMinPrice(preset.min);
                          setMaxPrice(preset.max);
                        }}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="filter-inputs-row">
                <div className="price-inputs">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min ₹"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                  />
                  <span>–</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Max ₹"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                  />
                </div>

                <select
                  className="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort products"
                >
                  <option value="default">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Name: A to Z</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="reset-filter-btn"
                    onClick={resetFilters}
                  >
                    <RotateCcw size={14} /> Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {errorMsg && <div className="inline-error">{errorMsg}</div>}

          <div className="product-grid">
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div className="product-card skeleton-card" key={idx}>
                  <div className="skeleton-img" />
                  <div className="skeleton-body">
                    <div className="skeleton-line short" />
                    <div className="skeleton-line" />
                    <div className="skeleton-line short" />
                  </div>
                </div>
              ))
            ) : filteredProducts.length > 0 ? (
              filteredProducts.map((product) => (
                <article className="product-card" key={product._id}>
                  <div
                    className="product-image"
                    onClick={() => openProductModal(product)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') openProductModal(product);
                    }}
                  >
                    <ProductImage src={product.image} alt={product.name} />
                    <span className="category-badge">{product.category}</span>
                    {product.stock <= 0 ? (
                      <small className="stock-tag out">Out of Stock</small>
                    ) : product.stock <= 5 ? (
                      <small className="stock-tag low">Only {product.stock} left</small>
                    ) : null}
                    <button
                      type="button"
                      className="quick-view-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        openProductModal(product);
                      }}
                    >
                      <Eye size={14} /> View
                    </button>
                  </div>

                  <div className="product-info">
                    <h3 onClick={() => openProductModal(product)}>
                      {product.name}
                    </h3>
                    <p className="product-desc">{product.description}</p>

                    <div className="product-meta-row">
                      <div className="price">
                        ₹{product.price.toLocaleString('en-IN')}
                      </div>
                      <span
                        className={`stock-text ${
                          product.stock > 0 ? 'in-stock' : 'out-of-stock'
                        }`}
                      >
                        {product.stock > 0 ? `${product.stock} in stock` : 'Unavailable'}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="add-btn"
                      disabled={product.stock <= 0}
                      onClick={() => addToCart(product)}
                    >
                      {product.stock > 0 ? '+ Add to Cart' : 'Out of Stock'}
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="empty-products">
                <h3>No matching products found</h3>
                <p>Try adjusting your search keywords, category, or price range.</p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={resetFilters}
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* PRODUCT DETAILS MODAL */}
      {selectedProduct && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="product-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setSelectedProduct(null)}
              aria-label="Close product details"
            >
              <X size={20} />
            </button>

            <div className="product-modal-grid">
              <div className="product-modal-image">
                <ProductImage
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                />
              </div>

              <div className="product-modal-details">
                <span className="modal-category">{selectedProduct.category}</span>
                <h2>{selectedProduct.name}</h2>
                <div className="modal-price">
                  ₹{selectedProduct.price.toLocaleString('en-IN')}
                </div>
                <p className="modal-description">
                  {selectedProduct.description}
                </p>

                <p className="modal-stock">
                  Availability:{' '}
                  <strong>
                    {selectedProduct.stock > 0
                      ? `${selectedProduct.stock} units in stock`
                      : 'Out of Stock'}
                  </strong>
                </p>

                {selectedProduct.stock > 0 && (
                  <div className="modal-actions">
                    <div className="quantity-controls">
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      >
                        <Minus size={14} />
                      </button>
                      <span>{modalQty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setModalQty((q) =>
                            Math.min(selectedProduct.stock, q + 1)
                          )
                        }
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => {
                        addToCart(selectedProduct, modalQty);
                        setSelectedProduct(null);
                      }}
                    >
                      Add to Cart — ₹
                      {(selectedProduct.price * modalQty).toLocaleString('en-IN')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default HomePage;
