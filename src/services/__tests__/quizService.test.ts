import { describe, expect, it } from 'vitest';
import { DEMO_LEARNING_MAP } from '../../data/demoData';
import { DemoAIProxy } from '../../infrastructure/demoAiProxy';
import { IndexedDbStore } from '../../infrastructure/indexedDbStore';
import { AppException } from '../../types/domain';
import { QuizService } from '../quizService';
import { ScoringService } from '../scoringService';

describe('QuizService lazy loading & offline cache behavior', () => {
  it('loads cached chapter quiz offline without AI call, and throws NETWORK_OFFLINE on uncached chapter', async () => {
    const repo = new IndexedDbStore(`test-quiz-offline-${Date.now()}`);
    await repo.saveLearningMap(DEMO_LEARNING_MAP);

    let online = true;
    const proxy = new DemoAIProxy(() => online);
    const quizService = new QuizService(repo, proxy, new ScoringService());

    const ch1 = DEMO_LEARNING_MAP.chapters[0];
    const ch2 = DEMO_LEARNING_MAP.chapters[1];

    // 1. Online lazy-load ch1 -> saves 10 questions into IndexedDB
    const firstLoad = await quizService.ensureQuestionSet(DEMO_LEARNING_MAP.mapId, ch1);
    expect(firstLoad.fromCache).toBe(false);
    expect(firstLoad.questionSet.questions).toHaveLength(10);

    // 2. Switch offline -> ch1 still loads from IndexedDB cache and can submit
    online = false;
    const offlineCached = await quizService.ensureQuestionSet(DEMO_LEARNING_MAP.mapId, ch1);
    expect(offlineCached.fromCache).toBe(true);
    expect(offlineCached.questionSet.questions).toHaveLength(10);

    const answers: Record<string, string> = {};
    offlineCached.questionSet.questions.forEach((q, idx) => {
      answers[q.questionId] = idx < 7 ? q.correctAnswer : 'D';
    });
    const submitted = await quizService.submitQuiz(ch1.chapterId, answers);
    expect(submitted.attempt.isPassed).toBe(true);
    expect(submitted.progress.isPassed).toBe(true);

    // 3. Offline click on uncached ch2 -> throws NETWORK_OFFLINE and writes nothing
    try {
      await quizService.ensureQuestionSet(DEMO_LEARNING_MAP.mapId, ch2);
      expect.fail('Expected NETWORK_OFFLINE');
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('NETWORK_OFFLINE');
    }
    expect(await repo.getQuestionSet(ch2.chapterId)).toBeUndefined();
  });
});
