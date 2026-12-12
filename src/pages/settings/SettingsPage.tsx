import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  KeyRound,
  Loader2,
  Shield,
  Sliders,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { OfflineArchiveCard } from '@/components/pwa/OfflineArchiveCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/hooks/useAuth';
import { usePreferences } from '@/hooks/usePreferences';
import {
  profileUpdateSchema,
  type ProfileUpdateFormValues,
} from '@/schemas/auth';
import {
  deleteOwnAccount,
  updateOwnProfile,
} from '@/services/profileService';
import type {
  CurrencyCode,
  DateFormatPattern,
  UserPreferences,
} from '@/types';
import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_DATE_FORMATS,
} from '@/utils/format';

export function SettingsPage() {
  const { user, profile, logout, resetPassword, refreshProfile } = useAuth();
  const { preferences, savePreferences } = usePreferences();
  const navigate = useNavigate();

  const [prefsDraft, setPrefsDraft] = useState<UserPreferences>(preferences);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [sendingReset, setSendingReset] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  useEffect(() => {
    setPrefsDraft(preferences);
  }, [preferences]);

  const hasPrefsChanges = useMemo(
    () =>
      prefsDraft.defaultCurrency !== preferences.defaultCurrency ||
      prefsDraft.dateFormat !== preferences.dateFormat ||
      prefsDraft.showBudgetOverview !== preferences.showBudgetOverview ||
      prefsDraft.showRecentTransactions !== preferences.showRecentTransactions,
    [prefsDraft, preferences],
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileUpdateFormValues>({
    resolver: zodResolver(profileUpdateSchema),
    mode: 'onTouched',
    defaultValues: {
      fullName: profile?.fullName ?? '',
      avatarUrl: profile?.avatarUrl ?? '',
    },
  });

  useEffect(() => {
    reset({
      fullName: profile?.fullName ?? '',
      avatarUrl: profile?.avatarUrl ?? '',
    });
  }, [profile?.fullName, profile?.avatarUrl, reset]);

  const watchedName = watch('fullName')?.trim() || user?.email || 'U';
  const initials = watchedName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const onSubmitProfile = async (values: ProfileUpdateFormValues) => {
    if (!user) return;
    const { error } = await updateOwnProfile(user.id, {
      fullName: values.fullName.trim(),
      avatarUrl: profile?.avatarUrl ?? null,
    });
    if (error) {
      toast.error(error);
      return;
    }
    await refreshProfile();
    toast.success('Profile updated.');
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    const { error } = await savePreferences(prefsDraft);
    setSavingPrefs(false);

    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Preferences saved.');
  };

  const handlePasswordReset = async () => {
    const targetEmail = profile?.email ?? user?.email;
    if (!targetEmail) return;

    setSendingReset(true);
    const { error } = await resetPassword(targetEmail);
    setSendingReset(false);

    if (error) {
      toast.error(error);
      return;
    }
    toast.success(`Password reset link sent to ${targetEmail}.`);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return;
    setIsDeletingAccount(true);

    const { error } = await deleteOwnAccount();
    if (error) {
      setIsDeletingAccount(false);
      toast.error(error);
      return;
    }

    await logout();
    setIsDeletingAccount(false);
    setDeleteModalOpen(false);
    toast.success('Your account has been permanently deleted.');
    navigate('/login', { replace: true });
  };

  const accountEmail = profile?.email ?? user?.email ?? '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      className="mx-auto max-w-3xl space-y-6"
    >
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--sw-text-primary)] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--sw-text-secondary)]">
          Manage your profile, currency, date format, and account security.
        </p>
      </div>

      <div className="space-y-6">
        {/* Profile */}
        <Card className="p-4 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
              <User className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
                Profile
              </h2>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Your account identity and display name
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit(onSubmitProfile)}
            noValidate
            className="space-y-4"
          >
            <div className="flex items-center gap-4 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] p-4">
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={watchedName}
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-12 shrink-0 rounded-xl border-2 border-[var(--sw-border-brutal)] object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] font-display text-base font-extrabold text-[var(--sw-text-primary)]">
                  {initials || 'SW'}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--sw-text-primary)]">
                  {watchedName}
                </p>
                <p className="truncate text-xs text-[var(--sw-text-secondary)]">
                  {accountEmail}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Display name"
                type="text"
                placeholder="Your name"
                error={errors.fullName?.message}
                {...register('fullName')}
              />

              <Input
                label="Email"
                type="email"
                value={accountEmail}
                disabled
              />
            </div>

            <div className="flex justify-end pt-1">
              <Button type="submit" disabled={isSubmitting || !isDirty}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Profile</span>
                )}
              </Button>
            </div>
          </form>
        </Card>

        {/* Preferences */}
        <Card className="space-y-5 p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
              <Sliders className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
                Preferences
              </h2>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Currency display, date formatting, and dashboard sections
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Currency Selector */}
              <Select
                id="pref-currency"
                label="Display Currency"
                value={prefsDraft.defaultCurrency}
                onValueChange={(nextCurrency) =>
                  setPrefsDraft((prev) => ({
                    ...prev,
                    defaultCurrency: nextCurrency as CurrencyCode,
                  }))
                }
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </Select>

              {/* Date Format */}
              <Select
                id="pref-date-format"
                label="Date Format"
                value={prefsDraft.dateFormat}
                onValueChange={(nextFormat) =>
                  setPrefsDraft((prev) => ({
                    ...prev,
                    dateFormat: nextFormat as DateFormatPattern,
                  }))
                }
              >
                {SUPPORTED_DATE_FORMATS.map((fmt) => (
                  <option key={fmt.pattern} value={fmt.pattern}>
                    {fmt.label}
                  </option>
                ))}
              </Select>
            </div>

            {/* Dashboard Sections */}
            <div className="space-y-2.5 pt-1">
              <span className="block text-sm font-semibold text-[var(--sw-text-primary)]">
                Dashboard Sections
              </span>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] px-4 py-3 text-sm transition-colors duration-150 hover:bg-[var(--sw-surface-muted)]/50">
                <div className="min-w-0">
                  <span className="block font-semibold text-[var(--sw-text-primary)]">
                    Budget Overview
                  </span>
                  <span className="text-xs text-[var(--sw-text-muted)]">
                    Show monthly pacing and category limits on the dashboard
                  </span>
                </div>
                <span className="relative inline-flex shrink-0 items-center">
                  <input
                    type="checkbox"
                    checked={prefsDraft.showBudgetOverview}
                    onChange={(e) =>
                      setPrefsDraft((prev) => ({
                        ...prev,
                        showBudgetOverview: e.target.checked,
                      }))
                    }
                    className="peer sr-only"
                  />
                  <span className="h-6 w-11 rounded-lg border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface-muted)] transition-colors duration-150 peer-checked:bg-[var(--sw-primary)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--sw-focus-ring)]" />
                  <span className="pointer-events-none absolute left-1 h-4 w-4 rounded-sm border border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] transition-transform duration-150 peer-checked:translate-x-5" />
                </span>
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] px-4 py-3 text-sm transition-colors duration-150 hover:bg-[var(--sw-surface-muted)]/50">
                <div className="min-w-0">
                  <span className="block font-semibold text-[var(--sw-text-primary)]">
                    Recent Transactions
                  </span>
                  <span className="text-xs text-[var(--sw-text-muted)]">
                    Show your latest 5 ledger entries on the dashboard
                  </span>
                </div>
                <span className="relative inline-flex shrink-0 items-center">
                  <input
                    type="checkbox"
                    checked={prefsDraft.showRecentTransactions}
                    onChange={(e) =>
                      setPrefsDraft((prev) => ({
                        ...prev,
                        showRecentTransactions: e.target.checked,
                      }))
                    }
                    className="peer sr-only"
                  />
                  <span className="h-6 w-11 rounded-lg border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface-muted)] transition-colors duration-150 peer-checked:bg-[var(--sw-primary)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--sw-focus-ring)]" />
                  <span className="pointer-events-none absolute left-1 h-4 w-4 rounded-sm border border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] transition-transform duration-150 peer-checked:translate-x-5" />
                </span>
              </label>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                disabled={savingPrefs || !hasPrefsChanges}
                onClick={() => void handleSavePreferences()}
              >
                {savingPrefs ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Preferences</span>
                )}
              </Button>
            </div>
          </div>
        </Card>

        {/* Offline Sync & Financial Archive */}
        <OfflineArchiveCard />

        {/* Account & Security */}
        <Card className="space-y-5 p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
              <Shield className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
                Security &amp; Account
              </h2>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Password recovery and permanent account deletion
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--sw-text-primary)]">
                Password Reset
              </p>
              <p className="truncate text-xs text-[var(--sw-text-secondary)]">
                Send a recovery link to {accountEmail}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              disabled={sendingReset || !accountEmail}
              onClick={() => void handlePasswordReset()}
            >
              {sendingReset ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <KeyRound className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>
                {sendingReset ? 'Sending...' : 'Send Reset Link'}
              </span>
            </Button>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-expense-soft)]/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--sw-expense)]">
                Delete Account
              </p>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Permanently remove your account, transactions, and budgets
              </p>
            </div>
            <Button
              type="button"
              variant="danger"
              size="sm"
              className="shrink-0"
              onClick={() => {
                setDeleteConfirmText('');
                setDeleteModalOpen(true);
              }}
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Delete Account</span>
            </Button>
          </div>
        </Card>
      </div>

      {/* Secure Account Deletion Modal */}
      <Modal
        open={deleteModalOpen}
        onClose={
          isDeletingAccount ? () => undefined : () => setDeleteModalOpen(false)
        }
        title="Delete Account Permanently"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-expense-soft)] p-3.5 text-xs text-[var(--sw-text-primary)] sm:text-sm">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sw-expense)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              This will permanently delete your account, profile, transactions,
              and budgets. This action cannot be undone.
            </p>
          </div>

          <Input
            label='Type "DELETE" to confirm'
            type="text"
            placeholder="DELETE"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
          />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingAccount}
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleteConfirmText !== 'DELETE' || isDeletingAccount}
              onClick={() => void handleDeleteAccount()}
            >
              {isDeletingAccount ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Deleting account...</span>
                </>
              ) : (
                <span>Permanently Delete</span>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
