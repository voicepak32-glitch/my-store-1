import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronRight, SearchX } from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { ProductCard } from '../../components/common/ProductCard';
import { SEO } from '../../components/common/SEO';
import { useStore } from '../../context/StoreContext';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'bestsellers' | 'newest';

export const CatalogListPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { db, language } = useStore();

  const initialSort = (searchParams.get('sort') as SortOption) || 'featured';
  const query = searchParams.get('q') || '';

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const activeCategory = useMemo(
    () => (slug ? db.categories.find((c) => c.slug === slug && c.is_active) ?? null : null),
    [db.categories, slug],
  );

  const filteredProducts = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const min = minPrice ? Number(minPrice) : 0;
    const max = maxPrice ? Number(maxPrice) : Infinity;

    const list = db.products.filter((p) => {
      if (!p.is_active) return false;
      if (activeCategory && p.category_id !== activeCategory.id) return false;
      if (!activeCategory && selectedCategoryId !== 'all' && p.category_id !== selectedCategoryId) {
        return false;
      }
      if (qLower) {
        const hay = `${p.name} ${p.name_ur ?? ''} ${p.brand ?? ''} ${p.short_description ?? ''} ${p.sku ?? ''}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      if (p.price < min || p.price > max) return false;
      if (inStockOnly && p.track_inventory && p.stock_quantity <= 0) return false;
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'bestsellers':
        sorted.sort((a, b) => Number(b.is_best_seller) - Number(a.is_best_seller));
        break;
      case 'newest':
        sorted.sort((a, b) => Number(b.is_new_arrival ?? false) - Number(a.is_new_arrival ?? false));
        break;
      default:
        sorted.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
    }
    return sorted;
  }, [db.products, activeCategory, selectedCategoryId, query, minPrice, maxPrice, inStockOnly, sortBy]);

  const clearFilters = () => {
    setSelectedCategoryId('all');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSortBy('featured');
    if (query) {
      setSearchParams({});
    }
  };

  const renderFilters = () => (
    <div className="flex flex-col gap-6">
      {!activeCategory && (
        <div>
          <h3 className="text-label-md font-bold text-on-surface mb-2.5">Category</h3>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`text-start px-3 py-1.5 rounded-lg text-sm transition-colors ${
                selectedCategoryId === 'all'
                  ? 'bg-primary text-white font-semibold'
                  : 'hover:bg-surface-container text-on-surface-variant'
              }`}
            >
              All Categories
            </button>
            {db.categories
              .filter((c) => c.is_active)
              .map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`text-start px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    selectedCategoryId === cat.id
                      ? 'bg-primary text-white font-semibold'
                      : 'hover:bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {language === 'ur' && cat.name_ur ? cat.name_ur : cat.name}
                </button>
              ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-label-md font-bold text-on-surface mb-2.5">Price Range (PKR)</h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min Rs."
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-1.5 text-sm"
          />
          <input
            type="number"
            min={0}
            placeholder="Max Rs."
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-1.5 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="flex items-center gap-2.5 cursor-pointer text-sm text-on-surface">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded border-outline text-secondary focus:ring-secondary w-4 h-4"
          />
          <span>In Stock Only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={clearFilters}
        className="w-full py-2 px-3 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <StorefrontShell>
      <SEO title={activeCategory ? (activeCategory.seo_title || `${activeCategory.name} | ${db.settings.store_name}`) : query ? `Search: ${query} | ${db.settings.store_name}` : `Shop All Products | ${db.settings.store_name}`} description={activeCategory?.seo_description || (activeCategory ? `Shop ${activeCategory.name} products with Cash on Delivery across Pakistan.` : `Browse products across categories with Cash on Delivery across Pakistan.`)} canonicalPath={activeCategory ? `/category/${activeCategory.slug}` : '/search'} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-on-surface-variant mb-4">
          <Link to="/" className="hover:text-primary">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 rtl-flip" />
          <span className="text-on-surface font-medium">
            {activeCategory
              ? language === 'ur' && activeCategory.name_ur
                ? activeCategory.name_ur
                : activeCategory.name
              : query
              ? `Search: "${query}"`
              : 'All Products'}
          </span>
        </nav>

        {/* Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-outline-variant mb-8">
          <div>
            <h1 className="text-headline-lg text-on-surface">
              {activeCategory
                ? language === 'ur' && activeCategory.name_ur
                  ? activeCategory.name_ur
                  : activeCategory.name
                : query
                ? `Results for "${query}"`
                : 'Catalog'}
            </h1>
            <p className="text-body-sm text-on-surface-variant mt-1">
              {activeCategory?.description || `${filteredProducts.length} product(s) found`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm font-medium"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="bg-surface-container-lowest border border-outline-variant rounded-lg px-3.5 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="featured">Sort: Featured</option>
              <option value="bestsellers">Sort: Best Sellers</option>
              <option value="newest">Sort: New Arrivals</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sticky top-28">
              {renderFilters()}
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {filteredProducts.length === 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-12 text-center flex flex-col items-center gap-3">
                <SearchX className="w-10 h-10 text-outline" />
                <h2 className="text-headline-sm text-on-surface">No products matched your filters</h2>
                <p className="text-body-sm text-on-surface-variant max-w-md">
                  Try clearing your search term, expanding the PKR price range, or browsing another category.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-2 bg-secondary text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-[#00553e]"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex lg:hidden">
          <div className="w-80 max-w-[85vw] bg-surface-container-lowest h-full p-5 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-outline-variant">
              <h2 className="text-headline-sm text-on-surface">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderFilters()}
          </div>
          <div className="flex-1" onClick={() => setMobileFilterOpen(false)} />
        </div>
      )}
    </StorefrontShell>
  );
};
