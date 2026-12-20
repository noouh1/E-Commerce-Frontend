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
    <header className="site-header">
      <div className="container header-inner">
        <Link className="wordmark" to="/">
          Vitrine <span>price list, winter 2026</span>
        </Link>
        <nav className="nav" aria-label="Main">
          <Link className="nav__shop" to="/" aria-current={location.pathname === '/' ? 'page' : undefined}>
            Shop
          </Link>
          <Link to="/cart" aria-current={onCart ? 'page' : undefined}>
            Cart
            {itemCount > 0 ? (
              <span className="count" aria-label={`${itemCount} items in cart`}>
                {itemCount}
              </span>
            ) : null}
          </Link>
          {session ? (
            <button type="button" onClick={signOut}>
              Sign out
            </button>
          ) : (
            <Link to="/signin" aria-current={onSignIn ? 'page' : undefined}>
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
