import React, { useState } from 'react';
import { Plus, Trash2, Save, Eye, EyeOff, Sparkles, Megaphone, Upload, Loader2 } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import { IMG } from '../../data/seed';
import { createUuid } from '../../services/supabase.service';
import type { HomepageBanner } from '../../types/database';

export const AdminContentPage: React.FC = () => {
  const {
    db,
    upsertBanner,
    deleteBanner,
    updateSettings,
    uploadProductImage,
    openConfirm,
    showToast,
  } = useStore();

  // Announcement & Promo Strip state
  const [announcementEnabled, setAnnouncementEnabled] = useState(db.settings.announcement_enabled);
  const [announcementText, setAnnouncementText] = useState(db.settings.announcement_text);
  const [promoEnabled, setPromoEnabled] = useState(db.settings.promo_strip_enabled);
  const [promoTitle, setPromoTitle] = useState(db.settings.promo_strip_title);
  const [promoSubtitle, setPromoSubtitle] = useState(db.settings.promo_strip_subtitle);

  // New / Edit Banner Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('Featured Offer');
  const [imagePath, setImagePath] = useState(IMG.heroBanner);
  const [ctaLabel, setCtaLabel] = useState('Shop Now');
  const [ctaUrl, setCtaUrl] = useState('/category/electronics');
  const [secondaryLabel, setSecondaryLabel] = useState('Compare Items');
  const [secondaryUrl, setSecondaryUrl] = useState('/compare');
  const [sortOrder, setSortOrder] = useState(db.banners.length + 1);
  const [isActive, setIsActive] = useState(true);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingBanner(true);
    try {
      const res = await uploadProductImage(file, 'banners', title || 'banner');
      if (!res.ok || !res.publicUrl) {
        showToast(res.error || 'Banner upload failed.', 'error');
        return;
      }
      setImagePath(res.publicUrl);
      showToast('Banner image uploaded to storage.', 'success');
    } finally {
      setUploadingBanner(false);
    }
  };

  const loadBannerForEdit = (b: HomepageBanner) => {
    setEditingId(b.id);
    setTitle(b.title);
    setSubtitle(b.subtitle || '');
    setBadgeText(b.badge_text || '');
    setImagePath(b.image_path || IMG.heroBanner);
    setCtaLabel(b.cta_label || 'Shop Now');
    setCtaUrl(b.cta_url || '/');
    setSecondaryLabel(b.secondary_cta_label || '');
    setSecondaryUrl(b.secondary_cta_url || '');
    setSortOrder(b.sort_order);
    setIsActive(b.is_active);
  };

  const resetBannerForm = () => {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setBadgeText('Featured Offer');
    setImagePath(IMG.heroBanner);
    setCtaLabel('Shop Now');
    setCtaUrl('/category/electronics');
    setSecondaryLabel('Compare Items');
    setSecondaryUrl('/compare');
    setSortOrder(db.banners.length + 1);
    setIsActive(true);
  };

  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Banner headline is required.', 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    const existing = editingId ? db.banners.find((b) => b.id === editingId) : null;
    const banner: HomepageBanner = {
      id: existing?.id || createUuid(),
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      badge_text: badgeText.trim() || null,
      image_path: imagePath.trim() || IMG.heroBanner,
      mobile_image_path: null,
      cta_label: ctaLabel.trim() || null,
      cta_url: ctaUrl.trim() || '/',
      secondary_cta_label: secondaryLabel.trim() || null,
      secondary_cta_url: secondaryUrl.trim() || null,
      starts_at: existing?.starts_at ?? null,
      ends_at: existing?.ends_at ?? null,
      sort_order: Number(sortOrder) || 1,
      is_active: isActive,
      created_at: existing?.created_at ?? nowIso,
      updated_at: nowIso,
    };
    upsertBanner(banner);
    resetBannerForm();
  };

  const handleSaveStrips = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      announcement_enabled: announcementEnabled,
      announcement_text: announcementText.trim(),
      promo_strip_enabled: promoEnabled,
      promo_strip_title: promoTitle.trim(),
      promo_strip_subtitle: promoSubtitle.trim(),
    });
  };

  const sortedBanners = [...db.banners].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <AdminShell title="Homepage Banners & Content">
      <div className="space-y-6">
        {/* Announcement & Promotional Strip */}
        <form
          onSubmit={handleSaveStrips}
          className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-secondary" />
              <h2 className="font-headline-sm text-primary">Top Announcement & Campaign Strip</h2>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-secondary hover:bg-[#00553e] text-white font-semibold px-4 py-2 rounded-lg text-sm"
            >
              <Save className="w-4 h-4" />
              <span>Save Bar & Campaign Text</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3 p-4 rounded-lg bg-surface-container-low border border-outline-variant">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-on-surface">Top Announcement Strip</span>
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={announcementEnabled}
                    onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                    className="rounded border-outline-variant text-secondary"
                  />
                  <span>Visible on storefront</span>
                </label>
              </div>
              <div>
                <label htmlFor="announcement-text" className="block text-xs font-medium mb-1">
                  Announcement Text
                </label>
                <input
                  id="announcement-text"
                  type="text"
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-3 p-4 rounded-lg bg-surface-container-low border border-outline-variant">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-on-surface">Homepage Campaign Banner Strip</span>
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promoEnabled}
                    onChange={(e) => setPromoEnabled(e.target.checked)}
                    className="rounded border-outline-variant text-secondary"
                  />
                  <span>Visible on home</span>
                </label>
              </div>
              <div>
                <label htmlFor="promo-title" className="block text-xs font-medium mb-1">
                  Campaign Title
                </label>
                <input
                  id="promo-title"
                  type="text"
                  value={promoTitle}
                  onChange={(e) => setPromoTitle(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="promo-subtitle" className="block text-xs font-medium mb-1">
                  Campaign Subtitle
                </label>
                <input
                  id="promo-subtitle"
                  type="text"
                  value={promoSubtitle}
                  onChange={(e) => setPromoSubtitle(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        </form>

        {/* Hero Banners Manager */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h2 className="font-headline-sm text-primary">Homepage Hero Banners ({sortedBanners.length})</h2>
              <span className="text-xs text-on-surface-variant">Ordered by priority</span>
            </div>

            <div className="divide-y divide-outline-variant">
              {sortedBanners.length === 0 ? (
                <p className="p-6 text-sm text-on-surface-variant">No hero banners configured yet.</p>
              ) : (
                sortedBanners.map((b) => (
                  <div key={b.id} className="p-4 flex flex-col sm:flex-row gap-4 items-start">
                    <ResilientImage
                      src={b.image_path}
                      alt={b.title}
                      className="w-full sm:w-36 h-24 rounded-lg object-cover border border-outline-variant shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        {b.badge_text && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container">
                            {b.badge_text}
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                            b.is_active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {b.is_active ? 'Active' : 'Hidden'}
                        </span>
                        <span className="text-xs text-on-surface-variant">Order #{b.sort_order}</span>
                      </div>
                      <h3 className="font-semibold text-on-surface truncate">{b.title}</h3>
                      {b.subtitle && (
                        <p className="text-xs text-on-surface-variant line-clamp-2 mt-0.5">{b.subtitle}</p>
                      )}
                      <p className="text-xs text-secondary mt-1.5 font-mono">
                        CTA: {b.cta_label || 'None'} → {b.cta_url || '/'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => upsertBanner({ ...b, is_active: !b.is_active })}
                        className="p-1.5 border border-outline-variant rounded-lg text-on-surface-variant hover:text-primary"
                        aria-label={b.is_active ? `Hide banner ${b.title}` : `Show banner ${b.title}`}
                        title={b.is_active ? 'Hide banner' : 'Activate banner'}
                      >
                        {b.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => loadBannerForEdit(b)}
                        className="px-2.5 py-1 border border-outline-variant rounded-lg text-xs font-medium hover:bg-surface-container"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openConfirm({
                            title: `Delete banner "${b.title}"?`,
                            message: 'This removes the hero banner from your storefront homepage.',
                            confirmLabel: 'Delete',
                            danger: true,
                            onConfirm: () => deleteBanner(b.id),
                          })
                        }
                        className="p-1.5 border border-outline-variant text-error rounded-lg hover:bg-error-container/30"
                        aria-label={`Delete banner ${b.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Add / Edit Banner Form */}
          <form
            onSubmit={handleSaveBanner}
            className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
              <h2 className="font-headline-sm text-primary flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-secondary" />
                <span>{editingId ? 'Edit Hero Banner' : 'Add Hero Banner'}</span>
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetBannerForm}
                  className="text-xs text-secondary hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label htmlFor="banner-title" className="block text-xs font-medium mb-1">
                Headline *
              </label>
              <input
                id="banner-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nationwide Cash on Delivery Across Pakistan"
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="banner-subtitle" className="block text-xs font-medium mb-1">
                Subtitle
              </label>
              <textarea
                id="banner-subtitle"
                rows={2}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Shop curated electronics, home, fashion & pantry essentials..."
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="banner-badge" className="block text-xs font-medium mb-1">
                  Badge Label
                </label>
                <input
                  id="banner-badge"
                  type="text"
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="banner-order" className="block text-xs font-medium mb-1">
                  Sort Order
                </label>
                <input
                  id="banner-order"
                  type="number"
                  min={1}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="banner-image" className="block text-xs font-medium">
                  Image URL
                </label>
                <label
                  htmlFor="banner-image-upload"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:underline cursor-pointer"
                >
                  {uploadingBanner ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Upload className="w-3 h-3" />
                  )}
                  <span>{uploadingBanner ? 'Uploading...' : 'Upload File'}</span>
                </label>
                <input
                  id="banner-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploadingBanner}
                  onChange={handleBannerUpload}
                  className="sr-only"
                />
              </div>
              <input
                id="banner-image"
                type="url"
                value={imagePath}
                onChange={(e) => setImagePath(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="banner-cta-label" className="block text-xs font-medium mb-1">
                  Primary CTA Label
                </label>
                <input
                  id="banner-cta-label"
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="banner-cta-url" className="block text-xs font-medium mb-1">
                  Primary CTA Link
                </label>
                <input
                  id="banner-cta-url"
                  type="text"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="banner-sec-label" className="block text-xs font-medium mb-1">
                  Secondary CTA
                </label>
                <input
                  id="banner-sec-label"
                  type="text"
                  value={secondaryLabel}
                  onChange={(e) => setSecondaryLabel(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="banner-sec-url" className="block text-xs font-medium mb-1">
                  Secondary Link
                </label>
                <input
                  id="banner-sec-url"
                  type="text"
                  value={secondaryUrl}
                  onChange={(e) => setSecondaryUrl(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-outline-variant text-secondary"
              />
              <span>Publish banner on storefront immediately</span>
            </label>

            <button
              type="submit"
              className="w-full bg-secondary hover:bg-[#00553e] text-white font-semibold py-2.5 rounded-lg text-sm inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Save Banner Changes' : 'Create Hero Banner'}</span>
            </button>
          </form>
        </div>
      </div>
    </AdminShell>
  );
};
