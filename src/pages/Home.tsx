import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isConfigured, listCategories, listProducts, type Category, type Product } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../lib/auth';
import { ApiSetup } from '../components/ApiSetup';
import { Glyph } from '../components/ProductArt';
import { StatementLine } from '../components/StatementLine';

type Status = 'loading' | 'ready' | 'error';

const LEAD_LOT = 'Cotton Throw';

export function Home() {
  const { session } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [term, setTerm] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isConfigured) return;
    listCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(term.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [term]);

  useEffect(() => {
    if (!isConfigured) return;
    let cancelled = false;
    setStatus('loading');
    listProducts({ categoryId: categoryId ?? undefined, name: query || undefined, pageSize: 60 })
      .then((page) => {
        if (cancelled) return;
        setProducts(page.items);
        setTotal(page.totalRecords);
        setStatus('ready');
        setError('');
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setError(caught instanceof Error ? caught.message : 'The shop did not answer.');
      });
    return () => {
      cancelled = true;
    };
  }, [categoryId, query, attempt]);

  const categoryNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categories) map.set(category.id, category.name);
    return map;
  }, [categories]);

  // The lead card is dark, so the lot that leads is the one whose photo sits well on it.
  const leadId = (products.find((product) => product.name === LEAD_LOT) ?? products[0])?.id;

  return (
    <>
      <section className="page">
        <div className="container">
          <div className="head">
            <h1>A case of good things.</h1>
            <div className="head__side">
              <p className="head__line">
                Five lots for one desk, counted and priced. What is in stock is in the case; what is
                not, is not.
              </p>
              <div className="head__actions">
                <Link className="btn" to={session ? '/cart' : '/signin'}>
                  {session ? 'Your case' : 'Sign in to buy'}
                </Link>
                <a className="link" href="#how">
                  How it works
                </a>
              </div>
            </div>
          </div>

          {!isConfigured ? (
            <ApiSetup />
          ) : (
            <>
              <div className="tools">
                <div className="filters" role="group" aria-label="Filter by category">
                  <button
                    className="pill"
                    type="button"
                    aria-pressed={categoryId === null}
                    onClick={() => setCategoryId(null)}
                  >
                    Everything
                  </button>
                  {categories.map((category) => (
                    <button
                      className="pill"
                      type="button"
                      key={category.id}
                      aria-pressed={categoryId === category.id}
                      onClick={() => setCategoryId(category.id)}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
                <div className="search">
                  <label htmlFor="product-search">Find</label>
                  <input
                    id="product-search"
                    type="search"
                    value={term}
                    placeholder="keyboard, lamp, code"
                    onChange={(event) => setTerm(event.target.value)}
                  />
                </div>
              </div>

              {status === 'error' ? (
                <div className="notice notice--error" role="alert" style={{ marginBottom: 'var(--space-md)' }}>
                  The case did not open. {error}{' '}
                  <button
                    className="link"
                    type="button"
                    onClick={() => setAttempt((n) => n + 1)}
                    style={{ background: 'none', border: 0, cursor: 'pointer', font: 'inherit' }}
                  >
                    Try again
                  </button>
                </div>
              ) : null}

              {status === 'loading' ? (
                <div className="case" aria-busy="true" aria-label="Loading the case">
                  {[0, 1, 2, 3, 4].map((index) => (
                    <div className="tile tile--skeleton" key={index} aria-hidden="true" />
                  ))}
                </div>
              ) : null}

              {status === 'ready' && products.length === 0 ? (
                <div className="empty">
                  <h2>Nothing in the case matches that</h2>
                  <p>
                    {query
                      ? `No lot matches “${query}”. Try a shorter word.`
                      : 'This category is empty right now.'}
                  </p>
                  <button
                    className="pill"
                    type="button"
                    onClick={() => {
                      setTerm('');
                      setQuery('');
                      setCategoryId(null);
                    }}
                  >
                    Clear the filters
                  </button>
                </div>
              ) : null}

              {status === 'ready' && products.length > 0 ? (
                <div className="case">
                  {products.map((product) => {
                    const lead = product.id === leadId;
                    return (
                      <Link
                        className={lead ? 'tile tile--lead' : 'tile'}
                        key={product.id}
                        to={`/product/${product.id}`}
                      >
                        {product.imageUrl ? (
                          <span className="tile__media">
                            <img src={product.imageUrl} alt="" loading="lazy" decoding="async" />
                          </span>
                        ) : null}
                        <span className="tile__head">
                          <span className="tile__name">{product.name}</span>
                          <span className="tile__meta">
                            {categoryNames.get(product.categoryId) ?? 'Uncategorised'}
                            {product.stockQuantity > 0
                              ? `, ${product.stockQuantity} in stock`
                              : ', out of stock'}
                          </span>
                          {product.description ? (
                            <span className="tile__desc">{product.description}</span>
                          ) : null}
                        </span>
                        <span className="tile__foot">
                          <span className="tile__price">{money(product.price)}</span>
                          <span className="tile__mark">
                            <Glyph name={product.name} label="" />
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                  <div className="tile tile--statement">
                    <p>Everything in the case is counted, priced and ready to leave the shop.</p>
                    <span className="tile__meta">
                      {total} {total === 1 ? 'lot' : 'lots'} this week
                    </span>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      <section className="statement">
        <div className="container">
          <StatementLine text="A shop for the desk, priced plainly and counted honestly." />
        </div>
      </section>

      <section className="how" id="how">
        <div className="container">
          <h2>How it works</h2>
          <ol className="steps">
            <li>
              <h3>Open the case</h3>
              <p>Every lot shows its price and how many are on the shelf.</p>
            </li>
            <li>
              <h3>Pack it</h3>
              <p>Set the quantity and change your mind as often as you like; the total follows.</p>
            </li>
            <li>
              <h3>Sign in to keep it</h3>
              <p>Your case is kept with your account, so it is still there when you come back.</p>
            </li>
          </ol>
        </div>
      </section>
    </>
  );
}
