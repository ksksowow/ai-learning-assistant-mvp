import { BookOpen, AlertCircle } from 'lucide-react';
import type { SourceReference } from '../types/domain';

interface SourceBadgeProps {
  source: SourceReference;
  compact?: boolean;
}

export function SourceReferenceView({ source, compact = false }: SourceBadgeProps) {
  if (source.status === 'UNAVAILABLE') {
    return (
      <div
        className={`flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-100/80 text-slate-600 ${
          compact ? 'px-3 py-2 text-xs' : 'p-3 text-sm'
        }`}
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <div>
          <span className="font-medium text-slate-700">來源無法取得</span>
          <p className="mt-0.5 text-xs text-slate-500">
            此項目無法對應原始教材頁碼或原文片段（系統不推測或捏造來源）。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-start gap-2.5 rounded-lg border border-blue-100 bg-blue-50/60 text-slate-700 ${
        compact ? 'px-3 py-2 text-xs' : 'p-3 text-sm'
      }`}
    >
      <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
            {source.pageNumber !== null ? `第 ${source.pageNumber} 頁` : '已提供來源'}
          </span>
        </div>
        {source.excerpt && (
          <p className="mt-1.5 leading-relaxed text-slate-600">「{source.excerpt}」</p>
        )}
      </div>
    </div>
  );
}
