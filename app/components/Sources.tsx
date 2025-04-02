import { FileText, ChevronDown, ChevronUp, FileIcon, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import dynamic from 'next/dynamic';
// import path from 'path';

// Dynamically import the PDF viewer components
const PDFViewer = dynamic(() => import('./PDFViewer'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-32 text-gray-400">
      Loading PDF viewer...
    </div>
  ),
});

interface Source {
  page_content?: string;
  metadata?: {
    source?: string;
    page?: number;
    loc?: { lines: { from: number; to: number } };
  };
}

interface SourcesProps {
  sources: Source[];
  isLoading?: boolean;
}

export function Sources({ sources, isLoading = false }: SourcesProps) {
  const [expandedSources, setExpandedSources] = useState<Set<number>>(new Set());
  const [showPDF, setShowPDF] = useState<number | null>(null);

  // Don't render anything if loading or no sources
  if (isLoading || sources.length === 0) {
    return null;
  }

  const toggleSource = (index: number) => {
    const newExpanded = new Set(expandedSources);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedSources(newExpanded);
  };

  const getFileIcon = (fileName: string) => {
    if (fileName.toLowerCase().endsWith('.pdf')) {
      return <FileText className="w-4 h-4 text-red-400" />;
    }
    return <FileIcon className="w-4 h-4 text-emerald-400" />;
  };

  const getFileColor = (fileName: string) => {
    if (fileName.toLowerCase().endsWith('.pdf')) {
      return 'bg-red-500/10 text-red-400';
    }
    return 'bg-emerald-500/10 text-emerald-400';
  };

  const getSourceLocation = (source: Source) => {
    const page = source.metadata?.page;
    const lines = source.metadata?.loc?.lines;
    if (page && lines) {
      return `Page ${page}, Lines ${lines.from}-${lines.to}`;
    }
    if (page) {
      return `Page ${page}`;
    }
    if (lines) {
      return `Lines ${lines.from}-${lines.to}`;
    }
    return '';
  };

  const formatPDFPath = (filePath: string) => {
    // Get just the filename from the full path
    const fileName = filePath.split(/[/\\]/).pop() || '';
    // Ensure we're using forward slashes and encode the filename
    return `/pdfs/${encodeURIComponent(fileName)}`;
  };

  return (
    <div className="bg-[#2C2D30] rounded-2xl p-5 shadow-xl border border-[#3A3B3E]">
      <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
        <FileText className="w-4 h-4 text-emerald-400" />
        <span>Sources ({sources.length})</span>
      </h3>
      <div className="space-y-3">
        {sources.map((source, index) => {
          const isExpanded = expandedSources.has(index);
          const filePath = source.metadata?.source || '';
          const fileName = filePath.split(/[/\\]/).pop() || 'Unknown Source';
          const fileColor = getFileColor(fileName);
          const isPDF = fileName.toLowerCase().endsWith('.pdf');
          const location = getSourceLocation(source);
          const pdfUrl = formatPDFPath(filePath);
          
          return (
            <div
              key={index}
              className="bg-[#1E1F23] rounded-xl overflow-hidden border border-[#3A3B3E] transition-all duration-200 hover:border-emerald-500/50"
            >
              <button
                onClick={() => toggleSource(index)}
                className="w-full px-3 py-2.5 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-7 h-7 rounded-lg ${fileColor} flex items-center justify-center`}>
                    {getFileIcon(fileName)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white truncate max-w-[250px]">{fileName}</p>
                    {location && (
                      <p className="text-xs text-emerald-400">{location}</p>
                    )}
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
                )}
              </button>
              
              {isExpanded && (
                <div className="px-3 pb-3">
                  <div className="p-3 bg-[#252629] rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getFileIcon(fileName)}
                        <span className="text-xs font-medium text-gray-400 truncate max-w-[200px]">
                          {fileName}
                        </span>
                      </div>
                      {isPDF && (
                        <button
                          onClick={() => setShowPDF(showPDF === index ? null : index)}
                          className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors bg-emerald-500/10 px-2 py-1 rounded"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {showPDF === index ? 'Hide PDF' : 'View PDF'}
                        </button>
                      )}
                    </div>
                    
                    {showPDF === index && isPDF && (
                      <div className="mt-3 border border-[#3A3B3E] rounded-lg overflow-hidden bg-white">
                        <PDFViewer 
                          url={pdfUrl}
                          initialPage={source.metadata?.page || 1}
                          highlight={source.metadata?.loc?.lines}
                        />
                      </div>
                    )}
                    
                    <div className="mt-2 border-t border-[#3A3B3E] pt-2">
                      <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap bg-emerald-500/5 p-3 rounded-lg border border-emerald-500/10 max-h-[200px] overflow-y-auto scrollbar-thin scrollbar-thumb-emerald-500/20 scrollbar-track-transparent">
                        {source.page_content}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
} 