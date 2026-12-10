import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, Star } from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import { formatPKR } from '../../lib/currency';

export const WishlistPage: React.FC = () => {
  const { db, session, t, toggleWishlist, addToCart, showToast } = useStore();

  const savedProducts = db.products.filter((p) => session.wishlist.includes(p.id) && p.is_active);

  const handleAddAllToCart = () => {
    if (!savedProducts.length) return;
    let count = 0;
    for (const p of savedProducts) {
      const v = p.variants.find((vr) => vr.is_active) ?? null;
      const avail = v ? v.stock_quantity : p.stock_quantity;
      if (!p.track_inventory || avail > 0) {
        addToCart(p.id, v?.id ?? null, 1);
        count += 1;
      }
    }
    if (count > 0) {
      showToast(`Added ${count} item(s) to cart.`, 'success');
    }
  };

  return (
    <StorefrontShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-headline-lg text-primary">{t.myWishlist}</h1>
            <p className="text-body-sm text-on-surface-variant">
              Manage your saved items across electronics, fashion, groceries, and home living.
            </p>
          </div>
          {savedProducts.length > 0 && (
            <button
              type="button"
              onClick={handleAddAllToCart}
              className="bg-secondary hover:bg-[#00553e] text-white px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Add All to Cart</span>
            </button>
          )}
        </div>

        {savedProducts.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-12 text-center flex flex-col items-center gap-3">
            <Heart className="w-10 h-10 text-outline" />
            <h2 className="text-headline-sm text-on-surface">Your wishlist is empty</h2>
            <p className="text-body-md text-on-surface-variant max-w-md">
              Tap the heart icon on any product to bookmark it here for quick ordering later.
            </p>
            <Link
              to="/search"
              className="mt-2 bg-secondary text-white px-5 py-2.5 rounded-lg text-sm font-semibold"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedProducts.map((product) => {
              const cat = db.categories.find((c) => c.id === product.category_id);
              const img =
                product.images.find((i) => i.is_primary)?.storage_path ??
                product.images[0]?.storage_path;
              const firstVar = product.variants.find((v) => v.is_active) ?? null;
              const avail = firstVar ? firstVar.stock_quantity : product.stock_quantity;
              const isOut = product.track_inventory && avail <= 0;

              return (
                <div
                  key={product.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col justify-between shadow-sm"
                >
                  <div className="relative h-56 bg-surface-container">
                    <span className="absolute bottom-3 start-3 bg-surface/95 text-on-surface px-2.5 py-1 rounded text-xs font-semibold">
                      {cat?.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label="Remove from wishlist"
                      className="absolute top-3 end-3 bg-surface/90 hover:bg-surface p-2 rounded-full text-error shadow-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Link to={`/product/${product.slug}`} className="block w-full h-full">
                      <ResilientImage
                        src={img}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                  </div>

                  <div className="p-5 flex flex-col gap-3">
                    <div className="flex items-center gap-1 text-amber-500 text-xs">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span className="text-on-surface-variant">({product.rating_count ?? 24})</span>
                    </div>
                    <Link
                      to={`/product/${product.slug}`}
                      className="font-headline-sm text-on-surface hover:text-secondary line-clamp-1"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-secondary font-medium">
                      {isOut ? 'Out of Stock' : avail <= product.low_stock_threshold ? 'Low Stock' : 'In Stock'}
                    </p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-extrabold text-primary">
                        {formatPKR(product.price)}
                      </span>
                      {product.compare_at_price && product.compare_at_price > product.price && (
                        <span className="text-xs text-on-surface-variant line-through">
                          {formatPKR(product.compare_at_price)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={isOut}
                      onClick={() => addToCart(product.id, firstVar?.id ?? null, 1)}
                      className="w-full bg-secondary hover:bg-[#00553e] disabled:bg-surface-container-high disabled:text-on-surface-variant text-white font-semibold py-2.5 rounded-lg text-sm flex items-center justify-center gap-2"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>{t.addToCart}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StorefrontShell>
  );
};
