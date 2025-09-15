import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, Library, Clock, Settings, ChevronRight,  Plane, Moon, Sun, ChevronDown, FileText, Eye } from 'lucide-react';
import { useTheme } from 'next-themes';

interface QueryHistory {
  id: string;
  query: string;
  timestamp: Date;
}

interface SidebarProps {
  queryHistory: QueryHistory[];
  onHistoryItemClick: (query: string) => void;
}

export function Sidebar({ queryHistory, onHistoryItemClick }: SidebarProps) {
  const pathname = usePathname();
  // const router = useRouter();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme, resolvedTheme } = useTheme();

  // useEffect to handle hydration
  useEffect(() => {
    setMounted(true);
  }, []);

  const isActive = (path: string) => {
    if (path === '/' && pathname === '/') return true;
    if (path === '/library' && pathname === '/library') return true;
    if (path === '/search' && pathname === '/search') return true;
    if (path === '/investigation' && pathname === '/investigation') return true;
    if (path === '/investigations' && pathname === '/investigations') return true;
    if (path === '/create-document' && pathname === '/create-document') return true;
    if (path === '/image-comparison' && pathname === '/image-comparison') return true;
    return false;
  };

  // Get current theme
  const currentTheme = resolvedTheme || theme;

  // Toggle theme function
  const toggleTheme = () => {
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    console.log('Toggling theme from', currentTheme, 'to', newTheme);
    setTheme(newTheme);
  };

  // Don't render theme toggle until mounted to avoid hydration mismatch
  if (!mounted) {
    return (
      <div className="h-screen w-60 bg-white dark:bg-[#1A1B1E] text-black dark:text-white p-3 flex flex-col border-r border-gray-200 dark:border-[#2C2D30]">
        <div className="flex items-center gap-2 mb-6 px-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center">
            <Plane className="h-5 w-5 text-white" />
          </div>
          <span className="text-sm font-medium truncate">
            Flight Incident Management
          </span>
        </div>
        {/* Loading state */}
      </div>
    );
  }

  return (
    <div className="h-screen w-60 bg-white dark:bg-[#1A1B1E] text-black dark:text-white p-3 flex flex-col border-r border-gray-200 dark:border-[#2C2D30]">
      <div className="flex items-center gap-2 mb-6 px-2">
        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center">
          <Plane className="h-5 w-5 text-white" />
        </div>
        <span className="text-sm font-medium truncate">
          Flight Incident Management
        </span>
      </div>

      <nav className="space-y-1 mb-6">
        <Link 
          href="/"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full text-left ${
            isActive('/') 
              ? 'bg-gradient-to-r from-emerald-500/20 to-blue-500/20 text-black dark:text-white' 
              : 'hover:bg-gray-100 dark:hover:bg-[#2C2D30] text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Home size={18} />
          <span className="text-sm">Home</span>
          {isActive('/') && <ChevronRight size={14} className="ml-auto" />}
        </Link>
        
        <Link 
          href="/"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full text-left ${
            isActive('/search') 
              ? 'bg-gradient-to-r from-emerald-500/20 to-blue-500/20 text-black dark:text-white' 
              : 'hover:bg-gray-100 dark:hover:bg-[#2C2D30] text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Search size={18} />
          <span className="text-sm">Search</span>
          {isActive('/search') && <ChevronRight size={14} className="ml-auto" />}
        </Link>
        
        <Link 
          href="/library"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full text-left ${
            isActive('/library') 
              ? 'bg-gradient-to-r from-emerald-500/20 to-blue-500/20 text-black dark:text-white' 
              : 'hover:bg-gray-100 dark:hover:bg-[#2C2D30] text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Library size={18} />
          <span className="text-sm">Library</span>
          {isActive('/library') && <ChevronRight size={14} className="ml-auto" />}
        </Link>
        <Link 
          href="/investigations"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full text-left ${
            isActive('/investigations') 
              ? 'bg-gradient-to-r from-emerald-500/20 to-blue-500/20 text-black dark:text-white' 
              : 'hover:bg-gray-100 dark:hover:bg-[#2C2D30] text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <FileText size={18} />
          <span className="text-sm">Enquiries</span>
          {isActive('/investigations') && <ChevronRight size={14} className="ml-auto" />}
        </Link>
        <Link 
          href="/investigation"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full text-left ${
            isActive('/investigation') 
              ? 'bg-gradient-to-r from-emerald-500/20 to-blue-500/20 text-black dark:text-white' 
              : 'hover:bg-gray-100 dark:hover:bg-[#2C2D30] text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <FileText size={18} />
          <span className="text-sm">Add Enquiry</span>
          {isActive('/investigation') && <ChevronRight size={14} className="ml-auto" />}
        </Link>
        <Link 
          href="/create-document"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full text-left ${
            isActive('/create-document') 
              ? 'bg-gradient-to-r from-emerald-500/20 to-blue-500/20 text-black dark:text-white' 
              : 'hover:bg-gray-100 dark:hover:bg-[#2C2D30] text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <FileText size={18} />
            <span className="text-sm">Create Document</span>
          {isActive('/create-document') && <ChevronRight size={14} className="ml-auto" />}
        </Link>
        <Link 
          href="/image-comparison"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full text-left ${
            isActive('/image-comparison') 
              ? 'bg-gradient-to-r from-emerald-500/20 to-blue-500/20 text-black dark:text-white' 
              : 'hover:bg-gray-100 dark:hover:bg-[#2C2D30] text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Eye size={18} />
            <span className="text-sm">Image Analysis</span>
          {isActive('/image-comparison') && <ChevronRight size={14} className="ml-auto" />}
        </Link>
      </nav>

      {/* Theme Toggle Button */}
      {/* <button
        onClick={toggleTheme}
        className="flex items-center justify-between w-full px-3 py-2 rounded-lg bg-gray-100 dark:bg-[#2C2D30] text-gray-800 dark:text-gray-200 mb-4 hover:bg-gray-200 dark:hover:bg-[#3A3B3E] transition-colors"
      >
        <span className="text-sm font-medium">Theme: {currentTheme === 'dark' ? 'Dark' : 'Light'}</span>
        <div className="flex items-center justify-center h-6 w-10 rounded-full bg-gray-200 dark:bg-gray-700 relative">
          <div 
            className={`absolute h-5 w-5 rounded-full transition-all duration-300 flex items-center justify-center ${
              currentTheme === 'dark' 
                ? 'translate-x-2 bg-blue-500' 
                : '-translate-x-2 bg-yellow-500'
            }`}
          >
            {currentTheme === 'dark' ? (
              <Moon size={12} className="text-white" />
            ) : (
              <Sun size={12} className="text-white" />
            )}
          </div>
        </div>
      </button> */}

      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-[#3A3B3E] scrollbar-track-transparent pr-1">
        <div className="flex items-center gap-2 text-xs font-medium text-gray-600 dark:text-gray-400 mb-2 px-3">
          <Clock size={14} />
          <span>Recent Queries</span>
        </div>
        <div className="space-y-1">
          {queryHistory.map((item) => (
            <button
              key={item.id}
              onClick={() => onHistoryItemClick(item.query)}
              className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-[#2C2D30] transition-colors text-sm group"
            >
              <p className="truncate text-gray-700 dark:text-gray-300 group-hover:text-black dark:group-hover:text-white">{item.query}</p>
              <p className="text-xs text-gray-500 mt-1">
                {new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
              </p>
            </button>
          ))}
          
          {queryHistory.length === 0 && (
            <div className="px-3 py-2 text-xs text-gray-500">
              No recent queries
            </div>
          )}
        </div>
      </div>

      <div className="mt-auto pt-3 border-t border-gray-200 dark:border-[#2C2D30]">
        <div className="relative">
          <button 
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="flex items-center justify-between w-full px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-[#2C2D30] transition-colors text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
          >
            <div className="flex items-center gap-3">
              <Settings size={18} />
              <span className="text-sm">Settings</span>
            </div>
            <ChevronDown 
              size={16} 
              className={`transform transition-transform ${isSettingsOpen ? 'rotate-180' : ''}`}
            />
          </button>
          
          {isSettingsOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-[#2C2D30] rounded-lg shadow-lg border border-gray-200 dark:border-[#3A3B3E] overflow-hidden">
              <button
                onClick={toggleTheme}
                className="flex items-center gap-3 w-full px-3 py-2 hover:bg-gray-100 dark:hover:bg-[#3A3B3E] transition-colors text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              >
                {currentTheme === 'dark' ? (
                  <>
                    <Sun size={18} />
                    <span className="text-sm">Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon size={18} />
                    <span className="text-sm">Dark Mode</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 