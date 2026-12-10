import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Save, Upload, Star, Loader2 } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import { createUuid } from '../../services/supabase.service';
import type { Product, ProductImage, ProductVariant } from '../../types/database';

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const AdminProductEditorPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { db, upsertProduct, uploadProductImage, supabaseEnabled, showToast } = useStore();

  const existing = id ? db.products.find((p) => p.id === id) ?? null : null;
  const isEditing = Boolean(existing);

  const [name, setName] = useState(existing?.name || '');
  const [nameUr, setNameUr] = useState(existing?.name_ur || '');
  const [slug, setSlug] = useState(existing?.slug || '');
  const [categoryId, setCategoryId] = useState(
    existing?.category_id || db.categories[0]?.id || '',
  );
  const [sku, setSku] = useState(existing?.sku || '');
  const [brand, setBrand] = useState(existing?.brand || '');
  const [price, setPrice] = useState(existing?.price ?? 1500);
  const [compareAtPrice, setCompareAtPrice] = useState<string>(
    existing?.compare_at_price ? String(existing.compare_at_price) : '',
  );
  const [stockQty, setStockQty] = useState(existing?.stock_quantity ?? 20);
  const [lowThreshold, setLowThreshold] = useState(existing?.low_stock_threshold ?? 5);
  const [shortDesc, setShortDesc] = useState(existing?.short_description || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [images, setImages] = useState<ProductImage[]>(() =>
    existing?.images ? [...existing.images].sort((a, b) => a.sort_order - b.sort_order) : [],
  );
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(existing?.is_active ?? true);
  const [isFeatured, setIsFeatured] = useState(existing?.is_featured ?? false);
  const [isBestSeller, setIsBestSeller] = useState(existing?.is_best_seller ?? false);
  const [isNewArrival, setIsNewArrival] = useState(existing?.is_new_arrival ?? true);

  const [variants, setVariants] = useState<ProductVariant[]>(existing?.variants || []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadError(null);
    setUploadingImage(true);
    try {
      const nowIso = new Date().toISOString();
      const uploaded: ProductImage[] = [];

      for (const file of files) {
        const res = await uploadProductImage(file, 'products', slug || name || 'product');
        if (!res.ok || !res.publicUrl) {
          setUploadError(res.error || `Failed to upload ${file.name}.`);
          showToast(res.error || `Upload failed for ${file.name}.`, 'error');
          continue;
        }
        uploaded.push({
          id: createUuid(),
          product_id: existing?.id || 'pending',
          storage_path: res.publicUrl,
          alt_text: name.trim() || file.name,
          sort_order: images.length + uploaded.length + 1,
          is_primary: images.length === 0 && uploaded.length === 0,
          created_at: nowIso,
        });
      }

      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded]);
        showToast(`Uploaded ${uploaded.length} image(s) to product-images storage.`, 'success');
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddImageUrl = () => {
    const clean = manualImageUrl.trim();
    if (!clean) return;
    if (clean.startsWith('data:')) {
      setUploadError('Base64 data URLs are not allowed. Upload a file or enter an HTTPS/public URL.');
      return;
    }
    setUploadError(null);
    const nowIso = new Date().toISOString();
    setImages((prev) => [
      ...prev,
      {
        id: createUuid(),
        product_id: existing?.id || 'pending',
        storage_path: clean,
        alt_text: name.trim() || 'Product image',
        sort_order: prev.length + 1,
        is_primary: prev.length === 0,
        created_at: nowIso,
      },
    ]);
    setManualImageUrl('');
  };

  const handleSetPrimaryImage = (imgId: string) => {
    setImages((prev) =>
      prev.map((img) => ({
        ...img,
        is_primary: img.id === imgId,
      })),
    );
  };

  const handleRemoveImage = (imgId: string) => {
    setImages((prev) => {
      const filtered = prev.filter((img) => img.id !== imgId);
      if (filtered.length > 0 && !filtered.some((img) => img.is_primary)) {
        filtered[0] = { ...filtered[0], is_primary: true };
      }
      return filtered.map((img, i) => ({ ...img, sort_order: i + 1 }));
    });
  };

  const handleAddVariant = () => {
    const nowIso = new Date().toISOString();
    setVariants((prev) => [
      ...prev,
      {
        id: createUuid(),
        product_id: existing?.id || 'new',
        sku: `${sku || 'YS'}-V${prev.length + 1}`,
        label: 'Standard Option',
        attributes: { Option: 'Standard' },
        price_adjustment: 0,
        stock_quantity: 10,
        is_active: true,
        created_at: nowIso,
        updated_at: nowIso,
      },
    ]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nowIso = new Date().toISOString();
    const prodId = existing?.id || createUuid();
    const finalVariants = variants.map((v) => ({
      ...v,
      product_id: prodId,
      attributes: { Option: v.label },
    }));
    const computedStock =
      finalVariants.length > 0
        ? finalVariants.reduce((sum, v) => sum + v.stock_quantity, 0)
        : Number(stockQty);

    const normalizedImages = images.map((img, idx) => ({
      ...img,
      product_id: prodId,
      alt_text: img.alt_text || name.trim(),
      sort_order: idx + 1,
      is_primary: images.some((x) => x.is_primary) ? img.is_primary : idx === 0,
    }));

    const product: Product = {
      id: prodId,
      category_id: categoryId || null,
      name: name.trim(),
      name_ur: nameUr.trim() || undefined,
      slug: slug.trim() || slugify(name),
      sku: sku.trim() || null,
      brand: brand.trim() || null,
      short_description: shortDesc.trim() || null,
      description: description.trim() || null,
      price: Math.max(0, Number(price)),
      compare_at_price: compareAtPrice ? Number(compareAtPrice) : null,
      stock_quantity: Math.max(0, computedStock),
      track_inventory: true,
      low_stock_threshold: Math.max(1, Number(lowThreshold)),
      weight_grams: existing?.weight_grams ?? 400,
      is_active: isActive,
      is_featured: isFeatured,
      is_best_seller: isBestSeller,
      is_new_arrival: isNewArrival,
      badge_text: existing?.badge_text ?? null,
      rating_avg: existing?.rating_avg ?? 4.8,
      rating_count: existing?.rating_count ?? 1,
      specs: existing?.specs ?? { Brand: brand || 'YOUR STORE' },
      seo_title: `${name.trim()} | ${db.settings.store_name}`,
      seo_description: shortDesc.trim() || null,
      images: normalizedImages,
      variants: finalVariants,
      created_at: existing?.created_at || nowIso,
      updated_at: nowIso,
    };

    upsertProduct(product);
    navigate('/admin/products');
  };

  return (
    <AdminShell title={isEditing ? `Edit ${existing?.name}` : 'Add New Product'}>
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-primary"
          >
            <ArrowLeft className="w-4 h-4 rtl-flip" />
            <span>Back to Products</span>
          </Link>
          <button
            type="submit"
            className="bg-secondary hover:bg-[#00553e] text-white px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Product</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-4">
              <h2 className="font-headline-sm text-primary">Basic Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!isEditing) setSlug(slugify(e.target.value));
                    }}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Urdu Title (Optional)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={nameUr}
                    onChange={(e) => setNameUr(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Slug *</label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">SKU</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Brand</label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Short Summary</label>
                <input
                  type="text"
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Full Description</label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-primary">Variants</h2>
                <button
                  type="button"
                  onClick={handleAddVariant}
                  className="text-xs bg-surface-container hover:bg-surface-variant border border-outline-variant px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Variant
                </button>
              </div>
              {variants.length === 0 ? (
                <p className="text-xs text-on-surface-variant">
                  No variants added. Base product price and stock will be used.
                </p>
              ) : (
                <div className="space-y-3">
                  {variants.map((v, idx) => (
                    <div
                      key={v.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 bg-surface-container-low rounded-lg border border-outline-variant"
                    >
                      <input
                        type="text"
                        value={v.label}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item)),
                          )
                        }
                        placeholder="Label (e.g. Matte Black)"
                        className="sm:col-span-5 bg-surface-container-lowest border border-outline-variant rounded px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        value={v.price_adjustment}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, price_adjustment: Number(e.target.value) } : item,
                            ),
                          )
                        }
                        placeholder="+/- PKR"
                        className="sm:col-span-3 bg-surface-container-lowest border border-outline-variant rounded px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.stock_quantity}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, stock_quantity: Number(e.target.value) } : item,
                            ),
                          )
                        }
                        placeholder="Stock"
                        className="sm:col-span-3 bg-surface-container-lowest border border-outline-variant rounded px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        className="sm:col-span-1 text-error p-1.5 flex justify-center"
                        aria-label="Remove variant"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-4">
              <h2 className="font-headline-sm text-primary">Pricing & Inventory</h2>
              <div>
                <label className="block text-xs font-medium mb-1">Category *</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                >
                  {db.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Price (PKR) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Compare-at (PKR)</label>
                  <input
                    type="number"
                    min={0}
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min={0}
                    disabled={variants.length > 0}
                    value={
                      variants.length > 0
                        ? variants.reduce((s, v) => s + v.stock_quantity, 0)
                        : stockQty
                    }
                    onChange={(e) => setStockQty(Number(e.target.value))}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Low Stock Alert</label>
                  <input
                    type="number"
                    min={1}
                    value={lowThreshold}
                    onChange={(e) => setLowThreshold(Number(e.target.value))}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline-sm text-primary">Product Images & Visibility</h2>
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Bucket: product-images
                </span>
              </div>

              <div>
                <label
                  htmlFor="product-image-upload"
                  className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-outline-variant hover:border-secondary rounded-xl p-4 bg-surface-container-low cursor-pointer transition-colors text-center"
                >
                  {uploadingImage ? (
                    <Loader2 className="w-5 h-5 text-secondary animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5 text-secondary" />
                  )}
                  <span className="text-xs font-semibold text-primary">
                    {uploadingImage
                      ? 'Uploading to Supabase Storage...'
                      : 'Upload Image File (JPEG, PNG, WebP)'}
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    {supabaseEnabled
                      ? 'Uploads directly to Supabase Storage (product-images) and stores the public URL.'
                      : 'Requires Supabase env keys to upload files; you can still add image URLs below.'}
                  </span>
                </label>
                <input
                  id="product-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  disabled={uploadingImage}
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </div>

              {uploadError && (
                <div className="p-2.5 bg-error-container text-on-error-container rounded-lg text-xs">
                  {uploadError}
                </div>
              )}

              <div>
                <label htmlFor="manual-image-url" className="block text-xs font-medium mb-1">
                  Or Add Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="manual-image-url"
                    type="url"
                    value={manualImageUrl}
                    onChange={(e) => setManualImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-3 py-2 bg-surface-container hover:bg-surface-variant border border-outline-variant rounded-lg text-xs font-semibold"
                  >
                    Add
                  </button>
                </div>
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className={`relative rounded-lg border overflow-hidden bg-surface-container-low ${
                        img.is_primary ? 'border-secondary ring-1 ring-secondary' : 'border-outline-variant'
                      }`}
                    >
                      <div className="aspect-square">
                        <ResilientImage
                          src={img.storage_path}
                          alt={img.alt_text || name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-1.5 flex items-center justify-between gap-1 bg-surface-container-lowest border-t border-outline-variant">
                        <button
                          type="button"
                          onClick={() => handleSetPrimaryImage(img.id)}
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            img.is_primary
                              ? 'bg-secondary text-white'
                              : 'text-on-surface-variant hover:text-primary'
                          }`}
                        >
                          <Star className="w-3 h-3" />
                          <span>{img.is_primary ? 'Primary' : 'Set Primary'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(img.id)}
                          aria-label="Remove product image"
                          className="text-error p-1 hover:bg-error-container/30 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="space-y-2.5 pt-2 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-secondary"
                  />
                  <span>Active in storefront</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="rounded text-secondary"
                  />
                  <span>Featured on homepage</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBestSeller}
                    onChange={(e) => setIsBestSeller(e.target.checked)}
                    className="rounded text-secondary"
                  />
                  <span>Best seller badge</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNewArrival}
                    onChange={(e) => setIsNewArrival(e.target.checked)}
                    className="rounded text-secondary"
                  />
                  <span>New arrival</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </form>
    </AdminShell>
  );
};
