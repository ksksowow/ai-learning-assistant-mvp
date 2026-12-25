import { useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { envConfig, type DataMode } from './config/env';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { MapDetailPage } from './pages/MapDetailPage';
import { QuizPage } from './pages/QuizPage';
import { DataManagementPage } from './pages/DataManagementPage';

export function App() {
  const [activeMode, setActiveMode] = useState<DataMode>(envConfig.dataMode);

  return (
    <HashRouter>
      <Layout activeMode={activeMode} onChangeMode={setActiveMode}>
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                activeMode={activeMode}
                onSwitchToDemo={() => setActiveMode('demo')}
              />
            }
          />
          <Route path="/maps/:mapId" element={<MapDetailPage />} />
          <Route
            path="/maps/:mapId/chapters/:chapterId/quiz"
            element={
              <QuizPage
                activeMode={activeMode}
                onSwitchToDemo={() => setActiveMode('demo')}
              />
            }
          />
          <Route path="/data" element={<DataManagementPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}

export default App;
