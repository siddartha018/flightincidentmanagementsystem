'use client';

import { CheckCircle } from 'lucide-react';
import Link from 'next/link';

export default function SuccessPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#1A1B1E] flex items-center justify-center">
      <div className="max-w-md w-full p-8 text-center">
        <div className="flex justify-center mb-6">
          <CheckCircle className="w-16 h-16 text-green-500" />
        </div>
        <h1 className="text-2xl font-bold mb-4 text-black dark:text-white">
          Investigation Case Created Successfully
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          Your investigation case has been created and all files have been uploaded successfully.
        </p>
        <div className="space-y-4">
          <Link
            href="/investigation"
            className="block w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Create Another Case
          </Link>
          <Link
            href="/"
            className="block w-full px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 dark:bg-[#2C2D30] dark:text-white dark:hover:bg-[#3A3B3E]"
          >
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
} 