
import React from 'react';
import { UserProfile, AgentType } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';

interface ProfilePanelProps {
  profile: UserProfile;
  activeAgent: AgentType | null;
  onConnectWearable?: () => void;
  onSyncWearable?: () => void;
  onGenerateCharacter?: () => void;
  onChatWithHero?: () => void;
  language?: 'en' | 'zh';
}

const ProfilePanel: React.FC<ProfilePanelProps> = ({ profile, activeAgent, onConnectWearable, onSyncWearable, onGenerateCharacter, onChatWithHero, language = 'en' }) => {
  const hasMacros = profile.macros && profile.targetCalories;
  const wearable = profile.wearableData;
  const isConnected = wearable?.isConnected;
  const character = profile.character;
  
  // Translation map
  const t = {
      profile: language === 'zh' ? '玩家档案' : 'Player Profile',
      updating: language === 'zh' ? '更新中...' : 'Updating...',
      chat: language === 'zh' ? '💬 对话' : '💬 Chat',
      noHero: language === 'zh' ? '暂无角色' : 'No Hero Yet',
      createHero: language === 'zh' ? '🎨 创建角色' : '🎨 Create Hero',
      device: language === 'zh' ? '⌚ 设备' : '⌚ Device',
      linkWatch: language === 'zh' ? '连接手表' : 'Link Watch',
      syncNow: language === 'zh' ? '同步数据' : 'Sync Now',
      steps: language === 'zh' ? '步数' : 'Steps',
      sleep: language === 'zh' ? '睡眠' : 'Sleep',
      hr: language === 'zh' ? '心率' : 'HR',
      weight: language === 'zh' ? '体重' : 'Weight',
      target: language === 'zh' ? '目标' : 'Target',
      weightJourney: language === 'zh' ? '体重记录' : 'Weight Journey',
      macroSplit: language === 'zh' ? '营养配比' : 'Macro Split',
      daily: language === 'zh' ? '每日' : 'DAILY',
  };

  const macroData = hasMacros ? [
    { name: 'Protein', value: profile.macros!.protein, color: '#34d399' }, 
    { name: 'Fats', value: profile.macros!.fats, color: '#facc15' },    
    { name: 'Carbs', value: profile.macros!.carbs, color: '#60a5fa' },   
  ] : [];

  const weightData = profile.weightHistory?.map(entry => ({
      date: new Date(entry.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      weight: entry.weight
  })) || [];

  return (
    <div className="bg-white/80 backdrop-blur border border-white rounded-3xl p-5 h-full flex flex-col overflow-y-auto cute-shadow scrollbar-hide">
      
      {/* Header / Agent Status */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
             <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t.profile}</span>
        </div>
        {activeAgent === AgentType.PROFILE && (
           <span className="text-xs bg-emerald-100 text-emerald-600 px-2 py-1 rounded-full animate-pulse font-bold">{t.updating}</span>
        )}
      </div>

      <div className="space-y-6">

        {/* HERO CARD SECTION */}
        <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-300 to-purple-300 rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-1000"></div>
            <div className="relative bg-white rounded-2xl p-4 border border-indigo-50 shadow-sm flex items-center gap-4">
                
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                    <div className="w-20 h-20 rounded-full border-4 border-indigo-50 overflow-hidden bg-indigo-100 shadow-inner">
                        {character ? (
                            <img src={character.avatarUrl} alt="Hero" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-2xl text-indigo-300">?</div>
                        )}
                    </div>
                    {character && (
                        <div className="absolute -bottom-1 -right-1 bg-indigo-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md shadow border border-white">
                            LVL {character.level}
                        </div>
                    )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                    {character ? (
                        <>
                            <h3 className="font-black text-slate-800 text-lg leading-tight truncate">{character.name}</h3>
                            <div className="text-xs font-bold text-indigo-500 uppercase tracking-wide mb-1">{character.class}</div>
                            <div className="flex gap-2">
                                <button 
                                    onClick={onChatWithHero}
                                    className="text-[10px] bg-indigo-600 text-white px-3 py-1 rounded-full font-bold hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-1"
                                >
                                    {t.chat}
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-start">
                            <h3 className="font-bold text-slate-400 text-sm">{t.noHero}</h3>
                            <button 
                                onClick={onGenerateCharacter}
                                className="mt-2 text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-full font-bold transition-transform active:scale-95 shadow-lg shadow-indigo-200"
                            >
                                {t.createHero}
                            </button>
                        </div>
                    )}
                </div>
            </div>
            
            {character && (
                <button 
                    onClick={onGenerateCharacter}
                    className="absolute top-2 right-2 p-1.5 text-slate-300 hover:text-indigo-500 bg-white/50 hover:bg-white rounded-full transition-colors opacity-0 group-hover:opacity-100"
                    title="Regenerate Look"
                >
                     <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                        <path fillRule="evenodd" d="M15.312 11.424a5.5 5.5 0 01-9.201 2.466l-.312-.311h2.433a.75.75 0 000-1.5H3.989a.75.75 0 00-.75.75v4.242a.75.75 0 001.5 0v-2.43l.31.31a7 7 0 0011.712-3.138.75.75 0 00-1.449-.39zm1.23-3.723a.75.75 0 00.219-.53V2.929a.75.75 0 00-1.5 0v2.43l-.31-.31a7 7 0 00-11.712 3.138.75.75 0 001.449.39 5.5 5.5 0 019.201-2.466l.312.311H14a.75.75 0 000 1.5h4.243a.75.75 0 00.53-.219z" clipRule="evenodd" />
                    </svg>
                </button>
            )}
        </div>

        {/* Wearable Device Section */}
        <div className="bg-gradient-to-br from-slate-50 to-indigo-50/50 rounded-2xl p-4 border border-indigo-100">
            <div className="flex justify-between items-center mb-3">
                <label className="text-xs text-indigo-400 uppercase font-extrabold tracking-wider flex items-center gap-1">
                    {t.device}
                </label>
                {isConnected && (
                    <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                )}
            </div>
            
            {!isConnected ? (
                <button 
                    onClick={onConnectWearable}
                    className="w-full py-3 bg-white hover:bg-indigo-50 text-indigo-600 border border-indigo-200 text-xs font-bold rounded-xl transition-all shadow-sm hover:shadow flex items-center justify-center gap-2"
                >
                    {t.linkWatch}
                </button>
            ) : (
                <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                        <div className="bg-white p-2 rounded-xl text-center shadow-sm border border-slate-100">
                            <div className="text-blue-400 text-[10px] font-bold uppercase mb-1">{t.steps}</div>
                            <div className="font-extrabold text-slate-700 text-sm">{wearable?.steps.toLocaleString()}</div>
                        </div>
                        <div className="bg-white p-2 rounded-xl text-center shadow-sm border border-slate-100">
                            <div className="text-purple-400 text-[10px] font-bold uppercase mb-1">{t.sleep}</div>
                            <div className="font-extrabold text-slate-700 text-sm">{wearable?.sleepHours}h</div>
                        </div>
                        <div className="bg-white p-2 rounded-xl text-center shadow-sm border border-slate-100">
                            <div className="text-rose-400 text-[10px] font-bold uppercase mb-1">{t.hr}</div>
                            <div className="font-extrabold text-slate-700 text-sm">{wearable?.restingHeartRate}</div>
                        </div>
                    </div>
                    <button 
                        onClick={onSyncWearable}
                        className="w-full py-2 bg-white text-indigo-500 border border-indigo-100 hover:bg-indigo-50 text-[10px] font-bold rounded-lg transition-colors"
                    >
                        {t.syncNow}
                    </button>
                </div>
            )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
             <div className="text-[10px] font-bold text-slate-400 uppercase">{t.weight}</div>
             <div className="text-xl font-black text-slate-700">
                {profile.weightKg ? `${profile.weightKg}kg` : '--'}
             </div>
          </div>
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
             <div className="text-[10px] font-bold text-slate-400 uppercase">{t.target}</div>
             <div className="text-xl font-black text-slate-700">
                {profile.targetCalories ? `${profile.targetCalories}` : '--'} <span className="text-xs text-slate-400 font-normal">kcal</span>
             </div>
          </div>
        </div>

        {/* Weight Progress Chart */}
        {weightData.length > 1 && (
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                <div className="text-[10px] font-bold text-slate-400 uppercase mb-4">{t.weightJourney}</div>
                <div className="h-32 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={weightData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis 
                                dataKey="date" 
                                tick={{fontSize: 10, fill: '#94a3b8'}} 
                                axisLine={false} 
                                tickLine={false} 
                            />
                            <YAxis 
                                domain={['auto', 'auto']} 
                                hide 
                            />
                            <Tooltip 
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                itemStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#6366f1' }}
                            />
                            <Line 
                                type="monotone" 
                                dataKey="weight" 
                                stroke="#6366f1" 
                                strokeWidth={3} 
                                dot={{ fill: '#6366f1', strokeWidth: 0, r: 2 }}
                                activeDot={{ r: 4 }} 
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>
        )}

        {/* Macro Distribution Chart */}
        {hasMacros && (
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center">
                 <div className="w-full flex justify-between items-end mb-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">{t.macroSplit}</span>
                 </div>
                 <div className="h-32 w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={macroData}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={55}
                                paddingAngle={5}
                                dataKey="value"
                                stroke="none"
                            >
                                {macroData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="text-xs font-black text-slate-300">{t.daily}</span>
                    </div>
                 </div>
                 
                 <div className="flex gap-3 mt-2">
                     <div className="flex items-center gap-1">
                         <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                         <span className="text-[10px] font-bold text-slate-500">{profile.macros?.protein}g P</span>
                     </div>
                     <div className="flex items-center gap-1">
                         <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                         <span className="text-[10px] font-bold text-slate-500">{profile.macros?.fats}g F</span>
                     </div>
                     <div className="flex items-center gap-1">
                         <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                         <span className="text-[10px] font-bold text-slate-500">{profile.macros?.carbs}g C</span>
                     </div>
                 </div>
            </div>
        )}

      </div>
    </div>
  );
};

export default ProfilePanel;
