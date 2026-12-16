import { useNavigate } from 'react-router-dom';
import { X, Trash2, ShoppingCart, ArrowRight, Plus, Minus } from 'lucide-react';
import { useCart } from '../context/useCart';
import { useAuth } from '../context/useAuth';
import ProductImage from './ProductImage';

function CartDrawer() {
  const {
    cart,
    cartCount,
    subtotal,
    shippingFee,
    totalAmount,
    cartOpen,
    setCartOpen,
    updateQuantity,
    removeItem,
    freeShippingThreshold,
  } = useCart();

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  if (!cartOpen) return null;

  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  const handleProceedToCheckout = () => {
    setCartOpen(false);
    if (!isAuthenticated) {
      navigate('/login?redirect=/checkout');
    } else {
      navigate('/checkout');
    }
  };

  return (
    <div className="cart-overlay" onClick={() => setCartOpen(false)}>
      <aside className="cart-panel" onClick={(e) => e.stopPropagation()}>
        <div className="cart-heading">
          <div className="cart-heading-title">
            <ShoppingCart size={20} />
            <h2>Shopping Cart ({cartCount})</h2>
          </div>
          <button
            type="button"
            className="close-drawer-btn"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
          >
            <X size={22} />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="shipping-banner">
            {remainingForFreeShipping === 0 ? (
              <span>🎉 You unlocked <strong>FREE shipping</strong>!</span>
            ) : (
              <span>
                Add <strong>₹{remainingForFreeShipping.toLocaleString('en-IN')}</strong>{' '}
                more for free shipping
              </span>
            )}
          </div>
        )}

        {cart.length === 0 ? (
          <div className="empty-cart">
            <div className="empty-cart-icon">
              <ShoppingCart size={44} />
            </div>
            <h3>Your cart is empty</h3>
            <p>Browse our collection and add items to get started.</p>
            <button
              type="button"
              className="primary-btn"
              onClick={() => setCartOpen(false)}
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item._id}>
                  <ProductImage
                    src={item.image}
                    alt={item.name}
                    className="cart-product-image"
                  />

                  <div className="cart-details">
                    <h3>{item.name}</h3>
                    <p className="cart-item-price">
                      ₹{item.price.toLocaleString('en-IN')}
                    </p>

                    <div className="quantity-controls">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, item.quantity + 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="cart-item-right">
                    <span className="cart-line-total">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeItem(item._id)}
                      title="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-total">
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

              <button
                type="button"
                className="primary-btn full-width"
                onClick={handleProceedToCheckout}
              >
                <span>
                  {isAuthenticated ? 'Proceed to Checkout' : 'Login to Checkout'}
                </span>
                <ArrowRight size={17} />
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

export default CartDrawer;
