import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SdaProvider } from './context/SdaContext';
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

export function App() {
  return (
    <SdaProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/learn/:slug" element={<CirclePlayerPage />} />
          <Route path="/c/:slug" element={<OfferCheckoutPage />} />
          <Route path="/resources" element={<FlipbookResourcesPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/affiliates" element={<AffiliatesPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </BrowserRouter>
    </SdaProvider>
  );
}

export default App;
