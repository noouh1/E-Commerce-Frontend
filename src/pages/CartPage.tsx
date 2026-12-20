import { Link } from 'react-router-dom';
import { isConfigured } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { QuantityStepper } from '../components/QuantityStepper';

export function CartPage() {
  const { session } = useAuth();
  const { cart, loading, busy, error, itemCount, setQuantity, remove, refresh } = useCart();
  const lotCount = cart?.items.length ?? 0;

  if (!isConfigured) {
    return (
      <section className="container setup">
        <h1>This build has no API address yet.</h1>
        <p>Set VITE_API_URL to the E-Commerce API&rsquo;s base URL and rebuild to use the case.</p>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="container cart">
        <div className="cart__head">
          <h1>Your case</h1>
        </div>
        <div className="empty">
          <h2>Sign in to see your case</h2>
          <p>A case belongs to an account, so sign in before anything can be added or read back.</p>
          <Link className="btn" to="/signin?next=%2Fcart">
            Sign in or create an account
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="container cart">
      <div className="cart__head">
        <h1>Your case</h1>
        <p className="tile__meta">
          {session.name ? `${session.name}, ` : ''}
          {cart
            ? `${lotCount} ${lotCount === 1 ? 'lot' : 'lots'}, ${itemCount} ${itemCount === 1 ? 'unit' : 'units'}`
            : 'loading'}
        </p>
      </div>

      {error ? (
        <div className="notice notice--error" role="alert" style={{ marginBottom: 'var(--space-md)' }}>
          {error}{' '}
          <button
            className="link"
            type="button"
            onClick={() => void refresh()}
            style={{ background: 'none', border: 0, cursor: 'pointer', font: 'inherit' }}
          >
            Try again
          </button>
        </div>
      ) : null}

      {loading && !cart ? (
        <div className="cart__grid" aria-busy="true">
          <div className="lines">
            <div className="skeleton" style={{ minHeight: 140 }} aria-hidden="true" />
            <div className="skeleton" style={{ minHeight: 140 }} aria-hidden="true" />
          </div>
        </div>
      ) : null}

      {cart && cart.items.length === 0 ? (
        <div className="empty">
          <h2>Your case is empty</h2>
          <p>Nothing has been packed yet. Open the case and pick a lot.</p>
          <Link className="btn" to="/">
            Open the case
          </Link>
        </div>
      ) : null}

      {cart && cart.items.length > 0 ? (
        <div className="cart__grid">
          <div className="lines">
            {cart.items.map((item) => (
              <div className="line" key={item.id}>
                <div>
                  <Link className="line__name" to={`/product/${item.productId}`}>
                    {item.productName}
                  </Link>
                  <span className="line__unit">{money(item.unitPrice)} each</span>
                </div>
                <div className="line__controls">
                  <QuantityStepper
                    value={item.quantity}
                    max={99}
                    disabled={busy}
                    onChange={(next) => void setQuantity(item.id, next)}
                    label={`Quantity of ${item.productName}`}
                  />
                  <button
                    className="btn btn--quiet btn--small"
                    type="button"
                    onClick={() => void remove(item.id)}
                    disabled={busy}
                  >
                    Remove
                  </button>
                </div>
                <span className="line__total">{money(item.totalPrice)}</span>
              </div>
            ))}
          </div>

          <div className="total">
            <span className="total__label">
              {lotCount} {lotCount === 1 ? 'lot' : 'lots'}, {itemCount} {itemCount === 1 ? 'unit' : 'units'}
            </span>
            <span className="total__figure">{money(cart.total)}</span>
            <span className="total__label">Total, as the API counts it</span>
            <Link className="btn" to="/checkout">
              Review the case
            </Link>
            <Link className="total__link" to="/">
              Keep browsing
            </Link>
            <p className="total__note">
              Kept with your account as long as you like. Vitrine is a demonstration shop, so nothing
              is charged and nothing ships.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
