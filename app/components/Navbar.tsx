import Link from 'next/link';

export function Navbar() {
  return (
    <nav className="bg-white shadow-sm">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-xl font-bold">
            FIMS
          </Link>
          <div className="flex items-center space-x-4">
            <Link href="/investigation" className="hover:text-blue-600">
              Investigation
            </Link>
            <Link href="/case-chat" className="hover:text-blue-600">
              Case Chat
            </Link>
            <Link href="/library" className="hover:text-blue-600">
              Library
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
} 