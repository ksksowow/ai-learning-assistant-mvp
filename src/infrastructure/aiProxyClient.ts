import {
  AppException,
  type LearningMap,
  type QuestionSet,
  type QuizGenerateRequest,
  type StudyMapGenerateRequest,
} from '../types/domain';
import {
  AppErrorSchema,
  validateLearningMap,
  validateQuestionSet,
} from '../validation/schemas';
import type { IAIProxy } from './interfaces';

const DEFAULT_TIMEOUT_MS = 45_000;
const MAX_SCHEMA_RETRY = 1;

export interface AIProxyClientOptions {
  baseUrl: string;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
  isOnline?: () => boolean;
}

export class AIProxyClient implements IAIProxy {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;
  private readonly isOnline: () => boolean;

  constructor(options: AIProxyClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchFn = options.fetchFn ?? ((...args) => fetch(...args));
    this.isOnline =
      options.isOnline ??
      (() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  }

  async generateStudyMap(request: StudyMapGenerateRequest): Promise<LearningMap> {
    return this.executeWithSchemaRetry(async () => {
      const raw = await this.postJson('/api/study-maps/generate', request);
      return validateLearningMap(raw);
    });
  }

  async generateQuestionSet(request: QuizGenerateRequest): Promise<QuestionSet> {
    return this.executeWithSchemaRetry(async () => {
      const raw = await this.postJson('/api/quizzes/generate', request);
      return validateQuestionSet(raw);
    });
  }

  /**
   * 僅於 AI_SCHEMA_INVALID 時自動重試 1 次；
   * NETWORK_OFFLINE、AI_TIMEOUT 等錯誤不自動重試，立即保留既有資料並通知使用者。
   */
  private async executeWithSchemaRetry<T>(operation: () => Promise<T>): Promise<T> {
    let attempt = 0;
    while (true) {
      try {
        return await operation();
      } catch (error) {
        if (
          error instanceof AppException &&
          error.appError.error.code === 'AI_SCHEMA_INVALID' &&
          attempt < MAX_SCHEMA_RETRY
        ) {
          attempt += 1;
          continue;
        }
        throw error;
      }
    }
  }

  private async postJson(path: string, body: unknown): Promise<unknown> {
    if (!this.isOnline()) {
      throw new AppException(
        'NETWORK_OFFLINE',
        '目前處於離線狀態，無法連線至 AI 代理服務。已保留既有資料。',
        false,
      );
    }

    if (!this.baseUrl) {
      throw new AppException(
        'NETWORK_OFFLINE',
        '尚未設定後端 AI 代理服務位址（VITE_API_BASE_URL），請改用示範模式或補齊環境設定。',
        false,
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchFn(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new AppException(
          'AI_SCHEMA_INVALID',
          'AI 代理服務回傳非 JSON 格式資料，已保留既有資料。',
          true,
        );
      }

      if (!response.ok) {
        const parsedErr = AppErrorSchema.safeParse(payload);
        if (parsedErr.success) {
          const { code, message, retryable } = parsedErr.data.error;
          throw new AppException(code, message, retryable);
        }
        throw new AppException(
          'AI_SCHEMA_INVALID',
          `AI 代理服務回應異常（HTTP ${response.status}），已保留既有資料。`,
          false,
        );
      }

      return payload;
    } catch (error) {
      if (error instanceof AppException) {
        throw error;
      }
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new AppException(
          'AI_TIMEOUT',
          'AI 代理服務處理逾時，已保留既有資料，請稍後手動重試或切換示範模式。',
          false,
        );
      }
      throw new AppException(
        'NETWORK_OFFLINE',
        '無法連線至後端 AI 代理服務，已保留既有資料，請確認網路或切換示範模式。',
        false,
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
