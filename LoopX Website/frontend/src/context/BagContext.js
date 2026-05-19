import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { UsersAPI, ConciergesAPI, placeOrder } from '../utils/api';

const BagContext = createContext(null);

const USER_KEY = 'loopx.user';
const BAG_KEY = 'loopx.bag';

const loadJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const BagProvider = ({ children }) => {
  const [items, setItems] = useState(() => loadJSON(BAG_KEY, []));
  const [user, setUser]   = useState(() => loadJSON(USER_KEY, null));

  // Persist
  useEffect(() => { localStorage.setItem(BAG_KEY, JSON.stringify(items)); }, [items]);
  useEffect(() => {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else      localStorage.removeItem(USER_KEY);
  }, [user]);

  // ---- Bag operations ----
  const addItem = useCallback((item) => {
    setItems((prev) => [...prev, { ...item, lineId: Date.now() + Math.random() }]);
  }, []);

  const removeItem = useCallback((lineId) => {
    setItems((prev) => prev.filter((i) => i.lineId !== lineId));
  }, []);

  const clearBag = useCallback(() => setItems([]), []);

  // ---- Auth (uses backend view_user_auth via /views/auth) ----
  const signIn = useCallback((data) => setUser(data), []);

  const login = useCallback(async (email, password) => {
    const data = await UsersAPI.login(email, password);
    const role = (data.user_type || 'Customer').toLowerCase();
    const userData = {
      user_id: data.user_id,
      customer_id: data.customer_id,    // present when role === 'customer'
      concierge_id: data.concierge_id,  // present when role === 'concierge'
      name: data.full_name,
      email: data.email,
      phone: data.phone,
      role,
      newAccount: false,
    };
    setUser(userData);
    return userData;
  }, []);

  const register = useCallback(async ({ full_name, email, phone, password, role, concierge }) => {
    const user_type = role === 'concierge' ? 'Concierge' : 'Customer';
    const created = await UsersAPI.create({ full_name, email, phone, user_type, password });
    const newUserId = created.user_id;

    // Backend auto-creates the matching customer/concierge profile row.
    // For concierges, immediately patch their schema-defined columns.
    if (role === 'concierge' && concierge) {
      try {
        await ConciergesAPI.update(newUserId, {
          expertise_area: concierge.expertise_area || null,
          years_experience: concierge.years_experience || 0,
        });
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('Concierge profile update failed:', e.displayMessage || e.message);
      }
    }

    const userData = {
      user_id: newUserId,
      customer_id: role === 'customer'  ? newUserId : null,
      concierge_id: role === 'concierge' ? newUserId : null,
      name: full_name,
      email,
      phone,
      role,
      newAccount: true,
      ...(role === 'concierge' ? { concierge } : {}),
    };
    setUser(userData);
    return userData;
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    setItems([]);
  }, []);

  // ---- Checkout: persists to orders + order_items ----
  // bagItems can carry an optional `watch_id` (real DB row). Fallback omits the line.
  const submitOrder = useCallback(async ({
    payment_method = 'Bank Transfer',
    billing = null,
    installment = null,
    total_amount = null,   // grand total from Checkout (incl. concierge fee + interest)
  } = {}) => {
    if (!user?.customer_id) throw new Error('You must be signed in as a customer to place an order.');
    const linePrice = (item) => {
      // item.price might be e.g. "From €142,000" — extract digits.
      const n = parseFloat(String(item.price || '').replace(/[^0-9.]/g, ''));
      return isNaN(n) ? 0 : n;
    };
    const lines = items
      .filter((i) => i.watch_id) // only real DB watches can be inserted (FK)
      .map((i) => ({ watch_id: i.watch_id, price: linePrice(i) }));

    if (lines.length === 0) {
      // Catalogue is currently a static demo list with no DB rows -> create
      // an empty order so the schema flow is exercised end-to-end.
      const result = await placeOrder({
        customer_id: user.customer_id,
        items: [],
        payment_method,
        billing,
        installment,
        total_amount,
      });
      clearBag();
      return result;
    }

    const result = await placeOrder({
      customer_id: user.customer_id,
      items: lines,
      payment_method,
      billing,
      installment,
      total_amount,
    });
    clearBag();
    return result;
  }, [items, user, clearBag]);

  return (
    <BagContext.Provider
      value={{
        items, count: items.length,
        addItem, removeItem, clearBag,
        user, signIn, signOut, login, register,
        submitOrder,
      }}
    >
      {children}
    </BagContext.Provider>
  );
};

export const useBag = () => {
  const ctx = useContext(BagContext);
  if (!ctx) throw new Error('useBag must be used within BagProvider');
  return ctx;
};
