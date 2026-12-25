import type { QuestionType } from '../types/domain';

export interface FeatureFlags {
  /** 提案一（C2）：本機錯題回溯與來源片段驗證卡（MVP 預設 false） */
  wrongAnswerReview: boolean;
  /** 提案二（C2）：章節間隔複習與遺忘風險提醒（MVP 預設 false） */
  spacedReviewReminder: boolean;
  /** MVP 僅啟用 single_choice，其餘題型保留於型別擴充 */
  enabledQuestionTypes: readonly QuestionType[];
}

export const featureFlags: FeatureFlags = {
  wrongAnswerReview: false,
  spacedReviewReminder: false,
  enabledQuestionTypes: ['single_choice'],
};
