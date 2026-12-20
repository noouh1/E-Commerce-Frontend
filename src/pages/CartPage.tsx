import { Link } from 'react-router-dom';
import { isConfigured } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { QuantityStepper } from '../components/QuantityStepper';

export function CartPage() {
  const { session } = useAuth();
  const { cart, loading, busy, error, itemCount, setQuantity, remove, refresh } = useCart();

  if (!isConfigured) {
    return (
      <section className="container setup">
        <h1>This build has no API address yet.</h1>
        <p>Set VITE_API_URL to the E-Commerce API&rsquo;s base URL and rebuild to use the cart.</p>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="container cart-page">
        <div className="section-head">
          <h1 className="display-2">Your cart</h1>
        </div>
        <div className="empty">
          <h3>Sign in to see your cart</h3>
          <p>
            Carts belong to an account on the API, so you need a token before anything can be added or
            read back.
          </p>
          <Link className="btn btn--primary" to="/signin?next=%2Fcart">
            Sign in or create an account
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="container cart-page">
      <div className="section-head">
        <h1 className="display-2">Your cart</h1>
        <p className="note">
          {session.name ? `${session.name} · ` : ''}
          {cart ? `${cart.items.length} ${cart.items.length === 1 ? 'lot' : 'lots'} held` : 'loading'}
        </p>
      </div>

      {error ? (
        <div className="notice notice--error" role="alert" style={{ marginBottom: 16 }}>
          {error}{' '}
          <button className="btn btn--ghost btn--small" type="button" onClick={() => void refresh()}>
            Try again
          </button>
        </div>
      ) : null}

      {loading && !cart ? (
        <div className="slip" aria-busy="true">
          <div className="skeleton skeleton-row" aria-hidden="true" />
          <div className="skeleton skeleton-row" aria-hidden="true" />
        </div>
      ) : null}

      {cart && cart.items.length === 0 ? (
        <div className="empty">
          <h3>Your cart is empty</h3>
          <p>Nothing has been added to this account&rsquo;s cart yet.</p>
          <Link className="btn btn--primary" to="/">
            Browse the shelf
          </Link>
        </div>
      ) : null}

      {cart && cart.items.length > 0 ? (
        <div className="cart-layout">
          <div className="slip">
            {cart.items.map((item, index) => (
              <div className="slip__row" key={item.id}>
                <span className="slip__num">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <Link className="slip__name" to={`/product/${item.productId}`}>
                    {item.productName}
                  </Link>
                  <span className="slip__unit">{money(item.unitPrice)} each</span>
                  <div className="order-line__controls">
                    <QuantityStepper
                      value={item.quantity}
                      max={99}
                      disabled={busy}
                      onChange={(next) => void setQuantity(item.id, next)}
                      label={`Quantity of ${item.productName}`}
                    />
                    <button
                      className="btn btn--ghost btn--small"
                      type="button"
                      onClick={() => void remove(item.id)}
                      disabled={busy}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <span className="slip__total">{money(item.totalPrice)}</span>
              </div>
            ))}
          </div>

          <div className="receipt-wrap">
            <div className="receipt">
              <div className="receipt__row">
                <span>
                  {itemCount} {itemCount === 1 ? 'lot' : 'lots'}
                </span>
                <span>{money(cart.total)}</span>
              </div>
              <div className="slip-total">
                <span className="slip-total__label">Total</span>
                <span className="slip-total__value">{money(cart.total)}</span>
              </div>
              <p className="receipt__hint">
                Keep this slip on your account as long as you like. Vitrine is a demonstration shop,
                so nothing is charged and nothing ships.
              </p>
              <Link className="btn btn--secondary btn--block" to="/" style={{ marginTop: 16 }}>
                Keep browsing
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
