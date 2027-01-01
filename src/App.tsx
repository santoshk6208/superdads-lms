import { type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SdaProvider, useSda } from './context/SdaContext';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { AffiliatesPage } from './pages/AffiliatesPage';
import { AuthPage } from './pages/AuthPage';
import { CirclePlayerPage } from './pages/CirclePlayerPage';
import { CommunityPage } from './pages/CommunityPage';
import { DashboardPage } from './pages/DashboardPage';
import { FlipbookResourcesPage } from './pages/FlipbookResourcesPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { OfferCheckoutPage } from './pages/OfferCheckoutPage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { authReady, isAuthenticated } = useSda();
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f5f7] text-xs font-medium text-[#6e6e73]">
        Loading your SuperDads Alliance workspace...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <SdaProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/c/:slug" element={<OfferCheckoutPage />} />
          <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/learn/:slug" element={<ProtectedRoute><CirclePlayerPage /></ProtectedRoute>} />
          <Route path="/resources" element={<ProtectedRoute><FlipbookResourcesPage /></ProtectedRoute>} />
          <Route path="/community" element={<ProtectedRoute><CommunityPage /></ProtectedRoute>} />
          <Route path="/affiliates" element={<ProtectedRoute><AffiliatesPage /></ProtectedRoute>} />
          <Route path="/leaderboard" element={<ProtectedRoute><LeaderboardPage /></ProtectedRoute>} />
          <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </SdaProvider>
  );
}

export default App;
