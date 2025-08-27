'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createCase } from '@/lib/caseStorage';
import { Loader2, Upload, FileText, Music, Video } from 'lucide-react';
import { Sidebar } from '@/app/components/Sidebar';

export default function PineconeCasePage() {
  const [caseName, setCaseName] = useState('');
  const [caseDescription, setCaseDescription] = useState('');
  const [documents, setDocuments] = useState<File[]>([]);
  const [audioFiles, setAudioFiles] = useState<File[]>([]);
  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFiles: React.Dispatch<React.SetStateAction<File[]>>
  ) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseName.trim()) return;

    try {
      setIsLoading(true);
      setError(null);

      // Create the case first
      const newCase = await createCase(caseName, caseDescription);
      
      // Prepare form data for file uploads
      const formData = new FormData();
      formData.append('caseId', newCase.id);
      
      // Add documents
      documents.forEach((file, index) => {
        formData.append('documents', file);
      });
      
      // Add audio files
      audioFiles.forEach((file, index) => {
        formData.append('audioFiles', file);
      });
      
      // Add video files
      videoFiles.forEach((file, index) => {
        formData.append('videoFiles', file);
      });

      // Upload files to backend
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/pinecone-upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload files');
      }

      const data = await response.json();
      
      // Redirect to the case chat page
      router.push(`/pinecone-chat/${newCase.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create case');
      console.error('Error in handleSubmit:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex">
      <Sidebar queryHistory={[]} onHistoryItemClick={() => {}} />
      <div className="flex-1">
        <div className="container mx-auto p-6">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Create New Pinecone Case</CardTitle>
              <CardDescription>
                Upload documents, audio, and video files for vector storage in Pinecone
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Case Name</label>
                  <Input
                    placeholder="Enter case name"
                    value={caseName}
                    onChange={(e) => setCaseName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <textarea
                    className="w-full min-h-[100px] p-2 border rounded-md"
                    placeholder="Enter case description"
                    value={caseDescription}
                    onChange={(e) => setCaseDescription(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Documents (PDF, DOC, TXT)
                  </label>
                  <Input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.txt"
                    onChange={(e) => handleFileChange(e, setDocuments)}
                    className="cursor-pointer"
                  />
                  {documents.length > 0 && (
                    <p className="text-sm text-gray-500">
                      {documents.length} document(s) selected
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Music className="h-4 w-4" />
                    Audio Files (MP3, WAV, M4A)
                  </label>
                  <Input
                    type="file"
                    multiple
                    accept=".mp3,.wav,.m4a"
                    onChange={(e) => handleFileChange(e, setAudioFiles)}
                    className="cursor-pointer"
                  />
                  {audioFiles.length > 0 && (
                    <p className="text-sm text-gray-500">
                      {audioFiles.length} audio file(s) selected
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Video className="h-4 w-4" />
                    Video Files (MP4, MOV, AVI)
                  </label>
                  <Input
                    type="file"
                    multiple
                    accept=".mp4,.mov,.avi"
                    onChange={(e) => handleFileChange(e, setVideoFiles)}
                    className="cursor-pointer"
                  />
                  {videoFiles.length > 0 && (
                    <p className="text-sm text-gray-500">
                      {videoFiles.length} video file(s) selected
                    </p>
                  )}
                </div>

                {error && (
                  <div className="p-4 bg-red-100 text-red-700 rounded-md">
                    {error}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  Create Case and Upload Files
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 