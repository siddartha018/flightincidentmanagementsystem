'use client'
import React, { useEffect, useState, useCallback } from 'react';
import { Sidebar } from '@/app/components/Sidebar';
import DownloadOptions from '@/app/components/DownloadOptions';
import { Loader2 } from 'lucide-react';
import { useParams } from 'next/navigation';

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

type SidebarHistory = { id: string; query: string; timestamp: Date };
type SourceItem = { source: string; publicUrl?: string | null };
type HistoryItem = { id: string; question: string; answer: string; sources: SourceItem[]; timestamp: Date };
type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string; rawContent?: string; sources?: SourceItem[]; status?: 'streaming' | 'done' };

const CaseChatPage = () => {
  const params = useParams();
  const caseId = params?.id as string | undefined;
  const [caseName, setCaseName] = useState<string>('');
  const [loadingCase, setLoadingCase] = useState<boolean>(true);

  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarHistory, setSidebarHistory] = useState<SidebarHistory[]>([]);
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const storageKey = caseId ? `case_chat_${caseId}` : null;
  const [hasHydrated, setHasHydrated] = useState(false);

  const fetchCase = useCallback(async () => {
    if (!caseId) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || ''}/api/cases/${caseId}`);
      if (!res.ok) throw new Error('Failed to fetch case');
      const data = await res.json();
      setCaseName(data?.name || caseId);
    } catch {
      setCaseName(caseId);
    } finally {
      setLoadingCase(false);
    }
  }, [caseId]);

  const fetchHistory = useCallback(async () => {
    if (!caseId) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || ''}/api/history/${caseId}?limit=200`);
      if (!res.ok) return;
      const data = await res.json();
      const mapped = (data || []).map((item: ApiHistoryItem) => ({
        id: item.id,
        question: item.question,
        answer: item.answer || '',
        sources: parseSources(item.sources),
        timestamp: new Date(item.createdAt || Date.now()),
      }));
      const sorted = [...mapped].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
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
      setHistoryItems(mapped);
      setSidebarHistory(sorted.map((item: HistoryItem) => ({ id: item.id, query: item.question, timestamp: item.timestamp })));
      setMessages(prev => {
        if (prev.length === 0) {
          return historyMessages;
        }
        return prev;
      });
    } catch (error) {
      console.error('Failed to load history', error);
    }
  }, [caseId]);

  useEffect(() => {
    fetchCase();
  }, [fetchCase]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Seed messages from session storage to avoid remount flicker
  useEffect(() => {
    try {
      if (!storageKey) return;
      const cached = sessionStorage.getItem(storageKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {}
    setHasHydrated(true);
  }, [storageKey]);

  // Persist messages to session storage on change
  useEffect(() => {
    try {
      if (!storageKey || !hasHydrated) return;
      if (messages.length === 0) return;
      sessionStorage.setItem(storageKey, JSON.stringify(messages));
    } catch {}
  }, [messages, storageKey, hasHydrated]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || !caseId) return;

    const conversation: Array<{ question: string; answer: string }> = [];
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
      { id: userId, role: 'user', content: query, rawContent: query, status: 'done' },
      { id: assistantId, role: 'assistant', content: '', rawContent: '', sources: [], status: 'streaming' }
    ]);

    setIsLoading(true);
    setError(null);
    const askedQuestion = query;
    setQuery('');

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || ''}/api/case-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: askedQuestion, caseId, history: conversation })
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Streaming error');
      setMessages(prev => prev.filter(msg => msg.id !== assistantId));
    } finally {
      setIsLoading(false);
    }
  };

  const caseMessages = messages;

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Sidebar queryHistory={sidebarHistory} onHistoryItemClick={(q) => setQuery(q)} />
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto p-6">
          <div className="mb-4">
            {loadingCase ? (
              <div className="text-gray-600 text-sm">Loading case...</div>
            ) : (
              <h1 className="text-2xl font-bold">Case: {caseName}</h1>
            )}
          </div>

          {historyItems.length > 0 && (
            <div className="mb-4">
              <h2 className="text-lg font-semibold mb-2 text-gray-800">Recent Case Chats</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {historyItems.slice(0, 6).map(item => (
                  <div key={item.id} className="bg-white rounded-xl shadow p-4 border border-gray-100">
                    <div className="flex justify-between items-start">
                      <p className="font-medium text-gray-900 truncate mr-2">{item.question}</p>
                      <button
                        onClick={() => setQuery(item.question)}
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
            {caseMessages.map((msg, index) => {
              if (msg.role === 'assistant') {
                const previousUser = [...caseMessages.slice(0, index)].reverse().find(item => item.role === 'user');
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

          <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about this case..."
              className="flex-1 border rounded px-3 py-2"
              disabled={isLoading || loadingCase}
            />
            <button
              type="submit"
              disabled={isLoading || loadingCase || !caseId}
              className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send'}
            </button>
          </form>

          {error && (
            <div className="text-red-500 mb-4">{error}</div>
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

export default CaseChatPage;