import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Brain,
  Cpu,
  FileText,
  Moon,
  Paperclip,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Wrench,
} from 'lucide-react';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { ROLE_ICONS } from '@/components/chat/ModeSelector';
import { Logo } from '@/components/ui/Logo';
import { ASSISTANT_ROLES } from '@/config/assistant';
import { BRANDING } from '@/config/branding';
import { useTheme } from '@/hooks/useTheme';

const features = [
  {
    icon: Cpu,
    title: 'Runs on your machine',
    text: 'Powered by a local Ollama model, so your code never has to leave your computer.',
  },
  {
    icon: FileText,
    title: 'Chat with your PDFs',
    text: 'Upload specs, docs or papers and get answers grounded in the pages you provided.',
  },
  {
    icon: Wrench,
    title: 'Developer tools built in',
    text: 'The assistant can run regex, JSON, cron, encoding, date/time and math tools for you.',
  },
  {
    icon: Brain,
    title: 'Memory per conversation',
    text: 'Each chat keeps its own context. Switch memory off for any conversation you want fresh.',
  },
  {
    icon: ShieldCheck,
    title: 'Private accounts',
    text: 'Secure sign-in with email or Google, short-lived sessions and log out of every device.',
  },
  {
    icon: Sparkles,
    title: 'Tuned to how you work',
    text: 'Set your language, experience level and answer style once and every reply follows it.',
  },
];

const tools = ['Regex', 'JSON', 'Cron', 'Base64 / URL', 'Date & time', 'Math', 'Text', 'Network'];

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.45, ease: 'easeOut' as const },
};

export const LandingPage = () => {
  const navigate = useNavigate();
  const { resolved, setTheme } = useTheme();
  const [email, setEmail] = useState('');

  const handleEmail = (e: FormEvent) => {
    e.preventDefault();
    navigate('/signup', { state: { email: email.trim() } });
  };

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-bg-primary text-text-primary">
      {/* background glow + grid */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[44rem] overflow-hidden">
        <div className="absolute left-1/2 top-[-12rem] h-[34rem] w-[54rem] -translate-x-1/2 rounded-full bg-accent-500/20 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'linear-gradient(var(--border-subtle) 1px, transparent 1px), linear-gradient(90deg, var(--border-subtle) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse at top, black 20%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(ellipse at top, black 20%, transparent 70%)',
          }}
        />
      </div>

      {/* nav */}
      <header className="sticky top-0 z-30 border-b border-border-subtle/60 bg-bg-primary/70 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Logo />
          <div className="ml-6 hidden items-center gap-6 text-sm text-text-secondary md:flex">
            <a href="#modes" className="transition-colors hover:text-text-primary">Modes</a>
            <a href="#features" className="transition-colors hover:text-text-primary">Features</a>
            <a href="#tools" className="transition-colors hover:text-text-primary">Tools</a>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme({ theme: resolved === 'dark' ? 'light' : 'dark' })}
              aria-label="Toggle theme"
              className="rounded-lg p-2 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
            >
              {resolved === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Link
              to="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="rounded-lg bg-accent-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm shadow-accent-600/25 transition-all hover:bg-accent-500"
            >
              Sign up
            </Link>
          </div>
        </nav>
      </header>

      {/* hero */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-16 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-accent-500/30 bg-accent-500/10 px-3 py-1 text-xs font-medium text-accent-400">
            <Cpu size={12} /> Local AI · Spring Boot · Ollama
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
            Code, debug and learn with an AI that{' '}
            <span className="bg-gradient-to-r from-accent-400 to-accent-600 bg-clip-text text-transparent">
              lives on your machine.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
            {BRANDING.tagline} Review pull requests, trace stack traces and ask questions about your
            documents, all in one focused chat.
          </p>

          <div className="mt-8 w-full max-w-sm">
            <GoogleButton />
            <div className="my-4 flex items-center gap-3 text-xs text-text-muted">
              <span className="h-px flex-1 bg-border-subtle" />
              or
              <span className="h-px flex-1 bg-border-subtle" />
            </div>
            <form onSubmit={handleEmail} className="flex flex-col gap-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Email address"
                autoComplete="email"
                className="w-full rounded-xl border border-border-subtle bg-surface-2 px-4 py-3 text-sm text-text-primary placeholder-text-muted outline-none transition-colors focus:border-accent-500/60 focus:ring-2 focus:ring-accent-500/20"
              />
              <button
                type="submit"
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-accent-600 px-4 py-3 text-sm font-medium text-white shadow-sm shadow-accent-600/25 transition-all hover:bg-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
              >
                Continue with email
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </button>
            </form>
            <p className="mt-4 text-sm text-text-secondary">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-accent-400 hover:text-accent-300">
                Log in
              </Link>
            </p>
          </div>
        </motion.div>

        <ChatPreview />
      </section>

      {/* modes */}
      <section id="modes" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
        <motion.div {...fadeUp} className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight">One assistant, four ways to help</h2>
          <p className="mt-3 text-text-secondary">
            Pick the mode that fits the job. You can switch at any time from the chat box.
          </p>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ASSISTANT_ROLES.map((role, i) => {
            const Icon = ROLE_ICONS[role.id];
            return (
              <motion.div
                key={role.id}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: i * 0.06 }}
                className="rounded-2xl border border-border-subtle bg-surface-1 p-5 transition-colors hover:border-accent-500/40 hover:bg-surface-2"
              >
                <span className="inline-flex rounded-xl border border-accent-500/25 bg-accent-500/10 p-2.5 text-accent-400">
                  <Icon size={18} />
                </span>
                <h3 className="mt-4 text-sm font-semibold">{role.label}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">{role.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
        <motion.div {...fadeUp} className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight">Built for the way developers work</h2>
          <p className="mt-3 text-text-secondary">
            Everything you need from an AI pair programmer, with none of the cloud lock-in.
          </p>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }, i) => (
            <motion.div
              key={title}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: (i % 3) * 0.06 }}
              className="rounded-2xl border border-border-subtle bg-surface-2 p-6"
            >
              <Icon size={18} className="text-accent-400" />
              <h3 className="mt-3 text-sm font-semibold">{title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">{text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* tools */}
      <section id="tools" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-10">
        <motion.div
          {...fadeUp}
          className="rounded-3xl border border-border-subtle bg-surface-1 p-8 text-center sm:p-12"
        >
          <h2 className="text-2xl font-semibold tracking-tight">Tools the assistant can use on its own</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-text-secondary">
            Ask in plain English. When a tool gives a more reliable answer than guessing, it runs it.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {tools.map((t) => (
              <span
                key={t}
                className="rounded-full border border-border-subtle bg-surface-2 px-3.5 py-1.5 text-xs font-medium text-text-secondary"
              >
                {t}
              </span>
            ))}
          </div>
        </motion.div>
      </section>

      {/* final call to action */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <motion.div
          {...fadeUp}
          className="relative overflow-hidden rounded-3xl border border-accent-500/25 bg-gradient-to-br from-accent-600/20 via-surface-1 to-surface-1 px-6 py-14 text-center"
        >
          <h2 className="text-3xl font-semibold tracking-tight">Ready to build something?</h2>
          <p className="mx-auto mt-3 max-w-md text-text-secondary">
            Create a free account and start your first conversation in under a minute.
          </p>
          <div className="mx-auto mt-7 flex max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Link
              to="/signup"
              className="rounded-xl bg-accent-600 px-6 py-3 text-sm font-medium text-white shadow-sm shadow-accent-600/25 transition-all hover:bg-accent-500"
            >
              Get started
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-border-subtle bg-surface-2 px-6 py-3 text-sm font-medium text-text-primary transition-colors hover:bg-surface-hover"
            >
              Log in
            </Link>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-border-subtle">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-xs text-text-muted sm:flex-row">
          <Logo size="sm" />
          <p>
            © {new Date().getFullYear()} {BRANDING.productName}
            {BRANDING.productNameSuffix}. Built with Spring Boot, React and Ollama.
          </p>
        </div>
      </footer>
    </div>
  );
};

/** A static mock of the chat, so visitors see what they are signing up for. */
const ChatPreview = () => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay: 0.1 }}
    className="relative"
    aria-hidden
  >
    <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-accent-500/25 to-transparent blur-2xl" />
    <div className="relative overflow-hidden rounded-2xl border border-border-subtle bg-surface-2 shadow-2xl">
      <div className="flex items-center gap-2 border-b border-border-subtle px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-green-400/70" />
        <span className="ml-3 rounded-full border border-accent-500/25 bg-accent-500/10 px-2.5 py-0.5 text-[11px] font-medium text-accent-400">
          Code Reviewer
        </span>
      </div>

      <div className="space-y-4 p-5 text-[13px]">
        <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-accent-600 px-4 py-2.5 text-white">
          Can you review this Spring controller?
        </div>

        <div className="max-w-[92%] space-y-3 rounded-2xl rounded-bl-md border border-border-subtle bg-surface-1 px-4 py-3 text-text-secondary">
          <p>Found two things worth fixing before you merge:</p>
          <pre className="overflow-x-auto rounded-lg border border-border-subtle bg-bg-primary p-3 font-mono text-[12px] leading-relaxed">
            <code>
              <span className="text-text-muted">{'// 1. validate the request body'}</span>
              {'\n'}
              <span className="text-purple-400">@PostMapping</span>
              {'\n'}
              <span className="text-purple-400">public</span> User create(
              {'\n  '}
              <span className="text-accent-400">@Valid @RequestBody</span> UserDto dto) {'{'} … {'}'}
            </code>
          </pre>
          <p>2. The service swallows exceptions, so failures never reach the client.</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-1 text-[11px] text-text-muted">
              <Wrench size={11} /> regex tool
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-1 text-[11px] text-text-muted">
              <FileText size={11} /> style-guide.pdf
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-border-subtle p-3">
        <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-1 px-3 py-2.5 text-text-muted">
          <Paperclip size={15} />
          <span className="flex-1 text-[13px]">Ask anything about your code…</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-600 text-white">
            <Send size={13} />
          </span>
        </div>
      </div>
    </div>
  </motion.div>
);