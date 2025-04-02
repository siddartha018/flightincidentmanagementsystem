'use client';

import { useState } from 'react';
import { Copy, Check, ChevronDown, Tag } from 'lucide-react';

interface PromptCardProps {
  title: string;
  description: string;
  prompt: string;
  category?: string;
  tags?: string[];
}

export function PromptCard({ title, description, prompt, category, tags = [] }: PromptCardProps) {
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div 
      className={`bg-white dark:bg-[#2C2D30] rounded-xl border border-gray-200 dark:border-[#3A3B3E] transition-all duration-300 ease-in-out cursor-pointer group ${
        isExpanded ? 'shadow-lg shadow-emerald-500/10 border-emerald-500/50' : 'hover:border-emerald-500/30'
      }`}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {category && (
                <span className="text-xs px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 dark:text-emerald-300">
                  {category}
                </span>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopy();
                }}
                className={`opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 rounded-lg hover:bg-emerald-500/10 ${
                  copied ? 'text-emerald-400' : 'text-black dark:text-white hover:text-emerald-400 dark:hover:text-emerald-300'
                }`}
              >
                {copied ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">{title}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">{description}</p>
            
            {/* Display tags if provided */}
            {tags && tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {tags.map((tag, index) => (
                  <span 
                    key={index}
                    className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 dark:text-blue-300 flex items-center gap-1"
                  >
                    <Tag className="w-3 h-3" />
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className={`ml-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
            <ChevronDown className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          </div>
        </div>
      </div>

      <div 
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="p-4 pt-0">
          <div className="bg-gray-50 dark:bg-[#1A1B1E] rounded-lg p-4 border border-gray-200 dark:border-[#3A3B3E]">
            <pre className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-mono">
              {prompt}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
} 