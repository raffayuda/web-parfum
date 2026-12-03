import React from 'react';
import {
  ADMIN_MENU_PERMISSIONS,
  ALL_ADMIN_PERMISSION_IDS,
  DEFAULT_STORE_ADMIN_PERMISSIONS,
  type AdminMenuPermission,
} from '../../lib/adminPermissions';
import { CheckSquare, Square, Shield } from 'lucide-react';

interface AdminPermissionsSelectorProps {
  selectedPermissions: string[];
  onChange: (nextPermissions: AdminMenuPermission[]) => void;
}

/** Flexible checklist for Super Admin to grant or revoke Store Admin dashboard menus. */
export const AdminPermissionsSelector: React.FC<AdminPermissionsSelectorProps> = ({
  selectedPermissions,
  onChange,
}) => {
  const selectedSet = new Set(selectedPermissions);

  const togglePermission = (id: AdminMenuPermission) => {
    const next = new Set(selectedSet);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onChange(Array.from(next) as AdminMenuPermission[]);
  };

  return (
    <div className="border border-accent/40 bg-accent/5 p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-line">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-accent" />
          <div>
            <p className="text-[0.68rem] uppercase font-semibold tracking-[0.12em] text-ink">
              Hak Akses Menu Admin Toko ({selectedPermissions.length} dipilih)
            </p>
            <p className="text-[0.68rem] text-muted">
              Pilih menu dashboard apa saja yang boleh dibuka oleh akun Admin Toko ini.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onChange([...DEFAULT_STORE_ADMIN_PERMISSIONS])}
            className="px-2 py-1 text-[0.62rem] uppercase font-semibold tracking-wider border border-line bg-bg hover:border-ink text-ink cursor-pointer"
          >
            Preset Toko
          </button>
          <button
            type="button"
            onClick={() => onChange([...ALL_ADMIN_PERMISSION_IDS])}
            className="px-2 py-1 text-[0.62rem] uppercase font-semibold tracking-wider border border-line bg-bg hover:border-ink text-ink cursor-pointer"
          >
            Pilih Semua
          </button>
          <button
            type="button"
            onClick={() => onChange([])}
            className="px-2 py-1 text-[0.62rem] uppercase font-semibold tracking-wider border border-line bg-bg hover:border-red-500 text-muted hover:text-red-600 cursor-pointer"
          >
            Kosongkan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
        {ADMIN_MENU_PERMISSIONS.map((perm) => {
          const checked = selectedSet.has(perm.id);
          return (
            <button
              key={perm.id}
              type="button"
              onClick={() => togglePermission(perm.id)}
              className={`flex items-start gap-2.5 p-2.5 border text-left transition-colors cursor-pointer ${
                checked
                  ? 'border-accent bg-surface/60 text-ink'
                  : 'border-line bg-bg/60 text-muted hover:border-ink/40 hover:text-ink'
              }`}
            >
              {checked ? (
                <CheckSquare className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-muted/70 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <span className="text-[0.58rem] uppercase tracking-wider text-muted block leading-none mb-0.5">
                  {perm.group}
                </span>
                <p className="text-xs font-semibold leading-tight text-ink truncate">
                  {perm.label}
                </p>
                <p className="text-[0.64rem] text-muted leading-snug mt-0.5">
                  {perm.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
