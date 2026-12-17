import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LauncherPage } from './pages/LauncherPage';
import { DasRoomPage } from './pages/DasRoomPage';
import { SingleSirenPage } from './pages/SingleSirenPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LauncherPage />} />
        <Route path="/das1" element={<DasRoomPage dasSlug="das1" />} />
        <Route path="/das2" element={<DasRoomPage dasSlug="das2" />} />
        <Route path="/das3" element={<DasRoomPage dasSlug="das3" />} />
        <Route path="/siren/:sirenId" element={<SingleSirenPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
