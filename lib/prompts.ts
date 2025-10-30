export type PromptItem = {
  id: string;
  title: string;
  description: string;
  prompt: string;
  tags?: string[];
};

export const PROMPT_DATA: PromptItem[] = [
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
