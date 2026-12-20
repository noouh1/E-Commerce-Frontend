import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isConfigured, listCategories, listProducts, type Category, type Product } from '../lib/api';
import { money, plural } from '../lib/format';
import { useAuth } from '../lib/auth';
import { ApiSetup } from '../components/ApiSetup';
import { ProductArt } from '../components/ProductArt';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { TaglineReveal } from '../components/TaglineReveal';

type Status = 'loading' | 'ready' | 'error';

export function Home() {
  const { session } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [featured, setFeatured] = useState<Product[]>([]);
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
    listProducts({ pageSize: 3 })
      .then((page) => setFeatured(page.items))
      .catch(() => setFeatured([]));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(term.trim()), 300);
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
        setError(caught instanceof Error ? caught.message : 'The API did not answer.');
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

  const activeName = categoryId ? categoryNames.get(categoryId) : undefined;

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1 className="display-1">Objects worth keeping.</h1>
            <p className="lede">
              Everyday things for the desk, the shelf and the room. Prices, stock and carts are read
              from the E-Commerce API, not from mock data.
            </p>
            <div className="actions">
              <a className="btn btn--primary" href="#shop">
                Browse the shelf
              </a>
              <Link className="btn btn--secondary" to={session ? '/cart' : '/signin'}>
                {session ? 'Open your cart' : 'Sign in to shop'}
              </Link>
            </div>
          </div>
          <div className="hero-shelf" aria-label="A few things on the shelf">
            {featured.length > 0
              ? featured.map((product) => (
                  <Link className="mini" key={product.id} to={`/product/${product.id}`}>
                    <ProductArt name={product.name} />
                    <span className="mini-name">{product.name}</span>
                    <span className="mini-price">{money(product.price)}</span>
                  </Link>
                ))
              : isConfigured
                ? [0, 1, 2].map((index) => (
                    <div className="skeleton" key={index} style={{ height: 148 }} aria-hidden="true" />
                  ))
                : null}
          </div>
        </div>
      </section>

      <section className="section section--ruled" id="shop">
        <div className="container">
          <div className="section-head">
            <h2 className="display-2">The shelf</h2>
            <p className="note">
              {status === 'ready'
                ? `${total} ${plural(total, 'product', 'products')}${
                    activeName ? ` in ${activeName}` : ''
                  }${query ? ` matching “${query}”` : ''}`
                : ''}
            </p>
          </div>

          {!isConfigured ? (
            <ApiSetup />
          ) : (
            <>
              <div className="filters" role="group" aria-label="Filter by category">
                <button
                  type="button"
                  className="chip"
                  aria-pressed={categoryId === null}
                  onClick={() => setCategoryId(null)}
                >
                  All
                </button>
                {categories.map((category) => (
                  <button
                    type="button"
                    className="chip"
                    key={category.id}
                    aria-pressed={categoryId === category.id}
                    onClick={() => setCategoryId(category.id)}
                  >
                    {category.name}
                  </button>
                ))}
              </div>

              <div className="field" style={{ maxWidth: 360, marginBottom: 24 }}>
                <label htmlFor="product-search">Search products</label>
                <input
                  id="product-search"
                  type="search"
                  value={term}
                  placeholder="Try keyboard or lamp"
                  onChange={(event) => setTerm(event.target.value)}
                />
              </div>

              {status === 'error' ? (
                <div className="notice notice--error" role="alert">
                  <strong>The shelf did not load.</strong> {error}{' '}
                  <button className="btn btn--ghost btn--small" type="button" onClick={() => setAttempt((n) => n + 1)}>
                    Try again
                  </button>
                </div>
              ) : null}

              {status === 'loading' ? (
                <div className="product-grid" aria-busy="true" aria-label="Loading products">
                  <ProductCardSkeleton />
                  <ProductCardSkeleton />
                  <ProductCardSkeleton />
                </div>
              ) : null}

              {status === 'ready' && products.length === 0 ? (
                <div className="empty">
                  <h3>Nothing matches that yet</h3>
                  <p>
                    {query
                      ? `No product in the API matches “${query}”. Try a shorter word.`
                      : 'This category has no products in the API right now.'}
                  </p>
                  <button
                    className="btn btn--secondary btn--small"
                    type="button"
                    onClick={() => {
                      setTerm('');
                      setQuery('');
                      setCategoryId(null);
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              ) : null}

              {status === 'ready' && products.length > 0 ? (
                <div className="product-grid">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      categoryName={categoryNames.get(product.categoryId)}
                    />
                  ))}
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      <section className="section tagline">
        <div className="container">
          <TaglineReveal text="Every price, every cart line and every total on this page is read back from the server." />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2 className="display-2">Under the shelf</h2>
            <p className="note">What this storefront is talking to</p>
          </div>
          <dl className="fact-grid">
            <div className="fact">
              <dt>API</dt>
              <dd>ASP.NET Core 8, four layers, MediatR commands and queries.</dd>
            </div>
            <div className="fact">
              <dt>Sign in</dt>
              <dd>JWT bearer tokens, issued at login and sent with every cart call.</dd>
            </div>
            <div className="fact">
              <dt>Validation</dt>
              <dd>FluentValidation runs in a pipeline behaviour before each handler.</dd>
            </div>
            <div className="fact">
              <dt>Data</dt>
              <dd>EF Core on SQL Server, with each cart owned by its user id.</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2 className="display-2">How the cart works</h2>
          </div>
          <div className="steps">
            <div className="step">
              <span className="step__number">1</span>
              <h3>Browse the shelf</h3>
              <p>Products and categories arrive from the API, with live price and stock.</p>
            </div>
            <div className="step">
              <span className="step__number">2</span>
              <h3>Add what you want</h3>
              <p>Each add posts the product and quantity to the cart endpoints on the API.</p>
            </div>
            <div className="step">
              <span className="step__number">3</span>
              <h3>Sign in to keep it</h3>
              <p>Your cart belongs to your account, so it is still there the next time you sign in.</p>
            </div>
          </div>
          <p className="note" style={{ marginTop: 24, maxWidth: '62ch' }}>
            There is no checkout here: the API has no orders or payments endpoints, so this storefront
            stops at the cart rather than faking one.
          </p>
        </div>
      </section>
    </>
  );
}
