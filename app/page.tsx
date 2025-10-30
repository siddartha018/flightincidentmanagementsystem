"use client";
import { useState, useEffect, FormEvent, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import DownloadOptions from "./components/DownloadOptions";
import { PromptCard } from "./components/PromptCard";
 
import { PROMPT_DATA } from '@/lib/prompts';

interface QueryHistory {
  id: string;
  query: string;
  timestamp: Date;
}

interface SourceItem {
  source: string;
  publicUrl?: string | null;
}

interface HistoryItem {
  id: string;
  question: string;
  answer: string;
  sources: SourceItem[];
  timestamp: Date;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  rawContent?: string;
  sources?: SourceItem[];
  status?: 'streaming' | 'done';
}

// Prefer new explicit markers for TOC and CONTENT blocks
const extractBlocks = (text: string) => {
  const input = text || '';
  const tocMatch = input.match(/\[TOC_START\]([\s\S]*?)\[TOC_END\]/i);
  const contentMatch = input.match(/\[CONTENT_START\]([\s\S]*?)\[CONTENT_END\]/i);
  const toc = tocMatch ? tocMatch[1].trim() : '';
  const content = contentMatch ? contentMatch[1].trim() : '';
  return { toc, content };
};

const stripArtifacts = (text: string) => {
  const { content } = extractBlocks(text);
  if (content) return content.trim();
  // Fallback legacy removal
  const legacyTocRegex = /\[Service Writing Document\][\s\S]*?# Response\n?/i;
  return (text || '').replace(legacyTocRegex, '').replace(/\[TOC_START\]([\s\S]*?)\[TOC_END\]/ig, '').trim();
};
const generateId = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));
type ApiHistoryItem = { id: string; question: string; answer?: string; sources?: unknown; createdAt?: string | number | Date };

const parseSources = (sources: unknown): SourceItem[] => {
  if (!Array.isArray(sources)) return [];
  return sources.map((src) => ({
    source: typeof src?.source === 'string' ? src.source : '',
    publicUrl: typeof src?.publicUrl === 'string' ? src.publicUrl : null,
  }));
};

export default function Home() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setIsBackendReady] = useState(false);
  const [queryHistory, setQueryHistory] = useState<QueryHistory[]>([]);
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || ''}/api/history?limit=200`);
      if (!res.ok) return;
      const data = await res.json();
      const mappedHistory = (data || []).map((item: ApiHistoryItem) => ({
        id: item.id,
        question: item.question,
        answer: item.answer || '',
        sources: parseSources(item.sources),
        timestamp: new Date(item.createdAt || Date.now()),
      }));
      const sorted = [...mappedHistory].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
      const historyMessages: ChatMessage[] = [];
      sorted.forEach((entry) => {
        historyMessages.push({
          id: `${entry.id}-user`,
          role: 'user',
          content: entry.question,
          rawContent: entry.question,
          status: 'done',
        });
        historyMessages.push({
          id: `${entry.id}-assistant`,
          role: 'assistant',
          content: stripArtifacts(entry.answer),
          rawContent: entry.answer,
          sources: entry.sources,
          status: 'done',
        });
      });
      setHistoryItems(mappedHistory);
      setQueryHistory(sorted.map((item: HistoryItem) => ({ id: item.id, query: item.question, timestamp: item.timestamp })));
      setMessages(prev => {
        if (prev.length === 0) {
          return historyMessages;
        }
        return prev;
      });
    } catch (err) {
      console.error('Failed to load history', err);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    const checkBackendHealth = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || ''}/health`);
        const data = await response.json();
        setIsBackendReady(Boolean(data.initialized));
        if (!data.initialized) {
          setError('Backend is initializing. Please try again in a few moments.');
        }
      } catch (error) {
        console.error('Error checking backend health:', error);
        setError('Cannot connect to backend server. Please ensure the backend is running.');
      }
    };

    checkBackendHealth();
    const interval = setInterval(checkBackendHealth, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!question.trim()) return;

    const conversation = [] as Array<{ question: string; answer: string }>;
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      if (msg.role === 'user') {
        const answerMsg = messages[i + 1];
        if (answerMsg && answerMsg.role === 'assistant' && answerMsg.status === 'done') {
          conversation.push({
            question: msg.rawContent || msg.content,
            answer: answerMsg.rawContent || answerMsg.content,
          });
        }
      }
    }

    const userId = generateId();
    const assistantId = generateId();

    setMessages(prev => [...prev,
      { id: userId, role: 'user', content: question, rawContent: question, status: 'done' },
      { id: assistantId, role: 'assistant', content: '', rawContent: '', sources: [], status: 'streaming' }
    ]);

    setIsLoading(true);
    setError(null);
    setQuestion('');

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || ''}/api/full-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, history: conversation })
      });
      if (!res.body) throw new Error('No response body');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let runningRaw = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const chunk = JSON.parse(line) as { type: 'answer' | 'done' | 'error'; content?: string; answer?: string; sources?: SourceItem[] };
            if (chunk.type === 'answer') {
              runningRaw += chunk.content || '';
              setMessages(prev => prev.map(msg => msg.id === assistantId ? {
                ...msg,
                content: stripArtifacts(runningRaw),
                rawContent: runningRaw,
              } : msg));
            } else if (chunk.type === 'done') {
              const finalRaw = chunk.answer || runningRaw;
              const finalSources = chunk.sources || [];
              setMessages(prev => prev.map(msg => msg.id === assistantId ? {
                ...msg,
                content: stripArtifacts(finalRaw),
                rawContent: finalRaw,
                sources: finalSources,
                status: 'done'
              } : msg));
              fetchHistory();
            } else if (chunk.type === 'error') {
              setError(chunk.content || 'Streaming error');
              setMessages(prev => prev.filter(msg => msg.id !== assistantId));
            }
          } catch {}
        }
      }
    } catch (error) {
      console.error('Error during query:', error);
      setError(error instanceof Error ? error.message : 'An error occurred while processing your query');
      setMessages(prev => prev.filter(msg => msg.id !== assistantId));
    } finally {
      setIsLoading(false);
    }
  };

  const handleHistoryItemClick = (query: string) => {
    setQuestion(query);
    const syntheticEvent = { preventDefault: () => {}, type: 'submit' } as unknown as FormEvent<HTMLFormElement>;
    handleSubmit(syntheticEvent);
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Sidebar queryHistory={queryHistory} onHistoryItemClick={(q) => handleHistoryItemClick(q)} />
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto p-6">
          <div className="mb-8 bg-white rounded-xl shadow-lg p-6">
            <h1 className="text-3xl font-bold mb-3 text-gray-800">Global Chat</h1>
            <p className="text-gray-600 text-lg">Ask using full knowledge base context.</p>
          </div>

          {/* Prompt cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
            {PROMPT_DATA.slice(0, 6).map((p) => (
              <div key={p.id} onClick={() => setQuestion(p.prompt)} className="cursor-pointer">
                <PromptCard title={p.title} description={p.description} prompt={p.prompt} />
              </div>
            ))}
          </div>

          {/* Chat history section */}
          {historyItems.length > 0 && (
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-3 text-gray-800">Recent Chats</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {historyItems.slice(0, 6).map((item) => (
                  <div key={item.id} className="bg-white rounded-xl shadow p-4 border border-gray-100">
                    <div className="flex justify-between items-start">
                      <p className="font-medium text-gray-900 truncate mr-2">{item.question}</p>
                      <button
                        onClick={() => setQuestion(item.question)}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Reuse
                      </button>
                    </div>
                    <p className="mt-2 text-sm text-gray-600 line-clamp-3 whitespace-pre-wrap">{stripArtifacts(item.answer)}</p>
                    <p className="mt-3 text-xs text-gray-400">{item.timestamp.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
            )}

          <div className="space-y-4 mb-6">
            {messages.map((msg, index) => {
              if (msg.role === 'assistant') {
                const previousUser = [...messages.slice(0, index)].reverse().find(item => item.role === 'user');
                const downloadSources = (msg.sources || []).slice(0, 5).map(src => ({
                  page_content: '',
                  metadata: { source: src.source },
                  publicUrl: src.publicUrl || undefined,
                }));
                return (
                  <div key={msg.id} className="flex justify-start">
                    <div className="flex items-start gap-3">
                      <div className="max-w-3xl rounded-xl p-4 shadow bg-white text-gray-800 border border-gray-100">
                        <p className="whitespace-pre-wrap text-sm md:text-base">{msg.content}</p>
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="mt-3 space-y-1">
                            <p className="font-semibold text-sm">Sources:</p>
                            {msg.sources.slice(0, 5).map((src, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-xs md:text-sm">
                                <span>{idx + 1}. {src.source}</span>
                                {src.publicUrl && (
                                  <a className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200" href={src.publicUrl} target="_blank" rel="noopener noreferrer">View</a>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      {msg.status === 'done' && (
                        <div className="flex-shrink-0 mt-1">
                          <DownloadOptions
                            answer={msg.rawContent || msg.content}
                            query={previousUser?.rawContent || previousUser?.content || ''}
                            sources={downloadSources}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-3xl rounded-xl p-4 shadow bg-blue-600 text-white">
                    <p className="whitespace-pre-wrap text-sm md:text-base">{msg.content}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-3 mb-6">
            <input
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="Ask your question..."
              className="flex-1 rounded-lg border-2 border-gray-200 focus:border-blue-500 px-4 py-2"
              disabled={isLoading}
            />
            <button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-2">
              {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Send'}
            </button>
          </form>

          {error && (
            <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-xl">{error}</div>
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
}