import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { AppException, type PageMarker, type PdfExtractionResult } from '../types/domain';
import type { IPdfTextExtractor } from './interfaces';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function isPasswordError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: string; message?: string; code?: number };
  return (
    err.name === 'PasswordException' ||
    (typeof err.message === 'string' && /password|encrypted/i.test(err.message))
  );
}

export class PdfTextExtractor implements IPdfTextExtractor {
  async extract(file: File): Promise<PdfExtractionResult> {
    const isPdfExtension = file.name.toLowerCase().endsWith('.pdf');
    const isPdfMime = !file.type || file.type === 'application/pdf';
    if (!isPdfExtension && !isPdfMime) {
      throw new AppException(
        'INVALID_PDF',
        `檔案「${file.name}」不是有效的 PDF 格式，請重新選擇 .pdf 教材檔案。`,
        false,
      );
    }

    let buffer: ArrayBuffer;
    try {
      buffer = await file.arrayBuffer();
    } catch {
      throw new AppException(
        'INVALID_PDF',
        `無法讀取檔案「${file.name}」，請確認檔案未損毀後重試。`,
        false,
      );
    }

    if (buffer.byteLength === 0) {
      throw new AppException(
        'INVALID_PDF',
        `檔案「${file.name}」內容為空，請選擇有效的文字型 PDF。`,
        false,
      );
    }

    const headerBytes = new Uint8Array(buffer.slice(0, 5));
    const headerStr = String.fromCharCode(...headerBytes);
    if (!headerStr.startsWith('%PDF-')) {
      throw new AppException(
        'INVALID_PDF',
        `檔案「${file.name}」並非有效的 PDF 檔案標頭，請重新選擇正確的 PDF 檔。`,
        false,
      );
    }

    try {
      const loadingTask = getDocument({ data: new Uint8Array(buffer) });
      const pdfDoc = await loadingTask.promise;
      const pageCount = pdfDoc.numPages;

      const pageChunks: string[] = [];
      const pageMarkers: PageMarker[] = [];
      let currentOffset = 0;

      for (let pageNo = 1; pageNo <= pageCount; pageNo += 1) {
        const page = await pdfDoc.getPage(pageNo);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();

        if (pageText.length > 0) {
          pageMarkers.push({ page: pageNo, startIndex: currentOffset });
          const segment = `[第 ${pageNo} 頁]\n${pageText}\n\n`;
          pageChunks.push(segment);
          currentOffset += segment.length;
        }
      }

      await pdfDoc.destroy();

      const extractedText = pageChunks.join('').trim();
      if (extractedText.length === 0) {
        throw new AppException(
          'PDF_NO_TEXT',
          `檔案「${file.name}」不含可選取文字（可能為純掃描影像 PDF），本版不支援 OCR，請改選含可選取文字的 PDF。`,
          false,
        );
      }

      return {
        fileName: file.name,
        pageCount,
        extractedText,
        pageMarkers,
      };
    } catch (error) {
      if (error instanceof AppException) {
        throw error;
      }
      if (isPasswordError(error)) {
        throw new AppException(
          'PDF_ENCRYPTED',
          `檔案「${file.name}」已加密受密碼保護，本版僅支援未加密的文字型 PDF。`,
          false,
        );
      }
      throw new AppException(
        'INVALID_PDF',
        `檔案「${file.name}」解析失敗，可能已毀損或格式不支援，請重新選擇 PDF。`,
        false,
      );
    }
  }
}
