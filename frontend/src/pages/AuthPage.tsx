import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Brain, Eye, EyeOff, FileText, Loader2, ShieldCheck, Wrench } from 'lucide-react';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { Logo } from '@/components/ui/Logo';
import { useAuthStore } from '@/store/authStore';
import { ApiError } from '@/services/http';
import { BRANDING } from '@/config/branding';

type Mode = 'login' | 'signup';
type Field = 'name' | 'email' | 'password';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mirrors the validation on RegisterRequest / LoginRequest in the backend. */
const validate = (mode: Mode, v: Record<Field, string>) => {
  const errors: Partial<Record<Field, string>> = {};

  if (mode === 'signup') {
    const name = v.name.trim();
    if (!name) errors.name = 'Enter your name.';
    else if (name.length > 100) errors.name = 'Use 100 characters or fewer.';
  }

  const email = v.email.trim();
  if (!email) errors.email = 'Enter your email address.';
  else if (!EMAIL_RE.test(email) || email.length > 255) errors.email = 'Enter a valid email address.';

  if (!v.password) {
    errors.password = mode === 'login' ? 'Enter your password.' : 'Choose a password.';
  } else if (mode === 'signup') {
    if (v.password.length < 8) errors.password = 'Use at least 8 characters.';
    else if (new TextEncoder().encode(v.password).length > 72) errors.password = 'Use 72 bytes or fewer.';
  }

  return errors;
};

const errorMessage = (err: unknown): string => {
  if (err instanceof ApiError) {
    // Bean-validation failures come back as a generic 400 with no field details.
    if (err.status === 400) return 'Please check the details you entered and try again.';
    return err.message;
  }
  return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
};

const perks = [
  { icon: Brain, text: 'Per-chat memory that keeps your context' },
  { icon: FileText, text: 'Ask questions about your own PDFs' },
  { icon: Wrench, text: 'Built-in tools: regex, JSON, cron, encoding and more' },
  { icon: ShieldCheck, text: 'Private accounts with secure, revocable sessions' },
];

export const AuthPage = ({ mode }: { mode: Mode }) => {
  const location = useLocation();
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);

  const prefill = (location.state as { email?: string } | null)?.email ?? '';
  const [values, setValues] = useState<Record<Field, string>>({ name: '', email: prefill, password: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isSignup = mode === 'signup';
  // Carry the "where were they going" state across the login <-> signup switch.
  const switchState = location.state;

  const setField = (field: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const found = validate(mode, values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      if (isSignup) await register(values.name, values.email, values.password);
      else await login(values.email, values.password);
      // Success: the route guard moves the user into the app.
    } catch (err) {
      setFormError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-dvh bg-bg-primary lg:grid-cols-2">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <Logo />

        <div className="flex flex-1 items-center justify-center py-10">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="w-full max-w-sm"
          >
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              {isSignup ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="mt-1.5 text-sm text-text-secondary">
              {isSignup
                ? `Start building with ${BRANDING.productName}${BRANDING.productNameSuffix}.`
                : 'Log in to pick up where you left off.'}
            </p>

            <div className="mt-7">
              <GoogleButton />
            </div>

            <div className="my-6 flex items-center gap-3 text-xs text-text-muted">
              <span className="h-px flex-1 bg-border-subtle" />
              or
              <span className="h-px flex-1 bg-border-subtle" />
            </div>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {isSignup && (
                <TextField
                  id="name"
                  label="Name"
                  autoComplete="name"
                  value={values.name}
                  onChange={setField('name')}
                  error={errors.name}
                />
              )}
              <TextField
                id="email"
                label="Email"
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={setField('email')}
                error={errors.email}
              />
              <TextField
                id="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                value={values.password}
                onChange={setField('password')}
                error={errors.password}
                hint={isSignup ? 'At least 8 characters.' : undefined}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="rounded-md p-1.5 text-text-muted transition-colors hover:text-text-primary"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
              />

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400"
                >
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-accent-600 px-4 py-3 text-sm font-medium text-white shadow-sm shadow-accent-600/25 transition-all hover:bg-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                {isSignup ? 'Create account' : 'Log in'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-text-secondary">
              {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
              <Link
                to={isSignup ? '/login' : '/signup'}
                state={switchState}
                className="font-medium text-accent-400 hover:text-accent-300"
              >
                {isSignup ? 'Log in' : 'Sign up'}
              </Link>
            </p>
          </motion.div>
        </div>

        <Link to="/" className="text-xs text-text-muted transition-colors hover:text-text-primary">
          ← Back to home
        </Link>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-border-subtle bg-surface-1 lg:flex lg:items-center lg:justify-center">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-accent-700/25 blur-3xl" />
        <div className="relative max-w-md px-10">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-text-primary">
            Your AI pair programmer, <span className="text-accent-400">on your terms.</span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-text-secondary">{BRANDING.tagline}</p>
          <ul className="mt-8 flex flex-col gap-4">
            {perks.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-text-secondary">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent-500/25 bg-accent-500/10 text-accent-400">
                  <Icon size={17} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
};

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  autoComplete?: string;
  error?: string;
  hint?: string;
  trailing?: React.ReactNode;
}

const TextField = ({
  id,
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
  error,
  hint,
  trailing,
}: TextFieldProps) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-primary">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-help` : undefined}
        className={`w-full rounded-xl border bg-surface-2 px-3.5 py-2.5 text-sm text-text-primary placeholder-text-muted outline-none transition-colors focus:border-accent-500/60 focus:ring-2 focus:ring-accent-500/20 ${
          error ? 'border-red-500/60' : 'border-border-subtle'
        } ${trailing ? 'pr-11' : ''}`}
      />
      {trailing && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</div>}
    </div>
    {(error || hint) && (
      <p id={`${id}-help`} className={`mt-1.5 text-xs ${error ? 'text-red-400' : 'text-text-muted'}`}>
        {error ?? hint}
      </p>
    )}
  </div>
);