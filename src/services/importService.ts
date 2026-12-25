import type {
  IAIProxy,
  ILocalRepository,
  IPdfTextExtractor,
} from '../infrastructure/interfaces';
import type { LearningMap, PdfExtractionResult } from '../types/domain';
import { validateLearningMap } from '../validation/schemas';

export class ImportService {
  constructor(
    private readonly pdfExtractor: IPdfTextExtractor,
    private readonly aiProxy: IAIProxy,
    private readonly repo: ILocalRepository,
  ) {}

  async extractPdfText(file: File): Promise<PdfExtractionResult> {
    return this.pdfExtractor.extract(file);
  }

  async generateAndSaveMap(
    extraction: PdfExtractionResult,
    consented: boolean,
  ): Promise<LearningMap | null> {
    if (!consented) {
      return null;
    }

    const rawMap = await this.aiProxy.generateStudyMap({
      fileName: extraction.fileName,
      extractedText: extraction.extractedText,
      pageMarkers: extraction.pageMarkers,
    });

    const validatedMap = validateLearningMap(rawMap);
    await this.repo.saveLearningMap(validatedMap);
    return validatedMap;
  }
}
