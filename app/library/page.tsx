'use client';

import { useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { PromptCard } from '../components/PromptCard';
import { Search, Filter, BookOpen, X } from 'lucide-react';

// Sample prompt data - in a real app this would likely come from an API or database
const PROMPT_DATA = [
  {
    id: '1',
    title: 'Incident Analysis',
    description: 'Prompt for analyzing flight incidents and suggesting preventive measures',
    prompt: 'Analyze the following flight incident and provide a comprehensive breakdown of what happened, potential causes, and recommendations to prevent similar incidents in the future: [INCIDENT DETAILS]',
    tags: ['Analysis', 'Safety', 'Recommendation']
  },
  {
    id: '2',
    title: 'Weather Impact Assessment',
    description: 'Evaluate how weather conditions affected a flight situation',
    prompt: 'Given the following weather conditions and flight parameters, analyze how the weather impacted the flight and what decisions should have been made differently: Weather: [WEATHER DETAILS], Flight: [FLIGHT DETAILS]',
    tags: ['Weather', 'Risk Assessment', 'Decision Making']
  },
  {
    id: '3',
    title: 'Maintenance Report Summary',
    description: 'Summarize complex maintenance reports into actionable insights',
    prompt: 'Summarize the following maintenance report, highlighting critical issues, required actions, and potential impact on flight safety: [MAINTENANCE REPORT]',
    tags: ['Maintenance', 'Summary', 'Safety']
  },
  {
    id: '4',
    title: 'Crew Communication Analysis',
    description: 'Analyze crew communication patterns during critical incidents',
    prompt: 'Review this transcript of cockpit communications during the incident and analyze the effectiveness of communication, identify any miscommunications, and suggest improvements for crew resource management: [TRANSCRIPT]',
    tags: ['Communication', 'CRM', 'Human Factors']
  },
  {
    id: '5',
    title: 'Regulatory Compliance Check',
    description: 'Check if procedures followed regulations and standards',
    prompt: 'Evaluate whether the actions taken during this flight incident were compliant with relevant regulations and standard operating procedures. Identify any deviations and their potential impact: [INCIDENT DETAILS]',
    tags: ['Compliance', 'Regulations', 'Procedures']
  },
  {
    id: '6',
    title: 'Training Scenario Creation',
    description: 'Create training scenarios based on real incidents',
    prompt: 'Based on the following incident, create a realistic training scenario for flight simulators that would help crews prepare for similar situations. Include critical decision points and expected learning outcomes: [INCIDENT DETAILS]',
    tags: ['Training', 'Simulation', 'Education']
  },
  {
    id: '7',
    title: 'Emergency Response Evaluation',
    description: 'Assess emergency response procedures and effectiveness',
    prompt: 'Review the emergency response actions taken during this incident. Evaluate the timeliness, appropriateness, and effectiveness of the response, including coordination with ground services and emergency personnel: [INCIDENT DETAILS]',
    tags: ['Emergency', 'Response', 'Coordination']
  },
  {
    id: '8',
    title: 'Technical System Analysis',
    description: 'Analyze technical system performance and failures',
    prompt: 'Examine the technical systems involved in this incident. Identify any system failures, malfunctions, or performance issues, and assess their contribution to the incident: [SYSTEM DETAILS]',
    tags: ['Technical', 'Systems', 'Analysis']
  },
  {
    id: '9',
    title: 'Passenger Experience Assessment',
    description: 'Evaluate passenger handling and communication during incidents',
    prompt: 'Review the passenger handling procedures during this incident. Assess the effectiveness of passenger communication, comfort measures, and assistance provided: [INCIDENT DETAILS]',
    tags: ['Passenger', 'Service', 'Communication']
  },
  {
    id: '10',
    title: 'Documentation Review',
    description: 'Review and analyze incident documentation completeness',
    prompt: 'Review the documentation related to this incident. Assess the completeness, accuracy, and timeliness of all required reports and records: [DOCUMENTATION]',
    tags: ['Documentation', 'Records', 'Compliance']
  },
  {
    id: '11',
    title: 'Risk Management Analysis',
    description: 'Evaluate risk management practices and decision-making',
    prompt: 'Analyze the risk management approach taken during this incident. Evaluate the risk assessment process, decision-making criteria, and mitigation strategies implemented: [INCIDENT DETAILS]',
    tags: ['Risk', 'Management', 'Decision Making']
  }
];

export default function PromptLibrary() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  
  // Get all unique tags from the prompts
  const allTags = Array.from(new Set(PROMPT_DATA.flatMap(prompt => prompt.tags || [])));
  
  // Filter prompts based on search query and selected tags
  const filteredPrompts = PROMPT_DATA.filter(prompt => {
    const matchesSearch = prompt.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         prompt.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         prompt.prompt.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTags = selectedTags.length === 0 || 
                        selectedTags.every(tag => prompt.tags?.includes(tag));
    
    return matchesSearch && matchesTags;
  });
  
  // Toggle tag selection
  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  return (
    <div className="flex h-screen ">
      <Sidebar queryHistory={[]} onHistoryItemClick={() => {}} />
      
      <main className="flex-1 overflow-auto"> 
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="mb-8 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center shadow-lg">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Prompt Library</h1>
              <p className="text-sm text-gray-400">Discover and use pre-made prompts for common flight queries</p>
            </div>
          </div>
          
          <div className="flex flex-col gap-6 mb-8">
            {/* Search bar */}
            <div className="w-full relative group">
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search prompts by title, description or content..."
                className="w-full h-14 bg-[#2C2D30] text-white placeholder-gray-400 rounded-xl pl-12 pr-10 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500/50 shadow-lg border border-[#3A3B3E] transition-all hover:border-[#4A4B4E] focus:border-blue-500 text-lg"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            
            {/* Tag filter */}
            <div className="w-full bg-[#2C2D30] rounded-xl p-4 border border-[#3A3B3E] shadow-lg">
              <div className="flex items-center gap-2 mb-3">
                <Filter className="w-4 h-4 text-gray-400" />
                <h3 className="text-sm font-medium text-white">Filter by Tags</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1.5 text-xs rounded-full flex items-center gap-1 transition-all ${
                      selectedTags.includes(tag) 
                        ? 'bg-blue-500 text-white shadow-md' 
                        : 'bg-[#1E1F23] text-gray-400 hover:text-white hover:bg-[#2A2B2E]'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
          
          {/* Prompts grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPrompts.map((prompt) => (
              <PromptCard
                key={prompt.id}
                title={prompt.title}
                description={prompt.description}
                prompt={prompt.prompt}
                tags={prompt.tags}
                category={prompt.tags?.[0] || "General"}
              />
            ))}
            
            {filteredPrompts.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center py-12 text-gray-400">
                <p className="text-center">No prompts match your search criteria.</p>
                <button 
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedTags([]);
                  }}
                  className="mt-4 px-4 py-2 bg-[#2C2D30] rounded-lg hover:bg-[#3A3B3E] transition-colors"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
} 