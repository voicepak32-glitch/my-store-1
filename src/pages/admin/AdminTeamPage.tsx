import React, { useState } from 'react';
import { Shield, UserPlus, CheckCircle2, Ban, History } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStore } from '../../context/StoreContext';
import { createUuid } from '../../services/supabase.service';
import type { AppRole } from '../../types/database';

export const AdminTeamPage: React.FC = () => {
  const { db, currentAdmin, upsertTeamMember, toggleTeamMemberActive, showToast, supabaseEnabled } = useStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Exclude<AppRole, 'customer'>>('staff');

  const teamMembers = db.profiles.filter((p) => p.role !== 'customer');

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      showToast('Name and email are required.', 'error');
      return;
    }
    if (supabaseEnabled) {
      showToast('Create the staff account in Supabase Auth first. This dashboard cannot create Auth users securely from browser code.', 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    upsertTeamMember({
      id: createUuid(),
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim() || null,
      role,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    });
    setFullName('');
    setEmail('');
    setPhone('');
    setRole('staff');
  };

  return (
    <AdminShell title="Team Roles & Audit Logs">
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Team Directory */}
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-outline-variant bg-surface-container-low flex items-center gap-2">
              <Shield className="w-4 h-4 text-secondary" />
              <h2 className="font-headline-sm text-primary">Staff & Admin Accounts</h2>
            </div>

            <div className="divide-y divide-outline-variant">
              {teamMembers.map((member) => {
                const isSelf = currentAdmin?.id === member.id;
                return (
                  <div
                    key={member.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-on-surface">
                          {member.full_name || 'Team Member'}
                        </span>
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-primary-fixed/50 text-primary">
                          {member.role}
                        </span>
                        {isSelf && (
                          <span className="text-[11px] font-semibold text-secondary">(You)</span>
                        )}
                      </div>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {member.email} {member.phone ? `· ${member.phone}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Role for ${member.full_name || member.email}`}
                        value={member.role}
                        disabled={isSelf}
                        onChange={(e) =>
                          upsertTeamMember({
                            ...member,
                            role: e.target.value as AppRole,
                          })
                        }
                        className="bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-1 text-xs disabled:opacity-60"
                      >
                        <option value="owner">Owner</option>
                        <option value="admin">Admin</option>
                        <option value="staff">Staff</option>
                      </select>

                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => toggleTeamMemberActive(member.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border disabled:opacity-50 ${
                          member.is_active
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-red-300 bg-red-50 text-red-700'
                        }`}
                      >
                        {member.is_active ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            <span>Disabled</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Invite / Add Team Member */}
          <form
            onSubmit={handleAddMember}
            className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4"
          >
            <h2 className="font-headline-sm text-primary pb-2 border-b border-outline-variant flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-secondary" />
              <span>Add Team Member</span>
            </h2>
            <div>
              <label htmlFor="team-name" className="block text-xs font-medium mb-1">
                Full Name *
              </label>
              <input
                id="team-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Sana Tariq"
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="team-email" className="block text-xs font-medium mb-1">
                Work Email *
              </label>
              <input
                id="team-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sana@yourstore.pk"
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="team-phone" className="block text-xs font-medium mb-1">
                  Phone
                </label>
                <input
                  id="team-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300 1122334"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="team-role" className="block text-xs font-medium mb-1">
                  Role
                </label>
                <select
                  id="team-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as Exclude<AppRole, 'customer'>)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                  <option value="owner">Owner</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-secondary hover:bg-[#00553e] text-white font-semibold py-2.5 rounded-lg text-sm inline-flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Team Account</span>
            </button>
          </form>
        </div>

        {/* Recent Admin Audit Log */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-outline-variant bg-surface-container-low flex items-center gap-2">
            <History className="w-4 h-4 text-secondary" />
            <h2 className="font-headline-sm text-primary">Recent Audit Activity</h2>
          </div>
          {db.auditLogs.length === 0 ? (
            <p className="p-6 text-xs text-on-surface-variant">No audit actions logged yet.</p>
          ) : (
            <div className="divide-y divide-outline-variant">
              {db.auditLogs.slice(0, 15).map((log) => (
                <div key={log.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-on-surface">{log.actor_name}</span>{' '}
                    <span className="font-mono text-secondary">{log.action}</span>{' '}
                    <span className="text-on-surface-variant">
                      ({log.entity_type} {log.entity_id || ''})
                    </span>
                    {log.reason && <p className="text-on-surface-variant mt-0.5">{log.reason}</p>}
                  </div>
                  <span className="text-on-surface-variant">
                    {new Date(log.created_at).toLocaleString('en-PK')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
};
