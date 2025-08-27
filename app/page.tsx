"use client";
import { useState, useEffect, FormEvent } from "react";
import { Search, Send, Loader2, Sparkles, FileText, ChevronRight } from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import DownloadOptions from "./components/DownloadOptions";
import { PromptCard } from "./components/PromptCard";
import { queryDocuments } from "../lib/api";
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { motion, AnimatePresence } from "framer-motion";

interface QueryHistory {
  id: string;
  query: string;
  timestamp: Date;
}

interface Source {
  content: string;
  source: string;
  publicUrl: string | null;
}

export default function Home() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [answerWords, setAnswerWords] = useState<string[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isBackendReady, setIsBackendReady] = useState(false);
  const [queryHistory, setQueryHistory] = useState<QueryHistory[]>([]);
  const [currentQuery, setCurrentQuery] = useState("");
  const [isAnimating, setIsAnimating] = useState(false);
  const [visibleWordCount, setVisibleWordCount] = useState(0);

  // Animation effect for processing answer into paragraphs
  useEffect(() => {
    if (!answer) {
      setAnswerWords([]);
      setVisibleWordCount(0);
      return;
    }
    
    // Split the answer into paragraphs
    const paragraphs = answer.split('\n').filter(p => p.trim());
    setAnswerWords(paragraphs);
    setIsAnimating(true);
    setVisibleWordCount(0);
    
    // Paragraph-by-paragraph animation
    let currentIndex = 0;
    const totalParagraphs = paragraphs.length;
    
    // Show each paragraph with a slight delay
    const paragraphInterval = setInterval(() => {
      if (currentIndex >= totalParagraphs) {
        clearInterval(paragraphInterval);
        setIsAnimating(false);
        return;
      }
      
      setVisibleWordCount(prev => prev + 1);
      currentIndex++;
      
    }, 100); // 100ms delay between paragraphs
    
    return () => clearInterval(paragraphInterval);
  }, [answer]);

  // Check backend health on component mount
  useEffect(() => {
    const checkBackendHealth = async () => {
      try {
        const response = await fetch('http://localhost:3001/health');
        const data = await response.json();
        setIsBackendReady(data.initialized);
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

    setIsLoading(true);
    setError(null);
    setAnswer('');
    setAnswerWords([]);
    setSources([]);
    setCurrentQuery(question);
    setQuestion('');
    // Add to history
    setQueryHistory(prev => [{
      id: Date.now().toString(),
      query: question,
      timestamp: new Date()
    }, ...prev]);

    try {
      // Use the same logic as create-document: call queryDocumentsFullContext
      const response = await (await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || ''}/api/full-context-document`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      })).json();
        setAnswer(response.answer || '');
        setSources(response.sources || []);
    } catch (error) {
      console.error('Error during query:', error);
      setError(error instanceof Error ? error.message : 'An error occurred while processing your query');
    } finally {
      setIsLoading(false);
    }
  };

  const handleHistoryItemClick = (query: string) => {
    setQuestion(query);
    // Create a proper synthetic event
    const form = document.createElement('form');
    const syntheticEvent = {
      preventDefault: () => {},
      type: 'submit',
      target: form,
      currentTarget: form,
      nativeEvent: new Event('submit'),
      bubbles: true,
      cancelable: true,
      defaultPrevented: false,
      isPropagationStopped: () => false,
      isDefaultPrevented: () => false,
      persist: () => {},
      timeStamp: Date.now(),
    } as unknown as React.FormEvent<HTMLFormElement>;
    handleSubmit(syntheticEvent);
  };

  // Modified sources to fit DownloadOptions props format
  const formattedSources = sources.map(source => ({
    page_content: source.content,
    metadata: {
      source: source.source
    }
  }));

  // Animation variants for word-by-word animation
  // const containerVariants = {
  //   hidden: { opacity: 0 },
  //   visible: { 
  //     opacity: 1,
  //     transition: { staggerChildren: 0.01 }
  //   }
  // };

  // const wordVariants = {
  //   hidden: { 
  //     opacity: 0,
  //     y: 10,
  //     filter: "blur(4px)",
  //   },
  //   visible: { 
  //     opacity: 1,
  //     y: 0,
  //     filter: "blur(0px)",
  //     transition: {
  //       type: "spring",
  //       damping: 10,
  //       stiffness: 100,
  //     }
  //   }
  // };

  return (
    <div className="flex h-screen bg-white dark:bg-[#1A1B1E]">
      <Sidebar queryHistory={queryHistory} onHistoryItemClick={handleHistoryItemClick} />
      
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className={`flex-1 overflow-auto ${answer ? 'flex flex-col items-center justify-center p-0' : 'px-4 py-6'}`}
             style={answer ? { minHeight: 0, height: '100%' } : {}}>
          <div className={`max-w-4xl mx-auto w-full ${answer ? 'flex-1 flex flex-col justify-center' : ''}`}
               style={answer ? { height: '100%' } : {}}>
            <div className={`mb-6 flex items-center gap-3 animate-fade-in ${answer ? 'hidden' : ''}`}> 
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center shadow-lg">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Flight Incident Management System</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">Ask anything about Flights</p>
              </div>
            </div>

            {error && (
              <Card className="p-4 mt-4 bg-red-100 dark:bg-red-900">
                <p className="text-red-700 dark:text-red-100">{error}</p>
              </Card>
            )}

            <AnimatePresence mode="wait">
              {answer && (
                <div className="mb-6 bg-white rounded-xl shadow-lg p-6 relative w-full max-w-4xl mx-auto">
                  <div className="prose dark:prose-invert max-w-none">
                    {(() => {
                      const lines = answer.replace(/```[a-zA-Z]*|```/g, '').split('\n');
                      const blocks = [];
                      let foundSources = false;
                      for (let idx = 0; idx < lines.length; idx++) {
                        let trimmed = lines[idx].trim();
                        trimmed = trimmed.replace(/\*+/g, '');
                        if (/^Sources:?$/i.test(trimmed)) {
                          foundSources = true;
                          break; // Stop rendering markdown at the sources section
                        }
                        // H1-H4 markdown
                        if (trimmed.startsWith('# ')) {
                          blocks.push(
                            <p key={idx} className="font-bold text-2xl text-center mb-2">{trimmed.slice(2).trim()}</p>
                          );
                          continue;
                        }
                        if (trimmed.startsWith('## ')) {
                          blocks.push(
                            <p key={idx} className="font-bold text-xl mb-2">{trimmed.slice(3).trim()}</p>
                          );
                          continue;
                        }
                        if (trimmed.startsWith('### ')) {
                          blocks.push(
                            <p key={idx} className="font-bold text-lg mb-2 ml-4">{trimmed.slice(4).trim()}</p>
                          );
                          continue;
                        }
                        if (trimmed.startsWith('#### ')) {
                          blocks.push(
                            <p key={idx} className="font-bold text-base mb-2 ml-8">{trimmed.slice(5).trim()}</p>
                          );
                          continue;
                        }
                        // Bold subheading in list: - Heading: Content
                        const boldListMatch = trimmed.match(/^\-\s*([A-Za-z0-9 .,'()\/-]+):\s*(.*)/);
                        if (boldListMatch) {
                          const [, heading, rest] = boldListMatch;
                          blocks.push(
                            <p key={idx} className="ml-4 mb-1"><strong>{heading}:</strong> {rest}</p>
                          );
                          continue;
                        }
                        // Bullet list
                        if (trimmed.startsWith('- ')) {
                          blocks.push(
                            <p key={idx} className="ml-4 mb-1">{trimmed.slice(2)}</p>
                          );
                          continue;
                        }
                        // Extra: Bold lines that are all uppercase and longer than 3 chars (likely headings)
                        if (trimmed.length > 3 && trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed)) {
                          blocks.push(
                            <p key={idx} className="font-bold text-lg mb-2">{trimmed}</p>
                          );
                          continue;
                        }
                        // Extra: Bold lines that end with a colon (likely headings)
                        if (trimmed.length > 3 && trimmed.endsWith(':')) {
                          blocks.push(
                            <p key={idx} className="font-bold mb-2">{trimmed}</p>
                          );
                          continue;
                        }
                        // Regular paragraph
                        blocks.push(
                          <p key={idx} className="mb-2">{trimmed}</p>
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
                              href={src.publicUrl || undefined}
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
                      answer={answer.replace(/```[a-zA-Z]*|```/g, '').replace(/\*+/g, '')} 
                      query={currentQuery} 
                      sources={sources.slice(0, 5).map(src => ({
                        page_content: src.content,
                        metadata: { source: src.source },
                        publicUrl: src.publicUrl || undefined
                      }))} 
                    />
                  </div>
                  <div className="flex justify-center mt-8">
                    <button
                      className="px-6 py-3 rounded-full bg-blue-500 text-white font-semibold shadow hover:bg-blue-600 transition-colors"
                      onClick={() => {
                        setAnswer('');
                        setAnswerWords([]);
                        setVisibleWordCount(0);
                        setSources([]);
                        setCurrentQuery('');
                        setError(null);
                      }}
                    >
                      Ask another question
                    </button>
                  </div>
                </div>
              )}
            </AnimatePresence>

            {/* Only show chat input and prompt cards if no answer */}
            {!answer && (
              <div className="mt-0">
                <div className="px-4 py-14 bg-white dark:bg-[#1A1B1E]">
                  <div className="max-w-4xl mx-auto relative">
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="relative flex items-center">
                        <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                          <Search className="w-5 h-5" />
                        </div>
                        <Input
                          type="text"
                          value={question}
                          onChange={(e) => setQuestion(e.target.value)}
                          placeholder="What do you want to know?"
                          className="flex-1 py-10 pl-12 pr-16 text-base rounded-full shadow-sm border-gray-200 dark:bg-[#2C2D30] dark:text-white dark:placeholder-gray-400 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          disabled={isLoading || !isBackendReady}
                        />
                        <button 
                          type="submit"
                          disabled={isLoading || !isBackendReady || !question.trim()}
                          className="absolute right-2 p-2 rounded-full bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          {isLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                            <Send className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </form>
                    <div className="text-center mt-2 text-lg text-gray-500 dark:text-gray-400">
                      Select a prompt if required
                    </div>
                  </div>
                  <div className="max-w-4xl mx-auto mt-8 grid grid-cols-3 gap-4">
                    <PromptCard
                      title="Incident Analysis"
                      description="Analyze flight incidents and suggest preventive measures"
                      prompt="Analyze the following flight incident and provide a comprehensive breakdown of what happened, potential causes, and recommendations to prevent similar incidents in the future: [INCIDENT DETAILS]"
                      category="Analysis"
                    />
                    <PromptCard
                      title="Weather Impact Assessment"
                      description="Evaluate how weather conditions affected a flight situation"
                      prompt="Given the following weather conditions and flight parameters, analyze how the weather impacted the flight and what decisions should have been made differently: Weather: [WEATHER DETAILS], Flight: [FLIGHT DETAILS]"
                      category="Weather"
                    />
                    <PromptCard
                      title="Maintenance Report Summary"
                      description="Summarize complex maintenance reports into actionable insights"
                      prompt="Summarize the following maintenance report, highlighting critical issues, required actions, and potential impact on flight safety: [MAINTENANCE REPORT]"
                      category="Maintenance"
                    />
                    <PromptCard
                      title="Crew Communication Analysis"
                      description="Analyze crew communication patterns during critical incidents"
                      prompt="Review this transcript of cockpit communications during the incident and analyze the effectiveness of communication, identify any miscommunications, and suggest improvements for crew resource management: [TRANSCRIPT]"
                      category="Communication"
                    />
                    <PromptCard
                      title="Regulatory Compliance Check"
                      description="Check if procedures followed regulations and standards"
                      prompt="Evaluate whether the actions taken during this flight incident were compliant with relevant regulations and standard operating procedures. Identify any deviations and their potential impact: [INCIDENT DETAILS]"
                      category="Compliance"
                    />
                    <Card 
                      className="p-4 cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors border-2 border-blue-100 dark:border-blue-800"
                      onClick={() => window.location.href = '/library'}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="w-5 h-5 text-blue-500" />
                          <h3 className="font-semibold text-blue-700 dark:text-blue-300">Explore Prompt Library</h3>
                        </div>
                        <ChevronRight className="w-5 h-5 text-blue-500" />
                      </div>
                      <p className="mt-2 text-sm text-blue-600 dark:text-blue-400">
                        Browse our comprehensive collection of specialized prompts
                      </p>
                    </Card>
                  </div>
                </div>
              </div>
            )}

            {/* Sources section stays below answer if present */}
            <AnimatePresence>
              {sources && sources.length > 0 && answer && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3, delay: 0.2 }}
                >
                  <Card className="p-6 mt-4">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Sources:</h2>
                    <div className="space-y-4">
                      {sources.map((source, index) => (
                        <motion.div 
                          key={index} 
                          className="border p-4 rounded-md dark:border-gray-700"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: 0.1 * index }}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <FileText className="w-5 h-5 text-blue-500" />
                            <h3 className="font-medium text-gray-900 dark:text-white">{source.source}</h3>
                            {source.publicUrl && (
                              <a 
                                href={`http://localhost:3001${source.publicUrl}`} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-sm text-blue-500 hover:underline ml-auto"
                              >
                                View PDF
                              </a>
                            )}
                          </div>
                          <p className="text-gray-600 dark:text-gray-300">{source.content}</p>
                        </motion.div>
                      ))}
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        {/* If answer is present, move chat input and prompt cards to the bottom as a sticky footer */}
        {answer && (
          <div className="w-full bg-white dark:bg-[#1A1B1E] border-t border-gray-200 dark:border-gray-700 py-8 px-4 sticky bottom-0 z-20">
            <div className="max-w-4xl mx-auto">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative flex items-center">
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <Search className="w-5 h-5" />
                </div>
                <Input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="What do you want to know?"
                  className="flex-1 py-10 pl-12 pr-16 text-base rounded-full shadow-sm border-gray-200 dark:bg-[#2C2D30] dark:text-white dark:placeholder-gray-400 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={isLoading || !isBackendReady}
                />
                <button 
                  type="submit"
                  disabled={isLoading || !isBackendReady || !question.trim()}
                  className="absolute right-2 p-2 rounded-full bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </button>
              </div>
            </form>
            <div className="text-center mt-2 text-lg text-gray-500 dark:text-gray-400">
              Select a prompt if required
            </div>
              <div className="mt-8 grid grid-cols-3 gap-4">
            <PromptCard
              title="Incident Analysis"
              description="Analyze flight incidents and suggest preventive measures"
              prompt="Analyze the following flight incident and provide a comprehensive breakdown of what happened, potential causes, and recommendations to prevent similar incidents in the future: [INCIDENT DETAILS]"
              category="Analysis"
            />
            <PromptCard
              title="Weather Impact Assessment"
              description="Evaluate how weather conditions affected a flight situation"
              prompt="Given the following weather conditions and flight parameters, analyze how the weather impacted the flight and what decisions should have been made differently: Weather: [WEATHER DETAILS], Flight: [FLIGHT DETAILS]"
              category="Weather"
            />
            <PromptCard
              title="Maintenance Report Summary"
              description="Summarize complex maintenance reports into actionable insights"
              prompt="Summarize the following maintenance report, highlighting critical issues, required actions, and potential impact on flight safety: [MAINTENANCE REPORT]"
              category="Maintenance"
            />
            <PromptCard
              title="Crew Communication Analysis"
              description="Analyze crew communication patterns during critical incidents"
              prompt="Review this transcript of cockpit communications during the incident and analyze the effectiveness of communication, identify any miscommunications, and suggest improvements for crew resource management: [TRANSCRIPT]"
              category="Communication"
            />
            <PromptCard
              title="Regulatory Compliance Check"
              description="Check if procedures followed regulations and standards"
              prompt="Evaluate whether the actions taken during this flight incident were compliant with relevant regulations and standard operating procedures. Identify any deviations and their potential impact: [INCIDENT DETAILS]"
              category="Compliance"
            />
            <Card 
              className="p-4 cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors border-2 border-blue-100 dark:border-blue-800"
              onClick={() => window.location.href = '/library'}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-500" />
                  <h3 className="font-semibold text-blue-700 dark:text-blue-300">Explore Prompt Library</h3>
                </div>
                <ChevronRight className="w-5 h-5 text-blue-500" />
              </div>
              <p className="mt-2 text-sm text-blue-600 dark:text-blue-400">
                Browse our comprehensive collection of specialized prompts
              </p>
            </Card>
          </div>
        </div>
          </div>
        )}
      </main>
    </div>
  );
}