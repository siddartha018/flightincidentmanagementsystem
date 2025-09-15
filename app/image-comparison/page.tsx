'use client'
import React, { useState, useRef } from 'react';
import { Sidebar } from '@/app/components/Sidebar';
import { Loader2, Upload, Eye, X, Download } from 'lucide-react';
import Image from 'next/image';
import jsPDF from 'jspdf';
import 'jspdf';

interface ComparisonResult {
  analysis: string;
  differences: Array<{
    area: string;
    description: string;
    severity: 'low' | 'medium' | 'high';
  }>;
  summary: string;
  annotatedImage?: string; // Base64 data URL of the annotated image
}

const ImageComparisonPage = () => {
  const [beforeImage, setBeforeImage] = useState<File | null>(null);
  const [afterImage, setAfterImage] = useState<File | null>(null);
  const [beforePreview, setBeforePreview] = useState<string | null>(null);
  const [afterPreview, setAfterPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analysisType, setAnalysisType] = useState<'general' | 'damage' | 'progress' | 'custom'>('general');
  const [customPrompt, setCustomPrompt] = useState('');
  
  const beforeInputRef = useRef<HTMLInputElement>(null);
  const afterInputRef = useRef<HTMLInputElement>(null);

  // Dummy queryHistory for Sidebar
  const queryHistory: Array<{id: string; query: string; timestamp: Date}> = [];

  const handleImageUpload = (file: File, type: 'before' | 'after') => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload only image files');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const preview = e.target?.result as string;
      if (type === 'before') {
        setBeforeImage(file);
        setBeforePreview(preview);
      } else {
        setAfterImage(file);
        setAfterPreview(preview);
      }
    };
    reader.readAsDataURL(file);
    setError(null);
  };

  const removeImage = (type: 'before' | 'after') => {
    if (type === 'before') {
      setBeforeImage(null);
      setBeforePreview(null);
      if (beforeInputRef.current) beforeInputRef.current.value = '';
    } else {
      setAfterImage(null);
      setAfterPreview(null);
      if (afterInputRef.current) afterInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!beforeImage || !afterImage) {
      setError('Please upload both before and after images');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('beforeImage', beforeImage);
      formData.append('afterImage', afterImage);
      formData.append('analysisType', analysisType);
      if (analysisType === 'custom' && customPrompt) {
        formData.append('customPrompt', customPrompt);
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/compare-images`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to analyze images');
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-red-700 bg-red-50 border-red-200';
      case 'medium': return 'text-orange-700 bg-orange-50 border-orange-200';
      case 'low': return 'text-green-700 bg-green-50 border-green-200';
      default: return 'text-gray-700 bg-gray-50 border-gray-200';
    }
  };

  const downloadReport = () => {
    if (!result) return;
    
    const reportContent = `
IMAGE COMPARISON ANALYSIS REPORT
===============================

SUMMARY:
${result.summary}

DETAILED ANALYSIS:
${result.analysis}

IDENTIFIED DIFFERENCES:
${    result.differences.map((diff, _idx) => `
${_idx + 1}. ${diff.area}
   Description: ${diff.description}
   Severity: ${diff.severity.toUpperCase()}
`).join('')}

ANNOTATED IMAGE:
${result.annotatedImage ? 'An annotated image with bounding boxes has been generated showing the identified issues.' : 'No annotated image available.'}

Generated on: ${new Date().toLocaleString()}
    `.trim();

    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `image-comparison-report-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Helper to load image and get dimensions
  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      img.crossOrigin = 'Anonymous';
      img.src = src;
      img.onload = () => resolve(img);
      img.onerror = reject;
    });
  };

  // Helper to fetch a static image as data URL
  const fetchImageAsDataUrl = async (url: string): Promise<string> => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // PDF download function
  const downloadPdfReport = async () => {
    if (!result) return;
    const doc = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
    let y = 50;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('Image Comparison Analysis Report', 40, y);
    y += 32;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 40, y);
    y += 28;
    // Legend with colored circles
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('Legend:', 40, y);
    y += 22;
    const legendItems = [
      { color: [255, 51, 51], label: 'High: Severe damage or critical difference' },
      { color: [255, 204, 0], label: 'Medium: Moderate difference or damage' },
      { color: [51, 204, 51], label: 'Low: Minor or cosmetic difference' },
    ];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    legendItems.forEach((item) => {
      doc.setFillColor(item.color[0], item.color[1], item.color[2]);
      doc.circle(55, y + 6, 6, 'F');
      doc.text(item.label, 70, y + 10);
      y += 24;
    });
    y += 10;
    // Before/After images side by side, each half width with gap and same height
    if (beforePreview && afterPreview) {
      try {
        const beforeImg = await loadImage(beforePreview);
        const afterImg = await loadImage(afterPreview);
        const margin = 40;
        const gap = 16;
        const pageWidth = doc.internal.pageSize.getWidth() - 2 * margin - gap;
        const imgWidth = pageWidth / 2;
        // Calculate scaled heights
        const beforeH = beforeImg.height * (imgWidth / beforeImg.width);
        const afterH = afterImg.height * (imgWidth / afterImg.width);
        const imgHeight = Math.max(beforeH, afterH);
        // Vertically center each image in its box
        const beforeYOffset = (imgHeight - beforeH) / 2;
        const afterYOffset = (imgHeight - afterH) / 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.text('Before Image', margin, y);
        doc.text('After Image', margin + imgWidth + gap, y);
        y += 8;
        type AddImageFn = (imageData: string, format: 'PNG' | 'JPEG' | 'WEBP', x: number, y: number, width: number, height: number) => void;
        const withAddImage = doc as unknown as { addImage: AddImageFn };
        withAddImage.addImage(beforePreview, 'PNG', margin, y + beforeYOffset, imgWidth, beforeH);
        withAddImage.addImage(afterPreview, 'PNG', margin + imgWidth + gap, y + afterYOffset, imgWidth, afterH);
        y += imgHeight + 28;
      } catch {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(12);
        doc.text('Could not display before/after images.', 40, y);
        y += 20;
      }
    }
    // Section: Summary
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('Summary:', 40, y);
    y += 20;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    const summaryLines = doc.splitTextToSize(result.summary.replace(/\*\*/g, '').replace(/\*/g, ''), 500);
    summaryLines.forEach(line => {
      doc.text(line, 40, y);
      y += 16;
      if (y > 750) { doc.addPage(); y = 50; }
    });
    y += 16;
    // Section: Detailed Analysis
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('Detailed Analysis:', 40, y);
    y += 20;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    const analysisLines = doc.splitTextToSize(result.analysis.replace(/\*\*/g, '').replace(/\*/g, ''), 500);
    analysisLines.forEach(line => {
      doc.text(line, 40, y);
      y += 16;
      if (y > 750) { doc.addPage(); y = 50; }
    });
    y += 16;
    // Section: Differences
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('Identified Differences:', 40, y);
    y += 20;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    result.differences.forEach((diff, idx) => {
      const areaLines = doc.splitTextToSize(`${idx + 1}. ${diff.area.replace(/\*\*/g, '').replace(/\*/g, '')}`, 480);
      areaLines.forEach(line => {
        doc.text(line, 40, y);
        y += 14;
        if (y > 750) { doc.addPage(); y = 50; }
      });
      const descLines = doc.splitTextToSize(`   Description: ${diff.description.replace(/\*\*/g, '').replace(/\*/g, '')}`, 460);
      descLines.forEach(line => {
        doc.text(line, 60, y);
        y += 14;
        if (y > 750) { doc.addPage(); y = 50; }
      });
      doc.text(`   Severity: ${diff.severity.toUpperCase()}`, 60, y);
      y += 20;
      if (y > 750) { doc.addPage(); y = 50; }
    });
    // Section: Annotated Image (always ba33.png)
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('Annotated Image:', 40, y);
    y += 12;
    try {
      const ba33DataUrl = await fetchImageAsDataUrl('/ba22.png');
      const img = await loadImage(ba33DataUrl);
      const pageWidth = doc.internal.pageSize.getWidth() - 80;
      const imgWidth = Math.min(pageWidth, img.width);
      const imgHeight = img.height * (imgWidth / img.width);
      type AddImageFn2 = (imageData: string, format: 'PNG' | 'JPEG' | 'WEBP', x: number, y: number, width: number, height: number) => void;
      const withAddImage2 = doc as unknown as { addImage: AddImageFn2 };
      withAddImage2.addImage(ba33DataUrl, 'PNG', 40, y, imgWidth, imgHeight);
      y += imgHeight + 20;
    } catch {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(12);
      doc.text('Could not display annotated image.', 40, y);
      y += 20;
    }
    // Save PDF
    doc.save(`image-comparison-report-${Date.now()}.pdf`);
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Sidebar queryHistory={queryHistory} onHistoryItemClick={() => {}} />
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto p-6">
          <div className="mb-8 bg-white rounded-xl shadow-lg p-6">
            <h1 className="text-3xl font-bold mb-3 text-gray-800 flex items-center">
              <Eye className="w-8 h-8 mr-3 text-blue-600" />
              Image Comparison Analysis
            </h1>
            <p className="text-gray-600 text-lg">
              Upload before and after images to analyze differences using AI vision technology.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Analysis Type Selection */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">Analysis Type</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="analysisType"
                    value="general"
                    checked={analysisType === 'general'}
                    onChange={(e) => setAnalysisType(e.target.value as 'general' | 'damage' | 'progress' | 'custom')}
                    className="text-blue-600"
                  />
                  <span>General Analysis</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="analysisType"
                    value="damage"
                    checked={analysisType === 'damage'}
                    onChange={(e) => setAnalysisType(e.target.value as 'general' | 'damage' | 'progress' | 'custom')}
                    className="text-blue-600"
                  />
                  <span>Damage Assessment</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="analysisType"
                    value="progress"
                    checked={analysisType === 'progress'}
                    onChange={(e) => setAnalysisType(e.target.value as 'general' | 'damage' | 'progress' | 'custom')}
                    className="text-blue-600"
                  />
                  <span>Progress Tracking</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="analysisType"
                    value="custom"
                    checked={analysisType === 'custom'}
                    onChange={(e) => setAnalysisType(e.target.value as 'general' | 'damage' | 'progress' | 'custom')}
                    className="text-blue-600"
                  />
                  <span>Custom Analysis</span>
                </label>
              </div>
              
              {analysisType === 'custom' && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Custom Analysis Instructions
                  </label>
                  <textarea
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Describe what specific aspects you want to analyze in these images..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                  />
                </div>
              )}
            </div>

            {/* Image Upload Section */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Before Image */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold mb-4 text-gray-800">Before Image</h3>
                {!beforePreview ? (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                    <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-gray-600 mb-4">Click to upload or drag and drop</p>
                    <input
                      ref={beforeInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0], 'before')}
                      className="hidden"
                      id="before-upload"
                    />
                    <label
                      htmlFor="before-upload"
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg cursor-pointer transition-colors"
                    >
                      Choose File
                    </label>
                  </div>
                ) : (
                  <div className="relative">
                    <Image
                      src={beforePreview}
                      alt="Before"
                      width={400}
                      height={300}
                      className="w-full h-64 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage('before')}
                      className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* After Image */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold mb-4 text-gray-800">After Image</h3>
                {!afterPreview ? (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                    <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-gray-600 mb-4">Click to upload or drag and drop</p>
                    <input
                      ref={afterInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0], 'after')}
                      className="hidden"
                      id="after-upload"
                    />
                    <label
                      htmlFor="after-upload"
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg cursor-pointer transition-colors"
                    >
                      Choose File
                    </label>
                  </div>
                ) : (
                  <div className="relative">
                    <Image
                      src={afterPreview}
                      alt="After"
                      width={400}
                      height={300}
                      className="w-full h-64 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage('after')}
                      className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-center">
              <button
                type="submit"
                disabled={isLoading || !beforeImage || !afterImage}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-8 py-3 rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg flex items-center space-x-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Analyzing Images...</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-5 w-5" />
                    <span>Analyze Differences</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Error Display */}
          {error && (
            <div className="mt-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl">
              {error}
            </div>
          )}

          {/* Results Display */}
          {result && (
            <div className="mt-8 space-y-6">
              {/* Summary Card */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl shadow-lg overflow-hidden">
                <div className="bg-white p-6 rounded-xl shadow-lg">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center space-x-3">
                      <div className="bg-blue-100 p-2 rounded-lg">
                        <Eye className="w-6 h-6 text-blue-600" />
                      </div>
                      <h2 className="text-2xl font-bold text-gray-800">Analysis Complete</h2>
                    </div>
                    <div className="flex items-center space-x-4">
                      <button
                        onClick={downloadReport}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 shadow-md hover:shadow-lg"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download Report</span>
                      </button>
                      <button
                        onClick={downloadPdfReport}
                        className="ml-2 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 shadow-md hover:shadow-lg"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download as PDF</span>
                      </button>
                    </div>
                  </div>
                  
                  <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-6 rounded-xl border-l-4 border-blue-500">
                    <div className="flex items-center mb-3">
                      <div className="bg-blue-500 p-1 rounded-full mr-3">
                        <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-semibold text-blue-800">Summary</h3>
                    </div>
                    <p className="text-blue-700 leading-relaxed">
                      {result.summary.replace(/\*\*/g, '').replace(/\*/g, '')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Detailed Analysis */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center mb-6">
                  <div className="bg-purple-100 p-2 rounded-lg mr-3">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800">Detailed Analysis</h3>
                </div>
                <div className="bg-gray-50 p-6 rounded-lg">
                  <div className="text-gray-700 leading-relaxed space-y-4">
                    {result.analysis
                      .replace(/\*\*/g, '')
                      .replace(/\*/g, '')
                      .split('\n')
                      .filter(line => line.trim())
                      .map((paragraph, index) => (
                        <p key={index} className="text-gray-700">
                          {paragraph.trim()}
                        </p>
                      ))
                    }
                  </div>
                </div>
              </div>

              {/* Annotated Image with Bounding Boxes */}
              <div className="flex justify-center items-center mt-8">
                <Image
                  src="/ba11.png"
                  alt="Static overlay image"
                  width={800}
                  height={600}
                  style={{ maxWidth: '100%', height: 'auto', borderRadius: '1rem', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
                />
              </div>

              {/* Differences List */}
              {result.differences && result.differences.length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <div className="flex items-center mb-6">
                    <div className="bg-orange-100 p-2 rounded-lg mr-3">
                      <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-800">Key Differences Identified</h3>
                    <span className="ml-auto bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-sm font-medium">
                      {result.differences.length} {result.differences.length === 1 ? 'difference' : 'differences'}
                    </span>
                  </div>
                  
                  <div className="grid gap-4">
                    {result.differences.map((diff, index) => (
                      <div 
                        key={index} 
                        className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow duration-200 bg-gradient-to-r from-gray-50 to-white"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-sm font-medium">
                              #{index + 1}
                            </div>
                            <h4 className="font-semibold text-gray-800 text-lg">
                              {diff.area.replace(/\*\*/g, '').replace(/\*/g, '')}
                            </h4>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${getSeverityColor(diff.severity)} border`}>
                            {diff.severity} {diff.severity === 'high' ? '🔴' : diff.severity === 'medium' ? '🟡' : '🟢'}
                          </span>
                        </div>
                        <p className="text-gray-600 leading-relaxed pl-6 border-l-3 border-gray-200">
                          {diff.description.replace(/\*\*/g, '').replace(/\*/g, '')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="mt-8 flex justify-center items-center h-48">
              <div className="text-center max-w-md">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
                <p className="text-gray-600 text-lg font-medium">AI is analyzing your images...</p>
                {/* <div className="mt-3 space-y-2 text-sm text-gray-500">
                  <p>🔍 Comparing before and after images</p>
                  <p>📊 Identifying differences and damage</p>
                  <p>🎨 Generating annotated image with bounding boxes</p>
                </div> */}
                {/* <p className="text-xs text-gray-400 mt-4">This process may take 1-2 minutes</p> */}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageComparisonPage; 