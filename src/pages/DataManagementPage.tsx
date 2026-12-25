import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  History,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { appServices } from '../services/container';
import { toAppError } from '../services/errorUtils';
import type { AllDataSummary, MapDeletionScope } from '../services/dataDeletionService';
import type {
  AppError,
  BackupFile,
  ChapterProgress,
  LearningMap,
  QuizAttempt,
} from '../types/domain';
import { BackupConflictModal, ConfirmDeleteModal } from '../components/Modals';

export function DataManagementPage() {
  const [maps, setMaps] = useState<LearningMap[]>([]);
  const [progressList, setProgressList] = useState<ChapterProgress[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorAlert, setErrorAlert] = useState<AppError | null>(null);

  const [pendingBackup, setPendingBackup] = useState<BackupFile | null>(null);
  const [conflictingMaps, setConflictingMaps] = useState<LearningMap[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  const [mapDeleteScope, setMapDeleteScope] = useState<MapDeletionScope | null>(null);
  const [clearAllSummary, setClearAllSummary] = useState<AllDataSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [loadedMaps, loadedProgress, loadedAttempts] = await Promise.all([
        appServices.mapService.listMaps(),
        appServices.progressService.listAllProgress(),
        appServices.progressService.listAllAttempts(),
      ]);
      setMaps(loadedMaps);
      setProgressList(loadedProgress);
      setAttempts(loadedAttempts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleExportBackup = async () => {
    setErrorAlert(null);
    setStatusMessage(null);
    try {
      const backup = await appServices.backupService.exportBackup();
      const jsonString = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      anchor.href = url;
      anchor.download = `ai-learning-backup-${stamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      setStatusMessage(
        `已匯出備份檔（含 ${backup.data.learningMaps.length} 張地圖、${backup.data.questionSets.length} 份題庫、${backup.data.quizAttempts.length} 筆作答紀錄；不含原始 PDF）。`,
      );
    } catch (error) {
      setErrorAlert(toAppError(error, 'BACKUP_INVALID'));
    }
  };

  const handleSelectBackupFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorAlert(null);
    setStatusMessage(null);

    try {
      const rawText = await file.text();
      const backup = appServices.backupService.parseAndValidateBackup(rawText);
      const conflictCheck = await appServices.backupService.detectConflicts(backup);

      if (conflictCheck.conflictingMaps.length > 0) {
        setPendingBackup(backup);
        setConflictingMaps(conflictCheck.conflictingMaps);
        return;
      }

      setIsImporting(true);
      const result = await appServices.backupService.importBackup(backup, 'overwrite');
      if (result.imported) {
        setStatusMessage(`已成功從備份檔還原 ${result.mapCount} 張學習地圖與對應學習進度。`);
        await refreshAll();
      }
    } catch (error) {
      setErrorAlert(toAppError(error, 'BACKUP_INVALID'));
    } finally {
      setIsImporting(false);
    }
  };

  const handleConfirmOverwriteImport = async () => {
    if (!pendingBackup) return;
    setIsImporting(true);
    try {
      const result = await appServices.backupService.importBackup(pendingBackup, 'overwrite');
      setPendingBackup(null);
      setConflictingMaps([]);
      if (result.imported) {
        setStatusMessage(`已覆蓋並還原 ${result.mapCount} 張學習地圖與相關進度紀錄。`);
        await refreshAll();
      }
    } catch (error) {
      setErrorAlert(toAppError(error, 'BACKUP_INVALID'));
    } finally {
      setIsImporting(false);
    }
  };

  const handleCancelConflictImport = () => {
    setPendingBackup(null);
    setConflictingMaps([]);
    setStatusMessage('已取消匯入備份檔，本機既有資料保持不變。');
  };

  const handleRequestDeleteMap = async (mapId: string) => {
    const scope = await appServices.dataDeletionService.getMapDeletionScope(mapId);
    if (scope) {
      setMapDeleteScope(scope);
    }
  };

  const handleConfirmDeleteMap = async () => {
    if (!mapDeleteScope) return;
    setIsDeleting(true);
    try {
      await appServices.dataDeletionService.deleteMap(mapDeleteScope.mapId);
      setMapDeleteScope(null);
      setStatusMessage('已刪除指定學習地圖與其所屬題庫、進度和作答紀錄。');
      await refreshAll();
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRequestClearAll = async () => {
    const summary = await appServices.dataDeletionService.getAllDataSummary();
    setClearAllSummary(summary);
  };

  const handleConfirmClearAll = async () => {
    setIsDeleting(true);
    try {
      await appServices.dataDeletionService.deleteAll();
      setClearAllSummary(null);
      setStatusMessage('已清空瀏覽器本機 IndexedDB 中的全部學習資料。');
      await refreshAll();
    } finally {
      setIsDeleting(false);
    }
  };

  const mapLookup = new Map(maps.map((m) => [m.mapId, m]));
  const chapterLookup = new Map(
    maps.flatMap((m) => m.chapters.map((c) => [c.chapterId, c])),
  );
  const progressLookup = new Map(progressList.map((p) => [p.chapterId, p]));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          學習進度、備份還原與本機資料管理
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          所有學習地圖、章節題組與測驗紀錄皆保存於本機 IndexedDB（不包含任何原始 PDF）。
        </p>
      </div>

      {statusMessage && (
        <div
          data-testid="data-status-message"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorAlert && (
        <div
          data-testid="data-error-alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-bold">錯誤代碼：{errorAlert.error.code}</p>
            <p className="mt-0.5">{errorAlert.error.message}</p>
          </div>
        </div>
      )}

      {/* 備份匯出與匯入還原 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">學習資料備份與還原（JSON）</h2>
        <p className="mt-1 text-sm text-slate-600">
          匯出格式為 <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">BackupFile v1.0</code>
          ，包含學習地圖、題庫與作答進度，<strong>絕對不含原始 PDF</strong>。
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleExportBackup()}
            data-testid="export-backup-button"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            <Download className="h-4 w-4" />
            <span>匯出備份 JSON</span>
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleSelectBackupFile}
            className="hidden"
            data-testid="import-backup-input"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            disabled={isImporting}
            data-testid="import-backup-button"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" />
            <span>匯入備份還原</span>
          </button>
        </div>
      </section>

      {/* 章節學習進度一覽 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">各章節學習進度</h2>
        <p className="mt-1 text-xs text-slate-500">
          註：測驗結果僅呈現章節作答與通過狀態（≥ 7/10 通過且永不降級），不代表已精熟知識。
        </p>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">讀取中…</p>
        ) : maps.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">目前尚無本機學習地圖或章節進度。</p>
        ) : (
          <div className="mt-4 space-y-4">
            {maps.map((map) => (
              <div
                key={map.mapId}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Link
                      to={`/maps/${map.mapId}`}
                      className="font-bold text-slate-900 hover:text-brand-700"
                    >
                      {map.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      來源：{map.origin === 'DEMO' ? '示範資料' : 'AI 解析'} · {map.fileName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRequestDeleteMap(map.mapId)}
                    data-testid={`delete-map-${map.mapId}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>刪除此地圖</span>
                  </button>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[...map.chapters]
                    .sort((a, b) => a.order - b.order)
                    .map((chapter) => {
                      const prog = progressLookup.get(chapter.chapterId);
                      return (
                        <div
                          key={chapter.chapterId}
                          className="flex items-center justify-between rounded-lg bg-white p-3 text-xs ring-1 ring-slate-200"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-800">
                              {chapter.order}. {chapter.title}
                            </p>
                            <p className="mt-0.5 text-slate-500">
                              最佳分數：{prog?.bestScore ?? 0}/10 · 作答 {prog?.attemptCount ?? 0} 次
                            </p>
                          </div>
                          {prog?.isPassed ? (
                            <span className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              已通過
                            </span>
                          ) : prog && prog.attemptCount > 0 ? (
                            <span className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                              <XCircle className="h-3 w-3" />
                              未通過
                            </span>
                          ) : (
                            <span className="ml-2 shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-slate-500">
                              未作答
                            </span>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 歷次作答紀錄 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-slate-500" />
          <h2 className="text-lg font-bold text-slate-900">歷次測驗作答紀錄</h2>
        </div>

        {attempts.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">尚無測驗作答紀錄。</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2 pr-3">提交時間</th>
                  <th className="py-2 pr-3">學習地圖 / 章節</th>
                  <th className="py-2 pr-3">得分</th>
                  <th className="py-2">狀態</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {attempts.map((att) => {
                  const mapTitle = mapLookup.get(att.mapId)?.title ?? att.mapId;
                  const chTitle = chapterLookup.get(att.chapterId)?.title ?? att.chapterId;
                  return (
                    <tr key={att.attemptId}>
                      <td className="py-2.5 pr-3 text-slate-500">
                        {new Date(att.submittedAt).toLocaleString('zh-TW')}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="font-medium text-slate-900">{chTitle}</span>
                        <span className="block text-xs text-slate-500">{mapTitle}</span>
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">{att.score} / 10</td>
                      <td className="py-2.5">
                        {att.isPassed ? (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                            通過
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                            未通過
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 危險操作區：清除全部本機資料 */}
      <section className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-rose-900">清除全部本機學習資料</h2>
            <p className="mt-1 text-xs text-rose-800 sm:text-sm">
              將會移除瀏覽器 IndexedDB 中保存的所有學習地圖、章節題庫、進度與歷次作答紀錄。
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRequestClearAll()}
            disabled={maps.length === 0 && attempts.length === 0 && progressList.length === 0}
            data-testid="clear-all-data-button"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-rose-300"
          >
            <Trash2 className="h-4 w-4" />
            <span>清除全部本機資料</span>
          </button>
        </div>
      </section>

      {/* 二次確認刪除（單張地圖） */}
      <ConfirmDeleteModal
        open={mapDeleteScope !== null}
        title="確認刪除此學習地圖？"
        description={
          mapDeleteScope
            ? `您正準備刪除「${mapDeleteScope.mapTitle}」（${mapDeleteScope.fileName}）。`
            : ''
        }
        details={
          mapDeleteScope
            ? [
                `1 張學習地圖（含 ${mapDeleteScope.chapterCount} 個唯讀章節）`,
                `${mapDeleteScope.questionSetCount} 份已保存的章節題庫`,
                `${mapDeleteScope.progressCount} 筆章節通過進度與最佳分數`,
                `${mapDeleteScope.attemptCount} 筆歷史測驗作答紀錄`,
              ]
            : []
        }
        isDeleting={isDeleting}
        onConfirm={() => void handleConfirmDeleteMap()}
        onCancel={() => setMapDeleteScope(null)}
      />

      {/* 二次確認清空全部 */}
      <ConfirmDeleteModal
        open={clearAllSummary !== null}
        title="確認清除全部本機資料？"
        description="您正準備清空目前瀏覽器中的所有本機學習資料。"
        details={
          clearAllSummary
            ? [
                `${clearAllSummary.mapCount} 張學習地圖`,
                `${clearAllSummary.questionSetCount} 份章節題庫`,
                `${clearAllSummary.progressCount} 筆章節進度紀錄`,
                `${clearAllSummary.attemptCount} 筆測驗作答紀錄`,
              ]
            : []
        }
        confirmLabel="確認全部清空"
        isDeleting={isDeleting}
        onConfirm={() => void handleConfirmClearAll()}
        onCancel={() => setClearAllSummary(null)}
      />

      {/* 備份衝突確認 */}
      <BackupConflictModal
        open={pendingBackup !== null && conflictingMaps.length > 0}
        conflictingMaps={conflictingMaps}
        isImporting={isImporting}
        onOverwrite={() => void handleConfirmOverwriteImport()}
        onCancel={handleCancelConflictImport}
      />
    </div>
  );
}
