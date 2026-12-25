import { describe, expect, it, vi } from 'vitest';
import { DEMO_QUESTION_SETS } from '../../data/demoData';
import { AppException } from '../../types/domain';
import { AIProxyClient } from '../aiProxyClient';

const sampleRequest = {
  mapId: 'map_1',
  chapterId: 'demo_ch_01',
  chapterTitle: 'Test',
  chapterSummary: 'Summary',
  sources: [],
  questionCount: 10 as const,
};

describe('AIProxyClient retry & error boundaries', () => {
  it('retries automatically once on AI_SCHEMA_INVALID and succeeds on valid second response', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ invalid: true }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => DEMO_QUESTION_SETS.demo_ch_01,
      });

    const client = new AIProxyClient({
      baseUrl: 'https://proxy.example.com',
      fetchFn: fetchMock as unknown as typeof fetch,
      isOnline: () => true,
    });

    const result = await client.generateQuestionSet(sampleRequest);
    expect(result.questions).toHaveLength(10);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('stops after 1 automatic retry when AI_SCHEMA_INVALID persists', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ bad: 'schema' }),
    });

    const client = new AIProxyClient({
      baseUrl: 'https://proxy.example.com',
      fetchFn: fetchMock as unknown as typeof fetch,
      isOnline: () => true,
    });

    try {
      await client.generateQuestionSet(sampleRequest);
      expect.fail('Expected AI_SCHEMA_INVALID');
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('AI_SCHEMA_INVALID');
    }
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does NOT auto-retry on NETWORK_OFFLINE', async () => {
    const fetchMock = vi.fn();
    const client = new AIProxyClient({
      baseUrl: 'https://proxy.example.com',
      fetchFn: fetchMock as unknown as typeof fetch,
      isOnline: () => false,
    });

    try {
      await client.generateQuestionSet(sampleRequest);
      expect.fail('Expected NETWORK_OFFLINE');
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('NETWORK_OFFLINE');
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does NOT auto-retry on AI_TIMEOUT', async () => {
    const abortError = new DOMException('The operation was aborted.', 'AbortError');
    const fetchMock = vi.fn().mockRejectedValue(abortError);
    const client = new AIProxyClient({
      baseUrl: 'https://proxy.example.com',
      fetchFn: fetchMock as unknown as typeof fetch,
      isOnline: () => true,
    });

    try {
      await client.generateQuestionSet(sampleRequest);
      expect.fail('Expected AI_TIMEOUT');
    } catch (err) {
      expect((err as AppException).appError.error.code).toBe('AI_TIMEOUT');
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
