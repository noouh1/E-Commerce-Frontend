import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getProduct, isConfigured, listCategories, listProducts, type Product } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { Glyph } from '../components/ProductArt';
import { QuantityStepper } from '../components/QuantityStepper';

type Status = 'loading' | 'ready' | 'error';

export function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState('');

  useEffect(() => {
    if (!isConfigured || !id) return;
    let cancelled = false;
    setStatus('loading');
    Promise.all([getProduct(id), listCategories().catch(() => [])])
      .then(([found, categories]) => {
        if (cancelled) return;
        setProduct(found);
        setCategoryName(categories.find((category) => category.id === found.categoryId)?.name ?? '');
        setStatus('ready');
        setError('');
        listProducts({ categoryId: found.categoryId, pageSize: 6 })
          .then((page) => {
            if (cancelled) return;
            setRelated(page.items.filter((item) => item.id !== found.id).slice(0, 3));
          })
          .catch(() => setRelated([]));
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setError(caught instanceof Error ? caught.message : 'The API did not answer.');
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleAdd() {
    if (!product) return;
    if (!session) {
      navigate(`/signin?next=${encodeURIComponent(`/product/${product.id}`)}`);
      return;
    }
    setAdding(true);
    setAddError('');
    try {
      await add(product.id, quantity);
      setAdded(true);
    } catch (caught) {
      setAddError(caught instanceof Error ? caught.message : 'That did not go through.');
    } finally {
      setAdding(false);
    }
  }

  if (!isConfigured) {
    return (
      <section className="container setup">
        <h1>This build has no API address yet.</h1>
        <p>Set VITE_API_URL to the E-Commerce API&rsquo;s base URL and rebuild to see products.</p>
      </section>
    );
  }

  if (status === 'loading') {
    return (
      <section className="container product-page" aria-busy="true">
        <div className="spec-sheet">
          <div className="skeleton" style={{ aspectRatio: '1 / 1' }} aria-hidden="true" />
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="skeleton" style={{ height: 44, width: '70%' }} aria-hidden="true" />
            <div className="skeleton" style={{ height: 30, width: '35%' }} aria-hidden="true" />
            <div className="skeleton" style={{ height: 96 }} aria-hidden="true" />
          </div>
        </div>
      </section>
    );
  }

  if (status === 'error' || !product) {
    return (
      <section className="container product-page">
        <Link className="back-link" to="/">
          &larr; Back to the shelf
        </Link>
        <div className="notice notice--error" role="alert">
          <strong>This product did not load.</strong> {error}
        </div>
      </section>
    );
  }

  const outOfStock = product.stockQuantity <= 0;

  return (
    <section className="container product-page">
      <Link className="back-link" to="/">
        &larr; Back to the shelf
      </Link>

      <div className="spec-sheet">
        <div className="spec-sheet__plate">
          <Glyph name={product.name} />
          <span className="spec-sheet__caption">Illustration</span>
        </div>

        <div>
          <p className="note" style={{ marginBottom: 8 }}>
            {categoryName || 'Uncategorised'} · lot {product.id.slice(0, 4).toUpperCase()}
          </p>
          <h1 className="product-title">{product.name}</h1>
          <p className="product-desc">
            {product.description ?? 'No description in the API for this product.'}
          </p>

          <div className="buy-box">
            <p className="buy-box__price">{money(product.price)}</p>
            <div className="buy-box__row">
              <QuantityStepper
                value={quantity}
                max={Math.max(1, Math.min(product.stockQuantity, 20))}
                onChange={setQuantity}
                disabled={outOfStock}
              />
              <button
                className="btn btn--primary"
                type="button"
                onClick={handleAdd}
                disabled={outOfStock || adding}
              >
                {outOfStock ? 'Out of stock' : adding ? 'Adding' : session ? 'Add to cart' : 'Sign in to buy'}
              </button>
            </div>
            <p className="buy-box__note">
              {outOfStock ? 'No stock left in the API for this lot.' : `${product.stockQuantity} in stock, read from the API.`}
            </p>
          </div>

          <dl className="spec-rows">
            <div className="spec-row">
              <dt>Category</dt>
              <dd>{categoryName || 'Uncategorised'}</dd>
            </div>
            <div className="spec-row">
              <dt>Stock</dt>
              <dd
                className={
                  outOfStock ? 'stock stock--out' : product.stockQuantity < 10 ? 'stock stock--low' : 'stock'
                }
              >
                {outOfStock ? 'Out of stock' : `${product.stockQuantity} in stock`}
              </dd>
            </div>
            <div className="spec-row">
              <dt>Sold by</dt>
              <dd>Vitrine, on the E-Commerce API</dd>
            </div>
          </dl>

          {added ? (
            <div className="notice notice--teal" role="status">
              Added to your cart.{' '}
              <Link className="link" to="/cart">
                View cart
              </Link>
            </div>
          ) : null}

          {addError ? (
            <div className="notice notice--error" role="alert" style={{ marginTop: 12 }}>
              {addError}
            </div>
          ) : null}

          <p className="note" style={{ marginTop: 20, maxWidth: '44ch' }}>
            The API has no product photos, so this is a drawn illustration. There is no checkout: the
            cart is the end of the flow.
          </p>
        </div>
      </div>

      {related.length > 0 ? (
        <section style={{ marginTop: 'var(--space-8)' }}>
          <div className="section-head">
            <h2 className="display-2">More in {categoryName || 'this category'}</h2>
          </div>
          <div className="lot-rows">
            {related.map((item, index) => (
              <Link className="lot-row" key={item.id} to={`/product/${item.id}`}>
                <span className="lot-num">Lot {String(index + 1).padStart(2, '0')}</span>
                <span>
                  <span className="lot-name">{item.name}</span>
                  <span className="lot-meta">
                    {item.stockQuantity > 0 ? `${item.stockQuantity} in stock` : 'out of stock'}
                  </span>
                </span>
                <span className="lot-price">{money(item.price)}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </section>
  );
}
