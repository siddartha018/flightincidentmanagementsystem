'use client';

import { useState, useEffect } from 'react';
import { Download, FileText, File, ChevronDown } from 'lucide-react';
import { saveAs } from 'file-saver';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { jsPDF } from 'jspdf';

interface DownloadOptionsProps {
  answer: string;
  query: string;
  sources: Array<{
    page_content?: string;
    metadata?: {
      source?: string;
    };
  }>;
}

export function DownloadOptions({ answer, query, sources }: DownloadOptionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [downloading, setDownloading] = useState<'pdf' | 'word' | null>(null);

  // Auto-close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.download-options')) {
        setIsOpen(false);
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [isOpen]);

  const formatDate = () => {
    const now = new Date();
    return now.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const generateFileName = (extension: string) => {
    const truncatedQuery = query.substring(0, 30).replace(/[^a-z0-9]/gi, '_');
    const date = new Date().toISOString().slice(0, 10);
    return `flight_response_${truncatedQuery}_${date}.${extension}`;
  };

  const downloadAsPDF = async () => {
    setDownloading('pdf');
    try {
      const doc = new jsPDF();
      
      // Add logo-like header
      doc.setFillColor(20, 180, 140); // Green color
      doc.rect(0, 0, doc.internal.pageSize.getWidth(), 15, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('FLIGHT INCIDENT MANAGEMENT SYSTEM', doc.internal.pageSize.getWidth() / 2, 10, { align: 'center' });
      
      // Add title
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('Flight Incident Analysis Report', 20, 30);
      
      // Add date
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated on: ${formatDate()}`, 20, 40);
      
      // Add query section
      doc.setDrawColor(200, 200, 200);
      doc.setFillColor(245, 245, 245);
      doc.roundedRect(15, 45, doc.internal.pageSize.getWidth() - 30, 30, 3, 3, 'FD');
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(50, 50, 50);
      doc.text('Query:', 20, 55);
      doc.setFont('helvetica', 'normal');
      const queryLines = doc.splitTextToSize(query || 'No query provided', 170);
      doc.text(queryLines, 20, 62);
      
      // Add answer
      let yPos = 85;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Response:', 20, yPos);
      yPos += 8;
      doc.setFont('helvetica', 'normal');
      const answerLines = doc.splitTextToSize(answer || 'No response provided', 170);
      
      // Check if we need a new page
      if (yPos + answerLines.length * 6 > 280) {
        doc.addPage();
        yPos = 20;
      }
      
      doc.text(answerLines, 20, yPos);
      yPos += answerLines.length * 6 + 15;
      
      // Add sources
      if (sources && sources.length > 0) {
        // Check if we need a new page
        if (yPos > 240) {
          doc.addPage();
          yPos = 20;
        }
        
        // Add sources header
        doc.setFillColor(240, 240, 240);
        doc.rect(15, yPos - 5, doc.internal.pageSize.getWidth() - 30, 10, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text('Sources:', 20, yPos);
        yPos += 12;
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        
        sources.forEach((source, index) => {
          // Check if we need a new page
          if (yPos > 280) {
            doc.addPage();
            yPos = 20;
          }
          
          const sourceText = `${index + 1}. ${source.metadata?.source || 'Unknown Source'}`;
          const sourceLines = doc.splitTextToSize(sourceText, 170);
          doc.text(sourceLines, 20, yPos);
          yPos += sourceLines.length * 5 + 5;
        });
      }
      
      // Add footer to all pages
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(
          'Flight Incident Management System - Generated Report',
          doc.internal.pageSize.getWidth() / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: 'center' }
        );
        doc.text(
          `Page ${i} of ${pageCount}`,
          doc.internal.pageSize.getWidth() - 20,
          doc.internal.pageSize.getHeight() - 10
        );
      }
      
      doc.save(generateFileName('pdf'));
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setDownloading(null);
      setIsOpen(false);
    }
  };

  const downloadAsWord = async () => {
    setDownloading('word');
    try {
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: [
              new Paragraph({
                text: 'Flight Incident Analysis Report',
                heading: HeadingLevel.HEADING_1,
                alignment: AlignmentType.CENTER,
              }),
              new Paragraph({
                text: `Generated on: ${formatDate()}`,
                alignment: AlignmentType.RIGHT,
              }),
              new Paragraph({}),
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Query:',
                    bold: true,
                    size: 28,
                  }),
                ],
                heading: HeadingLevel.HEADING_2,
              }),
              new Paragraph({
                text: query || 'No query provided',
                style: 'wellSpaced',
              }),
              new Paragraph({}),
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Response:',
                    bold: true,
                    size: 28,
                  }),
                ],
                heading: HeadingLevel.HEADING_2,
              }),
              new Paragraph({
                text: answer || 'No response provided',
                style: 'wellSpaced',
              }),
              new Paragraph({}),
              ...(sources && sources.length > 0
                ? [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: 'Sources:',
                          bold: true,
                          size: 28,
                        }),
                      ],
                      heading: HeadingLevel.HEADING_2,
                    }),
                    ...sources.map(
                      (source, index) =>
                        new Paragraph({
                          text: `${index + 1}. ${source.metadata?.source || 'Unknown Source'}`,
                          bullet: {
                            level: 0,
                          },
                        })
                    ),
                  ]
                : []),
            ],
          },
        ],
        styles: {
          paragraphStyles: [
            {
              id: 'wellSpaced',
              name: 'Well Spaced',
              run: {
                size: 24,
              },
              paragraph: {
                spacing: {
                  line: 360,
                },
              },
            },
          ],
        },
      });

      const blob = await Packer.toBlob(doc);
      saveAs(blob, generateFileName('docx'));
    } catch (error) {
      console.error('Error generating Word document:', error);
    } finally {
      setDownloading(null);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative inline-block download-options">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-800/40 transition-colors"
      >
        <Download size={16} />
        <span className="text-sm font-medium">Download</span>
        <ChevronDown size={14} className={`transform transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-[#2C2D30] rounded-lg shadow-lg border border-gray-200 dark:border-[#3A3B3E] z-10">
          <div className="p-2 space-y-1">
            <button
              onClick={downloadAsPDF}
              disabled={downloading === 'pdf'}
              className="flex items-center gap-3 w-full px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-[#3A3B3E] transition-colors text-gray-800 dark:text-gray-200"
            >
              {downloading === 'pdf' ? (
                <>
                  <div className="w-5 h-5 flex items-center justify-center">
                    <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <span className="text-sm">Downloading PDF...</span>
                </>
              ) : (
                <>
                  <FileText size={18} className="text-red-500" />
                  <span className="text-sm">Download as PDF</span>
                </>
              )}
            </button>

            <button
              onClick={downloadAsWord}
              disabled={downloading === 'word'}
              className="flex items-center gap-3 w-full px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-[#3A3B3E] transition-colors text-gray-800 dark:text-gray-200"
            >
              {downloading === 'word' ? (
                <>
                  <div className="w-5 h-5 flex items-center justify-center">
                    <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <span className="text-sm">Downloading DOCX...</span>
                </>
              ) : (
                <>
                  <File size={18} className="text-blue-500" />
                  <span className="text-sm">Download as Word</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
} 