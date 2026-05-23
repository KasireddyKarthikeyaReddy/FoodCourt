import { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('fc_cart')) || []; } catch { return []; }
  });
  const [restaurantId, setRestaurantId] = useState(() => localStorage.getItem('fc_cart_rid') || null);
  const [restaurantName, setRestaurantName] = useState(() => localStorage.getItem('fc_cart_rname') || '');

  useEffect(() => {
    localStorage.setItem('fc_cart', JSON.stringify(cart));
    if (restaurantId) localStorage.setItem('fc_cart_rid', restaurantId);
    if (restaurantName) localStorage.setItem('fc_cart_rname', restaurantName);
  }, [cart, restaurantId, restaurantName]);

  const addToCart = (item, resId, resName) => {
    if (cart.length > 0 && resId !== restaurantId) {
      const confirm = window.confirm(`Your cart contains items from "${restaurantName}". Clear cart and add from "${resName}"?`);
      if (!confirm) return;
      setCart([]);
    }
    setRestaurantId(resId);
    setRestaurantName(resName);
    setCart(prev => {
      const existing = prev.find(c => c._id === item._id);
      if (existing) {
        toast.success('Quantity updated');
        return prev.map(c => c._id === item._id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      toast.success(`${item.name} added to cart 🛒`);
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (itemId) => {
    setCart(prev => {
      const updated = prev.filter(c => c._id !== itemId);
      if (updated.length === 0) {
        // Clear restaurant info separately — cannot call clearCart() inside updater
        setRestaurantId(null);
        setRestaurantName('');
        localStorage.removeItem('fc_cart');
        localStorage.removeItem('fc_cart_rid');
        localStorage.removeItem('fc_cart_rname');
      }
      return updated;
    });
  };

  const updateQuantity = (itemId, qty) => {
    if (qty < 1) { removeFromCart(itemId); return; }
    setCart(prev => prev.map(c => c._id === itemId ? { ...c, quantity: qty } : c));
  };

  const clearCart = () => {
    setCart([]);
    setRestaurantId(null);
    setRestaurantName('');
    localStorage.removeItem('fc_cart');
    localStorage.removeItem('fc_cart_rid');
    localStorage.removeItem('fc_cart_rname');
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, restaurantId, restaurantName, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal, cartCount }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
