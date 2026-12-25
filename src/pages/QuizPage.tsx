import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  HardDrive,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { DataMode } from '../config/env';
import { appServices } from '../services/container';
import { toAppError } from '../services/errorUtils';
import {
  CHOICE_LABELS,
  PASS_THRESHOLD,
  type AppError,
  type Chapter,
  type ChapterProgress,
  type LearningMap,
  type QuestionSet,
  type QuizAttempt,
} from '../types/domain';
import { SourceReferenceView } from '../components/SourceBadge';

interface QuizPageProps {
  activeMode: DataMode;
  onSwitchToDemo: () => void;
}

export function QuizPage({ activeMode, onSwitchToDemo }: QuizPageProps) {
  const { mapId, chapterId } = useParams<{ mapId: string; chapterId: string }>();

  const [map, setMap] = useState<LearningMap | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [questionSet, setQuestionSet] = useState<QuestionSet | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [progress, setProgress] = useState<ChapterProgress | undefined>(undefined);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<AppError | null>(null);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittedResult, setSubmittedResult] = useState<QuizAttempt | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadQuiz = useCallback(async () => {
    if (!mapId || !chapterId) return;
    setLoading(true);
    setLoadError(null);

    try {
      const found = await appServices.mapService.getChapter(mapId, chapterId);
      if (!found) {
        setMap(null);
        setChapter(null);
        setLoading(false);
        return;
      }

      setMap(found.map);
      setChapter(found.chapter);

      const quizService = appServices.getQuizService(activeMode);
      const [ensured, currentProgress] = await Promise.all([
        quizService.ensureQuestionSet(mapId, found.chapter),
        appServices.progressService.getChapterProgress(chapterId),
      ]);

      setQuestionSet(ensured.questionSet);
      setFromCache(ensured.fromCache);
      setProgress(currentProgress);
    } catch (error) {
      setLoadError(toAppError(error));
    } finally {
      setLoading(false);
    }
  }, [activeMode, chapterId, mapId]);

  useEffect(() => {
    void loadQuiz();
  }, [loadQuiz]);

  const handleSelectOption = (questionId: string, label: string) => {
    if (submittedResult) return;
    setAnswers((prev) => ({ ...prev, [questionId]: label }));
  };

  const handleSubmit = async () => {
    if (!chapterId || !questionSet) return;
    setIsSubmitting(true);
    try {
      const quizService = appServices.getQuizService(activeMode);
      const result = await quizService.submitQuiz(chapterId, answers);
      setSubmittedResult(result.attempt);
      setProgress(result.progress);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmittedResult(null);
    setFromCache(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        正在準備章節測驗（懶載入檢查本機題庫或建立 10 題測驗）…
      </div>
    );
  }

  if (!map || !chapter) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-base font-bold text-slate-800">找不到指定的章節或學習地圖</p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回學習地圖列表</span>
        </Link>
      </div>
    );
  }

  if (loadError || !questionSet) {
    return (
      <div className="space-y-4">
        <Link
          to={`/maps/${map.mapId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回「{map.title}」</span>
        </Link>

        <div
          data-testid="quiz-load-error"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
            <div>
              <h2 className="text-lg font-bold">
                無法載入章節測驗（{loadError?.error.code ?? 'UNKNOWN'}）
              </h2>
              <p className="mt-1 text-sm leading-relaxed">
                {loadError?.error.message ??
                  '目前無法取得章節題庫，已保留既有本機資料。'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void loadQuiz()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>手動重試</span>
                </button>
                {activeMode === 'api' && (
                  <button
                    type="button"
                    onClick={onSwitchToDemo}
                    className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    切換至示範資料模式
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const orderedQuestions = [...questionSet.questions].sort((a, b) => a.order - b.order);
  const answeredCount = orderedQuestions.filter((q) => Boolean(answers[q.questionId])).length;
  const allAnswered = answeredCount === orderedQuestions.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={`/maps/${map.mapId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回章節列表</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {questionSet.origin === 'DEMO' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
              <Sparkles className="h-3.5 w-3.5" />
              示範資料題庫
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 ring-1 ring-teal-200">
            <HardDrive className="h-3.5 w-3.5" />
            {fromCache ? '讀取本機快取題庫（未重呼 AI）' : '已寫入本機 IndexedDB'}
          </span>
        </div>
      </div>

      {/* 測驗標題與目前進度 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <p className="text-xs font-semibold text-brand-700">{map.title}</p>
        <h1 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
          第 {chapter.order} 章測驗：{chapter.title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600 sm:text-sm">
          <span>題數：固定 10 題單選</span>
          <span>·</span>
          <span>通過門檻：答對 {PASS_THRESHOLD} 題（70%）</span>
          {progress && progress.attemptCount > 0 && (
            <>
              <span>·</span>
              <span className="font-semibold text-slate-800">
                歷史最佳：{progress.bestScore}/10（
                {progress.isPassed ? '已通過，永不降級' : '尚未通過'}）
              </span>
            </>
          )}
        </div>
      </section>

      {/* 作答中提醒 vs 提交後結果總覽 */}
      {!submittedResult ? (
        <div
          data-testid="pre-submit-notice"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-medium text-blue-900 sm:text-sm"
        >
          <div className="flex items-center gap-2">
            <EyeOff className="h-4 w-4 shrink-0 text-blue-600" />
            <span>提交整份作答後，系統才會揭露正誤、正確答案、解析與教材來源。</span>
          </div>
          <span className="font-bold">
            作答進度：{answeredCount} / {orderedQuestions.length}
          </span>
        </div>
      ) : (
        <section
          data-testid="quiz-result-summary"
          className={`rounded-2xl border p-6 shadow-sm ${
            submittedResult.isPassed
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-amber-300 bg-amber-50 text-amber-950'
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              {submittedResult.isPassed ? (
                <CheckCircle2 className="mt-0.5 h-8 w-8 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 h-8 w-8 shrink-0 text-amber-600" />
              )}
              <div>
                <h2 className="text-xl font-bold">
                  本次得分：{submittedResult.score} / 10 題（
                  {submittedResult.isPassed ? '已通過' : '未通過'}）
                </h2>
                <p className="mt-1 text-sm">
                  章節累計最佳分數：<strong>{progress?.bestScore ?? submittedResult.score} / 10</strong>
                  {' · '}
                  章節狀態：
                  <strong data-testid="result-chapter-pass-status">
                    {progress?.isPassed ? '已通過（永久保留不降級）' : '尚未通過（需達 7/10）'}
                  </strong>
                </p>
                <p className="mt-2 rounded-lg bg-white/70 px-3 py-1.5 text-xs font-medium text-slate-700">
                  註：本測驗結果僅呈現章節作答與通過狀態，不代表已精熟該章節知識。
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRetake}
                data-testid="retake-quiz-button"
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm ${
                  !submittedResult.isPassed
                    ? 'bg-amber-600 text-white hover:bg-amber-700'
                    : 'border border-emerald-400 bg-white text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <RotateCcw className="h-4 w-4" />
                <span>{!submittedResult.isPassed ? '立即重測（使用原 10 題）' : '再次練習原題'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 題目列表 */}
      <div className="space-y-4">
        {orderedQuestions.map((question) => {
          const selectedLabel = answers[question.questionId];
          const isCorrect =
            submittedResult !== null && selectedLabel === question.correctAnswer;

          return (
            <article
              key={question.questionId}
              data-testid={`question-card-${question.order}`}
              className={`rounded-2xl border bg-white p-5 shadow-sm sm:p-6 ${
                submittedResult
                  ? isCorrect
                    ? 'border-emerald-200'
                    : 'border-rose-200'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-base font-bold leading-snug text-slate-900">
                  <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-700">
                    {question.order}
                  </span>
                  {question.stem}
                </h3>

                {submittedResult && (
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      isCorrect
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        答對
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" />
                        答錯（正解 {question.correctAnswer}）
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-2">
                {question.options.map((optionText, idx) => {
                  const label = CHOICE_LABELS[idx];
                  const isSelected = selectedLabel === label;
                  const isAnswer = submittedResult && question.correctAnswer === label;
                  const isWrongSelected =
                    submittedResult && isSelected && question.correctAnswer !== label;

                  let styleClass =
                    'border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50';
                  if (!submittedResult && isSelected) {
                    styleClass =
                      'border-brand-600 bg-brand-50/70 ring-1 ring-brand-600 text-brand-950';
                  } else if (submittedResult) {
                    if (isAnswer) {
                      styleClass = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                    } else if (isWrongSelected) {
                      styleClass = 'border-rose-400 bg-rose-50 text-rose-950';
                    } else {
                      styleClass = 'border-slate-200 bg-slate-50/60 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={submittedResult !== null}
                      onClick={() => handleSelectOption(question.questionId, label)}
                      data-testid={`q-${question.order}-option-${label}`}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition ${styleClass}`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isSelected
                            ? 'bg-brand-600 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {label}
                      </span>
                      <span className="flex-1 leading-relaxed">{optionText}</span>
                    </button>
                  );
                })}
              </div>

              {/* 僅於提交整份作答後揭露解析與教材來源 */}
              {submittedResult && (
                <div
                  data-testid={`q-${question.order}-explanation`}
                  className="mt-4 space-y-3 border-t border-slate-100 pt-4"
                >
                  <div className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
                    <p className="text-xs font-bold text-slate-500">答案解析</p>
                    <p className="mt-1 leading-relaxed">{question.explanation}</p>
                  </div>
                  <SourceReferenceView source={question.source} compact />
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* 提交按鈕 */}
      {!submittedResult && (
        <div className="sticky bottom-4 z-20 flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur sm:flex-row">
          <p className="text-sm text-slate-600">
            {allAnswered
              ? '已完成全部 10 題作答，可以提交並檢視解析與成績。'
              : `尚有 ${orderedQuestions.length - answeredCount} 題未作答，請完成全部 10 題後提交。`}
          </p>
          <button
            type="button"
            disabled={!allAnswered || isSubmitting}
            onClick={() => void handleSubmit()}
            data-testid="submit-quiz-button"
            className="w-full rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
          >
            {isSubmitting ? '計分並保存紀錄中…' : '提交整份作答並看解析'}
          </button>
        </div>
      )}
    </div>
  );
}
