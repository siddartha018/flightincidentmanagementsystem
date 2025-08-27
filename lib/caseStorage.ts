import { Case } from './types';
import { supabase } from './supabase';

export async function getAllCases(): Promise<Case[]> {
  const { data, error } = await supabase
    .from('cases')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching cases:', error);
    return [];
  }

  return data.map(case_ => ({
    id: case_.id,
    name: case_.name,
    description: case_.description,
    createdAt: case_.created_at,
    updatedAt: case_.updated_at,
    documents: case_.documents || []
  }));
}

export async function getCase(id: string): Promise<Case | null> {
  const { data, error } = await supabase
    .from('cases')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching case:', error);
    return null;
  }

  if (!data) return null;

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    documents: data.documents || []
  };
}

export async function createCase(name: string, description: string): Promise<Case> {
  const { data, error } = await supabase
    .from('cases')
    .insert([
      {
        name,
        description,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        documents: []
      }
    ])
    .select()
    .single();

  if (error) {
    console.error('Error creating case:', error);
    throw error;
  }

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    documents: data.documents || []
  };
}

export async function updateCase(updatedCase: Case): Promise<void> {
  const { error } = await supabase
    .from('cases')
    .update({
      name: updatedCase.name,
      description: updatedCase.description,
      updated_at: new Date().toISOString(),
      documents: updatedCase.documents
    })
    .eq('id', updatedCase.id);

  if (error) {
    console.error('Error updating case:', error);
    throw error;
  }
}

export async function deleteCase(id: string): Promise<void> {
  try {
    // First delete the case from the cases table
    const { error: deleteError } = await supabase
      .from('cases')
      .delete()
      .eq('id', id);

    if (deleteError) {
      console.error('Error deleting case:', deleteError);
      throw new Error(`Failed to delete case: ${deleteError.message}`);
    }

    // Then delete associated files from storage
    const { data: caseData, error: fetchError } = await supabase
      .from('cases')
      .select('files')
      .eq('id', id)
      .single();

    if (fetchError) {
      console.error('Error fetching case files:', fetchError);
      return; // Continue even if we can't fetch files
    }

    if (caseData?.files) {
      // Delete each file from storage
      for (const file of caseData.files) {
        if (file.url) {
          const filePath = file.url.split('/').pop(); // Get the file path from URL
          if (filePath) {
            const { error: storageError } = await supabase.storage
              .from('casefiles')
              .remove([filePath]);

            if (storageError) {
              console.error('Error deleting file from storage:', storageError);
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('Error in deleteCase:', error);
    throw error;
  }
}

export async function addDocumentToCase(caseId: string, documentPath: string): Promise<void> {
  const { data: caseData, error: fetchError } = await supabase
    .from('cases')
    .select('documents')
    .eq('id', caseId)
    .single();

  if (fetchError) {
    console.error('Error fetching case:', fetchError);
    throw fetchError;
  }

  const documents = caseData.documents || [];
  documents.push(documentPath);

  const { error: updateError } = await supabase
    .from('cases')
    .update({
      documents,
      updated_at: new Date().toISOString()
    })
    .eq('id', caseId);

  if (updateError) {
    console.error('Error updating case documents:', updateError);
    throw updateError;
  }
} 