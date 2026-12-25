import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));

function App() {
  return (
    <HashRouter>
      <Suspense fallback={<main className="page-loading" role="status">Loading…</main>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}

export default App;