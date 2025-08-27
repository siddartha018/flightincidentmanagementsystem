import { NextRequest, NextResponse } from 'next/server';
import { getCase } from '@/lib/caseStorage';

export async function POST(request: NextRequest) {
  try {
    const { question, documentPaths: initialPaths, caseId } = await request.json();

    // For home page, allow all documents
    if (!question || !initialPaths || !Array.isArray(initialPaths)) {
      return NextResponse.json(
        { message: 'Question and document paths array are required' },
        { status: 400 }
      );
    }

    // If caseId is provided, verify the documents belong to this case
    let finalDocumentPaths = initialPaths;
    if (caseId) {
      const caseData = await getCase(caseId);
      if (!caseData) {
        return NextResponse.json(
          { message: 'Case not found' },
          { status: 404 }
        );
      }

      // Filter documents to only include those belonging to this case
      const caseDocuments = new Set(caseData.documents);
      finalDocumentPaths = initialPaths.filter(path => caseDocuments.has(path));
      
      if (finalDocumentPaths.length === 0) {
        return NextResponse.json(
          { message: 'No valid documents found for this case' },
          { status: 400 }
        );
      }
    }

    // Call your backend RAG service
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question,
        documentPaths: finalDocumentPaths,
        caseId // Pass the caseId to the backend for additional filtering if needed
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { message: error.message || 'Failed to query documents' },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error in RAG query:', error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Failed to process query' },
      { status: 500 }
    );
  }
} 