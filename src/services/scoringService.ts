import {
  PASS_THRESHOLD,
  type ChapterProgress,
  type ProgressStatus,
  type QuestionSet,
  type QuizAttempt,
} from '../types/domain';

export class ScoringService {
  score(
    questionSet: QuestionSet,
    answers: Record<string, string>,
    options?: { attemptId?: string; submittedAt?: string },
  ): QuizAttempt {
    let correctCount = 0;
    for (const question of questionSet.questions) {
      const selected = answers[question.questionId];
      if (selected && selected === question.correctAnswer) {
        correctCount += 1;
      }
    }

    const submittedAt = options?.submittedAt ?? new Date().toISOString();
    const attemptId =
      options?.attemptId ??
      `att_${questionSet.chapterId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    return {
      attemptId,
      chapterId: questionSet.chapterId,
      mapId: questionSet.mapId,
      answers: { ...answers },
      score: correctCount,
      passThreshold: PASS_THRESHOLD,
      isPassed: correctCount >= PASS_THRESHOLD,
      submittedAt,
    };
  }

  applyAttemptToProgress(
    previous: ChapterProgress | undefined,
    attempt: QuizAttempt,
  ): ChapterProgress {
    const prevBest = previous?.bestScore ?? 0;
    const prevPassed = previous?.isPassed ?? false;
    const prevCount = previous?.attemptCount ?? 0;

    return {
      chapterId: attempt.chapterId,
      mapId: attempt.mapId,
      bestScore: Math.max(prevBest, attempt.score),
      isPassed: prevPassed || attempt.score >= PASS_THRESHOLD,
      attemptCount: prevCount + 1,
      lastAttemptAt: attempt.submittedAt,
    };
  }

  deriveProgressStatus(progress?: ChapterProgress): ProgressStatus {
    if (!progress || progress.attemptCount === 0) {
      return 'NOT_ATTEMPTED';
    }
    return progress.isPassed ? 'PASSED' : 'NOT_PASSED';
  }
}
