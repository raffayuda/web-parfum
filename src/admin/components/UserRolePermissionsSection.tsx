import React from 'react';
import { Input } from '../../components/ui/react/Input';
import { AdminPermissionsSelector } from './AdminPermissionsSelector';
import {
  DEFAULT_STORE_ADMIN_PERMISSIONS,
  type AdminMenuPermission,
} from '../../lib/adminPermissions';

interface UserRoleFormValues {
  role: string;
  adminPermissions: string[];
  memberStatus: string;
  memberTier: string;
}

interface UserRolePermissionsSectionProps {
  values: UserRoleFormValues;
  isSuperAdminViewer: boolean;
  onChange: (updater: (prev: any) => any) => void;
}

/** Shared Role + Membership + Store Admin Permission matrix fields for user modals. */
export const UserRolePermissionsSection: React.FC<UserRolePermissionsSectionProps> = ({
  values,
  isSuperAdminViewer,
  onChange,
}) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label className="text-[0.65rem] font-semibold tracking-[0.1em] uppercase text-muted block">
            Peran (Role)
          </label>
          <select
            value={values.role}
            disabled={!isSuperAdminViewer}
            onChange={(e) => {
              const nextRole = e.target.value;
              onChange((prev: any) => ({
                ...prev,
                role: nextRole,
                adminPermissions:
                  nextRole === 'STORE_ADMIN'
                    ? prev.adminPermissions?.length
                      ? prev.adminPermissions
                      : [...DEFAULT_STORE_ADMIN_PERMISSIONS]
                    : [],
              }));
            }}
            className="w-full bg-surface/40 border border-line px-3 py-2 text-xs text-ink focus:border-accent outline-none disabled:opacity-60"
          >
            <option value="CUSTOMER">Customer</option>
            <option value="MEMBER">Member</option>
            {isSuperAdminViewer && <option value="STORE_ADMIN">Admin Toko</option>}
            {isSuperAdminViewer && <option value="ADMIN">Super Admin</option>}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-[0.65rem] font-semibold tracking-[0.1em] uppercase text-muted block">
            Status Member
          </label>
          <select
            value={values.memberStatus}
            onChange={(e) =>
              onChange((prev: any) => ({ ...prev, memberStatus: e.target.value }))
            }
            className="w-full bg-surface/40 border border-line px-3 py-2 text-xs text-ink focus:border-accent outline-none"
          >
            <option value="NONE">NONE (Biasa)</option>
            <option value="ACTIVE">ACTIVE (Aktif)</option>
            <option value="PENDING">PENDING</option>
          </select>
        </div>

        <Input
          label="Tier Member"
          value={values.memberTier}
          onChange={(e) =>
            onChange((prev: any) => ({ ...prev, memberTier: e.target.value }))
          }
          placeholder="Member atau Collector"
        />
      </div>

      {!isSuperAdminViewer && (
        <p className="text-[0.62rem] text-muted">
          Pengaturan role Admin Toko / Super Admin hanya tersedia bagi Super Admin.
        </p>
      )}

      {isSuperAdminViewer && values.role === 'STORE_ADMIN' && (
        <AdminPermissionsSelector
          selectedPermissions={values.adminPermissions || []}
          onChange={(nextPermissions: AdminMenuPermission[]) =>
            onChange((prev: any) => ({ ...prev, adminPermissions: nextPermissions }))
          }
        />
      )}
    </div>
  );
};
