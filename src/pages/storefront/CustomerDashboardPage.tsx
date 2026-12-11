import React, { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Package,
  MapPin,
  Heart,
  LogOut,
  Plus,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { OrderSourceBadge, OrderStatusBadge } from '../../components/common/Badges';
import { useStore } from '../../context/StoreContext';
import { phonesMatch } from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';

export const CustomerDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    db,
    session,
    currentCustomer,
    signOutCustomer,
    saveCustomerAddress,
    deleteCustomerAddress,
  } = useStore();

  const [showAddAddress, setShowAddAddress] = useState(false);
  const [label, setLabel] = useState('Home');
  const [city, setCity] = useState('Lahore');
  const [area, setArea] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [addrPhone, setAddrPhone] = useState(currentCustomer?.phone || '');

  if (!currentCustomer) {
    return <Navigate to="/account" replace />;
  }

  const myOrders = useMemo(
    () =>
      db.orders.filter(
        (o) =>
          o.customer_id === currentCustomer.id ||
          (currentCustomer.phone && phonesMatch(o.customer_phone, currentCustomer.phone)),
      ),
    [db.orders, currentCustomer],
  );

  const myAddresses = useMemo(
    () => db.addresses.filter((a) => a.customer_id === currentCustomer.id),
    [db.addresses, currentCustomer.id],
  );

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressLine.trim() || !addrPhone.trim()) return;
    const saved = await saveCustomerAddress({
      label, recipient_name: currentCustomer.full_name, phone: addrPhone, city,
      area: area || null, address_line: addressLine, postal_code: null,
      delivery_instructions: null, is_default: myAddresses.length === 0,
    });
    if (saved) {
      setAddressLine('');
      setArea('');
      setShowAddAddress(false);
    }
  };

  return (
    <StorefrontShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-headline-md text-primary">
              Welcome, {currentCustomer.full_name}
            </h1>
            <p className="text-body-sm text-on-surface-variant">
              {currentCustomer.email} · {currentCustomer.phone}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/wishlist"
              className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-medium inline-flex items-center gap-1.5 hover:bg-surface-container"
            >
              <Heart className="w-4 h-4 text-error" />
              <span>Wishlist ({session.wishlist.length})</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                signOutCustomer();
                navigate('/');
              }}
              className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-variant text-sm font-medium inline-flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Orders History */}
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h2 className="text-headline-sm text-primary flex items-center gap-2">
                <Package className="w-5 h-5 text-secondary" />
                My Orders ({myOrders.length})
              </h2>
              <Link to="/track-order" className="text-xs text-secondary font-semibold hover:underline">
                Track Another Order
              </Link>
            </div>

            {myOrders.length === 0 ? (
              <p className="text-body-md text-on-surface-variant py-6 text-center">
                You have not placed any orders yet.
              </p>
            ) : (
              <div className="space-y-3">
                {myOrders.map((order) => (
                  <Link
                    key={order.id}
                    to={`/account/orders/${order.id}`}
                    className="block border border-outline-variant rounded-xl p-4 hover:border-secondary transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-primary">{order.order_number}</span>
                        <OrderSourceBadge source={order.source} />
                      </div>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <div className="flex items-center justify-between text-sm text-on-surface-variant">
                      <span>
                        {order.items.length} item(s) · {new Date(order.created_at).toLocaleDateString()}
                      </span>
                      <span className="font-bold text-on-surface inline-flex items-center gap-1">
                        {formatPKR(order.grand_total)}
                        <ChevronRight className="w-4 h-4 rtl-flip" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Saved Delivery Addresses */}
          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-4 h-fit">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h2 className="text-headline-sm text-primary flex items-center gap-2">
                <MapPin className="w-5 h-5 text-secondary" />
                Saved Addresses
              </h2>
              <button
                type="button"
                onClick={() => setShowAddAddress((v) => !v)}
                className="text-xs bg-secondary text-white px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            {showAddAddress && (
              <form onSubmit={handleSaveAddress} className="p-4 bg-surface-container-low rounded-xl space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Label (Home/Office)"
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  placeholder="Phone (0300 1234567)"
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Area / Sector"
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  required
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="Complete Street Address"
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full bg-primary text-white py-2 rounded-lg text-xs font-semibold"
                >
                  Save Address
                </button>
              </form>
            )}

            <div className="space-y-3">
              {myAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="border border-outline-variant rounded-xl p-3.5 flex items-start justify-between gap-3 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-primary">{addr.label || 'Address'}</span>
                      {addr.is_default && (
                        <span className="text-[10px] bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full font-bold">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-on-surface-variant">
                      {addr.address_line}, {addr.area ? `${addr.area}, ` : ''}
                      {addr.city}
                    </p>
                    <p className="text-xs text-on-surface-variant mt-0.5">{addr.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCustomerAddress(addr.id)}
                    aria-label="Delete address"
                    className="p-1.5 text-error hover:bg-error-container/30 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </StorefrontShell>
  );
};
