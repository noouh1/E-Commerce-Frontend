import { Link } from 'react-router-dom';
import type { Product } from '../lib/api';
import { money } from '../lib/format';
import { ProductArt } from './ProductArt';

export function ProductCard({ product, categoryName }: { product: Product; categoryName?: string }) {
  const stock =
    product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of stock';

  return (
    <Link className="product-card" to={`/product/${product.id}`}>
      <ProductArt name={product.name} />
      <div className="product-card__body">
        <span className="product-card__name">{product.name}</span>
        <span className="product-card__meta">
          {categoryName ?? 'Uncategorised'} · {stock}
        </span>
        <span className="price product-card__price">{money(product.price)}</span>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return <div className="skeleton skeleton-card" aria-hidden="true" />;
}
