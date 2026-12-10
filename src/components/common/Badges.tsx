import React from 'react';
import { MessageCircle, Globe, UserCheck } from 'lucide-react';
import {
  formatOrderSourceLabel,
  formatOrderStatusLabel,
  formatWhatsAppConfirmationLabel,
} from '../../lib/commerce-rules';
import type { OrderSource, OrderStatus, WhatsAppConfirmationStatus } from '../../types/database';

export const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const palette: Record<OrderStatus, string> = {
    pending_confirmation: 'bg-amber-100 text-amber-800 border-amber-200',
    confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    processing: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    shipped: 'bg-sky-100 text-sky-800 border-sky-200',
    out_for_delivery: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    delivered: 'bg-green-100 text-green-800 border-green-200',
    cancelled: 'bg-red-100 text-red-800 border-red-200',
    returned: 'bg-orange-100 text-orange-800 border-orange-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${palette[status]}`}
    >
      {formatOrderStatusLabel(status)}
    </span>
  );
};

export const OrderSourceBadge: React.FC<{ source: OrderSource }> = ({ source }) => {
  if (source === 'manual_whatsapp') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
        <MessageCircle className="w-3 h-3" />
        {formatOrderSourceLabel(source)}
      </span>
    );
  }
  if (source === 'whatsapp_handoff') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800 border border-teal-200 whitespace-nowrap">
        <UserCheck className="w-3 h-3" />
        {formatOrderSourceLabel(source)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-fixed text-on-primary-fixed border border-outline-variant/40 whitespace-nowrap">
      <Globe className="w-3 h-3" />
      {formatOrderSourceLabel(source)}
    </span>
  );
};

export const WhatsAppStatusBadge: React.FC<{ status: WhatsAppConfirmationStatus }> = ({ status }) => {
  const styles: Record<WhatsAppConfirmationStatus, string> = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    link_opened: 'bg-blue-50 text-blue-700 border-blue-200',
    customer_message_confirmed: 'bg-teal-50 text-teal-700 border-teal-200',
    store_confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    not_required: 'bg-surface-container text-on-surface-variant border-outline-variant',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${styles[status]}`}
    >
      {formatWhatsAppConfirmationLabel(status)}
    </span>
  );
};
