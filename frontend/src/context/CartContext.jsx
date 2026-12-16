import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/client';
import { useAuth } from './useAuth';
import { CartContext } from './useCart';

const GUEST_CART_KEY = 'cart';
const FREE_SHIPPING_THRESHOLD = 999;
const STANDARD_SHIPPING_FEE = 79;

const readGuestCart = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(GUEST_CART_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const { isAuthenticated, token } = useAuth();
  const [cart, setCart] = useState(() => readGuestCart());
  const [cartOpen, setCartOpen] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((text, type = 'success') => {
    setToast({ text, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!isAuthenticated) {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
    }
  }, [cart, isAuthenticated]);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated || !token) {
      setCart(readGuestCart());
      return;
    }

    try {
      const guestItems = readGuestCart();
      let response;
      if (guestItems.length > 0) {
        response = await apiClient.post('/cart/sync', {
          items: guestItems.map((item) => ({
            productId: item._id,
            quantity: item.quantity,
          })),
        });
        localStorage.removeItem(GUEST_CART_KEY);
      } else {
        response = await apiClient.get('/cart');
      }
      setCart(response.data.items || []);
    } catch (error) {
      console.error('Failed to sync cart:', error);
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated, token]);

  useEffect(() => {
    let active = true;
    const loadCart = async () => {
      if (!isAuthenticated || !token) {
        if (active) setCart(readGuestCart());
        return;
      }

      try {
        const guestItems = readGuestCart();
        let response;
        if (guestItems.length > 0) {
          response = await apiClient.post('/cart/sync', {
            items: guestItems.map((item) => ({
              productId: item._id,
              quantity: item.quantity,
            })),
          });
          localStorage.removeItem(GUEST_CART_KEY);
        } else {
          response = await apiClient.get('/cart');
        }
        if (active) {
          setCart(response.data.items || []);
        }
      } catch (error) {
        console.error('Failed to sync cart:', error);
      } finally {
        if (active) setCartLoading(false);
      }
    };

    loadCart();
    return () => {
      active = false;
    };
  }, [isAuthenticated, token]);

  const addToCart = async (product, quantity = 1) => {
    if (product.stock <= 0) {
      showToast('This product is out of stock.', 'error');
      return;
    }

    if (isAuthenticated) {
      try {
        const { data } = await apiClient.post('/cart', {
          productId: product._id,
          quantity,
        });
        setCart(data.items || []);
        showToast(`${product.name} added to cart!`);
      } catch (error) {
        showToast(
          error.response?.data?.message || 'Could not add item to cart.',
          'error'
        );
      }
      return;
    }

    const existing = cart.find((item) => item._id === product._id);
    if (existing && existing.quantity + quantity > product.stock) {
      showToast(`Only ${product.stock} unit(s) available in stock.`, 'error');
      return;
    }

    if (existing) {
      setCart((prev) =>
        prev.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        )
      );
    } else {
      setCart((prev) => [...prev, { ...product, quantity }]);
    }

    showToast(`${product.name} added to cart!`);
  };

  const updateQuantity = async (productId, newQuantity) => {
    const target = cart.find((item) => item._id === productId);
    if (!target) return;

    if (newQuantity <= 0) {
      await removeItem(productId);
      return;
    }

    if (newQuantity > target.stock) {
      showToast(`Only ${target.stock} unit(s) available in stock.`, 'error');
      return;
    }

    if (isAuthenticated) {
      try {
        const { data } = await apiClient.put(`/cart/${productId}`, {
          quantity: newQuantity,
        });
        setCart(data.items || []);
      } catch (error) {
        showToast(
          error.response?.data?.message || 'Could not update quantity.',
          'error'
        );
      }
      return;
    }

    setCart((prev) =>
      prev.map((item) =>
        item._id === productId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const removeItem = async (productId) => {
    if (isAuthenticated) {
      try {
        const { data } = await apiClient.delete(`/cart/${productId}`);
        setCart(data.items || []);
        showToast('Item removed from cart.');
      } catch (error) {
        showToast(
          error.response?.data?.message || 'Could not remove item.',
          'error'
        );
      }
      return;
    }

    setCart((prev) => prev.filter((item) => item._id !== productId));
    showToast('Item removed from cart.');
  };

  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        await apiClient.delete('/cart');
      } catch (error) {
        console.error('Failed to clear cart:', error);
      }
    } else {
      localStorage.removeItem(GUEST_CART_KEY);
    }
    setCart([]);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const totalAmount = subtotal + shippingFee;

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        subtotal,
        shippingFee,
        totalAmount,
        cartOpen,
        setCartOpen,
        cartLoading,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart,
        toast,
        setToast,
        showToast,
        freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
