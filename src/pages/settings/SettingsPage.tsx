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
    navigate('/', { replace: true });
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
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Settings
        </h1>
        <p className="text-[0.875rem] text-[var(--sw-text-secondary)]">
          Manage your profile, currency, date format, theme, and account
          security.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Settings */}
        <Card className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-secondary-soft)] text-[var(--sw-secondary-text)]">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Profile Settings</h2>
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
            <div className="flex items-center gap-4 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-3.5">
              {watchedAvatarUrl ? (
                <img
                  src={watchedAvatarUrl}
                  alt={watchedName}
                  loading="lazy"
                  decoding="async"
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-[var(--sw-border)]"
                />
              ) : (
                <div className="sw-gradient-brand flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-[#FCF1E9] shadow-sm">
                  {initials || 'SW'}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[0.875rem] font-semibold truncate">{watchedName}</p>
                <p className="text-xs text-[var(--sw-text-secondary)] truncate">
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
          </form>
        </Card>

        {/* Application & Dashboard Preferences */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-primary-soft)] text-[var(--sw-primary)]">
              <Sliders className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Preferences</h2>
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
                className="block text-[0.875rem] font-medium text-[var(--sw-text-primary)]"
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
                className="h-11 w-full rounded-xl border border-[var(--sw-border-strong)] bg-[var(--sw-surface)] px-3.5 text-[0.875rem] text-[var(--sw-text-primary)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Changes the currency symbol and formatting only; stored
                transaction amounts are not converted.
              </p>
            </div>

            {/* Date Format */}
            <div className="space-y-1.5">
              <label
                htmlFor="pref-date-format"
                className="block text-[0.875rem] font-medium text-[var(--sw-text-primary)]"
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
                className="h-11 w-full rounded-xl border border-[var(--sw-border-strong)] bg-[var(--sw-surface)] px-3.5 text-[0.875rem] text-[var(--sw-text-primary)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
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
              <span className="flex items-center gap-1.5 text-[0.875rem] font-medium text-[var(--sw-text-primary)]">
                <Palette className="h-4 w-4 text-[var(--sw-primary)]" aria-hidden="true" />
                <span>Theme</span>
              </span>
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-1">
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
                      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--sw-primary)] text-[#FCF1E9] shadow-xs'
                          : 'text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dashboard Preferences */}
            <div className="space-y-2.5 pt-1">
              <span className="block text-[0.875rem] font-medium text-[var(--sw-text-primary)]">
                Dashboard Sections
              </span>

              <label className="flex items-center justify-between rounded-xl border border-[var(--sw-border)] px-3.5 py-2.5 text-[0.875rem] cursor-pointer">
                <span>Show Budget Overview</span>
                <input
                  type="checkbox"
                  checked={prefsDraft.showBudgetOverview}
                  onChange={(e) =>
                    setPrefsDraft((prev) => ({
                      ...prev,
                      showBudgetOverview: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-primary rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-[var(--sw-border)] px-3.5 py-2.5 text-[0.875rem] cursor-pointer">
                <span>Show Recent Transactions</span>
                <input
                  type="checkbox"
                  checked={prefsDraft.showRecentTransactions}
                  onChange={(e) =>
                    setPrefsDraft((prev) => ({
                      ...prev,
                      showRecentTransactions: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-primary rounded cursor-pointer"
                />
              </label>
            </div>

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
        </Card>

        {/* Account Management */}
        <Card variant="muted" className="p-6 lg:col-span-2 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-success-soft)] text-[var(--sw-success)]">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Account Management</h2>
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
                <KeyRound className="h-4 w-4" aria-hidden="true" />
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
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
            </Button>

            <Button
              type="button"
              variant="danger"
              onClick={() => {
                setDeleteConfirmText('');
                setDeleteModalOpen(true);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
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
          <div className="flex items-start gap-3 rounded-xl border border-danger/25 bg-[var(--sw-danger-soft)] p-3.5 text-xs sm:text-[0.875rem] text-[var(--sw-text-primary)]">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-danger"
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
