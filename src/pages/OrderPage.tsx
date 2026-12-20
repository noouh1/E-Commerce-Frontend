import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOrder, isConfigured, type Order } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../lib/auth';

/* The confirmation reads the order back from the API by id, so the page shows
   what the server stored, not what the browser hoped for. */
export function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const { session } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isConfigured || !session || !id) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getOrder(session.token, id)
      .then((fresh) => {
        if (!cancelled) {
          setOrder(fresh);
          setError('');
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'That order could not be read.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, session]);

  if (!isConfigured) {
    return (
      <section className="container setup">
        <h1>This build has no API address yet.</h1>
        <p>Set VITE_API_URL to the E-Commerce API&rsquo;s base URL and rebuild to read an order.</p>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="container cart">
        <div className="empty">
          <h2>Sign in to read this order</h2>
          <p>An order belongs to the account that placed it.</p>
          <Link className="btn" to={`/signin?next=${encodeURIComponent(`/order/${id ?? ''}`)}`}>
            Sign in
          </Link>
        </div>
      </section>
    );
  }

  const unitCount = order?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <section className="container cart">
      <div className="cart__head">
        <h1>Order placed</h1>
        {order ? (
          <p className="tile__meta">
            {order.items.length} {order.items.length === 1 ? 'lot' : 'lots'}, {unitCount}{' '}
            {unitCount === 1 ? 'unit' : 'units'}
          </p>
        ) : null}
      </div>

      {loading ? <div className="skeleton" style={{ minHeight: 200 }} aria-hidden="true" /> : null}

      {error ? (
        <div className="empty">
          <h2>That order could not be read</h2>
          <p>{error}</p>
          <Link className="btn" to="/">
            Back to the case
          </Link>
        </div>
      ) : null}

      {order ? (
        <div className="checkout">
          <div className="slip">
            <div className="slip__row">
              <div>
                <span className="slip__name">Order</span>
                <span className="slip__unit order__id">{order.id}</span>
              </div>
              <span className="slip__unit">
                {new Date(order.createdAt).toLocaleString('en-GB', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </span>
            </div>
            {order.items.map((item) => (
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
              {order.items.length} {order.items.length === 1 ? 'lot' : 'lots'}, {unitCount}{' '}
              {unitCount === 1 ? 'unit' : 'units'}
            </span>
            <span className="total__figure">{money(order.total)}</span>
            <span className="total__label">Total, as the API stored it</span>
            <Link className="btn" to="/">
              Back to the case
            </Link>
            <p className="total__note">
              The API holds this order under the id above and returns it by that id, so it is still
              here when you come back. Nothing is charged: the API has no payments endpoint.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
