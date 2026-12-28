import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { LmsProvider } from './context/LmsContext';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { LessonPlayerPage } from './pages/LessonPlayerPage';
import { MyLearningPage } from './pages/MyLearningPage';

export function App() {
  return (
    <LmsProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-[#faf9f6] text-zinc-900">
          <Navbar />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<CatalogPage />} />
              <Route path="/courses/:slug" element={<CourseDetailPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/my-learning" element={<MyLearningPage />} />
              <Route path="/learn/:slug" element={<LessonPlayerPage />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </LmsProvider>
  );
}

export default App;
