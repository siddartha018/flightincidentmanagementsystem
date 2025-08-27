interface Source {
  content: string;
  source: string;
  publicUrl: string | null;
}

interface QueryResponse {
  answer: string;
  sources: Source[];
  caseContext?: {
    id: string;
    name: string;
  };
}

export async function queryDocuments(question: string, documentPaths: string[], caseId?: string): Promise<QueryResponse> {
  // Use case-specific endpoint if caseId is provided
  const endpoint = caseId ? 'case-query' : 'query';
  
  const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || ''}/api/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      question,
      documentPaths,
      ...(caseId && { caseId })
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to query documents');
  }

  return response.json();
}

export async function queryDocumentsFullContext(question: string): Promise<QueryResponse> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || ''}/api/full-context-document`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to query full context documents');
  }
  return response.json();
} 