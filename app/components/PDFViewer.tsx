'use client';

import { useState } from 'react';
import { Document as PdfDocument, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/TextLayer.css';
import 'react-pdf/dist/Page/AnnotationLayer.css';

interface PDFViewerProps {
  url: string;
  initialPage?: number;
  highlight?: {
    from: number;
    to: number;
  };
}

export default function PDFViewer({ url,  }: PDFViewerProps) {
  const [error, setError] = useState<string | null>(null);

  pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-32 text-red-400 bg-red-400/10 rounded-lg p-4">
        <p className="text-center mb-2">{error}</p>
        <p className="text-xs opacity-75">URL: {url}</p>
      </div>
    );
  }

  return (
    <div className="h-[500px] bg-white rounded-lg overflow-hidden flex items-center justify-center">
      <PdfDocument
        file={url}
        onLoadSuccess={() => { /* no-op */ }}
        onLoadError={(e) => {
          console.error('Error loading PDF:', e);
          setError('Failed to load PDF. Please try again later.');
        }}
        loading={<div className="text-gray-500 text-sm">Loading PDF…</div>}
      >
        {error ? (
              <div className="flex flex-col items-center justify-center h-32 text-red-400 bg-red-400/10 rounded-lg p-4">
            <p className="text-center mb-2">{error}</p>
                <p className="text-xs opacity-75">URL: {url}</p>
              </div>
        ) : (
          <div className="w-full h-full overflow-auto p-2">
            <Page pageNumber={1} width={800} renderTextLayer renderAnnotationLayer />
          </div>
        )}
      </PdfDocument>
    </div>
  );
} 