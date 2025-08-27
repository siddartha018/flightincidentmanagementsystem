import { NextRequest, NextResponse } from 'next/server';
import { getCase } from '@/lib/caseStorage';
import { queryDocuments } from '@/lib/rag';

export async function POST(request: NextRequest) {
  try {
    const { question, caseId } = await request.json();

    if (!question || !caseId) {
      return NextResponse.json(
        { message: 'Question and case ID are required' },
        { status: 400 }
      );
    }

    const caseData = await getCase(caseId);
    if (!caseData) {
      return NextResponse.json(
        { message: 'Case not found' },
        { status: 404 }
      );
    }

    // Query only the documents associated with this case
    const response = await queryDocuments(question, caseData.documents, caseId);

    // Add case context to the response
    return NextResponse.json({
      ...response,
      caseContext: {
        id: caseData.id,
        name: caseData.name
      }
    });
  } catch (error) {
    console.error('Error processing query:', error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Failed to process query' },
      { status: 500 }
    );
  }
} 