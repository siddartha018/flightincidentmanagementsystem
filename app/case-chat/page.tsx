'use client';

import { useState } from 'react';
import { queryCaseDocuments } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Send } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{
    content: string;
    source: string;
    publicUrl: string | null;
  }>;
}

export default function CaseChatPage() {
  const [caseName, setCaseName] = useState('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseName || !question) return;

    setIsLoading(true);
    setError(null);

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: question }]);

    try {
      const response = await queryCaseDocuments(question, caseName);
      
      // Add assistant message with sources
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.answer,
        sources: response.sources
      }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
      setQuestion('');
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Case Chat</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Case Name</label>
            <Input
              value={caseName}
              onChange={(e) => setCaseName(e.target.value)}
              placeholder="Enter case name"
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4 mb-4">
        {messages.map((message, index) => (
          <Card key={index}>
            <CardContent className="pt-6">
              <div className="font-semibold mb-2">
                {message.role === 'user' ? 'You' : 'Assistant'}
              </div>
              <div className="mb-4">{message.content}</div>
              
              {message.sources && message.sources.length > 0 && (
                <div className="mt-4">
                  <div className="text-sm font-medium mb-2">Sources:</div>
                  <div className="space-y-2">
                    {message.sources.map((source, idx) => (
                      <div key={idx} className="text-sm text-gray-600">
                        <div className="font-medium">{source.source}</div>
                        <div className="mt-1">{source.content}</div>
                        {source.publicUrl && (
                          <a
                            href={source.publicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:underline"
                          >
                            View Document
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {error && (
        <div className="text-red-500 mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question about the case..."
          className="flex-1"
          disabled={isLoading}
        />
        <Button type="submit" disabled={isLoading || !caseName}>
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
    </div>
  );
} 