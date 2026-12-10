import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Loader2 } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import { createUuid } from '../../services/supabase.service';
import type { Category } from '../../types/database';

export const AdminCategoriesPage: React.FC = () => {
  const { db, upsertCategory, deleteCategory, uploadProductImage, openConfirm, showToast } = useStore();
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [nameUr, setNameUr] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imagePath, setImagePath] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleCategoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await uploadProductImage(file, 'categories', slug || name || 'category');
      if (!res.ok || !res.publicUrl) {
        showToast(res.error || 'Category image upload failed.', 'error');
        return;
      }
      setImagePath(res.publicUrl);
      showToast('Category image uploaded to storage.', 'success');
    } finally {
      setUploadingImage(false);
    }
  };

  const loadForEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setNameUr(cat.name_ur || '');
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setImagePath(cat.image_path || '');
    setSortOrder(cat.sort_order);
  };

  const resetForm = () => {
    setEditing(null);
    setName('');
    setNameUr('');
    setSlug('');
    setDescription('');
    setImagePath('');
    setSortOrder(db.categories.length + 1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const nowIso = new Date().toISOString();
    const cleanSlug =
      slug.trim() ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    upsertCategory({
      id: editing?.id || createUuid(),
      parent_id: null,
      name: name.trim(),
      name_ur: nameUr.trim() || undefined,
      slug: cleanSlug,
      description: description.trim() || null,
      image_path: imagePath.trim() || null,
      sort_order: Number(sortOrder) || 1,
      is_active: editing ? editing.is_active : true,
      created_at: editing?.created_at || nowIso,
      updated_at: nowIso,
    });
    resetForm();
  };

  return (
    <AdminShell title="Categories">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
            <h2 className="font-headline-sm text-primary">
              Storefront Categories ({db.categories.length})
            </h2>
          </div>
          <div className="divide-y divide-outline-variant">
            {db.categories
              .slice()
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((cat) => {
                const count = db.products.filter((p) => p.category_id === cat.id).length;
                return (
                  <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-lg overflow-hidden border border-outline-variant shrink-0">
                        <ResilientImage
                          src={cat.image_path}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-primary truncate">
                          {cat.name} {cat.name_ur ? `(${cat.name_ur})` : ''}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          /{cat.slug} · {count} product(s) · Order #{cat.sort_order}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => upsertCategory({ ...cat, is_active: !cat.is_active })}
                        className={`px-2.5 py-1 rounded text-xs font-semibold ${
                          cat.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {cat.is_active ? 'Active' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => loadForEdit(cat)}
                        className="p-1.5 border border-outline-variant rounded-lg hover:bg-surface-container"
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openConfirm({
                            title: `Delete category "${cat.name}"?`,
                            message: 'Products in this category will remain active under Uncategorized.',
                            confirmLabel: 'Delete',
                            danger: true,
                            onConfirm: () => deleteCategory(cat.id),
                          })
                        }
                        className="p-1.5 border border-outline-variant text-error rounded-lg hover:bg-error-container/30"
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
            <h2 className="font-headline-sm text-primary">
              {editing ? `Edit "${editing.name}"` : 'Add New Category'}
            </h2>
            {editing && (
              <button type="button" onClick={resetForm} className="text-xs text-secondary hover:underline">
                Cancel Edit
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Category Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Urdu Name</label>
              <input
                type="text"
                dir="rtl"
                value={nameUr}
                onChange={(e) => setNameUr(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Sort Order</label>
              <input
                type="number"
                min={1}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">URL Slug</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-generated-from-name"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="cat-image-url" className="block text-xs font-medium">
                Image URL
              </label>
              <label
                htmlFor="cat-image-upload"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:underline cursor-pointer"
              >
                {uploadingImage ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Upload className="w-3 h-3" />
                )}
                <span>{uploadingImage ? 'Uploading...' : 'Upload File'}</span>
              </label>
              <input
                id="cat-image-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={uploadingImage}
                onChange={handleCategoryImageUpload}
                className="sr-only"
              />
            </div>
            <input
              id="cat-image-url"
              type="url"
              value={imagePath}
              onChange={(e) => setImagePath(e.target.value)}
              placeholder="https://..."
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-secondary hover:bg-[#00553e] text-white font-semibold py-2.5 rounded-lg text-sm inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{editing ? 'Update Category' : 'Create Category'}</span>
          </button>
        </form>
      </div>
    </AdminShell>
  );
};
