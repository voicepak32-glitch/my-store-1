import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, X, ShoppingCart } from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import { formatPKR } from '../../lib/currency';

export const ComparePage: React.FC = () => {
  const navigate = useNavigate();
  const { db, session, toggleCompare, clearCompare, addToCart } = useStore();

  const comparedProducts = db.products.filter(
    (p) => session.compareIds.includes(p.id) && p.is_active,
  );
  const availableToAdd = db.products.filter(
    (p) => !session.compareIds.includes(p.id) && p.is_active,
  );

  const allSpecKeys = Array.from(
    new Set(comparedProducts.flatMap((p) => Object.keys(p.specs ?? {}))),
  );

  return (
    <StorefrontShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-headline-lg text-primary">Product Comparison</h1>
            <p className="text-body-sm text-on-surface-variant">
              Compare up to 3 products side-by-side by PKR pricing, availability, and specifications.
            </p>
          </div>
          {comparedProducts.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="border border-outline-variant text-on-surface px-4 py-2 rounded-lg text-sm font-medium hover:bg-surface-container"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Add Product Selector if < 3 */}
        {comparedProducts.length < 3 && availableToAdd.length > 0 && (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-on-surface">
              Add product to compare ({comparedProducts.length}/3):
            </span>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) toggleCompare(e.target.value);
              }}
              className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm min-w-[240px]"
            >
              <option value="">Select a product...</option>
              {availableToAdd.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatPKR(p.price)})
                </option>
              ))}
            </select>
          </div>
        )}

        {comparedProducts.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-12 text-center flex flex-col items-center gap-3">
            <ArrowLeftRight className="w-10 h-10 text-outline" />
            <h2 className="text-headline-sm text-on-surface">No products selected to compare</h2>
            <p className="text-body-md text-on-surface-variant">
              Use the compare button on any product card or the dropdown above to compare specs.
            </p>
            <Link to="/search" className="bg-secondary text-white px-5 py-2.5 rounded-lg text-sm font-semibold">
              Browse Catalog
            </Link>
          </div>
        ) : (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-x-auto shadow-sm">
            <table className="w-full text-start border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  <th className="p-4 text-start text-xs font-bold uppercase text-on-surface-variant w-44">
                    Feature
                  </th>
                  {comparedProducts.map((prod) => {
                    const img =
                      prod.images.find((i) => i.is_primary)?.storage_path ??
                      prod.images[0]?.storage_path;
                    return (
                      <th key={prod.id} className="p-4 text-start align-top min-w-[200px]">
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <Link to={`/product/${prod.slug}`} className="w-20 h-20 rounded-lg overflow-hidden border border-outline-variant block shrink-0">
                            <ResilientImage src={img} alt={prod.name} className="w-full h-full object-cover" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleCompare(prod.id)}
                            aria-label={`Remove ${prod.name}`}
                            className="p-1 text-on-surface-variant hover:text-error"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <Link
                          to={`/product/${prod.slug}`}
                          className="font-semibold text-sm text-on-surface hover:text-secondary line-clamp-2"
                        >
                          {prod.name}
                        </Link>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-sm">
                <tr>
                  <td className="p-4 font-semibold text-on-surface-variant">Price (PKR)</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 font-extrabold text-primary text-base">
                      {formatPKR(p.price)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-on-surface-variant">Brand</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4">
                      {p.brand || 'YOUR STORE'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-on-surface-variant">Availability</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4">
                      {p.stock_quantity > 0 ? (
                        <span className="text-secondary font-medium">In Stock ({p.stock_quantity})</span>
                      ) : (
                        <span className="text-error font-medium">Out of Stock</span>
                      )}
                    </td>
                  ))}
                </tr>
                {allSpecKeys.map((key) => (
                  <tr key={key}>
                    <td className="p-4 font-semibold text-on-surface-variant">{key}</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="p-4 text-on-surface">
                        {p.specs?.[key] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="p-4 font-semibold text-on-surface-variant">Actions</td>
                  {comparedProducts.map((p) => {
                    const firstVar = p.variants.find((v) => v.is_active) ?? null;
                    return (
                      <td key={p.id} className="p-4">
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/checkout?product=${p.id}${firstVar ? `&variant=${firstVar.id}` : ''}&qty=1`,
                              )
                            }
                            className="bg-primary text-white text-xs font-semibold py-2 px-3 rounded-lg"
                          >
                            Order Now
                          </button>
                          <button
                            type="button"
                            onClick={() => addToCart(p.id, firstVar?.id ?? null, 1)}
                            className="bg-secondary text-white text-xs font-semibold py-2 px-3 rounded-lg inline-flex items-center justify-center gap-1"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            Add to Cart
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </StorefrontShell>
  );
};
