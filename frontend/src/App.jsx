import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ReleaseCargo from './pages/ReleaseCargo';
import TrackCargo from './pages/TrackCargo';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/" element={<Navigate to="/track" replace />} />
            <Route path="/book" element={<ReleaseCargo />} />
            <Route path="/track" element={<TrackCargo />} />
            <Route path="/track/:id" element={<TrackCargo />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
