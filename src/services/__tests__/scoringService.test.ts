import { describe, expect, it } from 'vitest';
import { DEMO_QUESTION_SETS } from '../../data/demoData';
import { ScoringService } from '../scoringService';

function buildAnswers(questionSetId: 'demo_ch_01' | 'demo_ch_02', correctCount: number) {
  const qs = DEMO_QUESTION_SETS[questionSetId];
  const answers: Record<string, string> = {};
  qs.questions.forEach((q, idx) => {
    if (idx < correctCount) {
      answers[q.questionId] = q.correctAnswer;
    } else {
      answers[q.questionId] = q.correctAnswer === 'A' ? 'B' : 'A';
    }
  });
  return answers;
}

describe('ScoringService', () => {
  const scoring = new ScoringService();
  const qs = DEMO_QUESTION_SETS.demo_ch_01;

  it('scores 6/10 as not passed and preserves attempt details', () => {
    const attempt = scoring.score(qs, buildAnswers('demo_ch_01', 6), {
      attemptId: 'att_1',
      submittedAt: '2026-12-25T10:00:00.000Z',
    });

    expect(attempt.score).toBe(6);
    expect(attempt.passThreshold).toBe(7);
    expect(attempt.isPassed).toBe(false);

    const progress = scoring.applyAttemptToProgress(undefined, attempt);
    expect(progress.isPassed).toBe(false);
    expect(progress.bestScore).toBe(6);
    expect(progress.attemptCount).toBe(1);
    expect(scoring.deriveProgressStatus(progress)).toBe('NOT_PASSED');
  });

  it('marks 7/10 as passed and updates bestScore', () => {
    const firstAttempt = scoring.score(qs, buildAnswers('demo_ch_01', 6));
    const p1 = scoring.applyAttemptToProgress(undefined, firstAttempt);

    const secondAttempt = scoring.score(qs, buildAnswers('demo_ch_01', 7));
    expect(secondAttempt.score).toBe(7);
    expect(secondAttempt.isPassed).toBe(true);

    const p2 = scoring.applyAttemptToProgress(p1, secondAttempt);
    expect(p2.isPassed).toBe(true);
    expect(p2.bestScore).toBe(7);
    expect(p2.attemptCount).toBe(2);
    expect(scoring.deriveProgressStatus(p2)).toBe('PASSED');
  });

  it('never downgrades isPassed or lowers bestScore when a later attempt scores lower', () => {
    const passAttempt = scoring.score(qs, buildAnswers('demo_ch_01', 8));
    const passedProgress = scoring.applyAttemptToProgress(undefined, passAttempt);
    expect(passedProgress.isPassed).toBe(true);
    expect(passedProgress.bestScore).toBe(8);

    const lowAttempt = scoring.score(qs, buildAnswers('demo_ch_01', 3));
    expect(lowAttempt.score).toBe(3);
    expect(lowAttempt.isPassed).toBe(false);

    const afterLow = scoring.applyAttemptToProgress(passedProgress, lowAttempt);
    expect(afterLow.isPassed).toBe(true);
    expect(afterLow.bestScore).toBe(8);
    expect(afterLow.attemptCount).toBe(2);
  });

  it('returns NOT_ATTEMPTED when no progress exists', () => {
    expect(scoring.deriveProgressStatus(undefined)).toBe('NOT_ATTEMPTED');
  });
});
