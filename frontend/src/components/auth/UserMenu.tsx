import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronsUpDown, LogOut, MonitorOff, Settings, User } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/store/toastStore';
import { cn } from '@/lib/utils';

interface UserMenuProps {
  /** "sidebar": avatar + name over email. "header": name + avatar, top right. */
  variant: 'sidebar' | 'header';
}

export const UserMenu = ({ variant }: UserMenuProps) => {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const logoutAll = useAuthStore((s) => s.logoutAll);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;

  const handleLogout = () => {
    setOpen(false);
    logout();
    navigate('/', { replace: true });
  };

  const handleLogoutAll = async () => {
    setOpen(false);
    try {
      await logoutAll();
      navigate('/', { replace: true });
      toast.success('Signed out of all devices');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not sign out of all devices.');
    }
  };

  const avatar = <UserAvatar user={user} size={32} className="ring-1 ring-border-subtle" />;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className={cn(
          'flex items-center gap-2.5 rounded-lg text-left transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500',
          variant === 'sidebar' ? 'w-full px-2 py-2' : 'py-1 pl-2 pr-1'
        )}
      >
        {variant === 'header' ? (
          <>
            <span className="hidden max-w-[10rem] truncate text-sm font-medium text-text-primary sm:block">
              {user.name}
            </span>
            {avatar}
          </>
        ) : (
          <>
            {avatar}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-text-primary">{user.name}</span>
              <span className="block truncate text-xs text-text-muted">{user.email}</span>
            </span>
            <ChevronsUpDown size={14} className="shrink-0 text-text-muted" />
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-50 w-60 rounded-xl border border-border-subtle bg-surface-2 p-1.5 shadow-2xl',
            variant === 'sidebar' ? 'bottom-full left-0 mb-2' : 'right-0 top-full mt-2'
          )}
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-medium text-text-primary">{user.name}</p>
            <p className="truncate text-xs text-text-muted">{user.email}</p>
          </div>
          <div className="my-1 h-px bg-border-subtle" />
          <MenuItem
            icon={<User size={15} />}
            label="Profile"
            onClick={() => {
              setOpen(false);
              navigate('/profile');
            }}
          />
          <MenuItem
            icon={<Settings size={15} />}
            label="Settings"
            onClick={() => {
              setOpen(false);
              navigate('/settings');
            }}
          />
          <MenuItem icon={<LogOut size={15} />} label="Log out" onClick={handleLogout} />
          <MenuItem icon={<MonitorOff size={15} />} label="Log out of all devices" onClick={handleLogoutAll} />
        </div>
      )}
    </div>
  );
};

const MenuItem = ({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
  >
    {icon}
    {label}
  </button>
);