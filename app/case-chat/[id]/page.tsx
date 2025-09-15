'use client'
import React, { useState } from 'react';
import { Sidebar } from '@/app/components/Sidebar';
import DownloadOptions from '@/app/components/DownloadOptions';
import { Loader2, Lightbulb } from 'lucide-react';

const CreateDocumentPage = () => {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState<string | null>(null);
  const [sources, setSources] = useState<Array<{source: string; publicUrl?: string | null}>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState('');
  const [showReasoning, setShowReasoning] = useState(false);

  // Dummy queryHistory for Sidebar
  const queryHistory: Array<{id: string; query: string; timestamp: Date}> = [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsLoading(true);
    setError(null);
    setResponse(null);
    setSources([]);
    setShowReasoning(true);
    setLastQuery(query);
    // Streaming logic for /api/stream-chat-think
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/stream-chat-think`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: query }),
      });
      if (!res.body) throw new Error('No response body');
      const reader = res.body.getReader();
      let answer = '';
      let sources: Array<{source: string; publicUrl?: string | null}> = [];
      let done = false;
      const decoder = new TextDecoder();
      let buffer = '';
      while (!done) {
        const { value, done: streamDone } = await reader.read();
        if (streamDone) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop()!;
        for (const line of lines) {
          if (!line.trim()) continue;
          interface StreamChunk {
            type: 'answer' | 'think' | 'done' | 'error';
            content?: string;
            answer?: string;
            sources?: Array<{ source: string; publicUrl?: string | null }>;
          }
          let chunk: StreamChunk;
          try { chunk = JSON.parse(line) as StreamChunk; } catch { continue; }
          if (chunk.type === 'answer') {
            answer += chunk.content;
            setResponse(answer);
          } else if (chunk.type === 'think') {
            // ignore think tokens in UI, kept for potential future use
          } else if (chunk.type === 'done') {
            answer = chunk.answer || answer;
            sources = chunk.sources || [];
            setResponse(answer);
            setSources(sources);
            done = true;
          } else if (chunk.type === 'error') {
            setError(chunk.content || 'Streaming error');
            done = true;
          }
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Streaming error');
    } finally {
      setIsLoading(false);
      setQuery('');
    }
  };

  // Utility to extract all <think>...</think> contents from a string
  function extractThinkBlocks(text: string): string[] {
    const matches = [];
    const regex = /<think>([\s\S]*?)<\/think>/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.push(match[1].trim());
    }
    return matches;
  }

  const thinkBlocks = response ? extractThinkBlocks(response) : [];

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Sidebar queryHistory={queryHistory} onHistoryItemClick={() => {}} />
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto p-6">
          <div className="mb-8 bg-white rounded-xl shadow-lg p-6">
            <h1 className="text-3xl font-bold mb-3 text-gray-800 font-['Arial']">Air India 171 Flight Incident</h1>
            {/* <p className="text-gray-600 text-lg font-['Arial']">Generate a structured document using the full context of your knowledge base.</p> */}
          </div>

          {/* Always show Reasoning started heading after submit */}
          {showReasoning && (
            <div className="mb-2 text-lg text-orange-600 font-bold flex items-center">
              <Lightbulb className="w-5 h-5 mr-2 text-orange-500" />
              Reasoning started...
            </div>
          )}
          {/* Show reasoning blocks if present */}
          {showReasoning && thinkBlocks.length > 0 && (
            <div className="mb-4 p-4 bg-gray-100 border-l-4 border-gray-400 text-gray-900 rounded shadow-sm min-h-[32px]">
              <ol className="list-decimal ml-6 space-y-2">
                {thinkBlocks.map((block, idx) => (
                  <li key={idx} className="bg-gray-200 rounded p-2 text-xs whitespace-pre-wrap break-words">
                    {block}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {response && (
            <div className="mb-6 bg-white rounded-xl shadow-lg p-6 relative">
              <div className="prose dark:prose-invert max-w-none">
                {(() => {
                  const lines = (response || '')
                    .replace(/<center>|<\/center>/gi, '')
                    .replace(/```[a-zA-Z]*|```/g, '')
                    .replace(/\*+/g, '')
                    .replace(/<think>[\s\S]*?<\/think>/g, '')
                    .split('\n');
                  const blocks = [];
                  for (let idx = 0; idx < lines.length; idx++) {
                    let trimmed = lines[idx].trim();
                    trimmed = trimmed.replace(/\*+/g, '');
                    if (/^Sources:?$/i.test(trimmed)) {
                      break; // Stop rendering markdown at the sources section
                    }
                    // H1
                    if (trimmed.startsWith('# ')) {
                      blocks.push(
                        <p key={idx} className="font-bold text-2xl text-center mb-2">
                          {trimmed.slice(2).trim()}
                        </p>
                      );
                      continue;
                    }
                    // H2
                    if (trimmed.startsWith('## ')) {
                      blocks.push(
                        <p key={idx} className="font-bold text-xl mb-2">
                          {trimmed.slice(3).trim()}
                        </p>
                      );
                      continue;
                    }
                    // H3
                    if (trimmed.startsWith('### ')) {
                      blocks.push(
                        <p key={idx} className="font-bold text-lg mb-2 ml-4">
                          {trimmed.slice(4).trim()}
                        </p>
                      );
                      continue;
                    }
                    // H4 (sub-subheading)
                    if (trimmed.startsWith('#### ')) {
                      blocks.push(
                        <p key={idx} className="font-bold text-base mb-2 ml-8">
                          {trimmed.slice(5).trim()}
                        </p>
                      );
                      continue;
                    }
                    // Bold subheading in list: - Heading: Content
                    const boldListMatch = trimmed.match(/^\-\s*([A-Za-z0-9 .,'()\/-]+):\s*(.*)/);
                    if (boldListMatch) {
                      const [, heading, rest] = boldListMatch;
                      blocks.push(
                        <p key={idx} className="ml-4 mb-1">
                          <strong>{heading}:</strong> {rest}
                        </p>
                      );
                      continue;
                    }
                    // Bullet list
                    if (trimmed.startsWith('- ')) {
                      blocks.push(
                        <p key={idx} className="ml-4 mb-1">
                          {trimmed.slice(2)}
                        </p>
                      );
                      continue;
                    }
                    // Regular paragraph
                    blocks.push(
                      <p key={idx} className="mb-2">
                        {trimmed}
                      </p>
                    );
                  }
                  return blocks;
                })()}
              </div>
              {/* Custom sources block always rendered after markdown */}
              {sources && sources.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-bold text-lg mb-2">Sources:</h3>
                  {sources.slice(0, 5).map((src, idx) => (
                    <div key={idx} className="ml-6 mb-1 flex items-center gap-2">
                      <span>{idx + 1}. {src.source}</span>
                      {src.publicUrl && (
                        <a
                          className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                          href={src.publicUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {/* Download button at the bottom of the response card */}
              <div className="mt-8 flex justify-end">
                <DownloadOptions 
                  answer={response
                    .replace(/<center>|<\/center>/gi, '')
                    .replace(/```[a-zA-Z]*|```/g, '')
                    .replace(/\*+/g, '')
                    .replace(/<think>|<\/think>/g, '') // Remove only the tags, keep the content
                  } 
                  query={lastQuery} 
                  sources={sources.slice(0, 5).map(src => ({
                    page_content: '',
                    metadata: { source: src.source },
                    publicUrl: src.publicUrl || undefined
                  }))} 
                />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex gap-3 mb-6">
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Enter your document request (e.g., 'create document about ...')"
              className="flex-1 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 font-['Arial'] px-4 py-2"
              disabled={isLoading}
            />
            <button
              type="submit" 
              disabled={isLoading}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-2 transition-colors duration-200 shadow-md hover:shadow-lg"
            >
              {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Generate'}
            </button>
          </form>

          {error && (
            <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-xl shadow-md font-['Arial']">
              {error}
            </div>
          )}

          {isLoading && (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateDocumentPage;