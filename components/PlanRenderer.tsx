
import React, { useState } from 'react';
import { DailyMealPlan, WeeklyWorkoutPlan, MealItem, WorkoutDay, Exercise, FoodInsight, UserCharacter } from '../types';

interface PlanRendererProps {
  mealPlan?: DailyMealPlan;
  workoutPlan?: WeeklyWorkoutPlan;
  foodInsight?: FoodInsight;
  userCharacter?: UserCharacter;
  onChatWithHero?: () => void;
  language?: 'en' | 'zh'; // Passed down from parent
}

const MealCard = ({ meal, title, language }: { meal: MealItem; title: string, language: 'en' | 'zh' }) => {
    if (!meal) return null;
    
    const colors: Record<string, string> = {
        Breakfast: 'from-orange-100 to-yellow-100 border-orange-200 text-orange-800',
        Lunch: 'from-green-100 to-emerald-100 border-green-200 text-green-800',
        Dinner: 'from-blue-100 to-indigo-100 border-blue-200 text-blue-800',
        Snack: 'from-pink-100 to-rose-100 border-pink-200 text-pink-800',
    };
    
    // Translation Map
    const titles: Record<string, Record<string, string>> = {
        'Breakfast': { en: 'Breakfast', zh: '早餐' },
        'Lunch': { en: 'Lunch', zh: '午餐' },
        'Dinner': { en: 'Dinner', zh: '晚餐' },
        'Snack': { en: 'Snack', zh: '加餐/零食' }
    };

    const displayTitle = titles[title]?.[language] || title;
    const theme = colors[title] || 'from-gray-100 to-slate-100 border-gray-200 text-gray-800';

    return (
        <div className={`p-4 rounded-2xl bg-gradient-to-br ${theme} border flex flex-col gap-2`}>
            <div className="flex justify-between items-start">
                <span className="text-xs font-bold uppercase tracking-wider opacity-70">{displayTitle}</span>
                <span className="text-2xl">{meal.emoji}</span>
            </div>
            <div>
                <h4 className="font-bold text-lg leading-tight">{meal.name}</h4>
                <p className="text-sm opacity-80 mt-1">{meal.description}</p>
            </div>
            <div className="mt-auto pt-2 flex items-center justify-between text-xs font-semibold">
                 <span>🔥 {meal.calories} kcal</span>
                 <div className="flex gap-1">
                     {meal.tags?.slice(0, 2).map(tag => (
                         <span key={tag} className="px-1.5 py-0.5 bg-white/50 rounded-md">
                             {tag}
                         </span>
                     ))}
                 </div>
            </div>
        </div>
    );
};

const ExerciseRow = ({ exercise, language }: { exercise: Exercise, language: 'en' | 'zh' }) => {
    const searchUrl = language === 'zh'
        ? `https://search.bilibili.com/all?keyword=${encodeURIComponent(exercise.name + " 健身动作")}`
        : `https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.name + " exercise tutorial")}`;
    
    const platformName = language === 'zh' ? 'Bilibili' : 'YouTube';

    return (
        <div className="flex items-start justify-between py-3 border-b border-gray-100 last:border-0 group">
            <div className="flex flex-col gap-1 pr-2">
                <a 
                    href={searchUrl}
                    target="_blank" 
                    rel="noreferrer" 
                    className="text-sm font-bold text-slate-700 hover:text-indigo-600 transition-colors flex items-center gap-1.5 cursor-pointer"
                    title={`Watch on ${platformName}`}
                >
                    {exercise.name}
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-50 text-red-500 opacity-60 group-hover:opacity-100 group-hover:bg-red-100 transition-all">
                         <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3 ml-0.5">
                             <path d="M8 5v14l11-7z" />
                         </svg>
                    </span>
                </a>
                {exercise.note && (
                    <span className="text-[11px] text-slate-400 italic leading-tight">{exercise.note}</span>
                )}
            </div>
            <span className="text-xs font-bold text-slate-500 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg whitespace-nowrap shadow-sm">
                {exercise.sets} × {exercise.reps}
            </span>
        </div>
    );
};

const FoodInsightCard = ({ insight, language }: { insight: FoodInsight, language: 'en' | 'zh' }) => {
    return (
        <div className="bg-white rounded-2xl p-4 border border-rose-100 shadow-sm space-y-3 mt-2">
            <div className="flex justify-between items-center border-b border-rose-50 pb-2">
                <h4 className="font-bold text-slate-800 text-lg">{insight.foodName}</h4>
                <span className="text-sm font-black text-rose-500">{insight.estimatedCalories} kcal</span>
            </div>
            <div className="flex gap-2">
                <div className="flex-1 bg-slate-50 rounded-xl p-2 text-center">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">{language === 'zh' ? '蛋白质' : 'Protein'}</div>
                    <div className="font-bold text-emerald-600">{insight.macros.protein}g</div>
                </div>
                <div className="flex-1 bg-slate-50 rounded-xl p-2 text-center">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">{language === 'zh' ? '碳水' : 'Carbs'}</div>
                    <div className="font-bold text-blue-600">{insight.macros.carbs}g</div>
                </div>
                <div className="flex-1 bg-slate-50 rounded-xl p-2 text-center">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">{language === 'zh' ? '脂肪' : 'Fat'}</div>
                    <div className="font-bold text-yellow-500">{insight.macros.fats}g</div>
                </div>
            </div>
            <div className="p-3 bg-rose-50 rounded-xl text-sm text-rose-800">
                <p className="mb-2">🕵️‍♀️ {insight.analysis}</p>
                <div className="pt-2 border-t border-rose-200/50 text-xs font-bold">
                    💡 {language === 'zh' ? '建议:' : 'Next Steps:'} <span className="font-normal">{insight.remainingSuggestion}</span>
                </div>
            </div>
        </div>
    );
};

const HeroUnlockCard = ({ character, onChat, language }: { character: UserCharacter, onChat?: () => void, language: 'en' | 'zh' }) => {
    const [imgError, setImgError] = useState(false);
    const fallbackUrl = `https://api.dicebear.com/9.x/adventurer/svg?seed=${character.name}&backgroundColor=b6e3f4`;

    return (
        <div className="mt-2 relative overflow-hidden rounded-2xl bg-indigo-900 text-white shadow-lg group">
             <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-500/20 to-purple-600/20 z-0"></div>
             <div className="absolute -right-10 -top-10 w-40 h-40 bg-purple-500 rounded-full blur-3xl opacity-30"></div>
             
             <div className="relative z-10 p-6 flex flex-col items-center text-center">
                 <div className="text-xs font-black text-indigo-200 uppercase tracking-[0.2em] mb-4 animate-pulse">
                    {language === 'zh' ? '新角色解锁' : 'New Hero Unlocked'}
                 </div>
                 
                 <div className="w-32 h-32 rounded-full border-4 border-indigo-400/50 bg-indigo-800/50 shadow-2xl mb-4 overflow-hidden transform group-hover:scale-105 transition-transform duration-500">
                     <img 
                        src={imgError ? fallbackUrl : character.avatarUrl} 
                        onError={() => setImgError(true)}
                        alt={character.name} 
                        className="w-full h-full object-cover" 
                     />
                 </div>

                 <h3 className="text-2xl font-black text-white mb-1">{character.name}</h3>
                 <div className="px-3 py-1 bg-indigo-500/30 rounded-full border border-indigo-400/30 text-xs font-bold text-indigo-100 uppercase tracking-wide mb-3">
                     {character.class}
                 </div>
                 
                 <p className="text-sm text-indigo-100/80 italic mb-6 max-w-xs">
                     "{character.bio}"
                 </p>

                 <button 
                    onClick={onChat}
                    className="w-full py-3 bg-white text-indigo-600 font-bold rounded-xl shadow-lg hover:bg-indigo-50 active:scale-95 transition-all flex items-center justify-center gap-2"
                 >
                     <span>✨</span> {language === 'zh' ? '开始对话' : `Chat with ${character.name}`}
                 </button>
             </div>
        </div>
    );
};

export const PlanRenderer: React.FC<PlanRendererProps> = ({ mealPlan, workoutPlan, foodInsight, userCharacter, onChatWithHero, language = 'en' }) => {
  // Defensive check: If props are undefined but component rendered, return null safely
  try {
      if (userCharacter) {
          return <HeroUnlockCard character={userCharacter} onChat={onChatWithHero} language={language} />;
      }

      if (mealPlan) {
        return (
          <div className="w-full mt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {mealPlan.breakfast && <MealCard title="Breakfast" meal={mealPlan.breakfast} language={language} />}
                {mealPlan.lunch && <MealCard title="Lunch" meal={mealPlan.lunch} language={language} />}
                {mealPlan.dinner && <MealCard title="Dinner" meal={mealPlan.dinner} language={language} />}
                {mealPlan.snack && <MealCard title="Snack" meal={mealPlan.snack} language={language} />}
            </div>
            <div className="mt-4 p-3 bg-white/50 rounded-xl border border-white flex justify-between items-center text-sm text-slate-600">
                 <span>💡 <b>{language === 'zh' ? '小贴士:' : "Chef's Tip:"}</b> {mealPlan.tip}</span>
                 <span className="font-bold bg-slate-200 px-2 py-1 rounded-lg">
                    {language === 'zh' ? '总热量:' : 'Total:'} {mealPlan.totalCalories} kcal
                 </span>
            </div>
          </div>
        );
      }

      if (workoutPlan) {
        // Extra safety for workout plan arrays
        if (!workoutPlan.days || !Array.isArray(workoutPlan.days)) {
             return (
                <div className="p-4 bg-red-50 text-red-500 text-xs rounded-xl border border-red-100">
                    {language === 'zh' ? '计划生成出现错误，请重试。' : 'Error generating plan format. Please retry.'}
                </div>
             );
        }

        return (
          <div className="w-full mt-2 space-y-4">
            <div className="bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white p-4 rounded-2xl shadow-sm">
                <h3 className="font-bold text-lg flex items-center gap-2">
                    <span>💪</span> {language === 'zh' ? '本周重点' : 'Weekly Focus'}
                </h3>
                <p className="opacity-90 text-sm mt-1">{workoutPlan.weeklyFocus}</p>
            </div>
            <div className="grid grid-cols-1 gap-3">
                {workoutPlan.days.map((day, idx) => (
                    <div key={idx} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl pointer-events-none grayscale">
                            {day.emoji}
                        </div>
                        <div className="relative z-10">
                            <div className="flex justify-between items-center mb-3">
                                <div>
                                    <h4 className="font-bold text-slate-800 text-lg">{day.dayName}</h4>
                                    <span className="text-xs font-semibold text-fuchsia-500 uppercase tracking-wider">{day.focus}</span>
                                </div>
                                <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-full flex items-center gap-1">
                                    ⏱️ {day.durationMin} {language === 'zh' ? '分钟' : 'min'}
                                </span>
                            </div>
                            <div className="bg-slate-50/50 rounded-xl p-2">
                                {day.exercises && Array.isArray(day.exercises) && day.exercises.map((ex, i) => <ExerciseRow key={i} exercise={ex} language={language} />)}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
          </div>
        );
      }

      if (foodInsight) {
          return <FoodInsightCard insight={foodInsight} language={language} />;
      }
  } catch (e) {
      console.error("Render Error:", e);
      return <div className="p-2 text-xs text-slate-400">Content unavailable</div>;
  }

  return null;
};
