import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, MapPin, CreditCard, ArrowLeft } from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/useAuth';
import { useCart } from '../context/useCart';
import Navbar from '../components/Navbar';
import ProductImage from '../components/ProductImage';
import Footer from '../components/Footer';

function Checkout() {
  const { user } = useAuth();
  const { cart, subtotal, shippingFee, totalAmount, clearCart, showToast } =
    useCart();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState({
    fullName: user?.name || '',
    phone: '',
    addressLine: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  const handleFieldChange = (field, value) => {
    setShippingAddress((prev) => ({ ...prev, [field]: value }));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const { data } = await apiClient.post('/orders', {
        shippingAddress,
        paymentMethod,
        items: cart.map((item) => ({
          productId: item._id,
          quantity: item.quantity,
        })),
      });

      await clearCart();
      setPlacedOrder(data.order);
      showToast('Order placed successfully!');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to place order. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="page-shell">
        <Navbar />
        <main className="checkout-page">
          <div className="order-confirmation-card">
            <CheckCircle2 size={56} className="success-icon" />
            <h1>Order Confirmed!</h1>
            <p className="confirm-subtitle">
              Thank you for shopping with ShopSphere. Your order{' '}
              <strong>#{placedOrder._id.slice(-8).toUpperCase()}</strong> has
              been received.
            </p>

            <div className="confirm-summary">
              <div>
                <span>Status</span>
                <span className="status-badge status-pending">
                  {placedOrder.status}
                </span>
              </div>
              <div>
                <span>Total Paid</span>
                <strong>
                  ₹{placedOrder.totalAmount.toLocaleString('en-IN')}
                </strong>
              </div>
              <div>
                <span>Payment Method</span>
                <span>{placedOrder.paymentMethod}</span>
              </div>
            </div>

            <div className="confirm-actions">
              <button
                type="button"
                className="primary-btn"
                onClick={() => navigate('/orders')}
              >
                Track My Orders
              </button>
              <Link to="/" className="secondary-btn">
                Continue Shopping
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main className="checkout-page">
        <div className="page-header-row">
          <div>
            <Link to="/" className="back-link">
              <ArrowLeft size={16} /> Back to Store
            </Link>
            <h1>Checkout</h1>
          </div>
        </div>

        {cart.length === 0 ? (
          <div className="empty-state-box">
            <h2>Your cart is empty</h2>
            <p>Add some products to your cart before checking out.</p>
            <Link to="/" className="primary-btn">
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="checkout-grid">
            <form className="checkout-form-card" onSubmit={handlePlaceOrder}>
              <div className="card-section-title">
                <MapPin size={20} />
                <h2>Shipping Details</h2>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="fullName">Full Name</label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={shippingAddress.fullName}
                    onChange={(e) =>
                      handleFieldChange('fullName', e.target.value)
                    }
                    placeholder="Recipient full name"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="phone">Phone Number</label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    value={shippingAddress.phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    placeholder="10-digit mobile number"
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="addressLine">Street Address</label>
                <input
                  id="addressLine"
                  type="text"
                  required
                  value={shippingAddress.addressLine}
                  onChange={(e) =>
                    handleFieldChange('addressLine', e.target.value)
                  }
                  placeholder="House/Flat No., Building, Street"
                />
              </div>

              <div className="form-grid-3">
                <div className="form-field">
                  <label htmlFor="city">City</label>
                  <input
                    id="city"
                    type="text"
                    required
                    value={shippingAddress.city}
                    onChange={(e) => handleFieldChange('city', e.target.value)}
                    placeholder="City"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="state">State</label>
                  <input
                    id="state"
                    type="text"
                    required
                    value={shippingAddress.state}
                    onChange={(e) => handleFieldChange('state', e.target.value)}
                    placeholder="State"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="postalCode">PIN Code</label>
                  <input
                    id="postalCode"
                    type="text"
                    required
                    value={shippingAddress.postalCode}
                    onChange={(e) =>
                      handleFieldChange('postalCode', e.target.value)
                    }
                    placeholder="e.g. 560001"
                  />
                </div>
              </div>

              <div className="card-section-title payment-section-title">
                <CreditCard size={20} />
                <h2>Payment Method</h2>
              </div>

              <div className="payment-options">
                {['Cash on Delivery', 'UPI', 'Card'].map((method) => (
                  <label
                    key={method}
                    className={`payment-option ${
                      paymentMethod === method ? 'selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method}
                      checked={paymentMethod === method}
                      onChange={() => setPaymentMethod(method)}
                    />
                    <span>{method}</span>
                  </label>
                ))}
              </div>

              {error && <div className="form-error">{error}</div>}

              <button
                type="submit"
                className="primary-btn full-width"
                disabled={submitting}
              >
                {submitting
                  ? 'Placing Order...'
                  : `Place Order — ₹${totalAmount.toLocaleString('en-IN')}`}
              </button>
            </form>

            <aside className="order-summary-card">
              <h2>Order Summary</h2>
              <div className="summary-items-list">
                {cart.map((item) => (
                  <div className="summary-item-row" key={item._id}>
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      className="summary-thumb"
                    />
                    <div className="summary-item-info">
                      <h4>{item.name}</h4>
                      <span>
                        Qty: {item.quantity} × ₹
                        {item.price.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <strong>
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="summary-totals">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span>{shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}</span>
                </div>
                <div className="summary-row total-row">
                  <span>Total</span>
                  <span>₹{totalAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default Checkout;
