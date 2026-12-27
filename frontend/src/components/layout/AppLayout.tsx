import { useEffect, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { PanelLeftOpen } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { CommandPalette } from './CommandPalette';
import { Tooltip } from '@/components/ui/Tooltip';
import { useUIStore } from '@/store/uiStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useAudioProcessing } from '@/hooks/useAudioProcessing';

export const AppLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setSidebarOpen = useUIStore((s) => s.setSidebarOpen);
  const setCommandOpen = useUIStore((s) => s.setCommandOpen);

  // Keeps recordings that are still being transcribed up to date.
  useAudioProcessing();

  useKeyboardShortcuts([
    { key: 'k', meta: true, handler: () => setCommandOpen(!useUIStore.getState().commandOpen) },
    { key: 'n', meta: true, handler: () => navigate('/') },
    { key: 'b', meta: true, handler: toggleSidebar },
  ]);

  useEffect(() => {
    const onMobile = window.innerWidth < 768;
    if (onMobile) setSidebarOpen(false);
  }, [setSidebarOpen, location.key]);

  const isChatRoute = location.pathname.startsWith('/chat/');

  return (
    <div className="flex h-dvh overflow-x-hidden overflow-y-auto bg-bg-primary">
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.div
            key="sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 256, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="h-full overflow-hidden max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:shadow-2xl"
          >
            <Sidebar
              onNewChat={() => {
                if (window.innerWidth < 768) setSidebarOpen(false);
                navigate('/');
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {!sidebarOpen && (
        <Tooltip label="Open sidebar" side="bottom">
          <button
            onClick={toggleSidebar}
            aria-label="Open sidebar"
            className="fixed left-3 top-3 z-30 rounded-lg border border-border-subtle bg-surface-2 p-2 text-text-muted shadow-lg transition-colors hover:bg-surface-hover hover:text-text-primary"
          >
            <PanelLeftOpen size={16} />
          </button>
        </Tooltip>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1" key={isChatRoute ? 'chat' : 'page'}>
          {children}
        </div>
      </div>

      <CommandPalette />
    </div>
  );
};