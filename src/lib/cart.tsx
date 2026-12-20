import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ApiError,
  addCartItem,
  createCart,
  deleteCartItem,
  getCart,
  listCarts,
  updateCartItem,
  type Cart,
} from './api';
import { useAuth } from './auth';

type CartContextValue = {
  cart: Cart | null;
  loading: boolean;
  busy: boolean;
  error: string | null;
  itemCount: number;
  add: (productId: string, quantity: number) => Promise<void>;
  setQuantity: (itemId: string, quantity: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
  refresh: () => Promise<void>;
  clearError: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function cartKey(userId: string): string {
  return `vitrine.cart.${userId}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cartIdRef = useRef<string | null>(null);
  const ensuringRef = useRef<Promise<string> | null>(null);

  const handleError = useCallback(
    (caught: unknown) => {
      if (caught instanceof ApiError && caught.status === 401) {
        signOut();
        setCart(null);
        setError('Your session expired. Sign in again to see your cart.');
        return;
      }
      setError(caught instanceof Error ? caught.message : 'Something went wrong.');
    },
    [signOut],
  );

  /* One cart per signed-in user: reuse the stored one, else the newest the API
     returns, else create it. */
  const ensureCart = useCallback((token: string, userId: string): Promise<string> => {
    if (cartIdRef.current) return Promise.resolve(cartIdRef.current);
    if (ensuringRef.current) return ensuringRef.current;

    const run = (async () => {
      const stored = localStorage.getItem(cartKey(userId));
      const carts = await listCarts(token);
      if (carts.length > 0) {
        const match = carts.find((candidate) => candidate.id === stored) ?? carts[0];
        cartIdRef.current = match.id;
        localStorage.setItem(cartKey(userId), match.id);
        setCart(match);
        return match.id;
      }
      const created = await createCart(token);
      cartIdRef.current = created;
      localStorage.setItem(cartKey(userId), created);
      return created;
    })();

    ensuringRef.current = run;
    void run.finally(() => {
      if (ensuringRef.current === run) ensuringRef.current = null;
    });
    return run;
  }, []);

  const refresh = useCallback(async () => {
    if (!session) {
      setCart(null);
      return;
    }
    setLoading(true);
    try {
      const cartId = await ensureCart(session.token, session.userId);
      const fresh = await getCart(session.token, cartId);
      setCart(fresh);
      setError(null);
    } catch (caught) {
      handleError(caught);
    } finally {
      setLoading(false);
    }
  }, [session, ensureCart, handleError]);

  useEffect(() => {
    cartIdRef.current = null;
    ensuringRef.current = null;
    if (!session) {
      setCart(null);
      setError(null);
      return;
    }
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token, session?.userId]);

  const add = useCallback(
    async (productId: string, quantity: number) => {
      if (!session) {
        throw new Error('Sign in first.');
      }
      setBusy(true);
      setError(null);
      try {
        const cartId = await ensureCart(session.token, session.userId);
        const existing = cart?.items.find((item) => item.productId === productId);
        if (existing) {
          await updateCartItem(session.token, existing.id, existing.quantity + quantity);
        } else {
          await addCartItem(session.token, cartId, productId, quantity);
        }
        const fresh = await getCart(session.token, cartId);
        setCart(fresh);
      } catch (caught) {
        handleError(caught);
        throw caught;
      } finally {
        setBusy(false);
      }
    },
    [session, cart, ensureCart, handleError],
  );

  const setQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (!session) return;
      setBusy(true);
      setError(null);
      try {
        const cartId = await ensureCart(session.token, session.userId);
        await updateCartItem(session.token, itemId, quantity);
        const fresh = await getCart(session.token, cartId);
        setCart(fresh);
      } catch (caught) {
        handleError(caught);
      } finally {
        setBusy(false);
      }
    },
    [session, ensureCart, handleError],
  );

  const remove = useCallback(
    async (itemId: string) => {
      if (!session) return;
      setBusy(true);
      setError(null);
      try {
        const cartId = await ensureCart(session.token, session.userId);
        await deleteCartItem(session.token, itemId);
        const fresh = await getCart(session.token, cartId);
        setCart(fresh);
      } catch (caught) {
        handleError(caught);
      } finally {
        setBusy(false);
      }
    },
    [session, ensureCart, handleError],
  );

  const itemCount = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  const value = useMemo(
    () => ({
      cart,
      loading,
      busy,
      error,
      itemCount,
      add,
      setQuantity,
      remove,
      refresh,
      clearError: () => setError(null),
    }),
    [cart, loading, busy, error, itemCount, add, setQuantity, remove, refresh],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
