import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <section className="container cart">
      <div className="empty">
        <h2>That page is not in the shop</h2>
        <p>The address does not match a product or a page in this storefront.</p>
        <Link className="btn" to="/">
          Back to the case
        </Link>
      </div>
    </section>
  );
}
