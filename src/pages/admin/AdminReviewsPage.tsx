import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, CheckCircle2, XCircle, MessageSquareReply } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStore } from '../../context/StoreContext';
import type { ReviewStatus } from '../../types/database';

export const AdminReviewsPage: React.FC = () => {
  const { db, moderateReview } = useStore();
  const [filter, setFilter] = useState<'all' | ReviewStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const filteredReviews = db.reviews
    .filter((r) => (filter === 'all' ? true : r.status === filter))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const pendingCount = db.reviews.filter((r) => r.status === 'pending').length;

  return (
    <AdminShell title="Reviews Moderation">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => {
              const count =
                tab === 'all'
                  ? db.reviews.length
                  : db.reviews.filter((r) => r.status === tab).length;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    filter === tab
                      ? 'bg-primary text-white'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-primary'
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>
          <p className="text-xs text-on-surface-variant">
            {pendingCount} review(s) awaiting store approval before appearing on product pages.
          </p>
        </div>

        {filteredReviews.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-10 text-center text-on-surface-variant">
            No reviews found under this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((review) => {
              const product = db.products.find((p) => p.id === review.product_id);
              const draft = replyDrafts[review.id] ?? review.admin_reply ?? '';

              return (
                <div
                  key={review.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < review.rating ? 'fill-amber-500' : 'text-outline-variant'
                              }`}
                            />
                          ))}
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded capitalize ${
                            review.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : review.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {review.status}
                        </span>
                        <span className="text-xs text-on-surface-variant">
                          {new Date(review.created_at).toLocaleDateString('en-PK')}
                        </span>
                      </div>

                      <h3 className="font-semibold text-on-surface">
                        {review.title || 'Customer Review'}
                      </h3>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        By <strong className="text-on-surface">{review.customer_name || 'Customer'}</strong>
                        {review.customer_city ? ` (${review.customer_city})` : ''} · Product:{' '}
                        {product ? (
                          <Link
                            to={`/product/${product.slug}`}
                            className="text-secondary hover:underline font-medium"
                          >
                            {product.name}
                          </Link>
                        ) : (
                          'Unknown Product'
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => moderateReview(review.id, 'approved', draft.trim() || undefined)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-white text-xs font-semibold hover:bg-[#00553e]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => moderateReview(review.id, 'rejected', draft.trim() || undefined)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant text-error text-xs font-semibold hover:bg-error-container/30"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>

                  {review.body && (
                    <p className="text-sm text-on-surface bg-surface-container-low p-3.5 rounded-lg border border-outline-variant/60">
                      {review.body}
                    </p>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center pt-1">
                    <div className="relative flex-1">
                      <MessageSquareReply className="w-4 h-4 absolute start-3 top-2.5 text-on-surface-variant" />
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [review.id]: e.target.value }))
                        }
                        placeholder="Optional public store reply..."
                        aria-label={`Store reply to ${review.customer_name || 'customer'}`}
                        className="w-full bg-surface-container-low border border-outline-variant rounded-lg ps-9 pe-3 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        moderateReview(review.id, review.status, draft.trim() || undefined)
                      }
                      className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-medium hover:bg-surface-container"
                    >
                      Save Reply
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
};
