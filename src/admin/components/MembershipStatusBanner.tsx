import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import { Power, ShieldCheck } from 'lucide-react';

interface MembershipStatusBannerProps {
  compact?: boolean;
  onToggled?: (nextEnabled: boolean) => void;
}

/** Shared toggle card to turn the storefront Membership & Loyalty feature on or off. */
export const MembershipStatusBanner: React.FC<MembershipStatusBannerProps> = ({
  compact = false,
  onToggled,
}) => {
  const queryClient = useQueryClient();

  const { data: settingsRes, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => api.getSettings(),
  });

  const membershipEnabled = settingsRes?.data?.membershipEnabled !== false;

  const toggleMutation = useMutation({
    mutationFn: (nextEnabled: boolean) =>
      api.updateSettings({ membershipEnabled: nextEnabled }),
    onSuccess: (_res, nextEnabled) => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      onToggled?.(nextEnabled);
      toast.success(
        nextEnabled
          ? 'Fitur Membership diaktifkan dan kini tampil di website.'
          : 'Fitur Membership dimatikan dan disembunyikan dari pengunjung website.'
      );
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Gagal mengubah status fitur Membership.');
    },
  });

  return (
    <div
      className={`border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
        membershipEnabled
          ? 'border-emerald-500/40 bg-emerald-500/5'
          : 'border-amber-500/40 bg-amber-500/5'
      } ${compact ? '' : ''}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 border flex items-center justify-center shrink-0 mt-0.5 ${
            membershipEnabled
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
              Status Fitur Membership &amp; Loyalty
            </h4>
            <span
              className={`px-2 py-0.5 text-[0.58rem] uppercase font-bold tracking-wider border ${
                membershipEnabled
                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                  : 'border-amber-500/50 bg-amber-500/20 text-amber-800 dark:text-amber-200'
              }`}
            >
              {isLoading ? 'MEMUAT...' : membershipEnabled ? 'AKTIF DI WEBSITE' : 'NONAKTIF'}
            </span>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            {membershipEnabled
              ? 'Halaman /member, tautan Membership di navigasi/footer, serta benefit Collector VIP di checkout sedang aktif.'
              : 'Halaman & tautan Membership disembunyikan dari navigasi, footer, menu akun, serta promo Collector VIP dinonaktifkan.'}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={isLoading || toggleMutation.isPending}
        onClick={() => toggleMutation.mutate(!membershipEnabled)}
        className={`shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] border transition-colors cursor-pointer disabled:opacity-50 ${
          membershipEnabled
            ? 'border-red-500/50 bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300'
            : 'border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white'
        }`}
      >
        <Power className="w-3.5 h-3.5" />
        <span>
          {toggleMutation.isPending
            ? 'Menyimpan...'
            : membershipEnabled
              ? 'Matikan Fitur Member'
              : 'Aktifkan Fitur Member'}
        </span>
      </button>
    </div>
  );
};
