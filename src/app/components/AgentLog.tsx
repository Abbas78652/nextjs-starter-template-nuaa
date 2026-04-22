'use client';

import { useEffect, useRef } from 'react';

interface AgentLogProps {
  messages: string[];
}

export default function AgentLog({ messages }: AgentLogProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="bg-gray-900 rounded-2xl p-4 h-40 overflow-y-auto font-mono text-xs">
      {messages.map((msg, i) => (
        <div key={i} className="text-green-400 leading-relaxed">
          <span className="text-gray-500 mr-2 select-none">›</span>
          {msg}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
