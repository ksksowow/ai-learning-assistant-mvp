import { AlertTriangle, ShieldAlert, FileWarning, X } from 'lucide-react';
import type { LearningMap, PdfExtractionResult } from '../types/domain';

interface ConsentModalProps {
  open: boolean;
  extraction: PdfExtractionResult | null;
  isDemoMode: boolean;
  isSubmitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConsentModal({
  open,
  extraction,
  isDemoMode,
  isSubmitting,
  onConfirm,
  onCancel,
}: ConsentModalProps) {
  if (!open || !extraction) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 id="consent-modal-title" className="text-lg font-bold text-slate-900">
                傳送教材文字前之隱私告知與確認
              </h2>
              <p className="text-xs text-slate-500">檔案：{extraction.fileName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="關閉"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-semibold">
            原始 PDF 不會上傳至伺服器，但全部可擷取文字與頁碼將傳送至 OpenAI API 分析。
          </p>
          <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-amber-900">
            <li>已在本機完成文字擷取：共 {extraction.pageCount} 頁、{extraction.extractedText.length.toLocaleString()} 字元。</li>
            <li>產生的唯讀學習地圖將僅保存於您目前瀏覽器的 IndexedDB，不會留存原始 PDF 檔案。</li>
            {isDemoMode && (
              <li className="font-semibold text-indigo-800">
                目前為「示範資料模式（DEMO）」，確認後將以本機示範剖析邏輯模擬地圖生成，不會實際對外傳送或呼叫 OpenAI API。
              </li>
            )}
          </ul>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            取消匯入
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            {isSubmitting ? '正在產生唯讀學習地圖…' : '我已瞭解並同意產生學習地圖'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  details: string[];
  confirmLabel?: string;
  isDeleting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  details,
  confirmLabel = '確認永久刪除',
  isDeleting = false,
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 id="delete-modal-title" className="text-lg font-bold text-slate-900">
              {title}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{description}</p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
          <p className="font-semibold">將一併從本機 IndexedDB 永久刪除以下資料：</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            {details.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <p className="mt-2 font-medium text-rose-700">此操作無法復原（建議刪除前先匯出備份）。</p>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            取消保留資料
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50"
          >
            {isDeleting ? '刪除中…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface BackupConflictModalProps {
  open: boolean;
  conflictingMaps: LearningMap[];
  isImporting: boolean;
  onOverwrite: () => void;
  onCancel: () => void;
}

export function BackupConflictModal({
  open,
  conflictingMaps,
  isImporting,
  onOverwrite,
  onCancel,
}: BackupConflictModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <FileWarning className="h-5 w-5" />
          </div>
          <div>
            <h2 id="conflict-modal-title" className="text-lg font-bold text-slate-900">
              偵測到本機學習地圖 ID 衝突
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              匯入的備份檔中有 {conflictingMaps.length} 份學習地圖已存在於本機 IndexedDB。為避免誤蓋學習進度，請選擇處理方式：
            </p>
          </div>
        </div>

        <div className="mt-4 max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <ul className="space-y-1.5">
            {conflictingMaps.map((map) => (
              <li key={map.mapId} className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-900">{map.title}</span>
                <code className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] text-slate-700">
                  {map.mapId}
                </code>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isImporting}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            取消匯入
          </button>
          <button
            type="button"
            onClick={onOverwrite}
            disabled={isImporting}
            className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700 disabled:opacity-50"
          >
            {isImporting ? '覆蓋還原中…' : '覆蓋現有資料'}
          </button>
        </div>
      </div>
    </div>
  );
}
