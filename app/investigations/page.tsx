'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { getAllCases, createCase, deleteCase } from '@/lib/caseStorage';
import { Case } from '@/lib/types';
import { Trash2, ArrowRight, Loader2 } from 'lucide-react';
import { Sidebar } from '@/app/components/Sidebar';

export default function InvestigationsPage() {
  const [cases, setCases] = useState<Case[]>([]);
  const [newCaseName, setNewCaseName] = useState('');
  const [newCaseDescription, setNewCaseDescription] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [caseToDelete, setCaseToDelete] = useState<Case | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    loadCases();
  }, []);

  const loadCases = async () => {
    try {
      setIsLoading(true);
      const loadedCases = await getAllCases();
      setCases(loadedCases);
    } catch (err) {
      setError('Failed to load cases');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateCase = async () => {
    if (!newCaseName.trim()) return;

    try {
      setIsLoading(true);
      const newCase = await createCase(newCaseName, newCaseDescription);
      
      // Update the cases list
      setCases(prevCases => [...prevCases, newCase]);
      
      // Clear the form
      setNewCaseName('');
      setNewCaseDescription('');
      setIsDialogOpen(false);
      
      // Show success message
      setError(null);
      
      // Redirect to the new case's chat page after a short delay
      setTimeout(() => {
        router.push(`/case-chat/${newCase.id}`);
      }, 500);
    } catch (err) {
      setError('Failed to create case. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteCase = async (case_: Case) => {
    setCaseToDelete(case_);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteCase = async () => {
    if (!caseToDelete) return;

    try {
      setIsLoading(true);
      await deleteCase(caseToDelete.id);
      
      // Remove the case from the list
      setCases(prevCases => prevCases.filter(c => c.id !== caseToDelete.id));
      
      // Close the dialog and reset state
      setIsDeleteDialogOpen(false);
      setCaseToDelete(null);
      setError(null);
    } catch (err) {
      setError('Failed to delete case. Please try again.');
      console.error('Error deleting case:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCaseClick = (id: string) => {
    router.push(`/case-chat/${id}`);
  };

  if (isLoading && cases.length === 0) {
    return (
      <div className="flex">
        <Sidebar queryHistory={[]} onHistoryItemClick={() => {}} />
        <div className="flex-1 flex justify-center items-center h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex">
      <Sidebar queryHistory={[]} onHistoryItemClick={() => {}} />
      <div className="flex-1">
        <div className="container mx-auto p-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Flight Investigations</h1>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                {/* <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Investigation
                </Button> */}
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Investigation</DialogTitle>
                  <DialogDescription>
                    Enter the details for the new flight investigation case.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label>Case Name</label>
                    <Input
                      placeholder="Enter case name"
                      value={newCaseName}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCaseName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label>Description</label>
                    <textarea
                      className="w-full min-h-[100px] p-2 border rounded-md"
                      placeholder="Enter case description"
                      value={newCaseDescription}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNewCaseDescription(e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateCase} disabled={isLoading}>
                    {isLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    Create Case
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-md">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cases.map((case_) => (
              <Card key={case_.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle>{case_.name}</CardTitle>
                  <CardDescription>Created: {new Date(case_.createdAt).toLocaleDateString()}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 dark:text-gray-300">{case_.description}</p>
                  <p className="text-sm mt-2">Documents: {case_.documents.length}</p>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button 
                    variant="destructive" 
                    size="sm" 
                    onClick={() => handleDeleteCase(case_)}
                    disabled={isLoading}
                  >
                    {isLoading && caseToDelete?.id === case_.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                  <Button 
                    onClick={() => handleCaseClick(case_.id)}
                    disabled={isLoading}
                  >
                    Open Chat
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>

          {/* Delete Confirmation Dialog */}
          <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Case</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete the case &quot;{caseToDelete?.name}&quot;? This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={confirmDeleteCase} disabled={isLoading}>
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Delete
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
}