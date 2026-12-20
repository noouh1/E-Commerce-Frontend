import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <section className="container cart-page">
      <div className="empty">
        <h3>That page is not on the shelf</h3>
        <p>The address does not match a product or a page in this storefront.</p>
        <Link className="btn btn--primary" to="/">
          Back to the shelf
        </Link>
      </div>
    </section>
  );
}
