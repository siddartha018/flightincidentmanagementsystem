import { NextRequest, NextResponse } from 'next/server';
import { getCase } from '@/lib/caseStorage';

export async function POST(req: NextRequest) {
  try {
    const { question, caseId } = await req.json();

    if (!question || !caseId) {
      return NextResponse.json(
        { error: 'Question and caseId are required' },
        { status: 400 }
      );
    }

    // Get case data
    const caseData = await getCase(caseId);
    if (!caseData) {
      return NextResponse.json(
        { error: 'Case not found' },
        { status: 404 }
      );
    }

    // Forward request to backend
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/pinecone-query`, {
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
      throw new Error('Failed to get response from backend');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error in pinecone query:', error);
    return NextResponse.json(
      { error: 'Failed to process query' },
      { status: 500 }
    );
  }
} 