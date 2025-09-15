const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

interface Source {
  content: string;
  source: string;
  publicUrl: string | null;
}

interface QueryResponse {
  answer: string;
  sources: Source[];
}

export async function queryDocuments(question: string): Promise<QueryResponse> {
  try {
    console.log('Sending query:', question);
    
    const response = await fetch(`${API_BASE_URL}/api/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Network response was not ok: ${response.status}`);
    }

    // Handle response properly
    const responseData = await response.json();
    console.log('Received API response:', responseData);
    
    // If responseData is already in the expected format
    if (responseData && typeof responseData === 'object' && 'answer' in responseData) {
      return responseData as QueryResponse;
    }
    
    // If we received just a string or unexpected format, format it properly
    if (typeof responseData === 'string') {
      return {
        answer: responseData,
        sources: []
      };
    }
    
    // If it's an object with error property, throw the error
    if (responseData && responseData.error) {
      throw new Error(responseData.error);
    }
    
    // If it's just a JSON object without the expected structure, create one
    return {
      answer: typeof responseData === 'object' ? JSON.stringify(responseData) : String(responseData),
      sources: []
    };

  } catch (error) {
    console.error('API request error:', error);
    throw error;
  }
}

export async function queryCaseDocuments(question: string, caseId: string) {
  const response = await fetch('/api/query', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      question,
      caseId,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to query documents');
  }

  return response.json();
} 