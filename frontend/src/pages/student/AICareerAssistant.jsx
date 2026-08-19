import { useState } from 'react';

const messages = [
  { role: 'assistant', text: 'Hello! I\'m your AI career assistant. I can help you with interview preparation, career advice, and finding the right internship. What would you like to explore today?' },
  { role: 'user', text: 'What skills should I improve to get a software engineering internship?' },
  { role: 'assistant', text: 'Great question! For a software engineering internship in Cambodia, I recommend focusing on: \n\n1. **Data Structures & Algorithms** — practice on LeetCode or HackerRank\n2. **At least one modern framework** — React for frontend or Django/FastAPI for backend\n3. **Git & version control** — essential for any tech team\n4. **Problem-solving communication** — practice explaining your thinking aloud\n\nWould you like me to suggest specific resources for any of these?' },
];

export default function AICareerAssistant() {
  const [input, setInput] = useState('');

  return (
    <div className="w-full max-w-container-max mx-auto px-gutter py-stack-lg flex flex-col" style={{ height: 'calc(100vh - 80px - 4rem)' }}>
      {/* Header */}
      <div className="mb-4 flex-shrink-0">
        <div className="inline-flex items-center gap-2 bg-ai-glow text-on-tertiary-container px-3 py-1 rounded-full font-label-sm text-label-sm mb-3 border border-tertiary-fixed-dim/30">
          <span className="material-symbols-rounded text-[16px]">auto_awesome</span>
          Powered by Gemini AI
        </div>
        <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary">AI Career Assistant</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">Ask anything about internships, career paths, or skill development.</p>
      </div>

      {/* Chat Window */}
      <div className="flex-grow bg-surface-container-lowest rounded-xl border border-border-light shadow-[0_4px_15px_rgba(26,54,93,0.05)] flex flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-grow overflow-y-auto p-6 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-secondary-fixed flex items-center justify-center text-primary shrink-0 mr-3 mt-1">
                  <span className="material-symbols-rounded text-[16px]">auto_awesome</span>
                </div>
              )}
              <div className={`max-w-xl rounded-2xl px-4 py-3 font-body-md text-body-md whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-primary text-on-primary rounded-tr-sm'
                  : 'bg-surface-container text-on-surface rounded-tl-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="border-t border-border-light p-4 flex gap-3">
          <input
            className="flex-grow bg-surface border border-border-light rounded-xl px-4 py-2.5 font-body-md text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            placeholder="Ask anything about your career..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="bg-primary text-on-primary rounded-xl px-5 py-2.5 hover:bg-primary-container transition-colors flex items-center gap-2 font-label-md text-label-md">
            <span className="material-symbols-rounded text-[18px]">send</span>
          </button>
        </div>
      </div>
    </div>
  );
}