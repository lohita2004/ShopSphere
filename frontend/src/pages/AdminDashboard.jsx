import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  ShoppingBag,
  IndianRupee,
  AlertTriangle,
  X,
} from 'lucide-react';
import apiClient from '../api/client';
import { useCart } from '../context/useCart';
import Navbar from '../components/Navbar';
import ProductImage from '../components/ProductImage';
import Footer from '../components/Footer';

const EMPTY_PRODUCT = {
  name: '',
  description: '',
  price: '',
  category: 'Electronics',
  image: '',
  stock: '',
};

const ORDER_STATUSES = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [savingProduct, setSavingProduct] = useState(false);
  const [stockEdits, setStockEdits] = useState({});

  const { showToast } = useCart();

  useEffect(() => {
    let active = true;
    const fetchAdminData = async () => {
      try {
        const [productsRes, ordersRes] = await Promise.all([
          apiClient.get('/products'),
          apiClient.get('/orders'),
        ]);
        if (!active) return;

        const loadedProducts = Array.isArray(productsRes.data)
          ? productsRes.data
          : [];
        setProducts(loadedProducts);
        setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);

        const initialStocks = {};
        loadedProducts.forEach((p) => {
          initialStocks[p._id] = p.stock;
        });
        setStockEdits(initialStocks);
      } catch (error) {
        if (active) {
          showToast(
            error.response?.data?.message || 'Failed to load admin data.',
            'error'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAdminData();
    return () => {
      active = false;
    };
  }, [showToast]);

  const stats = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const lowStockCount = products.filter((p) => p.stock <= 5).length;
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    return {
      totalRevenue,
      totalOrders: orders.length,
      totalProducts: products.length,
      lowStockCount,
      pendingOrders,
    };
  }, [products, orders]);

  const openCreateModal = () => {
    setEditingId(null);
    setProductForm(EMPTY_PRODUCT);
    setShowProductForm(true);
  };

  const openEditModal = (product) => {
    setEditingId(product._id);
    setProductForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      image: product.image || '',
      stock: String(product.stock),
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);

    const payload = {
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      price: Number(productForm.price),
      category: productForm.category.trim(),
      image: productForm.image.trim(),
      stock: Number(productForm.stock),
    };

    try {
      if (editingId) {
        const { data } = await apiClient.put(`/products/${editingId}`, payload);
        setProducts((prev) =>
          prev.map((p) => (p._id === editingId ? data.product : p))
        );
        setStockEdits((prev) => ({
          ...prev,
          [editingId]: data.product.stock,
        }));
        showToast('Product updated successfully!');
      } else {
        const { data } = await apiClient.post('/products', payload);
        setProducts((prev) => [data.product, ...prev]);
        setStockEdits((prev) => ({
          ...prev,
          [data.product._id]: data.product.stock,
        }));
        showToast('Product added successfully!');
      }
      setShowProductForm(false);
    } catch (error) {
      showToast(
        error.response?.data?.message || 'Could not save product.',
        'error'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickStockSave = async (productId) => {
    const newStock = Number(stockEdits[productId]);
    if (Number.isNaN(newStock) || newStock < 0) {
      showToast('Stock must be 0 or higher.', 'error');
      return;
    }

    try {
      const { data } = await apiClient.put(`/products/${productId}`, {
        stock: newStock,
      });
      setProducts((prev) =>
        prev.map((p) => (p._id === productId ? data.product : p))
      );
      showToast('Inventory updated!');
    } catch (error) {
      showToast(
        error.response?.data?.message || 'Failed to update stock.',
        'error'
      );
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}" from the catalog?`)) {
      return;
    }

    try {
      await apiClient.delete(`/products/${product._id}`);
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
      showToast('Product deleted.');
    } catch (error) {
      showToast(
        error.response?.data?.message || 'Failed to delete product.',
        'error'
      );
    }
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      const { data } = await apiClient.put(`/orders/${orderId}/status`, {
        status: newStatus,
      });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? data.order : o))
      );
      showToast(`Order marked as ${newStatus}`);
      // Refresh products in case cancellation restored stock
      if (newStatus === 'Cancelled') {
        const productsRes = await apiClient.get('/products');
        setProducts(productsRes.data);
      }
    } catch (error) {
      showToast(
        error.response?.data?.message || 'Could not update order status.',
        'error'
      );
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <main className="admin-page">
        <div className="page-header-row">
          <div>
            <p className="tagline">STORE MANAGEMENT</p>
            <h1>Admin Dashboard</h1>
          </div>
          <button
            type="button"
            className="primary-btn"
            onClick={openCreateModal}
          >
            <Plus size={18} /> Add Product
          </button>
        </div>

        {/* KPI CARDS */}
        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon revenue">
              <IndianRupee size={22} />
            </div>
            <div>
              <span>Total Revenue</span>
              <h3>₹{stats.totalRevenue.toLocaleString('en-IN')}</h3>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon orders">
              <Package size={22} />
            </div>
            <div>
              <span>Total Orders</span>
              <h3>
                {stats.totalOrders}{' '}
                <small>({stats.pendingOrders} pending)</small>
              </h3>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon products">
              <ShoppingBag size={22} />
            </div>
            <div>
              <span>Products</span>
              <h3>{stats.totalProducts}</h3>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon warning">
              <AlertTriangle size={22} />
            </div>
            <div>
              <span>Low / Out of Stock</span>
              <h3>{stats.lowStockCount}</h3>
            </div>
          </div>
        </section>

        {/* TABS */}
        <div className="admin-tabs">
          <button
            type="button"
            className={activeTab === 'products' ? 'active' : ''}
            onClick={() => setActiveTab('products')}
          >
            Products &amp; Inventory ({products.length})
          </button>
          <button
            type="button"
            className={activeTab === 'orders' ? 'active' : ''}
            onClick={() => setActiveTab('orders')}
          >
            Customer Orders ({orders.length})
          </button>
        </div>

        {loading ? (
          <div className="loading-box">Loading dashboard data...</div>
        ) : activeTab === 'products' ? (
          <div className="table-card">
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Inventory Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product._id}>
                      <td>
                        <div className="table-product-cell">
                          <ProductImage
                            src={product.image}
                            alt={product.name}
                            className="table-thumb"
                          />
                          <div>
                            <strong>{product.name}</strong>
                            <p className="table-subtext">
                              {product.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="category-pill">
                          {product.category}
                        </span>
                      </td>
                      <td>
                        <strong>
                          ₹{product.price.toLocaleString('en-IN')}
                        </strong>
                      </td>
                      <td>
                        <div className="inline-stock-control">
                          <input
                            type="number"
                            min="0"
                            value={stockEdits[product._id] ?? product.stock}
                            onChange={(e) =>
                              setStockEdits((prev) => ({
                                ...prev,
                                [product._id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="stock-save-btn"
                            onClick={() => handleQuickStockSave(product._id)}
                          >
                            Save
                          </button>
                        </div>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-action-btn edit"
                            onClick={() => openEditModal(product)}
                            title="Edit product"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-action-btn delete"
                            onClick={() => handleDeleteProduct(product)}
                            title="Delete product"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr>
                      <td colSpan="5" className="empty-table-cell">
                        No products yet. Click &ldquo;Add Product&rdquo; to
                        create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="table-card">
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID &amp; Date</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td>
                        <strong>#{order._id.slice(-8).toUpperCase()}</strong>
                        <p className="table-subtext">
                          {new Date(order.createdAt).toLocaleDateString('en-IN')}
                        </p>
                      </td>
                      <td>
                        <strong>
                          {order.user?.name || order.shippingAddress?.fullName}
                        </strong>
                        <p className="table-subtext">{order.user?.email}</p>
                        <p className="table-subtext">
                          {order.shippingAddress?.city},{' '}
                          {order.shippingAddress?.state}
                        </p>
                      </td>
                      <td>
                        <div className="order-items-summary">
                          {order.items.map((item, idx) => (
                            <div key={idx}>
                              {item.name} × {item.quantity}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td>
                        <strong>
                          ₹{order.totalAmount.toLocaleString('en-IN')}
                        </strong>
                        <p className="table-subtext">{order.paymentMethod}</p>
                      </td>
                      <td>
                        <select
                          className={`status-select status-${order.status.toLowerCase()}`}
                          value={order.status}
                          onChange={(e) =>
                            handleOrderStatusChange(order._id, e.target.value)
                          }
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan="5" className="empty-table-cell">
                        No customer orders placed yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {showProductForm && (
        <div
          className="modal-backdrop"
          onClick={() => setShowProductForm(false)}
        >
          <div
            className="admin-form-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header-row">
              <h2>{editingId ? 'Edit Product' : 'Add New Product'}</h2>
              <button
                type="button"
                className="modal-close-btn inline"
                onClick={() => setShowProductForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className="form-field">
                <label htmlFor="prod-name">Product Name</label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  placeholder="e.g. Wireless Headphones"
                />
              </div>

              <div className="form-field">
                <label htmlFor="prod-desc">Description</label>
                <textarea
                  id="prod-desc"
                  rows="3"
                  required
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Describe features and specifications..."
                />
              </div>

              <div className="form-grid-3">
                <div className="form-field">
                  <label htmlFor="prod-price">Price (₹)</label>
                  <input
                    id="prod-price"
                    type="number"
                    min="0"
                    required
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        price: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="prod-stock">Stock</label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    required
                    value={productForm.stock}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        stock: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="prod-category">Category</label>
                  <select
                    id="prod-category"
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Fashion">Fashion</option>
                    <option value="Accessories">Accessories</option>
                    <option value="Lifestyle">Lifestyle</option>
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="prod-image">Image URL</label>
                <input
                  id="prod-image"
                  type="url"
                  value={productForm.image}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      image: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/product.jpg"
                />
              </div>

              <div className="modal-form-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowProductForm(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={savingProduct}
                >
                  {savingProduct
                    ? 'Saving...'
                    : editingId
                    ? 'Update Product'
                    : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default AdminDashboard;
