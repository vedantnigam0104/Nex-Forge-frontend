import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  Camera,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { AvatarEditorModal } from '@/components/profile/AvatarEditorModal';
import { UserAvatar } from '@/components/auth/UserAvatar';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { GoogleSignInCancelled } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/store/toastStore';
import { cn } from '@/lib/utils';

const MAX_NAME_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const inputClasses =
  'w-full rounded-xl border bg-surface-2 px-3.5 py-2.5 text-sm text-text-primary placeholder-text-muted outline-none transition-colors focus:border-accent-500/60 focus:ring-2 focus:ring-accent-500/20 disabled:cursor-not-allowed disabled:opacity-60';

const messageOf = (err: unknown) =>
  err instanceof Error ? err.message : 'Something went wrong. Please try again.';

const passwordStrength = (password: string) => {
  const score =
    (password.length >= MIN_PASSWORD_LENGTH ? 1 : 0) +
    (password.length >= 12 ? 1 : 0) +
    (/[a-z]/.test(password) && /[A-Z]/.test(password) ? 1 : 0) +
    (/\d/.test(password) && /[^A-Za-z0-9]/.test(password) ? 1 : 0);

  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500'];

  return { score, label: labels[score], color: colors[Math.max(0, score - 1)] };
};

export const ProfilePage = () => {
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const updateName = useAuthStore((s) => s.updateName);
  const uploadAvatar = useAuthStore((s) => s.uploadAvatar);
  const removeAvatar = useAuthStore((s) => s.removeAvatar);
  const changePassword = useAuthStore((s) => s.changePassword);
  const setPasswordWithGoogle = useAuthStore((s) => s.setPasswordWithGoogle);

  // Photo
  const fileInput = useRef<HTMLInputElement>(null);
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);

  // Name
  const [name, setName] = useState(user?.name ?? '');
  const [savingName, setSavingName] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // The stored profile can be older than the server's (for example it has no avatar yet).
  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const savedName = user?.name;
  useEffect(() => {
    if (savedName !== undefined) setName(savedName);
  }, [savedName]);

  if (!user) return null;

  const hasPassword = user.hasPassword;
  const passwordKnown = hasPassword !== undefined;
  const googleOnly = hasPassword === false;
  const hasGoogle = user.googleLinked === true;

  const memberSince = user.createdAt ? new Date(user.createdAt) : null;
  const memberSinceLabel =
    memberSince && !Number.isNaN(memberSince.getTime())
      ? memberSince.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
      : null;

  // ---- photo ----
  const handlePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error('Choose a PNG, JPEG or WebP image.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error('That image is larger than 8 MB.');
      return;
    }
    setPickedFile(file);
  };

  const handleSaveAvatar = async (dataUrl: string) => {
    setSavingAvatar(true);
    try {
      await uploadAvatar(dataUrl);
      setPickedFile(null);
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      await removeAvatar();
      toast.success(hasGoogle ? 'Back to your Google photo' : 'Profile photo removed');
    } catch (err) {
      toast.error(messageOf(err));
    }
  };

  // ---- name ----
  const trimmedName = name.trim();
  const nameError =
    trimmedName.length === 0
      ? 'Enter a display name.'
      : trimmedName.length > MAX_NAME_LENGTH
        ? `Use ${MAX_NAME_LENGTH} characters or fewer.`
        : null;
  const nameChanged = trimmedName !== user.name;

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (nameError || !nameChanged || savingName) return;

    setSavingName(true);
    try {
      await updateName(trimmedName);
      toast.success('Name updated');
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setSavingName(false);
    }
  };

  // ---- password ----
  const strength = passwordStrength(newPassword);

  const validatePassword = (): string | null => {
    if (!googleOnly && !currentPassword) return 'Enter your current password.';
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      return `Your new password needs at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (new TextEncoder().encode(newPassword).length > MAX_PASSWORD_BYTES) {
      return `Your new password is too long (${MAX_PASSWORD_BYTES} bytes at most).`;
    }
    if (!googleOnly && newPassword === currentPassword) {
      return 'Your new password must be different from the current one.';
    }
    if (newPassword !== confirmPassword) return 'The two new passwords do not match.';
    return null;
  };

  const handleSavePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (savingPassword) return;

    const problem = validatePassword();
    setPasswordError(problem);
    if (problem) return;

    setSavingPassword(true);
    try {
      if (googleOnly) await setPasswordWithGoogle(newPassword);
      else await changePassword(currentPassword, newPassword);

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordError(null);
      toast.success(googleOnly ? 'Password set. You can now also log in with email.' : 'Password updated. Other devices were signed out.');
    } catch (err) {
      if (!(err instanceof GoogleSignInCancelled)) setPasswordError(messageOf(err));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-bg-primary">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border-subtle px-4">
        <UserIcon size={15} className="text-text-muted" />
        <h1 className="text-sm font-medium text-text-primary">Profile</h1>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
          {/* identity */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-1"
          >
            <div className="relative h-28 overflow-hidden bg-gradient-to-r from-accent-700/50 via-accent-500/25 to-accent-400/10">
              <div className="absolute -left-10 -top-16 h-48 w-48 rounded-full bg-accent-400/25 blur-3xl" />
              <div className="absolute -bottom-20 right-10 h-48 w-64 rounded-full bg-accent-600/30 blur-3xl" />
            </div>

            <div className="px-6 pb-6">
              <div className="-mt-14 flex flex-col gap-5 sm:flex-row sm:items-end">
                <div className="group relative w-fit">
                  <UserAvatar
                    user={user}
                    size={112}
                    className="ring-4 ring-surface-1 shadow-lg shadow-black/20"
                  />
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    aria-label="Change profile photo"
                    className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 group-hover:opacity-100"
                  >
                    <Camera size={22} />
                  </button>
                </div>

                <div className="min-w-0 flex-1 sm:pb-1">
                  <h2 className="truncate text-xl font-semibold tracking-tight text-text-primary">{user.name}</h2>
                  <p className="mt-0.5 truncate text-sm text-text-secondary">{user.email}</p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {hasGoogle && <Badge>Google linked</Badge>}
                    {passwordKnown && hasPassword && <Badge>Email &amp; password</Badge>}
                    {memberSinceLabel && (
                      <Badge icon={<CalendarDays size={11} />}>Member since {memberSinceLabel}</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border-subtle pt-5">
                <Button onClick={() => fileInput.current?.click()}>
                  <Camera size={15} />
                  {user.hasCustomAvatar ? 'Change photo' : 'Upload photo'}
                </Button>
                {user.hasCustomAvatar && (
                  <Button variant="ghost" onClick={() => setRemoveOpen(true)}>
                    <Trash2 size={15} />
                    Remove photo
                  </Button>
                )}
                <p className="text-xs text-text-muted">
                  {user.hasCustomAvatar
                    ? 'PNG, JPEG or WebP.'
                    : hasGoogle && user.avatarUrl
                      ? 'You are using your Google photo. Upload one to replace it.'
                      : 'PNG, JPEG or WebP, up to 8 MB.'}
                </p>
                <input
                  ref={fileInput}
                  type="file"
                  accept={ACCEPTED_TYPES.join(',')}
                  onChange={handlePick}
                  className="hidden"
                />
              </div>
            </div>
          </motion.section>

          <div className="grid gap-6 md:grid-cols-2">
            {/* name */}
            <Card
              title="Display name"
              description="This is how you appear in the app."
              icon={<UserIcon size={16} />}
              delay={0.05}
            >
              <form onSubmit={handleSaveName} noValidate className="space-y-3">
                <div>
                  <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-text-primary">
                    Name
                  </label>
                  <input
                    id="profile-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    aria-invalid={Boolean(nameError)}
                    className={cn(inputClasses, nameError ? 'border-red-500/60' : 'border-border-subtle')}
                  />
                  <div className="mt-1.5 flex justify-between text-xs">
                    <span className="text-red-400">{nameChanged ? nameError : ''}</span>
                    <span className="text-text-muted">
                      {trimmedName.length}/{MAX_NAME_LENGTH}
                    </span>
                  </div>
                </div>
                <Button type="submit" disabled={!nameChanged || Boolean(nameError) || savingName} className="w-full">
                  {savingName ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Save name
                </Button>
              </form>
            </Card>

            {/* email */}
            <Card
              title="Email"
              description="Your sign-in address. It can't be changed here."
              icon={<Mail size={16} />}
              delay={0.1}
            >
              <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium text-text-primary">
                Email address
              </label>
              <div className="relative">
                <input
                  id="profile-email"
                  value={user.email}
                  readOnly
                  disabled
                  className={cn(inputClasses, 'border-border-subtle pr-10')}
                />
                <Lock size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-text-muted">
                {hasGoogle
                  ? 'This address is verified by Google.'
                  : 'Use this address together with your password to log in.'}
              </p>
            </Card>
          </div>

          {/* password */}
          <Card
            title={googleOnly ? 'Set a password' : 'Password'}
            description={
              googleOnly
                ? 'You signed in with Google. Add a password to also log in with your email.'
                : 'Choose a strong password you do not use anywhere else.'
            }
            icon={<KeyRound size={16} />}
            delay={0.15}
          >
            {!passwordKnown ? (
              <div className="h-24 animate-pulse rounded-xl bg-surface-3" aria-label="Loading" />
            ) : (
              <form onSubmit={handleSavePassword} noValidate className="space-y-4">
                {!googleOnly && (
                  <PasswordField
                    id="current-password"
                    label="Current password"
                    value={currentPassword}
                    onChange={setCurrentPassword}
                    autoComplete="current-password"
                    visible={showPasswords}
                    onToggleVisible={() => setShowPasswords((v) => !v)}
                  />
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <PasswordField
                      id="new-password"
                      label="New password"
                      value={newPassword}
                      onChange={setNewPassword}
                      autoComplete="new-password"
                      visible={showPasswords}
                      onToggleVisible={() => setShowPasswords((v) => !v)}
                    />
                    {newPassword && (
                      <div className="mt-2">
                        <div className="flex gap-1.5" aria-hidden>
                          {[1, 2, 3, 4].map((step) => (
                            <span
                              key={step}
                              className={cn(
                                'h-1 flex-1 rounded-full transition-colors',
                                step <= strength.score ? strength.color : 'bg-surface-3'
                              )}
                            />
                          ))}
                        </div>
                        <p className="mt-1 text-xs text-text-muted">{strength.label}</p>
                      </div>
                    )}
                  </div>
                  <PasswordField
                    id="confirm-password"
                    label="Confirm new password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    autoComplete="new-password"
                    visible={showPasswords}
                    onToggleVisible={() => setShowPasswords((v) => !v)}
                  />
                </div>

                {passwordError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400"
                  >
                    {passwordError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="max-w-sm text-xs leading-relaxed text-text-muted">
                    {googleOnly
                      ? 'You will be asked to confirm with Google first.'
                      : 'You stay signed in here. Every other device is signed out.'}
                  </p>
                  <Button type="submit" disabled={savingPassword}>
                    {savingPassword && <Loader2 size={14} className="animate-spin" />}
                    {googleOnly ? 'Confirm with Google & set password' : 'Update password'}
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      </div>

      <AvatarEditorModal
        file={pickedFile}
        saving={savingAvatar}
        onCancel={() => setPickedFile(null)}
        onSave={handleSaveAvatar}
      />

      <ConfirmationDialog
        open={removeOpen}
        title="Remove profile photo?"
        message={
          hasGoogle
            ? 'Your uploaded photo will be deleted and your Google photo will be used again.'
            : 'Your uploaded photo will be deleted and the default avatar will be used.'
        }
        confirmLabel="Remove"
        onClose={() => setRemoveOpen(false)}
        onConfirm={() => void handleRemoveAvatar()}
      />
    </div>
  );
};

const Badge = ({ children, icon }: { children: ReactNode; icon?: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-500/25 bg-accent-500/10 px-2.5 py-1 text-[11px] font-medium text-accent-400">
    {icon}
    {children}
  </span>
);

const Card = ({
  title,
  description,
  icon,
  delay = 0,
  children,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  delay?: number;
  children: ReactNode;
}) => (
  <motion.section
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, ease: 'easeOut', delay }}
    className="rounded-2xl border border-border-subtle bg-surface-1 p-6"
  >
    <div className="mb-5 flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent-500/25 bg-accent-500/10 text-accent-400">
        {icon}
      </span>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-text-primary">{title}</h2>
        <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
      </div>
    </div>
    {children}
  </motion.section>
);

const PasswordField = ({
  id,
  label,
  value,
  onChange,
  autoComplete,
  visible,
  onToggleVisible,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  visible: boolean;
  onToggleVisible: () => void;
}) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-primary">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className={cn(inputClasses, 'border-border-subtle pr-11')}
      />
      <button
        type="button"
        onClick={onToggleVisible}
        aria-label={visible ? 'Hide passwords' : 'Show passwords'}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-text-muted transition-colors hover:text-text-primary"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  </div>
);