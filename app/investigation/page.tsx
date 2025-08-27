'use client';

import { useState } from 'react';
import { Upload, FileText, Mic, Video, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Sidebar } from '@/app/components/Sidebar';

export default function InvestigationPage() {
  const [caseName, setCaseName] = useState('');
  const [documents, setDocuments] = useState<File[]>([]);
  const [audioFiles, setAudioFiles] = useState<File[]>([]);
  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDocumentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setDocuments([...documents, ...newFiles]);
    }
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setAudioFiles([...audioFiles, ...newFiles]);
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setVideoFiles([...videoFiles, ...newFiles]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // First, create the case in Supabase
      const { data: caseData, error: caseError } = await supabase
        .from('cases')
        .insert([
          {
            name: caseName,
            description: '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            documents: []
          }
        ])
        .select()
        .single();

      if (caseError) {
        throw new Error('Failed to create case in database');
      }

      // Then upload the files
      const formData = new FormData();
      formData.append('caseId', caseData.id);
      
      documents.forEach((file) => {
        formData.append('documents', file);
      });
      
      audioFiles.forEach((file) => {
        formData.append('audioFiles', file);
      });
      
      videoFiles.forEach((file) => {
        formData.append('videoFiles', file);
      });

      const response = await fetch('http://localhost:3001/api/investigation', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        // If file upload fails, delete the case from Supabase
        await supabase
          .from('cases')
          .delete()
          .eq('id', caseData.id);
        throw new Error('Failed to upload files');
      }

      // Update the case with document paths
      const { error: updateError } = await supabase
        .from('cases')
        .update({
          documents: [...documents.map(f => f.name), ...audioFiles.map(f => f.name), ...videoFiles.map(f => f.name)],
          updated_at: new Date().toISOString()
        })
        .eq('id', caseData.id);

      if (updateError) {
        throw new Error('Failed to update case with document information');
      }

      // Redirect to the case chat page
      router.push(`/case-chat/${caseData.id}`);
    } catch (error) {
      console.error('Error creating investigation case:', error);
      setError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex">
      <Sidebar queryHistory={[]} onHistoryItemClick={() => {}} />
      <div className="flex-1 min-h-screen bg-white dark:bg-[#1A1B1E] p-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-8 text-black dark:text-white">Create New Investigation Case</h1>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Case Name Input */}
            <div className="space-y-2">
              <label htmlFor="caseName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Case Name
              </label>
              <input
                type="text"
                id="caseName"
                value={caseName}
                onChange={(e) => setCaseName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-[#2C2D30] dark:border-gray-600 dark:text-white"
                required
              />
            </div>

            {/* Document Upload */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Documents (PDF/Word)
              </label>
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 dark:bg-[#2C2D30] dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-[#3A3B3E]">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <FileText className="w-8 h-8 mb-4 text-gray-500 dark:text-gray-400" />
                    <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                      <span className="font-semibold">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">PDF, DOC, DOCX</p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.doc,.docx"
                    multiple
                    onChange={handleDocumentUpload}
                  />
                </label>
              </div>
              {documents.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Uploaded Documents:</h3>
                  <ul className="space-y-2">
                    {documents.map((file, index) => (
                      <li key={index} className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                        <FileText className="w-4 h-4 mr-2" />
                        {file.name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Audio Upload */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Audio Files
              </label>
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 dark:bg-[#2C2D30] dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-[#3A3B3E]">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Mic className="w-8 h-8 mb-4 text-gray-500 dark:text-gray-400" />
                    <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                      <span className="font-semibold">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">MP3, WAV, M4A</p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept=".mp3,.wav,.m4a"
                    multiple
                    onChange={handleAudioUpload}
                  />
                </label>
              </div>
              {audioFiles.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Uploaded Audio Files:</h3>
                  <ul className="space-y-2">
                    {audioFiles.map((file, index) => (
                      <li key={index} className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                        <Mic className="w-4 h-4 mr-2" />
                        {file.name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Video Upload */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Video Files
              </label>
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 dark:bg-[#2C2D30] dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-[#3A3B3E]">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Video className="w-8 h-8 mb-4 text-gray-500 dark:text-gray-400" />
                    <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                      <span className="font-semibold">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">MP4, MOV, AVI</p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept=".mp4,.mov,.avi"
                    multiple
                    onChange={handleVideoUpload}
                  />
                </label>
              </div>
              {videoFiles.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Uploaded Video Files:</h3>
                  <ul className="space-y-2">
                    {videoFiles.map((file, index) => (
                      <li key={index} className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                        <Video className="w-4 h-4 mr-2" />
                        {file.name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Creating Case...' : 'Create Investigation Case'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
} 