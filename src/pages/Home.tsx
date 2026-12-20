import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isConfigured, listCategories, listProducts, type Category, type Product } from '../lib/api';
import { money, plural } from '../lib/format';
import { useAuth } from '../lib/auth';
import { ApiSetup } from '../components/ApiSetup';
import { Glyph } from '../components/ProductArt';
import { TaglineReveal } from '../components/TaglineReveal';

type Status = 'loading' | 'ready' | 'error';

function pad(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function Home() {
  const { session } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [featured, setFeatured] = useState<Product | null>(null);
  const [preview, setPreview] = useState<Product | null>(null);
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
    listProducts({ pageSize: 60 })
      .then((page) => setFeatured(page.items[0] ?? null))
      .catch(() => setFeatured(null));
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
        setPreview(page.items[1] ?? page.items[0] ?? null);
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
  const shown = preview ?? products[0] ?? null;

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="hero-label">
              <span>Catalogue</span>
              <span aria-hidden="true">·</span>
              <span>{status === 'ready' ? `${total} ${plural(total, 'item', 'items')}` : 'reading the API'}</span>
            </p>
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
          {featured ? (
            <Link className="plate" to={`/product/${featured.id}`}>
              <div className="plate__art">
                <Glyph name={featured.name} />
              </div>
              <div className="plate__foot">
                <span className="plate__name">{featured.name}</span>
                <span className="plate__price">{money(featured.price)}</span>
              </div>
            </Link>
          ) : (
            <div className="skeleton" style={{ aspectRatio: '5 / 4' }} aria-hidden="true" />
          )}
        </div>
      </section>

      <section className="section" id="shop">
        <div className="container">
          <div className="section-head">
            <h2 className="display-2">The shelf</h2>
            <p className="note">
              {status === 'ready'
                ? `${total} ${plural(total, 'product', 'products')}${activeName ? ` in ${activeName}` : ''}${
                    query ? ` matching “${query}”` : ''
                  }`
                : ''}
            </p>
          </div>

          {!isConfigured ? (
            <ApiSetup />
          ) : (
            <>
              <div className="menu-tabs" role="group" aria-label="Filter by category">
                <button type="button" aria-pressed={categoryId === null} onClick={() => setCategoryId(null)}>
                  Everything
                </button>
                {categories.map((category) => (
                  <button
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
                <label htmlFor="product-search" className="note">
                  Search
                </label>
                <input
                  id="product-search"
                  type="search"
                  value={term}
                  placeholder="keyboard, lamp, code"
                  onChange={(event) => setTerm(event.target.value)}
                />
              </div>

              {status === 'error' ? (
                <div className="notice notice--error" role="alert">
                  <strong>The shelf did not load.</strong> {error}{' '}
                  <button
                    className="btn btn--ghost btn--small"
                    type="button"
                    onClick={() => setAttempt((n) => n + 1)}
                  >
                    Try again
                  </button>
                </div>
              ) : null}

              {status === 'loading' ? (
                <div className="index" aria-busy="true" aria-label="Loading products">
                  {[0, 1, 2, 3].map((index) => (
                    <div className="skeleton skeleton-row" key={index} aria-hidden="true" />
                  ))}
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
                <div className="index-layout">
                  <div className="index">
                    {products.map((product, index) => (
                      <Link
                        className="index__row"
                        key={product.id}
                        to={`/product/${product.id}`}
                        onMouseEnter={() => setPreview(product)}
                        onFocus={() => setPreview(product)}
                      >
                        <span className="index__num">{pad(index)}</span>
                        <span className="index__thumb" aria-hidden="true">
                          <Glyph name={product.name} label="" />
                        </span>
                        <span>
                          <span className="index__name">{product.name}</span>
                          <span className="index__meta">
                            {categoryNames.get(product.categoryId) ?? 'Uncategorised'} ·{' '}
                            {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'out of stock'}
                          </span>
                        </span>
                        <span className="index__price">{money(product.price)}</span>
                      </Link>
                    ))}
                  </div>

                  {shown ? (
                    <div className="index-preview">
                      <Link className="plate" to={`/product/${shown.id}`}>
                        <div className="plate__art">
                          <Glyph name={shown.name} />
                        </div>
                        <div className="plate__foot">
                          <span className="plate__name">{shown.name}</span>
                          <span className="plate__price">{money(shown.price)}</span>
                        </div>
                      </Link>
                      <p className="note" style={{ marginTop: 12 }}>
                        {shown.description ?? 'No description in the API for this product.'}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      <section className="tagline">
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
          <dl className="spec-rows">
            <div className="spec-row">
              <dt>API</dt>
              <dd>ASP.NET Core 8, four layers, MediatR commands and queries.</dd>
            </div>
            <div className="spec-row">
              <dt>Sign in</dt>
              <dd>JWT bearer tokens, issued at login and sent with every cart call.</dd>
            </div>
            <div className="spec-row">
              <dt>Validation</dt>
              <dd>FluentValidation runs in a pipeline behaviour before each handler.</dd>
            </div>
            <div className="spec-row">
              <dt>Data</dt>
              <dd>EF Core on SQL Server, with each cart owned by its user id.</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section section--last">
        <div className="container">
          <div className="section-head">
            <h2 className="display-2">How the cart works</h2>
          </div>
          <div className="steps">
            <div className="step">
              <span className="step__number">01</span>
              <div>
                <h3>Browse the shelf</h3>
                <p>Products and categories arrive from the API, with live price and stock.</p>
              </div>
            </div>
            <div className="step">
              <span className="step__number">02</span>
              <div>
                <h3>Add what you want</h3>
                <p>Each add posts the product and quantity to the cart endpoints on the API.</p>
              </div>
            </div>
            <div className="step">
              <span className="step__number">03</span>
              <div>
                <h3>Sign in to keep it</h3>
                <p>Your cart belongs to your account, so it is still there the next time you sign in.</p>
              </div>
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
