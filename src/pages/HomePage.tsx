import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileText,
  FileUp,
  Lock,
  RefreshCw,
  Sparkles,
  Trash2,
  ArrowRight,
  Database,
} from 'lucide-react';
import type { DataMode } from '../config/env';
import { appServices } from '../services/container';
import { toAppError } from '../services/errorUtils';
import type { MapDeletionScope } from '../services/dataDeletionService';
import type {
  AppError,
  ChapterProgress,
  ImportProcessingState,
  LearningMap,
  PdfExtractionResult,
} from '../types/domain';
import { ConfirmDeleteModal, ConsentModal } from '../components/Modals';

interface HomePageProps {
  activeMode: DataMode;
  onSwitchToDemo: () => void;
}

const STATUS_LABEL: Record<ImportProcessingState, string> = {
  IDLE: '尚未匯入檔案',
  EXTRACTING: '正在瀏覽器本機擷取 PDF 文字與頁碼…',
  AWAITING_CONSENT: '等待您確認隱私告知後傳送分析…',
  ANALYZING: '正在生成唯讀學習地圖…',
  COMPLETED: '唯讀學習地圖已生成並保存於本機 IndexedDB',
  CANCELLED: '已取消本次傳送與匯入（未寫入任何資料）',
  FAILED: '匯入處理失敗，已保留既有資料',
};

export function HomePage({ activeMode, onSwitchToDemo }: HomePageProps) {
  const [maps, setMaps] = useState<LearningMap[]>([]);
  const [progressList, setProgressList] = useState<ChapterProgress[]>([]);
  const [loadingMaps, setLoadingMaps] = useState(true);

  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [importState, setImportState] = useState<ImportProcessingState>('IDLE');
  const [importError, setImportError] = useState<AppError | null>(null);
  const [pendingExtraction, setPendingExtraction] = useState<PdfExtractionResult | null>(null);
  const [consentOpen, setConsentOpen] = useState(false);

  const [deleteTargetScope, setDeleteTargetScope] = useState<MapDeletionScope | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshData = useCallback(async () => {
    setLoadingMaps(true);
    try {
      const [loadedMaps, loadedProgress] = await Promise.all([
        appServices.mapService.initializeForMode(activeMode),
        appServices.progressService.listAllProgress(),
      ]);
      setMaps(loadedMaps);
      setProgressList(loadedProgress);
    } finally {
      setLoadingMaps(false);
    }
  }, [activeMode]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setSelectedFileName(file.name);
    setImportError(null);
    setPendingExtraction(null);
    setImportState('EXTRACTING');

    try {
      const importService = appServices.getImportService(activeMode);
      const extraction = await importService.extractPdfText(file);
      setPendingExtraction(extraction);
      setImportState('AWAITING_CONSENT');
      setConsentOpen(true);
    } catch (error) {
      setImportState('FAILED');
      setImportError(toAppError(error, 'INVALID_PDF'));
    }
  };

  const handleConfirmConsent = async () => {
    if (!pendingExtraction) return;
    setImportState('ANALYZING');
    setImportError(null);

    try {
      const importService = appServices.getImportService(activeMode);
      const createdMap = await importService.generateAndSaveMap(pendingExtraction, true);
      setConsentOpen(false);
      setPendingExtraction(null);
      if (createdMap) {
        setImportState('COMPLETED');
        await refreshData();
      } else {
        setImportState('CANCELLED');
      }
    } catch (error) {
      setConsentOpen(false);
      setImportState('FAILED');
      setImportError(toAppError(error));
    }
  };

  const handleCancelConsent = () => {
    setConsentOpen(false);
    setPendingExtraction(null);
    setImportState('CANCELLED');
  };

  const handleManualRetryAnalysis = async () => {
    if (!pendingExtraction) return;
    setConsentOpen(true);
    setImportState('AWAITING_CONSENT');
  };

  const handleLoadDemoMap = async () => {
    await appServices.mapService.loadDemoMap();
    await refreshData();
  };

  const handleRequestDeleteMap = async (mapId: string) => {
    const scope = await appServices.dataDeletionService.getMapDeletionScope(mapId);
    if (scope) {
      setDeleteTargetScope(scope);
    }
  };

  const handleConfirmDeleteMap = async () => {
    if (!deleteTargetScope) return;
    setIsDeleting(true);
    try {
      await appServices.dataDeletionService.deleteMap(deleteTargetScope.mapId);
      setDeleteTargetScope(null);
      await refreshData();
    } finally {
      setIsDeleting(false);
    }
  };

  const progressByChapter = new Map(progressList.map((p) => [p.chapterId, p]));

  return (
    <div className="space-y-8">
      {/* 匯入 PDF 教材區塊 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              教材匯入與唯讀學習地圖
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              僅支援未加密且含可選取文字的 PDF；原始檔案僅於瀏覽器端擷取文字，不會上傳亦不會寫入本機資料庫。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
              data-testid="pdf-file-input"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importState === 'EXTRACTING' || importState === 'ANALYZING'}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
            >
              <FileUp className="h-4 w-4" />
              <span>選擇 PDF 教材匯入</span>
            </button>
          </div>
        </div>

        {(selectedFileName || importState !== 'IDLE') && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2 font-medium text-slate-800">
                <FileText className="h-4 w-4 text-brand-600" />
                <span>檔案：{selectedFileName ?? '—'}</span>
              </div>
              <span
                data-testid="import-status-text"
                className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200"
              >
                {STATUS_LABEL[importState]}
              </span>
            </div>

            {importError && (
              <div
                data-testid="import-error-alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <div className="flex-1">
                    <p className="font-bold">
                      錯誤代碼：{importError.error.code}
                    </p>
                    <p className="mt-1 leading-relaxed">{importError.error.message}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                      >
                        重新選擇 PDF 檔案
                      </button>
                      {pendingExtraction && (
                        <button
                          type="button"
                          onClick={handleManualRetryAnalysis}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>手動重試產生</span>
                        </button>
                      )}
                      {activeMode === 'api' && (
                        <button
                          type="button"
                          onClick={onSwitchToDemo}
                          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          切換至示範資料模式
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 已保存的學習地圖列表 */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">我的本機學習地圖</h2>
            <p className="text-xs text-slate-500">
              每份教材對應一張唯讀學習地圖（不提供編輯、改名、增刪章節或調整順序）。
            </p>
          </div>
          {maps.every((m) => m.mapId !== 'demo_map_sad_01') && (
            <button
              type="button"
              onClick={handleLoadDemoMap}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>載入示範資料地圖</span>
            </button>
          )}
        </div>

        {loadingMaps ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            正在從本機 IndexedDB 載入學習地圖…
          </div>
        ) : maps.length === 0 ? (
          <div
            data-testid="empty-maps-state"
            className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"
          >
            <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-800">
              目前本機尚無任何學習地圖
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              您可以匯入文字型 PDF、載入內建示範資料，或從備份檔還原學習紀錄。
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={handleLoadDemoMap}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
              >
                <Sparkles className="h-4 w-4" />
                <span>載入示範資料地圖</span>
              </button>
              <Link
                to="/data"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Database className="h-4 w-4" />
                <span>匯入備份還原</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {maps.map((map) => {
              const totalChapters = map.chapters.length;
              const passedChapters = map.chapters.filter(
                (ch) => progressByChapter.get(ch.chapterId)?.isPassed,
              ).length;
              const pct =
                totalChapters > 0 ? Math.round((passedChapters / totalChapters) * 100) : 0;

              return (
                <article
                  key={map.mapId}
                  data-testid={`map-card-${map.mapId}`}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-200 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {map.origin === 'DEMO' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                            <Sparkles className="h-3 w-3" />
                            示範資料
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                            AI 解析結果
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          <Lock className="h-3 w-3" />
                          唯讀
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleRequestDeleteMap(map.mapId)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="刪除此學習地圖"
                        aria-label={`刪除學習地圖 ${map.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-slate-900">{map.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      來源檔名：{map.fileName} · 共 {totalChapters} 個章節
                    </p>

                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="text-slate-600">章節通過進度（門檻 7/10）</span>
                        <span className="text-slate-900">
                          {passedChapters} / {totalChapters} 章（{pct}%）
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <ul className="mt-4 space-y-1.5">
                      {[...map.chapters]
                        .sort((a, b) => a.order - b.order)
                        .map((chapter) => {
                          const prog = progressByChapter.get(chapter.chapterId);
                          return (
                            <li
                              key={chapter.chapterId}
                              className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                            >
                              <span className="truncate font-medium text-slate-700">
                                {chapter.order}. {chapter.title}
                              </span>
                              {prog?.isPassed ? (
                                <span className="ml-2 inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  已通過 ({prog.bestScore}/10)
                                </span>
                              ) : prog && prog.attemptCount > 0 ? (
                                <span className="ml-2 shrink-0 font-semibold text-amber-700">
                                  未通過 ({prog.bestScore}/10)
                                </span>
                              ) : (
                                <span className="ml-2 shrink-0 text-slate-400">未作答</span>
                              )}
                            </li>
                          );
                        })}
                    </ul>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <Link
                      to={`/maps/${map.mapId}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      <span>檢視唯讀地圖與進入測驗</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConsentModal
        open={consentOpen}
        extraction={pendingExtraction}
        isDemoMode={activeMode === 'demo'}
        isSubmitting={importState === 'ANALYZING'}
        onConfirm={() => void handleConfirmConsent()}
        onCancel={handleCancelConsent}
      />

      <ConfirmDeleteModal
        open={deleteTargetScope !== null}
        title="確認刪除此學習地圖？"
        description={
          deleteTargetScope
            ? `您正準備刪除「${deleteTargetScope.mapTitle}」（${deleteTargetScope.fileName}）。`
            : ''
        }
        details={
          deleteTargetScope
            ? [
                `1 張學習地圖（含 ${deleteTargetScope.chapterCount} 個唯讀章節）`,
                `${deleteTargetScope.questionSetCount} 份已保存的章節題庫`,
                `${deleteTargetScope.progressCount} 筆章節通過進度與最佳分數`,
                `${deleteTargetScope.attemptCount} 筆歷史測驗作答紀錄`,
              ]
            : []
        }
        isDeleting={isDeleting}
        onConfirm={() => void handleConfirmDeleteMap()}
        onCancel={() => setDeleteTargetScope(null)}
      />
    </div>
  );
}
