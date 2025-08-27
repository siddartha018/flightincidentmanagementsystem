export interface Case {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  documents: string[]; // List of document paths
}

export interface Source {
  content: string;
  source: string;
  publicUrl: string | null;
}

export interface QueryResponse {
  answer: string;
  sources: Source[];
} 