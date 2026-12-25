import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb';
import type {
  BackupDataPayload,
  ChapterProgress,
  LearningMap,
  QuestionSet,
  QuizAttempt,
} from '../types/domain';
import type { DeleteMapResult, ILocalRepository, StoreName } from './interfaces';

export const DB_NAME = 'ai-learning-assistant-db';
export const DB_VERSION = 1;

interface LearningAssistantDB extends DBSchema {
  learningMaps: {
    key: string;
    value: LearningMap;
    indexes: {
      origin: string;
      createdAt: string;
    };
  };
  questionSets: {
    key: string;
    value: QuestionSet;
    indexes: {
      mapId: string;
      createdAt: string;
    };
  };
  chapterProgress: {
    key: string;
    value: ChapterProgress;
    indexes: {
      mapId: string;
      isPassed: number;
    };
  };
  quizAttempts: {
    key: string;
    value: QuizAttempt;
    indexes: {
      chapterId: string;
      mapId: string;
      submittedAt: string;
    };
  };
}

const ALL_STORES: StoreName[] = [
  'learningMaps',
  'questionSets',
  'chapterProgress',
  'quizAttempts',
];

export class IndexedDbStore implements ILocalRepository {
  private readonly dbName: string;
  private dbPromise: Promise<IDBPDatabase<LearningAssistantDB>> | null = null;

  constructor(dbName: string = DB_NAME) {
    this.dbName = dbName;
  }

  private getDb(): Promise<IDBPDatabase<LearningAssistantDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<LearningAssistantDB>(this.dbName, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('learningMaps')) {
            const store = db.createObjectStore('learningMaps', { keyPath: 'mapId' });
            store.createIndex('origin', 'origin');
            store.createIndex('createdAt', 'createdAt');
          }
          if (!db.objectStoreNames.contains('questionSets')) {
            const store = db.createObjectStore('questionSets', { keyPath: 'chapterId' });
            store.createIndex('mapId', 'mapId');
            store.createIndex('createdAt', 'createdAt');
          }
          if (!db.objectStoreNames.contains('chapterProgress')) {
            const store = db.createObjectStore('chapterProgress', { keyPath: 'chapterId' });
            store.createIndex('mapId', 'mapId');
            store.createIndex('isPassed', 'isPassed');
          }
          if (!db.objectStoreNames.contains('quizAttempts')) {
            const store = db.createObjectStore('quizAttempts', { keyPath: 'attemptId' });
            store.createIndex('chapterId', 'chapterId');
            store.createIndex('mapId', 'mapId');
            store.createIndex('submittedAt', 'submittedAt');
          }
        },
      });
    }
    return this.dbPromise;
  }

  async runInTransaction<T, M extends 'readonly' | 'readwrite' = 'readonly' | 'readwrite'>(
    storeNames: StoreName[],
    mode: M,
    work: (
      tx: IDBPTransaction<LearningAssistantDB, StoreName[], M>,
    ) => Promise<T>,
  ): Promise<T> {
    const db = await this.getDb();
    const tx = db.transaction(storeNames, mode);
    try {
      const result = await work(tx);
      await tx.done;
      return result;
    } catch (error) {
      try {
        tx.abort();
      } catch {
        // Ignore abort error if transaction already completed/aborted
      }
      throw error;
    }
  }

  async getAllLearningMaps(): Promise<LearningMap[]> {
    const db = await this.getDb();
    const maps = await db.getAll('learningMaps');
    return maps.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getLearningMap(mapId: string): Promise<LearningMap | undefined> {
    const db = await this.getDb();
    return db.get('learningMaps', mapId);
  }

  async saveLearningMap(map: LearningMap): Promise<void> {
    await this.runInTransaction(['learningMaps'], 'readwrite', async (tx) => {
      await tx.objectStore('learningMaps').put(map);
    });
  }

  async getQuestionSet(chapterId: string): Promise<QuestionSet | undefined> {
    const db = await this.getDb();
    return db.get('questionSets', chapterId);
  }

  async getQuestionSetsByMap(mapId: string): Promise<QuestionSet[]> {
    const db = await this.getDb();
    return db.getAllFromIndex('questionSets', 'mapId', mapId);
  }

  async saveQuestionSet(questionSet: QuestionSet): Promise<void> {
    await this.runInTransaction(['questionSets'], 'readwrite', async (tx) => {
      await tx.objectStore('questionSets').put(questionSet);
    });
  }

  async getChapterProgress(chapterId: string): Promise<ChapterProgress | undefined> {
    const db = await this.getDb();
    return db.get('chapterProgress', chapterId);
  }

  async getAllChapterProgress(): Promise<ChapterProgress[]> {
    const db = await this.getDb();
    return db.getAll('chapterProgress');
  }

  async getProgressByMap(mapId: string): Promise<ChapterProgress[]> {
    const db = await this.getDb();
    return db.getAllFromIndex('chapterProgress', 'mapId', mapId);
  }

  async getAttemptsByChapter(chapterId: string): Promise<QuizAttempt[]> {
    const db = await this.getDb();
    const attempts = await db.getAllFromIndex('quizAttempts', 'chapterId', chapterId);
    return attempts.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  async getAllQuizAttempts(): Promise<QuizAttempt[]> {
    const db = await this.getDb();
    const attempts = await db.getAll('quizAttempts');
    return attempts.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  async recordQuizAttemptAtomic(
    attempt: QuizAttempt,
    nextProgress: ChapterProgress,
  ): Promise<void> {
    await this.runInTransaction(
      ['quizAttempts', 'chapterProgress'],
      'readwrite',
      async (tx) => {
        await tx.objectStore('quizAttempts').put(attempt);
        await tx.objectStore('chapterProgress').put(nextProgress);
      },
    );
  }

  async deleteMapCascade(mapId: string): Promise<DeleteMapResult> {
    return this.runInTransaction(ALL_STORES, 'readwrite', async (tx) => {
      const mapStore = tx.objectStore('learningMaps');
      const existingMap = await mapStore.get(mapId);
      let deletedMaps = 0;
      if (existingMap) {
        await mapStore.delete(mapId);
        deletedMaps = 1;
      }

      const qsKeys = await tx.objectStore('questionSets').index('mapId').getAllKeys(mapId);
      for (const key of qsKeys) {
        await tx.objectStore('questionSets').delete(key);
      }

      const progKeys = await tx.objectStore('chapterProgress').index('mapId').getAllKeys(mapId);
      for (const key of progKeys) {
        await tx.objectStore('chapterProgress').delete(key);
      }

      const attemptKeys = await tx.objectStore('quizAttempts').index('mapId').getAllKeys(mapId);
      for (const key of attemptKeys) {
        await tx.objectStore('quizAttempts').delete(key);
      }

      return {
        deletedMaps,
        deletedQuestionSets: qsKeys.length,
        deletedProgress: progKeys.length,
        deletedAttempts: attemptKeys.length,
      };
    });
  }

  async clearAllData(): Promise<void> {
    await this.runInTransaction(ALL_STORES, 'readwrite', async (tx) => {
      for (const storeName of ALL_STORES) {
        await tx.objectStore(storeName).clear();
      }
    });
  }

  async exportAllData(): Promise<BackupDataPayload> {
    return this.runInTransaction(ALL_STORES, 'readonly', async (tx) => {
      const [learningMaps, questionSets, chapterProgress, quizAttempts] = await Promise.all([
        tx.objectStore('learningMaps').getAll(),
        tx.objectStore('questionSets').getAll(),
        tx.objectStore('chapterProgress').getAll(),
        tx.objectStore('quizAttempts').getAll(),
      ]);
      return { learningMaps, questionSets, chapterProgress, quizAttempts };
    });
  }

  async importBackupData(
    payload: BackupDataPayload,
    overwriteMapIds: string[],
  ): Promise<void> {
    await this.runInTransaction(ALL_STORES, 'readwrite', async (tx) => {
      for (const mapId of overwriteMapIds) {
        await tx.objectStore('learningMaps').delete(mapId);

        const qsKeys = await tx.objectStore('questionSets').index('mapId').getAllKeys(mapId);
        for (const key of qsKeys) {
          await tx.objectStore('questionSets').delete(key);
        }

        const progKeys = await tx.objectStore('chapterProgress').index('mapId').getAllKeys(mapId);
        for (const key of progKeys) {
          await tx.objectStore('chapterProgress').delete(key);
        }

        const attemptKeys = await tx.objectStore('quizAttempts').index('mapId').getAllKeys(mapId);
        for (const key of attemptKeys) {
          await tx.objectStore('quizAttempts').delete(key);
        }
      }

      for (const map of payload.learningMaps) {
        await tx.objectStore('learningMaps').put(map);
      }
      for (const qs of payload.questionSets) {
        await tx.objectStore('questionSets').put(qs);
      }
      for (const prog of payload.chapterProgress) {
        await tx.objectStore('chapterProgress').put(prog);
      }
      for (const attempt of payload.quizAttempts) {
        await tx.objectStore('quizAttempts').put(attempt);
      }
    });
  }
}
