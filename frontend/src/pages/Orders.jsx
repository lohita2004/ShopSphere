import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck, CheckCircle, Clock, XCircle } from 'lucide-react';
import apiClient from '../api/client';
import Navbar from '../components/Navbar';
import ProductImage from '../components/ProductImage';
import Footer from '../components/Footer';

const ORDER_STEPS = ['Pending', 'Processing', 'Shipped', 'Delivered'];

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMyOrders = async () => {
      try {
        const { data } = await apiClient.get('/orders/my-orders');
        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Unable to load your order history.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMyOrders();
  }, []);

  const renderStatusIcon = (status) => {
    switch (status) {
      case 'Delivered':
        return <CheckCircle size={15} />;
      case 'Shipped':
        return <Truck size={15} />;
      case 'Cancelled':
        return <XCircle size={15} />;
      default:
        return <Clock size={15} />;
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <main className="orders-page">
        <div className="page-header-row">
          <div>
            <p className="tagline">PURCHASE HISTORY</p>
            <h1>My Orders &amp; Tracking</h1>
          </div>
          <Link to="/" className="secondary-btn">
            Continue Shopping
          </Link>
        </div>

        {loading ? (
          <div className="loading-box">Loading your orders...</div>
        ) : error ? (
          <div className="inline-error">{error}</div>
        ) : orders.length === 0 ? (
          <div className="empty-state-box">
            <Package size={48} className="empty-icon" />
            <h2>No orders placed yet</h2>
            <p>Once you complete a purchase, you can track its delivery here.</p>
            <Link to="/" className="primary-btn">
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => {
              const stepIndex = ORDER_STEPS.indexOf(order.status);
              const isCancelled = order.status === 'Cancelled';

              return (
                <article className="order-card" key={order._id}>
                  <div className="order-card-header">
                    <div>
                      <span className="order-id">
                        Order #{order._id.slice(-8).toUpperCase()}
                      </span>
                      <p className="order-date">
                        Placed on{' '}
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <div className="order-header-right">
                      <span
                        className={`status-badge status-${order.status.toLowerCase()}`}
                      >
                        {renderStatusIcon(order.status)}
                        {order.status}
                      </span>
                      <strong className="order-total-amount">
                        ₹{order.totalAmount.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>

                  {/* Visual Tracking Progress */}
                  {!isCancelled ? (
                    <div className="order-tracker">
                      {ORDER_STEPS.map((step, idx) => {
                        const completed = idx <= stepIndex;
                        return (
                          <div
                            key={step}
                            className={`tracker-step ${
                              completed ? 'completed' : ''
                            }`}
                          >
                            <div className="tracker-dot" />
                            <span>{step}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="cancelled-banner">
                      This order was cancelled.
                    </div>
                  )}

                  <div className="order-items-grid">
                    {order.items.map((item, idx) => (
                      <div className="order-item-chip" key={`${order._id}-${idx}`}>
                        <ProductImage
                          src={item.image}
                          alt={item.name}
                          className="order-item-thumb"
                        />
                        <div>
                          <h4>{item.name}</h4>
                          <p>
                            Qty: {item.quantity} × ₹
                            {item.price.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="order-card-footer">
                    <div>
                      <strong>Ship to:</strong>{' '}
                      {order.shippingAddress?.fullName},{' '}
                      {order.shippingAddress?.addressLine},{' '}
                      {order.shippingAddress?.city},{' '}
                      {order.shippingAddress?.state} -{' '}
                      {order.shippingAddress?.postalCode}
                    </div>
                    <div>
                      <strong>Payment:</strong> {order.paymentMethod}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default Orders;
