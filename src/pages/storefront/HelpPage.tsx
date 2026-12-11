import React, { useState } from 'react';
import { MessageCircle, Mail, MapPin, Clock, ChevronDown, Send } from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { SEO } from '../../components/common/SEO';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppLink } from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';

const FAQS = [
  {
    q: 'How does Cash on Delivery (COD) and WhatsApp confirmation work?',
    a: 'When you place an order on YOUR STORE, it is recorded with status "Awaiting WhatsApp Confirmation". You can tap "Confirm on WhatsApp" to send your order details directly to our team, who verify your address and mark your order Confirmed before dispatch.',
  },
  {
    q: 'How long does nationwide delivery take across Pakistan?',
    a: 'Major cities (Lahore, Karachi, Islamabad, Rawalpindi) typically receive parcels within 1–2 business days after confirmation. Other cities take 2–6 business days via TCS or Leopards Courier.',
  },
  {
    q: 'What is your return & exchange policy?',
    a: 'We offer a 7-day inspection and replacement guarantee for manufacturing defects or damaged items. Keep original packaging intact and message our support team on WhatsApp with your Order Number.',
  },
  {
    q: 'When is delivery free?',
    a: 'Orders exceeding the store free-shipping threshold automatically qualify for Rs. 0 shipping at checkout based on your delivery zone.',
  },
];

export const HelpPage: React.FC = () => {
  const { db, t, showToast } = useStore();
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  const waSupport = buildWhatsAppLink(db.settings.whatsapp_number, '');

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    showToast('Inquiry received! For instant help, you can also chat with us on WhatsApp.', 'success');
    setName('');
    setPhone('');
    setMessage('');
  };

  return (
    <StorefrontShell>
      <SEO title={`Help & Support | ${db.settings.store_name}`} description="Store help, delivery information, returns, Cash on Delivery and customer support." canonicalPath="/help" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-headline-lg text-primary">{t.helpCenterTitle}</h1>
          <p className="text-body-md text-on-surface-variant mt-2">
            Answers about Cash on Delivery, nationwide courier delivery, returns, and WhatsApp order confirmation.
          </p>
        </div>

        {/* Policy Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6" id="shipping">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-2">
            <h2 className="text-headline-sm text-primary">Shipping & Delivery</h2>
            <p className="text-body-sm text-on-surface-variant">
              Standard delivery fee starts at {formatPKR(db.settings.default_shipping_fee)}, and orders above{' '}
              {formatPKR(db.settings.free_shipping_threshold)} qualify for free shipping.
            </p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-2" id="returns">
            <h2 className="text-headline-sm text-primary">Returns & Warranty</h2>
            <p className="text-body-sm text-on-surface-variant">
              7-day return/replacement window for faulty, damaged, or mismatched items upon inspection.
            </p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-2" id="cod">
            <h2 className="text-headline-sm text-primary">COD Verification</h2>
            <p className="text-body-sm text-on-surface-variant" id="privacy">
              Website orders stay Pending until verified via WhatsApp so inventory and delivery details are always accurate.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* FAQs */}
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-headline-md text-on-surface mb-2">Frequently Asked Questions</h2>
            {FAQS.map((item, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full p-4 sm:p-5 text-start flex items-center justify-between gap-4 font-semibold text-on-surface"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-body-md text-on-surface-variant border-t border-outline-variant/40 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Contact & Support */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-primary-container text-white rounded-xl p-6 space-y-4">
              <h2 className="text-headline-sm">Direct Store Contact</h2>
              <div className="space-y-2.5 text-sm text-inverse-primary">
                <p className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-secondary-fixed" />
                  <span>{db.settings.business_hours}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-secondary-fixed" />
                  <span>{db.settings.support_email}</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-secondary-fixed" />
                  <span>{db.settings.store_address}</span>
                </p>
              </div>
              {waSupport.ok && waSupport.url && (
                <a
                  href={waSupport.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-whatsapp text-white font-semibold py-2.5 px-4 rounded-lg inline-flex items-center justify-center gap-2 text-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-4"
            >
              <h3 className="text-headline-sm text-on-surface">Send a Message</h3>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Full Name"
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone / WhatsApp (e.g. 0300 1234567)"
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Order number or question..."
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full bg-primary hover:bg-primary-container text-white font-semibold py-2.5 rounded-lg text-sm inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Submit Message</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </StorefrontShell>
  );
};
