import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isConfigured, placeOrder } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';

/* The last step the API can really take: it turns the cart into an order, takes
   the stock and clears the cart. Nothing here invents an order number; the id
   that comes back is the one the API stored. */
export function CheckoutPage() {
  const { session } = useAuth();
  const { cart, loading, itemCount, refresh } = useCart();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!isConfigured) {
    return (
      <section className="container setup">
        <h1>This build has no API address yet.</h1>
        <p>Set VITE_API_URL to the E-Commerce API&rsquo;s base URL and rebuild to review a case.</p>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="container cart">
        <div className="cart__head">
          <h1>The case, ready to leave</h1>
        </div>
        <div className="empty">
          <h2>Sign in to review your case</h2>
          <p>A case belongs to an account, so sign in before it can be read back and counted.</p>
          <Link className="btn" to="/signin?next=%2Fcheckout">
            Sign in or create an account
          </Link>
        </div>
      </section>
    );
  }

  const lotCount = cart?.items.length ?? 0;

  async function handlePlace() {
    if (!cart || !session) return;
    setBusy(true);
    setError('');
    try {
      const order = await placeOrder(session.token, cart.id);
      await refresh();
      navigate(`/order/${order.id}`, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The order did not go through.');
      setBusy(false);
    }
  }

  return (
    <section className="container cart">
      <div className="cart__head">
        <h1>The case, ready to leave</h1>
        <p className="tile__meta">
          {session.name ? `${session.name}, ` : ''}
          {cart
            ? `${lotCount} ${lotCount === 1 ? 'lot' : 'lots'}, ${itemCount} ${itemCount === 1 ? 'unit' : 'units'}`
            : 'loading'}
        </p>
      </div>

      {loading && !cart ? <div className="skeleton" style={{ minHeight: 200 }} aria-hidden="true" /> : null}

      {error ? (
        <div className="notice notice--error" role="alert" style={{ marginBottom: 'var(--space-md)' }}>
          {error}
        </div>
      ) : null}

      {cart && cart.items.length === 0 ? (
        <div className="empty">
          <h2>Nothing to send yet</h2>
          <p>The case is empty, so there is nothing here to count. Pick a lot first.</p>
          <Link className="btn" to="/">
            Open the case
          </Link>
        </div>
      ) : null}

      {cart && cart.items.length > 0 ? (
        <div className="checkout">
          <div className="slip">
            {cart.items.map((item) => (
              <div className="slip__row" key={item.id}>
                <div>
                  <Link className="slip__name" to={`/product/${item.productId}`}>
                    {item.productName}
                  </Link>
                  <span className="slip__unit">
                    {item.quantity} &times; {money(item.unitPrice)}
                  </span>
                </div>
                <span className="slip__total">{money(item.totalPrice)}</span>
              </div>
            ))}
          </div>

          <div className="total">
            <span className="total__label">
              {lotCount} {lotCount === 1 ? 'lot' : 'lots'}, {itemCount} {itemCount === 1 ? 'unit' : 'units'}
            </span>
            <span className="total__figure">{money(cart.total)}</span>
            <span className="total__label">Total, as the API counts it</span>
            <button className="btn" type="button" onClick={() => void handlePlace()} disabled={busy}>
              {busy ? 'Placing the order' : 'Place the order'}
            </button>
            <Link className="total__link" to="/cart">
              Change the case
            </Link>
            <p className="total__note">
              The order is placed with the API against this account. Stock comes off each lot, and
              the case is emptied when the order goes through.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
