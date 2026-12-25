import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HardDrive,
  Lock,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { appServices } from '../services/container';
import type { ChapterProgress, LearningMap, QuestionSet } from '../types/domain';
import { SourceReferenceView } from '../components/SourceBadge';

export function MapDetailPage() {
  const { mapId } = useParams<{ mapId: string }>();
  const [map, setMap] = useState<LearningMap | null>(null);
  const [progressByChapter, setProgressByChapter] = useState<Map<string, ChapterProgress>>(
    new Map(),
  );
  const [cachedChapters, setCachedChapters] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const loadDetail = useCallback(async () => {
    if (!mapId) return;
    setLoading(true);
    try {
      const [foundMap, progresses, questionSets] = await Promise.all([
        appServices.mapService.getMap(mapId),
        appServices.progressService.getProgressByMap(mapId),
        appServices.repository.getQuestionSetsByMap(mapId),
      ]);
      setMap(foundMap ?? null);
      setProgressByChapter(new Map(progresses.map((p) => [p.chapterId, p])));
      setCachedChapters(new Set(questionSets.map((qs: QuestionSet) => qs.chapterId)));
    } finally {
      setLoading(false);
    }
  }, [mapId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        正在讀取學習地圖與章節進度…
      </div>
    );
  }

  if (!map) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-base font-bold text-slate-800">找不到此學習地圖</p>
        <p className="mt-1 text-sm text-slate-500">可能已被刪除或尚未匯入至本機 IndexedDB。</p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回學習地圖總覽</span>
        </Link>
      </div>
    );
  }

  const orderedChapters = [...map.chapters].sort((a, b) => a.order - b.order);
  const passedCount = orderedChapters.filter(
    (ch) => progressByChapter.get(ch.chapterId)?.isPassed,
  ).length;
  const pct =
    orderedChapters.length > 0
      ? Math.round((passedCount / orderedChapters.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回學習地圖列表</span>
        </Link>
      </div>

      {/* 地圖標頭（唯讀） */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          {map.origin === 'DEMO' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              <Sparkles className="h-3.5 w-3.5" />
              示範資料
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
              AI 解析結果
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            <Lock className="h-3.5 w-3.5" />
            唯讀學習地圖（不可編輯或調整順序）
          </span>
        </div>

        <h1 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">{map.title}</h1>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          教材檔名：{map.fileName} · 建立時間：{new Date(map.createdAt).toLocaleString('zh-TW')}
        </p>

        <div className="mt-5 rounded-xl bg-slate-50 p-4">
          <div className="flex items-center justify-between text-xs font-semibold sm:text-sm">
            <span className="text-slate-700">整體通過進度（每章答對 ≥ 7/10 通過）</span>
            <span className="text-slate-900">
              {passedCount} / {orderedChapters.length} 章（{pct}%）
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* 章節卡片清單（依 order 唯讀排序） */}
      <section className="space-y-4">
        {orderedChapters.map((chapter) => {
          const progress = progressByChapter.get(chapter.chapterId);
          const isCached = cachedChapters.has(chapter.chapterId);
          const status = appServices.scoringService.deriveProgressStatus(progress);

          return (
            <article
              key={chapter.chapterId}
              data-testid={`chapter-card-${chapter.chapterId}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
                      {chapter.order}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900">{chapter.title}</h2>

                    {status === 'PASSED' && (
                      <span
                        data-testid={`chapter-status-${chapter.chapterId}`}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        已通過（最佳 {progress?.bestScore ?? 0}/10）
                      </span>
                    )}
                    {status === 'NOT_PASSED' && (
                      <span
                        data-testid={`chapter-status-${chapter.chapterId}`}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        未通過（最佳 {progress?.bestScore ?? 0}/10）
                      </span>
                    )}
                    {status === 'NOT_ATTEMPTED' && (
                      <span
                        data-testid={`chapter-status-${chapter.chapterId}`}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        尚未測驗
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        isCached
                          ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                          : 'bg-slate-50 text-slate-500 ring-1 ring-slate-200'
                      }`}
                    >
                      <HardDrive className="h-3 w-3" />
                      {isCached ? '已快取 10 題（可離線作答）' : '點選測驗時載入 10 題'}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700">{chapter.summary}</p>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      核心重點（唯讀）
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
                      {chapter.keyPoints.map((kp, idx) => (
                        <li key={idx}>{kp}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 pt-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      教材來源參照
                    </h3>
                    <div className="space-y-2">
                      {chapter.sources.map((src, idx) => (
                        <SourceReferenceView key={idx} source={src} />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col gap-2 lg:w-52">
                  <Link
                    to={`/maps/${map.mapId}/chapters/${chapter.chapterId}/quiz`}
                    data-testid={`enter-quiz-${chapter.chapterId}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    <span>
                      {progress && progress.attemptCount > 0
                        ? '再次進入測驗（10 題）'
                        : '進入章節測驗（10 題）'}
                    </span>
                  </Link>
                  {progress && progress.attemptCount > 0 && (
                    <p className="text-center text-xs text-slate-500">
                      累計作答 {progress.attemptCount} 次 · 沿用本機既有 10 題
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
