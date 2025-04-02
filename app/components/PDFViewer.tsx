'use client';

import { useState } from 'react';
import { Viewer, Worker } from '@react-pdf-viewer/core';
import type { LoadError } from '@react-pdf-viewer/core';
import { defaultLayoutPlugin } from '@react-pdf-viewer/default-layout';

// Import styles
import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';

interface PDFViewerProps {
  url: string;
  initialPage?: number;
  highlight?: {
    from: number;
    to: number;
  };
}

export default function PDFViewer({ url,  }: PDFViewerProps) {
  const [error, ] = useState<string | null>(null);

  // Create the default layout plugin with a custom configuration
  const defaultLayoutPluginInstance = defaultLayoutPlugin({
    sidebarTabs: () => [], // Hide sidebar tabs
    toolbarPlugin: {
      fullScreenPlugin: {
        // Enable entering/exiting full screen mode
        onEnterFullScreen: () => {
          document.body.style.overflow = 'hidden';
        },
        onExitFullScreen: () => {
          document.body.style.overflow = 'auto';
        },
      },
    },
  });

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-32 text-red-400 bg-red-400/10 rounded-lg p-4">
        <p className="text-center mb-2">{error}</p>
        <p className="text-xs opacity-75">URL: {url}</p>
      </div>
    );
  }

  return (
    <div className="h-[500px] bg-white rounded-lg overflow-hidden">
      <Worker workerUrl="https://unpkg.com/pdfjs-dist@3.4.120/build/pdf.worker.min.js">
        <Viewer
          fileUrl={url}
          defaultScale={1.2}
          plugins={[defaultLayoutPluginInstance]}
          renderError={(error: LoadError) => {
            console.error('Error loading PDF:', error);
            return (
              <div className="flex flex-col items-center justify-center h-32 text-red-400 bg-red-400/10 rounded-lg p-4">
                <p className="text-center mb-2">Failed to load PDF. Please try again later.</p>
                <p className="text-xs opacity-75">URL: {url}</p>
              </div>
            );
          }}
        />
      </Worker>
    </div>
  );
} 