import React from 'react';
import { AgentType } from '../types';

interface AgentBadgeProps {
  agent: AgentType;
  className?: string;
}

const AgentBadge: React.FC<AgentBadgeProps> = ({ agent, className = '' }) => {
  let colors = '';
  switch (agent) {
    case AgentType.COACH:
      colors = 'bg-indigo-100 text-indigo-600 border-indigo-200';
      break;
    case AgentType.PROFILE:
      colors = 'bg-slate-100 text-slate-600 border-slate-200';
      break;
    case AgentType.NUTRITION:
      colors = 'bg-emerald-100 text-emerald-600 border-emerald-200';
      break;
    case AgentType.WORKOUT:
      colors = 'bg-orange-100 text-orange-600 border-orange-200';
      break;
    case AgentType.FOOD_ANALYZER:
      colors = 'bg-rose-100 text-rose-600 border-rose-200';
      break;
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wide ${colors} ${className}`}>
      {agent}
    </span>
  );
};

export default AgentBadge;