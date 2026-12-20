import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';

export function SiteHeader() {
  const { session, signOut } = useAuth();
  const { itemCount } = useCart();
  const location = useLocation();
  const onCart = location.pathname.startsWith('/cart');
  const onSignIn = location.pathname.startsWith('/signin');

  return (
    <div className="nav-wrap">
      <div className="container">
        <header className="nav">
          <Link className="wordmark" to="/" aria-label="Vitrine, home">
            Vitrine<span>.</span>
          </Link>
          <nav className="nav__links" aria-label="Main">
            <Link
              className="nav__link nav__link--shop"
              to="/"
              aria-current={location.pathname === '/' ? 'page' : undefined}
            >
              The case
            </Link>
            <Link className="nav__link" to="/cart" aria-current={onCart ? 'page' : undefined}>
              Case
              <span className="nav__count">{itemCount}</span>
            </Link>
            {session ? (
              <button className="nav__link" type="button" onClick={signOut}>
                Sign out
              </button>
            ) : (
              <Link className="nav__link" to="/signin" aria-current={onSignIn ? 'page' : undefined}>
                Sign in
              </Link>
            )}
          </nav>
        </header>
      </div>
    </div>
  );
}
