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
            const sameCategory = page.items.filter((item) => item.id !== found.id);
            if (sameCategory.length >= 2) {
              setRelated(sameCategory.slice(0, 3));
              return;
            }
            return listProducts({ pageSize: 8 }).then((all) => {
              if (cancelled) return;
              setRelated(all.items.filter((item) => item.id !== found.id).slice(0, 3));
            });
          })
          .catch(() => setRelated([]));
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setError(caught instanceof Error ? caught.message : 'The shop did not answer.');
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
        <p>Set VITE_API_URL to the E-Commerce API&rsquo;s base URL and rebuild to see the case.</p>
      </section>
    );
  }

  if (status === 'loading') {
    return (
      <section className="container lot" aria-busy="true">
        <div className="offer">
          <div className="skeleton" style={{ minHeight: 420 }} aria-hidden="true" />
          <div className="skeleton" style={{ minHeight: 320 }} aria-hidden="true" />
        </div>
      </section>
    );
  }

  if (status === 'error' || !product) {
    return (
      <section className="container lot">
        <Link className="pill back" to="/">
          The case
        </Link>
        <div className="notice notice--error" role="alert">
          This lot did not open. {error}
        </div>
      </section>
    );
  }

  const outOfStock = product.stockQuantity <= 0;

  return (
    <section className="container lot">
      <Link className="pill back" to="/">
        The case
      </Link>

      <div className="offer">
        <div className="plate">
          <span className="tile__meta">Lot {product.id.slice(0, 4).toUpperCase()}</span>
          {product.imageUrl ? (
            <img className="plate__photo" src={product.imageUrl} alt={product.name} />
          ) : null}
          <h1 className="plate__name">{product.name}</h1>
          <span className="plate__mark">
            <Glyph name={product.name} />
          </span>
        </div>

        <div className="buy">
          <span className="tile__meta">{categoryName || 'Uncategorised'}</span>
          <p className="buy__line">
            {product.description ?? 'No description in the shop for this lot yet.'}
          </p>
          <p className="buy__price">{money(product.price)}</p>
          <div className="buy__row">
            <QuantityStepper
              value={quantity}
              max={Math.max(1, Math.min(product.stockQuantity, 20))}
              onChange={setQuantity}
              disabled={outOfStock}
            />
            <button className="btn" type="button" onClick={handleAdd} disabled={outOfStock || adding}>
              {outOfStock ? 'Out of stock' : adding ? 'Adding' : session ? 'Add to case' : 'Sign in to buy'}
            </button>
          </div>
          <span className="tile__meta">
            {outOfStock ? 'This lot is out of stock.' : 'In stock, posted from Cairo.'}
          </span>

          {added ? (
            <div className="notice" role="status">
              In the case.{' '}
              <Link className="link" to="/cart">
                Open the case
              </Link>
            </div>
          ) : null}

          {addError ? (
            <div className="notice notice--error" role="alert">
              {addError}
            </div>
          ) : null}
        </div>

        <dl className="facts">
          <div>
            <dt>Category</dt>
            <dd>{categoryName || 'Uncategorised'}</dd>
          </div>
          <div>
            <dt>In stock</dt>
            <dd>{outOfStock ? 'None' : product.stockQuantity}</dd>
          </div>
          <div>
            <dt>Sold by</dt>
            <dd>Vitrine</dd>
          </div>
        </dl>
      </div>

      {related.length > 0 ? (
        <section className="related">
          <h2>More from the case</h2>
          <div className="case">
            {related.map((item) => (
              <Link className="tile" key={item.id} to={`/product/${item.id}`}>
                {item.imageUrl ? (
                  <span className="tile__media">
                    <img src={item.imageUrl} alt="" loading="lazy" decoding="async" />
                  </span>
                ) : null}
                <span className="tile__head">
                  <span className="tile__name">{item.name}</span>
                  <span className="tile__meta">
                    {item.stockQuantity > 0 ? `${item.stockQuantity} in stock` : 'out of stock'}
                  </span>
                </span>
                <span className="tile__foot">
                  <span className="tile__price">{money(item.price)}</span>
                  <span className="tile__mark">
                    <Glyph name={item.name} label="" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </section>
  );
}
