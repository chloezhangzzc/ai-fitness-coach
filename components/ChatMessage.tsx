
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';
import AgentBadge from './AgentBadge';
import Avatar from './Avatar';
import { PlanRenderer } from './PlanRenderer';

interface ChatMessageProps {
  message: Message;
  onChatWithHero?: () => void;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, onChatWithHero }) => {
  const isUser = message.role === 'user';
  const hasRichContent = !!(message.mealPlan || message.workoutPlan || message.foodInsight || message.userCharacter);

  return (
    <div className={`flex w-full mb-8 ${isUser ? 'justify-end' : 'justify-start'} group`}>
      <div className={`flex gap-3 max-w-[95%] md:max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className="flex-shrink-0 flex flex-col items-center gap-1">
            <Avatar 
                role={message.role} 
                agent={message.agent} 
                src={message.senderAvatarUrl} 
                className="w-10 h-10 md:w-12 md:h-12" 
            />
        </div>

        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} min-w-0`}>
          {/* Badge & Name */}
          {!isUser && (
             <div className="flex items-center gap-2 mb-1 ml-1">
                <span className="text-xs font-bold text-slate-500">
                    {message.agent === 'Coach' ? 'FitBuddy' : message.agent}
                </span>
                {message.agent && <AgentBadge agent={message.agent} />}
             </div>
          )}
          
          {/* Bubble */}
          <div
            className={`px-5 py-4 rounded-3xl shadow-sm text-sm md:text-base leading-relaxed overflow-hidden relative
              ${
                isUser
                  ? 'bg-gradient-to-br from-indigo-500 to-purple-500 text-white rounded-tr-none'
                  : 'bg-white border border-white text-slate-700 rounded-tl-none cute-shadow'
              } ${hasRichContent ? 'w-full' : ''}`}
          >
            {message.isThinking ? (
              <div className="flex space-x-2 items-center h-6 px-2">
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            ) : (
              <>
                 {message.text && (
                     <div className={`prose prose-sm max-w-none ${isUser ? 'prose-invert' : 'prose-slate'}`}>
                        <ReactMarkdown>{message.text}</ReactMarkdown>
                    </div>
                 )}
                 
                 {hasRichContent && (
                     <PlanRenderer 
                        mealPlan={message.mealPlan} 
                        workoutPlan={message.workoutPlan} 
                        foodInsight={message.foodInsight}
                        userCharacter={message.userCharacter}
                        onChatWithHero={onChatWithHero}
                     />
                 )}
                 
                 {message.image && (
                     <div className="mt-3 rounded-xl overflow-hidden shadow-sm border border-white/20">
                         <img src={message.image} alt="User upload" className="max-w-full h-auto" />
                     </div>
                 )}
              </>
            )}
          </div>
          
          <span className="text-[10px] text-slate-400 mt-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity">
              {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
