import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type PPTXPreviewer from 'pptx-preview/dist/previewer/index';

export type OfficeFileType = 'docx' | 'xlsx' | 'pptx';

interface OfficeFilePreviewProps {
  arrayBuffer: ArrayBuffer;
  fileType: OfficeFileType;
  fileName: string;
}

type SheetRows = Array<Array<string | number | boolean | null | undefined>>;

export const OfficeFilePreview: React.FC<OfficeFilePreviewProps> = ({
  arrayBuffer,
  fileType,
  fileName,
}) => {
  const [isRendering, setIsRendering] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // DOCX state
  const [docxHtml, setDocxHtml] = useState<string>('');

  // XLSX state
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [sheetsData, setSheetsData] = useState<Record<string, SheetRows>>({});
  const [activeSheet, setActiveSheet] = useState<string>('');

  // PPTX refs & slide state
  const pptxViewportRef = useRef<HTMLDivElement>(null);
  const pptxContainerRef = useRef<HTMLDivElement>(null);
  const pptxPreviewerRef = useRef<PPTXPreviewer | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideCount, setSlideCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const renderOfficeFile = async () => {
      setIsRendering(true);
      setError(null);
      setDocxHtml('');
      setSheetNames([]);
      setSheetsData({});
      setActiveSheet('');
      setSlideIndex(0);
      setSlideCount(0);

      try {
        if (fileType === 'docx') {
          const mammoth = await import('mammoth');
          const result = await mammoth.convertToHtml({
            arrayBuffer: arrayBuffer.slice(0),
          });
          if (cancelled) return;
          const sanitized = result.value.replace(
            /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
            ''
          );
          setDocxHtml(sanitized);
        } else if (fileType === 'xlsx') {
          const XLSX = await import('xlsx');
          const workbook = XLSX.read(arrayBuffer.slice(0), { type: 'array' });
          if (cancelled) return;
          const names = workbook.SheetNames || [];
          const parsed: Record<string, SheetRows> = {};
          for (const name of names) {
            const sheet = workbook.Sheets[name];
            parsed[name] = XLSX.utils.sheet_to_json<
              Array<string | number | boolean | null | undefined>
            >(sheet, { header: 1 });
          }
          setSheetNames(names);
          setSheetsData(parsed);
          setActiveSheet(names[0] || '');
        } else if (fileType === 'pptx') {
          const [{ init }, { default: JSZip }] = await Promise.all([
            import('pptx-preview'),
            import('jszip'),
          ]);
          if (cancelled || !pptxContainerRef.current) return;

          // Sanitize [Content_Types].xml: pptxgenjs can emit <Override> entries
          // for slideMaster2.xml etc. that do not exist in the zip, which causes
          // pptx-preview's _loadContentTypes() to abort silently with 0 slides.
          let pptxBuffer = arrayBuffer.slice(0);
          try {
            const zip = await JSZip.loadAsync(pptxBuffer);
            const contentTypesFile = zip.file('[Content_Types].xml');
            if (contentTypesFile) {
              const xml = await contentTypesFile.async('text');
              const cleanedXml = xml.replace(
                /<Override\b[^>]*PartName="([^"]+)"[^>]*\/>/g,
                (match, partName: string) => {
                  const key = partName.startsWith('/') ? partName.slice(1) : partName;
                  return zip.file(key) ? match : '';
                }
              );
              if (cleanedXml !== xml) {
                zip.file('[Content_Types].xml', cleanedXml);
                pptxBuffer = await zip.generateAsync({ type: 'arraybuffer' });
              }
            }
          } catch {
            // Fall back to original buffer if zip inspection fails
          }

          if (cancelled || !pptxContainerRef.current) return;

          pptxPreviewerRef.current?.destroy();
          pptxContainerRef.current.innerHTML = '';

          const availWidth = pptxViewportRef.current?.clientWidth || 820;
          const availHeight = pptxViewportRef.current?.clientHeight || 420;
          const maxW = Math.max(320, availWidth - 96);
          const maxH = Math.max(180, availHeight - 44);

          let slideWidth = maxW;
          let slideHeight = Math.round((slideWidth * 9) / 16);
          if (slideHeight > maxH) {
            slideHeight = maxH;
            slideWidth = Math.round((slideHeight * 16) / 9);
          }

          const previewer = init(pptxContainerRef.current, {
            width: slideWidth,
            height: slideHeight,
          });
          previewer.wrapper.style.background = 'transparent';
          previewer.wrapper.style.height = `${slideHeight}px`;
          previewer.wrapper.style.overflow = 'hidden';
          previewer.wrapper.style.borderRadius = '0.5rem';
          previewer.wrapper.style.boxShadow = '0 1px 3px 0 rgb(0 0 0 / 0.1)';
          pptxPreviewerRef.current = previewer;

          const pptxDoc = await previewer.load(pptxBuffer);
          if (cancelled) return;

          const total = pptxDoc.slides?.length || 0;
          setSlideCount(total);
          setSlideIndex(0);
          if (total > 0) {
            previewer.renderSingleSlide(0);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : `Failed to render ${fileName}`
          );
        }
      } finally {
        if (!cancelled) {
          setIsRendering(false);
        }
      }
    };

    renderOfficeFile();

    return () => {
      cancelled = true;
      pptxPreviewerRef.current?.destroy();
      pptxPreviewerRef.current = null;
    };
  }, [arrayBuffer, fileType, fileName]);

  const goToSlide = (nextIdx: number) => {
    const previewer = pptxPreviewerRef.current;
    if (!previewer || slideCount <= 0) return;
    const clamped = Math.max(0, Math.min(slideCount - 1, nextIdx));
    previewer.renderSingleSlide(clamped);
    setSlideIndex(clamped);
  };

  useEffect(() => {
    if (fileType !== 'pptx' || slideCount <= 1) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(slideIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(slideIndex + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fileType, slideIndex, slideCount]);

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center p-6">
        <AlertCircle className="h-8 w-8 text-destructive/80" />
        <p className="text-sm font-medium text-foreground">
          Unable to preview {fileName}
        </p>
        <p className="text-xs text-muted-foreground max-w-md">{error}</p>
      </div>
    );
  }

  if (fileType === 'pptx') {
    return (
      <div
        ref={pptxViewportRef}
        className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-center overflow-hidden rounded-lg border bg-muted/20 p-3 gap-2"
      >
        {isRendering && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/80 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-xs">Rendering presentation...</span>
          </div>
        )}

        <div className="flex-1 min-h-0 w-full flex items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => goToSlide(slideIndex - 1)}
            disabled={isRendering || slideIndex <= 0}
            className="h-8 w-8 rounded-full shrink-0 bg-background/90 shadow-xs"
            title="Previous slide"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div
            ref={pptxContainerRef}
            className="flex items-center justify-center overflow-hidden"
          />

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => goToSlide(slideIndex + 1)}
            disabled={isRendering || slideIndex >= slideCount - 1}
            className="h-8 w-8 rounded-full shrink-0 bg-background/90 shadow-xs"
            title="Next slide"
            aria-label="Next slide"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {slideCount > 0 && (
          <div className="text-[11px] font-medium text-muted-foreground tabular-nums shrink-0">
            Slide {slideIndex + 1} of {slideCount}
          </div>
        )}
      </div>
    );
  }

  if (isRendering) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span className="text-xs">Rendering document...</span>
      </div>
    );
  }

  if (fileType === 'docx') {
    return (
      <div className="flex-1 min-h-0 w-full overflow-auto rounded-lg border bg-card p-6">
        {docxHtml ? (
          <div
            className="max-w-3xl mx-auto text-foreground [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1.5 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_li]:text-sm [&_li]:mb-1 [&_table]:w-full [&_table]:border-collapse [&_table]:my-4 [&_th]:border [&_th]:border-border [&_th]:bg-muted/50 [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-left [&_th]:text-xs [&_th]:font-semibold [&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-1.5 [&_td]:text-xs [&_a]:underline [&_a]:text-primary"
            dangerouslySetInnerHTML={{ __html: docxHtml }}
          />
        ) : (
          <p className="text-xs text-muted-foreground text-center py-8">
            This document has no readable content.
          </p>
        )}
      </div>
    );
  }

  // XLSX
  const activeRows = sheetsData[activeSheet] || [];
  const maxCols = activeRows.reduce(
    (max, row) => Math.max(max, Array.isArray(row) ? row.length : 0),
    0
  );

  return (
    <div className="flex-1 min-h-0 w-full flex flex-col overflow-hidden rounded-lg border bg-card">
      {sheetNames.length > 0 && (
        <div className="flex items-center gap-1 px-2.5 py-2 border-b bg-muted/30 overflow-x-auto shrink-0">
          {sheetNames.map((name) => {
            const isActive = name === activeSheet;
            return (
              <Button
                key={name}
                type="button"
                variant={isActive ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setActiveSheet(name)}
                className="h-7 px-2.5 text-xs shrink-0"
              >
                {name}
              </Button>
            );
          })}
        </div>
      )}

      <div className="flex-1 min-h-0 w-full overflow-auto">
        {activeRows.length === 0 || maxCols === 0 ? (
          <div className="flex items-center justify-center h-full text-xs text-muted-foreground p-8">
            This sheet is empty.
          </div>
        ) : (
          <table className="w-full border-collapse text-xs">
            <tbody>
              {activeRows.map((row, rowIdx) => {
                const isHeader = rowIdx === 0;
                return (
                  <tr
                    key={rowIdx}
                    className={
                      isHeader
                        ? 'bg-muted/60 font-semibold sticky top-0 z-10'
                        : 'hover:bg-muted/30 transition-colors'
                    }
                  >
                    {Array.from({ length: maxCols }).map((_, colIdx) => {
                      const val = row?.[colIdx];
                      const CellTag = isHeader ? 'th' : 'td';
                      return (
                        <CellTag
                          key={colIdx}
                          className="border border-border/70 px-3 py-1.5 text-left whitespace-nowrap max-w-[320px] truncate"
                          title={val !== null && val !== undefined ? String(val) : ''}
                        >
                          {val !== null && val !== undefined ? String(val) : ''}
                        </CellTag>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
