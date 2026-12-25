import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookMarked,
  Database,
  GraduationCap,
  Wifi,
  WifiOff,
  Sparkles,
  Server,
} from 'lucide-react';
import type { DataMode } from '../config/env';
import { isApiModeConfigured } from '../config/env';

interface LayoutProps {
  activeMode: DataMode;
  onChangeMode: (mode: DataMode) => void;
  children: ReactNode;
}

export function Layout({ activeMode, onChangeMode, children }: LayoutProps) {
  const location = useLocation();
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const apiReady = isApiModeConfigured();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isDataTab = location.pathname.startsWith('/data');

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 常駐示範模式或代理模式識別列 */}
      {activeMode === 'demo' ? (
        <div
          data-testid="demo-mode-banner"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-amber-950"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                示範資料
              </span>
              <span>
                目前為公開示範模式（<code className="font-mono text-xs">DEMO</code>），所有操作與測驗皆使用本機示範資料，不呼叫外部 OpenAI API。
              </span>
            </div>
            {apiReady && (
              <button
                type="button"
                onClick={() => onChangeMode('api')}
                className="rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                切換至後端代理 API 模式
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-emerald-950">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                <Server className="h-3.5 w-3.5" />
                後端代理模式 (API)
              </span>
              <span>已連線設定後端無狀態代理服務，可將 PDF 可擷取文字送交 OpenAI 分析。</span>
            </div>
            <button
              type="button"
              onClick={() => onChangeMode('demo')}
              className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              切回示範資料模式
            </button>
          </div>
        </div>
      )}

      {/* 主導覽列 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold leading-tight text-slate-900">
                AI 學習助手
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                響應式 PWA · 本機 IndexedDB 優先
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <span
              data-testid="network-status-badge"
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  <span>線上</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>離線模式</span>
                </>
              )}
            </span>

            <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <Link
                to="/"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  !isDataTab
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookMarked className="h-4 w-4" />
                <span>學習地圖</span>
              </Link>
              <Link
                to="/data"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  isDataTab
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Database className="h-4 w-4" />
                <span>進度與備份</span>
              </Link>
            </nav>
          </div>
        </div>

        {!isOnline && (
          <div className="border-t border-rose-200 bg-rose-50 px-4 py-1.5 text-center text-xs font-medium text-rose-800">
            目前為離線狀態：您仍可瀏覽已保存的學習地圖、進度，並使用已快取的章節題庫作答；尚未快取的新章節需連線後才可出題。
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>

      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500">
        AI 學習助手 Web 系統（MVP） · 單人本機 IndexedDB 儲存 · 原始 PDF 不上傳亦不留存 · 測驗結果僅呈現作答與通過狀態
      </footer>
    </div>
  );
}
