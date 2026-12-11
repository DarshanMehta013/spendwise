import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  KeyRound,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Shield,
  Sliders,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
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
  ThemeMode,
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

  const [signingOut, setSigningOut] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  useEffect(() => {
    setPrefsDraft(preferences);
  }, [preferences]);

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

  const watchedAvatarUrl = watch('avatarUrl')?.trim() || '';

  useEffect(() => {
    setAvatarLoadError(false);
  }, [watchedAvatarUrl]);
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
      avatarUrl: values.avatarUrl?.trim() ? values.avatarUrl.trim() : null,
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

  const handleSignOut = async () => {
    setSigningOut(true);
    const { error } = await logout();
    setSigningOut(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Signed out.');
    navigate('/login', { replace: true });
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

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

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
          Manage your profile, currency, date format, theme, and account
          security.
        </p>
      </div>

      <div className="space-y-6">
        {/* Profile */}
        <Card className="p-4 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]">
              <User className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
                Profile
              </h2>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Update your display name and profile avatar
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit(onSubmitProfile)}
            noValidate
            className="space-y-4"
          >
            <div className="flex items-center gap-4 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-4">
              {watchedAvatarUrl && !avatarLoadError ? (
                <img
                  src={watchedAvatarUrl}
                  alt={watchedName}
                  loading="lazy"
                  decoding="async"
                  onError={() => setAvatarLoadError(true)}
                  className="h-14 w-14 shrink-0 rounded-full border border-[var(--sw-border)] object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] font-display text-lg font-bold text-[var(--sw-text-primary)]">
                  {initials || 'SW'}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--sw-text-primary)]">
                  {watchedName}
                </p>
                <p className="truncate text-xs text-[var(--sw-text-secondary)]">
                  {profile?.email ?? user?.email ?? ''}
                </p>
              </div>
            </div>

            <Input
              label="Email"
              type="email"
              value={profile?.email ?? user?.email ?? ''}
              disabled
            />

            <Input
              label="Display name"
              type="text"
              placeholder="Your name"
              error={errors.fullName?.message}
              {...register('fullName')}
            />

            <Input
              label="Avatar URL"
              type="url"
              placeholder="https://example.com/avatar.png"
              hint="Optional image URL for your profile avatar"
              error={errors.avatarUrl?.message}
              {...register('avatarUrl')}
            />

            <div className="pt-1">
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
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-info-soft)] text-[var(--sw-info)]">
              <Sliders className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
                Preferences
              </h2>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Currency display, date formatting, theme, and dashboard layout
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Currency Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="pref-currency"
                className="block text-sm font-semibold text-[var(--sw-text-primary)]"
              >
                Display Currency
              </label>
              <select
                id="pref-currency"
                value={prefsDraft.defaultCurrency}
                onChange={(e) =>
                  setPrefsDraft((prev) => ({
                    ...prev,
                    defaultCurrency: e.target.value as CurrencyCode,
                  }))
                }
                className="h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-input-bg)] px-3.5 text-base text-[var(--sw-text-primary)] transition-colors duration-150 ease-[var(--sw-ease-polar)] hover:border-[var(--sw-border-hover)] focus:border-[var(--sw-focus-ring)] focus:outline-none focus:ring-2 focus:ring-[var(--sw-focus-ring)]/20"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[var(--sw-text-muted)]">
                Changes the currency symbol and formatting only; stored
                transaction amounts are not converted.
              </p>
            </div>

            {/* Date Format */}
            <div className="space-y-1.5">
              <label
                htmlFor="pref-date-format"
                className="block text-sm font-semibold text-[var(--sw-text-primary)]"
              >
                Date Format
              </label>
              <select
                id="pref-date-format"
                value={prefsDraft.dateFormat}
                onChange={(e) =>
                  setPrefsDraft((prev) => ({
                    ...prev,
                    dateFormat: e.target.value as DateFormatPattern,
                  }))
                }
                className="h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-input-bg)] px-3.5 text-base text-[var(--sw-text-primary)] transition-colors duration-150 ease-[var(--sw-ease-polar)] hover:border-[var(--sw-border-hover)] focus:border-[var(--sw-focus-ring)] focus:outline-none focus:ring-2 focus:ring-[var(--sw-focus-ring)]/20"
              >
                {SUPPORTED_DATE_FORMATS.map((fmt) => (
                  <option key={fmt.pattern} value={fmt.pattern}>
                    {fmt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Theme Preference */}
            <div className="space-y-1.5">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--sw-text-primary)]">
                <Palette
                  className="h-4 w-4 text-[var(--sw-text-secondary)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Theme</span>
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-1">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = prefsDraft.themePreference === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setPrefsDraft((prev) => ({
                          ...prev,
                          themePreference: opt.value,
                        }))
                      }
                      aria-pressed={active}
                      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors duration-150 ease-[var(--sw-ease-polar)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] ${
                        active
                          ? 'bg-[var(--sw-primary)] text-[var(--sw-primary-ink)]'
                          : 'text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dashboard Preferences */}
            <div className="space-y-2.5 pt-1">
              <span className="block text-sm font-semibold text-[var(--sw-text-primary)]">
                Dashboard Sections
              </span>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-bg)] px-4 py-3 text-sm transition-colors duration-150 hover:border-[var(--sw-border-hover)]">
                <div className="min-w-0">
                  <span className="block font-medium text-[var(--sw-text-primary)]">
                    Show Budget Overview
                  </span>
                  <span className="text-xs text-[var(--sw-text-muted)]">
                    Display monthly pacing and category limits on the dashboard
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
                  <span className="h-6 w-11 rounded-full bg-[var(--sw-border-strong)]/40 transition-colors duration-150 peer-checked:bg-[var(--sw-primary)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--sw-focus-ring)]" />
                  <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-[var(--sw-bg)] shadow-xs transition-transform duration-150 peer-checked:translate-x-5 peer-checked:bg-[var(--sw-primary-ink)]" />
                </span>
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-bg)] px-4 py-3 text-sm transition-colors duration-150 hover:border-[var(--sw-border-hover)]">
                <div className="min-w-0">
                  <span className="block font-medium text-[var(--sw-text-primary)]">
                    Show Recent Transactions
                  </span>
                  <span className="text-xs text-[var(--sw-text-muted)]">
                    Display your latest 5 ledger entries on the dashboard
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
                  <span className="h-6 w-11 rounded-full bg-[var(--sw-border-strong)]/40 transition-colors duration-150 peer-checked:bg-[var(--sw-primary)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--sw-focus-ring)]" />
                  <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-[var(--sw-bg)] shadow-xs transition-transform duration-150 peer-checked:translate-x-5 peer-checked:bg-[var(--sw-primary-ink)]" />
                </span>
              </label>
            </div>

            <div className="pt-1">
              <Button
                type="button"
                disabled={savingPrefs}
                onClick={() => void handleSavePreferences()}
              >
                {savingPrefs ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving preferences...</span>
                  </>
                ) : (
                  <span>Save Preferences</span>
                )}
              </Button>
            </div>
          </div>
        </Card>

        {/* Account & Security */}
        <Card className="space-y-5 p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-income-soft)] text-[var(--sw-income)]">
              <Shield className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
                Account &amp; Security
              </h2>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Signed in as {user?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={sendingReset}
              onClick={() => void handlePasswordReset()}
            >
              {sendingReset ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <KeyRound className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>
                {sendingReset ? 'Sending reset link...' : 'Send Password Reset'}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
            </Button>
          </div>
        </Card>

        {/* Danger Zone */}
        <Card className="space-y-5 border-[var(--sw-expense)]/30 p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-expense)]/30 bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]">
              <AlertTriangle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
                Danger Zone
              </h2>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Permanently delete your account and all associated financial data.
              </p>
            </div>
          </div>

          <div>
            <Button
              type="button"
              variant="danger"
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
          <div className="flex items-start gap-3 rounded-xl border border-[var(--sw-expense)]/30 bg-[var(--sw-expense-soft)] p-3.5 text-xs text-[var(--sw-text-primary)] sm:text-sm">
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
