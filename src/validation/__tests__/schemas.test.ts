import { describe, expect, it } from 'vitest';
import { DEMO_LEARNING_MAP, DEMO_QUESTION_SETS } from '../../data/demoData';
import { AppException, type BackupFile } from '../../types/domain';
import { BackupService } from '../../services/backupService';
import { IndexedDbStore } from '../../infrastructure/indexedDbStore';
import {
  validateBackupFile,
  validateLearningMap,
  validateQuestionSet,
} from '../schemas';

describe('Zod Schema Validations', () => {
  it('accepts valid DEMO_LEARNING_MAP and both 10-question DEMO_QUESTION_SETS', () => {
    expect(validateLearningMap(DEMO_LEARNING_MAP).mapId).toBe('demo_map_sad_01');
    expect(validateQuestionSet(DEMO_QUESTION_SETS.demo_ch_01).questions).toHaveLength(10);
    expect(validateQuestionSet(DEMO_QUESTION_SETS.demo_ch_02).questions).toHaveLength(10);
  });

  it('throws AI_SCHEMA_INVALID when QuestionSet does not contain 10 questions or misses fields', () => {
    const nineQuestions = {
      ...DEMO_QUESTION_SETS.demo_ch_01,
      questions: DEMO_QUESTION_SETS.demo_ch_01.questions.slice(0, 9),
    };

    expect(() => validateQuestionSet(nineQuestions)).toThrowError(AppException);
    try {
      validateQuestionSet(nineQuestions);
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('AI_SCHEMA_INVALID');
    }

    const missingStem = {
      ...DEMO_QUESTION_SETS.demo_ch_01,
      questions: DEMO_QUESTION_SETS.demo_ch_01.questions.map((q, idx) =>
        idx === 0 ? { ...q, stem: '' } : q,
      ),
    };
    try {
      validateQuestionSet(missingStem);
      expect.fail('Expected validation error');
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('AI_SCHEMA_INVALID');
    }
  });

  it('throws AI_SCHEMA_INVALID when LearningMap is missing required fields', () => {
    const invalidMap = { ...DEMO_LEARNING_MAP, isReadOnly: false };
    try {
      validateLearningMap(invalidMap);
      expect.fail('Expected validation error');
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('AI_SCHEMA_INVALID');
    }
  });

  it('validates BackupFile v1.0 and rejects wrong version, missing arrays, or corrupted JSON', () => {
    const validBackup: BackupFile = {
      formatVersion: '1.0',
      exportedAt: '2026-12-25T12:00:00.000Z',
      appName: 'AI-Learning-Assistant-MVP',
      data: {
        learningMaps: [DEMO_LEARNING_MAP],
        questionSets: [DEMO_QUESTION_SETS.demo_ch_01],
        chapterProgress: [],
        quizAttempts: [],
      },
    };
    expect(validateBackupFile(validBackup).formatVersion).toBe('1.0');

    const wrongVersion = { ...validBackup, formatVersion: '2.0' };
    try {
      validateBackupFile(wrongVersion);
      expect.fail('Expected BACKUP_INVALID');
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('BACKUP_INVALID');
    }

    const missingField = {
      ...validBackup,
      data: {
        learningMaps: [],
        questionSets: [],
        chapterProgress: [],
      },
    };
    try {
      validateBackupFile(missingField);
      expect.fail('Expected BACKUP_INVALID');
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('BACKUP_INVALID');
    }

    const backupService = new BackupService(new IndexedDbStore('test-schema-db'));
    try {
      backupService.parseAndValidateBackup('{broken json');
      expect.fail('Expected BACKUP_INVALID');
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('BACKUP_INVALID');
    }
  });
});
