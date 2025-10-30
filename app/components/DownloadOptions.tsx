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
    publicUrl?: string;
  }>;
}

export default function DownloadOptions({ answer, query, sources }: DownloadOptionsProps) {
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

  const extractBlocks = (text: string) => {
    const input = text || '';
    const tocMatch = input.match(/\[TOC_START\]([\s\S]*?)\[TOC_END\]/i);
    const contentMatch = input.match(/\[CONTENT_START\]([\s\S]*?)\[CONTENT_END\]/i);
    const toc = tocMatch ? tocMatch[1].trim() : '';
    const content = contentMatch ? contentMatch[1].trim() : input
      .replace(/\[TOC_START\]([\s\S]*?)\[TOC_END\]/ig, '')
      .replace(/^\[Service Writing Document\]\s*/i, '')
      .trim();
    return { toc, content };
  };

  const fallbackExtractHeadings = (text: string) => {
    const lines = text.split('\n');
    const headings: string[] = [];
    lines.forEach(line => {
      const h1 = line.match(/^# (.+)/);
      const h2 = line.match(/^## (.+)/);
      const h3 = line.match(/^### (.+)/);
      const h4 = line.match(/^#### (.+)/);
      if (h1) headings.push(`1. ${h1[1]}`);
      else if (h2) headings.push(`   - ${h2[1]}`);
      else if (h3) headings.push(`      - ${h3[1]}`);
      else if (h4) headings.push(`         - ${h4[1]}`);
    });
    return headings.length > 0 ? headings.join('\n') : '';
  };

  const parseMarkdownToDocx = (markdown: string) => {
    // Use only content portion for DOCX body
    const { content } = extractBlocks(markdown);
    const cleanMarkdown = (content || markdown)
      .replace(/\[TOC_START\]|\[TOC_END\]|\[CONTENT_START\]|\[CONTENT_END\]/g, '')
      .replace(/^\[Service Writing Document\]\s*/i, '');
    const lines = cleanMarkdown.split('\n');
    const docxElements: Paragraph[] = [];
    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;
      // H1
      if (trimmed.startsWith('# ')) {
        docxElements.push(new Paragraph({
          children: [
            new TextRun({ text: trimmed.slice(2).trim(), bold: true, font: 'Arial', size: 48, allCaps: true })
          ],
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
        }));
        return;
      }
      // H2
      if (trimmed.startsWith('## ')) {
        docxElements.push(new Paragraph({
          children: [
            new TextRun({ text: trimmed.slice(3).trim(), bold: true, font: 'Arial', size: 36 })
          ],
          heading: HeadingLevel.HEADING_2,
          spacing: { after: 100 },
        }));
        return;
      }
      // H3
      if (trimmed.startsWith('### ')) {
        docxElements.push(new Paragraph({
          children: [
            new TextRun({ text: trimmed.slice(4).trim(), bold: true, font: 'Arial', size: 28 })
          ],
          heading: HeadingLevel.HEADING_3,
          spacing: { after: 100 },
        }));
        return;
      }
      // H4
      if (trimmed.startsWith('#### ')) {
        docxElements.push(new Paragraph({
          children: [
            new TextRun({ text: trimmed.slice(5).trim(), bold: true, font: 'Arial', size: 26 })
          ],
          heading: HeadingLevel.HEADING_4,
          spacing: { after: 100 },
        }));
        return;
      }
      // Bold subheading in list: - **Heading:** Content or - Heading: Content
      const boldListMatch = trimmed.match(/^\-\s*(?:\*\*([A-Za-z0-9 .,'()\/-]+)\*\*|([A-Za-z0-9 .,'()\/-]+)):\s*(.*)/);
      if (boldListMatch) {
        const heading = boldListMatch[1] || boldListMatch[2];
        const rest = boldListMatch[3];
        docxElements.push(new Paragraph({
          children: [
            new TextRun({ text: `${heading}:`, bold: true, font: 'Arial', size: 24 }),
            new TextRun({ text: ` ${rest}`, font: 'Arial', size: 24 })
          ],
          spacing: { after: 100 },
        }));
        return;
      }
      // Bullet list
      if (trimmed.startsWith('- ')) {
        docxElements.push(new Paragraph({
          children: [
            new TextRun({ text: trimmed.slice(2), font: 'Arial', size: 24 })
          ],
          bullet: { level: 0 },
          spacing: { after: 100 },
        }));
        return;
      }
      // Regular paragraph
      docxElements.push(new Paragraph({
        children: [
          new TextRun({ text: trimmed, font: 'Arial', size: 24 })
        ],
        spacing: { after: 100 },
      }));
    });
    return docxElements;
  };

  const downloadAsPDF = async () => {
    try {
      setDownloading('pdf');
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      const maxWidth = pageWidth - 2 * margin;

      // Add header
      doc.setFont('Arial', 'bold');
      doc.setFontSize(16);
      doc.text('Flight Incident Report', margin, 20);
      doc.setFont('Arial', 'normal');
      doc.setFontSize(12);
      doc.text(`Generated on: ${formatDate()}`, margin, 30);

      // Add query
      doc.setFont('Arial', 'bold');
      doc.text('Query:', margin, 45);
      doc.setFont('Arial', 'normal');
      const queryLines = doc.splitTextToSize(query, maxWidth);
      doc.text(queryLines, margin, 55);

      // Prefer explicit TOC block if present, else derive from headings
      const { toc, content } = extractBlocks(answer);
      const derivedToc = toc || fallbackExtractHeadings(content);
      let yPos = 70;
      if (derivedToc) {
        doc.setFont('Arial', 'bold');
        doc.text('Table of Contents:', margin, yPos);
        yPos += 10;
        doc.setFont('Arial', 'normal');
        derivedToc.split('\n').forEach(line => {
          if (yPos > 250) {
            doc.addPage();
            yPos = 20;
          }
          const trimmedLine = line.trim();
          if (trimmedLine) {
            doc.text(trimmedLine, margin, yPos);
            yPos += 7;
          }
        });
        yPos += 20;
      }

      // Add content
      doc.setFont('Arial', 'bold');
      doc.text('Response:', margin, yPos);
      yPos += 10;
      doc.setFont('Arial', 'normal');
      (content || answer).split('\n').forEach(line => {
        const trimmedLine = line.trim();
        if (!trimmedLine) return;
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }
        if (trimmedLine.startsWith('•')) {
          const bulletContent = trimmedLine.substring(1).trim();
          const bulletLines = doc.splitTextToSize(bulletContent, maxWidth - 10);
          doc.text('•', margin, yPos);
          doc.text(bulletLines, margin + 10, yPos);
          yPos += bulletLines.length * 7;
        } else {
          const contentLines = doc.splitTextToSize(trimmedLine, maxWidth);
          doc.text(contentLines, margin, yPos);
          yPos += contentLines.length * 7;
        }
        yPos += 5;
      });

      // Add sources (case-chat style)
      const validSources = sources && sources.filter((s): s is typeof s & { metadata: { source: string } } => !!s.metadata && !!s.metadata.source);
      if (validSources && validSources.length > 0) {
        if (yPos > 240) {
          doc.addPage();
          yPos = 20;
        }
        doc.setFont('Arial', 'bold');
        doc.text('Sources:', margin, yPos);
        yPos += 10;
        doc.setFont('Arial', 'normal');
        validSources.forEach((source, index) => {
          if (yPos > 280) {
            doc.addPage();
            yPos = 20;
          }
          const sourceText = `${index + 1}. ${source.metadata.source}`;
          doc.text(sourceText, margin, yPos);
          yPos += 7;
          if (source.page_content) {
            const previewLines = doc.splitTextToSize(source.page_content, maxWidth - 10);
            doc.text(previewLines, margin + 10, yPos);
            yPos += previewLines.length * 7;
          }
          yPos += 3;
        });
      }

      // Add page numbers
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont('Arial', 'normal');
        doc.setFontSize(10);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin - 20, doc.internal.pageSize.getHeight() - 10);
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
    try {
      setDownloading('word');
      const { toc, content } = extractBlocks(answer);
      const derivedToc = toc || fallbackExtractHeadings(content);
      // Create document with all content in one section
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: 'Flight Incident Report',
                  bold: true,
                  font: 'Arial',
                  size: 24,
                }),
              ],
              spacing: { after: 200 },
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: `Generated on: ${formatDate()}`,
                  font: 'Arial',
                  size: 24,
                }),
              ],
              spacing: { after: 200 },
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: 'Query:',
                  bold: true,
                  font: 'Arial',
                  size: 24,
                }),
              ],
              spacing: { after: 100 },
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: query,
                  font: 'Arial',
                  size: 24,
                }),
              ],
              spacing: { after: 200 },
            }),
            // TOC
            ...(derivedToc ? [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Table of Contents:',
                    bold: true,
                    font: 'Arial',
                    size: 24,
                  }),
                ],
                spacing: { after: 100 },
              }),
              ...derivedToc.split('\n').map(line => {
                const trimmedLine = line.trim();
                if (!trimmedLine) return null;
                return new Paragraph({
                  children: [
                    new TextRun({
                      text: trimmedLine,
                      font: 'Arial',
                      size: 24,
                    }),
                  ],
                  spacing: { after: 100 },
                });
              }).filter(Boolean),
              new Paragraph({ spacing: { after: 200 } }),
            ] : []),
            // Response (parsed markdown)
            ...parseMarkdownToDocx(content || answer),
            // Sources (case-chat style)
            ...(sources && sources.filter((s): s is typeof s & { metadata: { source: string } } => !!s.metadata && !!s.metadata.source).length > 0 ? [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Sources:',
                    bold: true,
                    font: 'Arial',
                    size: 24,
                  }),
                ],
                spacing: { after: 100 },
              }),
              ...sources.filter((source): source is typeof source & { metadata: { source: string } } => !!source.metadata && !!source.metadata.source).map((source, index) =>
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `${index + 1}. ${source.metadata.source}`,
                      font: 'Arial',
                      size: 24,
                    }),
                    ...(source.page_content ? [
                      new TextRun({
                        text: `\nPreview: ${source.page_content.substring(0, 120)}...`,
                        font: 'Arial',
                        size: 20,
                      })
                    ] : [])
                  ],
                  spacing: { after: 100 },
                })
              ),
            ] : []),
          ],
        }],
      });
      const buffer = await Packer.toBlob(doc);
      saveAs(buffer, generateFileName('docx'));
    } catch (error) {
      console.error('Error generating Word document:', error);
    } finally {
      setDownloading(null);
      setIsOpen(false);
    }
  };

  return (
    <div className="download-options relative">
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
        <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-[#2C2D30] rounded-lg shadow-lg border border-gray-200 dark:border-[#3A3B3E] z-50">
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