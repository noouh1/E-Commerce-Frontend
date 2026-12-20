import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getProduct, isConfigured, listCategories, listProducts, type Product } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { ProductArt } from '../components/ProductArt';
import { ProductCard } from '../components/ProductCard';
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
        listProducts({ categoryId: found.categoryId, pageSize: 4 })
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
        <div className="product-detail">
          <div className="skeleton" style={{ aspectRatio: '1 / 1', borderRadius: 20 }} aria-hidden="true" />
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="skeleton" style={{ height: 40, width: '70%' }} aria-hidden="true" />
            <div className="skeleton" style={{ height: 28, width: '35%' }} aria-hidden="true" />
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
      <div className="product-detail">
        <ProductArt name={product.name} page caption />
        <div>
          <h1 className="product-detail__title">{product.name}</h1>
          <p className="product-detail__price">{money(product.price)}</p>
          <p className="product-detail__desc">{product.description ?? 'No description in the API for this product.'}</p>
          <dl className="fact-grid fact-grid--pair" style={{ marginBottom: 24 }}>
            <div className="fact">
              <dt>Category</dt>
              <dd>{categoryName || 'Uncategorised'}</dd>
            </div>
            <div className="fact">
              <dt>Stock</dt>
              <dd className={outOfStock ? 'stock stock--out' : product.stockQuantity < 10 ? 'stock stock--low' : 'stock'}>
                {outOfStock ? 'Out of stock' : `${product.stockQuantity} in stock`}
              </dd>
            </div>
          </dl>

          <div className="buy-row">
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
              {outOfStock ? 'Out of stock' : adding ? 'Adding' : session ? 'Add to cart' : 'Sign in to add'}
            </button>
          </div>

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

          <p className="note" style={{ marginTop: 20, maxWidth: '46ch' }}>
            The API has no product photos, so this is a drawn illustration. There is no checkout: the
            cart is the end of the flow.
          </p>
        </div>
      </div>

      {related.length > 0 ? (
        <section style={{ marginTop: 'var(--space-8)' }}>
          <div className="section-head">
            <h2 className="display-2" style={{ fontSize: 'var(--step-6)' }}>
              More in {categoryName || 'this category'}
            </h2>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} categoryName={categoryName} />
            ))}
          </div>
        </section>
      ) : null}
    </section>
  );
}
