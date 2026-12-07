import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Shell, PublicOnly } from '@/components/auth/AuthRoutes';
import { ToastViewport } from '@/components/ui/Toast';
import { AuthPage } from '@/pages/AuthPage';
import { ChatPage } from '@/pages/ChatPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { ExplorePage } from '@/pages/ExplorePage';
import { SavedChatsPage } from '@/pages/SavedChatsPage';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/hooks/useTheme';

function App() {
  useTheme();

  const init = useAuthStore((s) => s.init);
  useEffect(() => {
    void init();
  }, [init]);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnly>
              <AuthPage mode="login" />
            </PublicOnly>
          }
        />
        <Route
          path="/signup"
          element={
            <PublicOnly>
              <AuthPage mode="signup" />
            </PublicOnly>
          }
        />

        {/* "/" is the landing page when signed out and the chat when signed in. */}
        <Route element={<Shell />}>
          <Route path="/" element={<ChatPage />} />
          <Route path="/chat/:conversationId" element={<ChatPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/saved" element={<SavedChatsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <ToastViewport />
    </BrowserRouter>
  );
}

export default App;