import { Link } from 'react-router-dom';
import { isConfigured } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { ProductArt } from '../components/ProductArt';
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
        <h1 className="display-2" style={{ marginBottom: 16 }}>
          Your cart
        </h1>
        <div className="empty">
          <h3>Sign in to see your cart</h3>
          <p>
            Carts belong to an account on the API, so you need a token before anything can be added
            or read back.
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
          {cart ? `cart ${cart.id.slice(0, 8)}` : 'loading'}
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
        <div className="cart-list" aria-busy="true">
          <div className="skeleton" style={{ height: 120 }} aria-hidden="true" />
          <div className="skeleton" style={{ height: 120 }} aria-hidden="true" />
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
          <div className="cart-list">
            {cart.items.map((item) => (
              <div className="cart-line" key={item.id}>
                <ProductArt name={item.productName} />
                <div className="cart-line__body">
                  <div className="cart-line__head">
                    <Link className="cart-line__name" to={`/product/${item.productId}`}>
                      {item.productName}
                    </Link>
                    <span className="cart-line__total">{money(item.totalPrice)}</span>
                  </div>
                  <span className="cart-line__unit">{money(item.unitPrice)} each</span>
                  <div className="cart-line__controls" style={{ marginTop: 8 }}>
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
              </div>
            ))}
          </div>

          <aside className="summary">
            <h2>Summary</h2>
            <div className="summary__row">
              <span>
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
              <span>{money(cart.total)}</span>
            </div>
            <div className="summary__row summary__row--total">
              <span>Total</span>
              <span className="price">{money(cart.total)}</span>
            </div>
            <p className="summary__hint">
              Prices and totals come back from the API on every change. The API has no orders
              endpoint, so there is no checkout step.
            </p>
            <Link className="btn btn--secondary btn--block" to="/">
              Keep browsing
            </Link>
          </aside>
        </div>
      ) : null}
    </section>
  );
}
