import { envConfig, type DataMode } from '../config/env';
import { AIProxyClient } from '../infrastructure/aiProxyClient';
import { DemoAIProxy } from '../infrastructure/demoAiProxy';
import { IndexedDbStore } from '../infrastructure/indexedDbStore';
import type { IAIProxy, ILocalRepository, IPdfTextExtractor } from '../infrastructure/interfaces';
import { PdfTextExtractor } from '../infrastructure/pdfTextExtractor';
import { BackupService } from './backupService';
import { DataDeletionService } from './dataDeletionService';
import { DemoDataProvider } from './demoDataProvider';
import { ImportService } from './importService';
import { MapService } from './mapService';
import { ProgressService } from './progressService';
import { QuizService } from './quizService';
import { ScoringService } from './scoringService';

export interface AppServices {
  repository: ILocalRepository;
  pdfExtractor: IPdfTextExtractor;
  demoProvider: DemoDataProvider;
  scoringService: ScoringService;
  mapService: MapService;
  progressService: ProgressService;
  backupService: BackupService;
  dataDeletionService: DataDeletionService;
  getImportService: (mode: DataMode) => ImportService;
  getQuizService: (mode: DataMode) => QuizService;
}

const repository = new IndexedDbStore();
const pdfExtractor = new PdfTextExtractor();
const demoProvider = new DemoDataProvider();
const scoringService = new ScoringService();

const demoAiProxy: IAIProxy = new DemoAIProxy();
const apiAiProxy: IAIProxy = new AIProxyClient({
  baseUrl: envConfig.apiBaseUrl,
});

function resolveProxy(mode: DataMode): IAIProxy {
  return mode === 'api' ? apiAiProxy : demoAiProxy;
}

export const appServices: AppServices = {
  repository,
  pdfExtractor,
  demoProvider,
  scoringService,
  mapService: new MapService(repository, demoProvider),
  progressService: new ProgressService(repository),
  backupService: new BackupService(repository),
  dataDeletionService: new DataDeletionService(repository),
  getImportService: (mode: DataMode) =>
    new ImportService(pdfExtractor, resolveProxy(mode), repository),
  getQuizService: (mode: DataMode) =>
    new QuizService(repository, resolveProxy(mode), scoringService),
};
