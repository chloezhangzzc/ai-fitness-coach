
import React, { useState } from 'react';
import { AgentType } from '../types';

interface AvatarProps {
  role: 'user' | 'model';
  agent?: AgentType;
  src?: string; // New: allow custom image source
  className?: string;
}

const Avatar: React.FC<AvatarProps> = ({ role, agent, src, className = '' }) => {
  const [hasError, setHasError] = useState(false);

  // Fallback generator for agents or if error occurs
  const getFallbackUrl = () => {
    let seed = 'User';
    let bgColor = 'bg-blue-100';
    // Agents = Cute Robots (Bottts)
    // User = Cute Adventurer (Adventurer)
    let collection = 'adventurer'; 

    if (role === 'model') {
        collection = 'bottts'; // Cute robots for agents
        switch (agent) {
        case AgentType.COACH:
            seed = 'Buddy'; 
            bgColor = 'bg-indigo-100';
            break;
        case AgentType.NUTRITION:
            seed = 'Yummy'; 
            bgColor = 'bg-emerald-100';
            break;
        case AgentType.WORKOUT:
            seed = 'Strong'; 
            bgColor = 'bg-orange-100';
            break;
        case AgentType.PROFILE:
            seed = 'Notes'; 
            bgColor = 'bg-slate-100';
            break;
        case AgentType.FOOD_ANALYZER:
            seed = 'Apple'; 
            bgColor = 'bg-rose-100';
            break;
        case AgentType.HERO:
            seed = 'Hero'; 
            collection = 'adventurer'; // Hero is human-like
            bgColor = 'bg-purple-100';
            break;
        default:
            seed = 'Bot';
        }
    }
    return { url: `https://api.dicebear.com/9.x/${collection}/svg?seed=${seed}&backgroundColor=transparent`, bgColor };
  };

  const fallback = getFallbackUrl();

  // If a custom source is provided (e.g. for Hero) and no error, use it
  if (src && !hasError) {
    return (
        <div className={`rounded-full overflow-hidden p-0.5 bg-white shadow-sm border-2 border-indigo-100 ${className}`}>
          <img 
            src={src} 
            alt="Custom Avatar" 
            className="w-full h-full object-cover rounded-full" 
            onError={() => setHasError(true)}
          />
        </div>
    );
  }

  return (
    <div className={`rounded-full overflow-hidden p-0.5 ${fallback.bgColor} shadow-sm border-2 border-white/80 ${className}`}>
      <img src={fallback.url} alt={role} className="w-full h-full object-cover transform scale-110 mt-1" />
    </div>
  );
};

export default Avatar;
