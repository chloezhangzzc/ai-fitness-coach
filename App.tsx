
import React, { useState, useEffect, useRef } from 'react';
import { AgentType, Message, UserProfile, WearableData } from './types';
import { chatWithCoach, extractProfileData, generateMealPlan, generateWorkoutPlan, generateUserCharacter, analyzeFood, chatWithHero } from './services/gemini';
import ChatMessage from './components/ChatMessage';
import ProfilePanel from './components/ProfilePanel';
import AgentBadge from './components/AgentBadge';
import Avatar from './components/Avatar';

const App: React.FC = () => {
  const [language, setLanguage] = useState<'en' | 'zh'>('en');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hi there! 👋 I'm **FitBuddy**, your personal AI coach! I'm here to help you get fit, healthy, and happy! 🌟 Let's start with the basics: What is your main fitness goal?",
      agent: AgentType.COACH,
      timestamp: Date.now(),
    }
  ]);
  const [userProfile, setUserProfile] = useState<UserProfile>({});
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeAgent, setActiveAgent] = useState<AgentType | null>(null);
  const [isWaitingForFoodInput, setIsWaitingForFoodInput] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    const checkApiKey = async () => {
      const win = window as any;
      if (win.aistudio && !process.env.API_KEY) {
        const hasKey = await win.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await win.aistudio.openSelectKey();
        }
      }
    };
    checkApiKey();
  }, []);

  const handleLanguageToggle = () => {
    setLanguage(prev => prev === 'en' ? 'zh' : 'en');
  };

  const handleSendMessage = async (textOverride?: string, imageBase64?: string) => {
    const textToSend = typeof textOverride === 'string' ? textOverride : input;
    if (!textToSend.trim() && !imageBase64) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: textToSend,
      image: imageBase64,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    if (isWaitingForFoodInput) {
        setActiveAgent(AgentType.FOOD_ANALYZER);
        setIsWaitingForFoodInput(false); 
        
        try {
            const insight = await analyzeFood(userProfile, textToSend, imageBase64, language);
            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'model',
                text: "", 
                foodInsight: insight,
                agent: AgentType.FOOD_ANALYZER,
                timestamp: Date.now()
            }]);
        } catch (e) {
            console.error("Food analysis failed", e);
            setMessages(prev => [...prev, {
                id: Date.now().toString(),
                role: 'model',
                text: language === 'zh' ? "我没看清！🧐 请再试一次或描述一下。" : "I couldn't quite see that clearly! 🧐 Could you try again or describe it?",
                agent: AgentType.FOOD_ANALYZER,
                timestamp: Date.now()
            }]);
        } finally {
            setIsTyping(false);
            setActiveAgent(null);
        }
        return; 
    }

    if (activeAgent === AgentType.HERO) {
        if (!userProfile.character) {
            setActiveAgent(AgentType.COACH);
            return;
        }

        try {
            const response = await chatWithHero([...messages, userMsg], userProfile.character, language);
            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'model',
                text: response,
                agent: AgentType.HERO,
                senderAvatarUrl: userProfile.character?.avatarUrl,
                timestamp: Date.now()
            }]);
        } catch (e) {
             setMessages(prev => [...prev, {
                id: Date.now().toString(),
                role: 'model',
                text: language === 'zh' ? "连接断开了..." : "The connection to your hero faded...",
                agent: AgentType.COACH,
                timestamp: Date.now()
            }]);
            setActiveAgent(null);
        } finally {
            setIsTyping(false);
        }
        return;
    }

    setActiveAgent(AgentType.COACH);

    try {
      setActiveAgent(AgentType.PROFILE);
      const updatedProfile = await extractProfileData(userProfile, [...messages, userMsg]);
      
      setUserProfile(prev => {
        const newProfile = { ...updatedProfile };
        if (newProfile.weightKg) {
             const history = prev.weightHistory || [];
             const lastEntry = history[history.length - 1];
             const isDifferent = !lastEntry || lastEntry.weight !== newProfile.weightKg;
             if (isDifferent) {
                 newProfile.weightHistory = [...history, { date: Date.now(), weight: newProfile.weightKg }];
             } else {
                 newProfile.weightHistory = history;
             }
        }
        return newProfile;
      });

      setActiveAgent(AgentType.COACH);
      const coachResponseText = await chatWithCoach([...messages, userMsg], updatedProfile, language);
      
      const hasMealPlanAction = coachResponseText.includes('[[GenerateMealPlan]]');
      const hasWorkoutAction = coachResponseText.includes('[[GenerateWorkoutPlan]]');
      const hasCharacterAction = coachResponseText.includes('[[GenerateCharacter]]');
      
      let cleanText = coachResponseText
        .replace('[[GenerateMealPlan]]', '')
        .replace('[[GenerateWorkoutPlan]]', '')
        .replace('[[GenerateCharacter]]', '')
        .trim();

      if (!cleanText && !hasMealPlanAction && !hasWorkoutAction && !hasCharacterAction) {
          cleanText = language === 'zh' ? "我在查阅笔记... 稍等！📝" : "I'm checking my notes... one moment! 📝";
      }

      const coachMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: cleanText,
        agent: AgentType.COACH,
        timestamp: Date.now(),
      };

      setMessages(prev => [...prev, coachMsg]);
      setIsTyping(false); 
      
      const fullHistory = [...messages, userMsg, coachMsg];

      if (hasMealPlanAction) {
        await handleGenerateMealPlan(updatedProfile, fullHistory);
      } else if (hasWorkoutAction) {
        await handleGenerateWorkoutPlan(updatedProfile, fullHistory);
      } else if (hasCharacterAction) {
        await handleGenerateCharacter();
      } else {
        setActiveAgent(null);
      }

    } catch (error) {
      console.error("Error in chat loop:", error);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: language === 'zh' ? "哎呀！我的大脑打结了 🧠。能再说一遍吗？" : "Opps! My brain got tangled 🧠. Can you say that again?",
        agent: AgentType.COACH,
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMsg]);
      setIsTyping(false);
      setActiveAgent(null);
    }
  };

  const handleGenerateMealPlan = async (profileOverride?: UserProfile, historyOverride?: Message[]) => {
    const profile = profileOverride || userProfile;
    const history = historyOverride || messages;

    if (!profile.targetCalories) {
      setMessages(prev => [...prev, {
          id: Date.now().toString(), role: 'model', agent: AgentType.COACH, timestamp: Date.now(),
          text: language === 'zh' ? "我需要知道你的**年龄、体重、身高和活动量**才能计算热量！📊" : "I'd love to! But I need to know your **Age, Weight, Height, and Activity Level** first to calculate your calories! 📊"
      }]);
      setActiveAgent(null);
      return;
    }

    setIsTyping(true);
    setActiveAgent(AgentType.NUTRITION);
    
    await new Promise(r => setTimeout(r, 600));

    setMessages(prev => [...prev, {
        id: Date.now().toString(), role: 'model', agent: AgentType.COACH, timestamp: Date.now(),
        text: language === 'zh' ? "呼叫**美味大厨**！🍳" : "Calling **Chef Yummy** to the kitchen! 🍳"
    }]);

    try {
        const plan = await generateMealPlan(profile, history, language);
        setMessages(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            role: 'model',
            text: "", 
            mealPlan: plan,
            agent: AgentType.NUTRITION,
            timestamp: Date.now()
        }]);
    } catch (e) {
        console.error(e);
        setMessages(prev => [...prev, {
             id: Date.now().toString(), role: 'model', agent: AgentType.NUTRITION, timestamp: Date.now(),
             text: language === 'zh' ? "厨房有点忙，稍后再试！" : "Sorry! The kitchen is a bit busy. Try again in a moment!"
        }]);
    } finally {
        setIsTyping(false);
        setActiveAgent(null);
    }
  };

  const handleGenerateWorkoutPlan = async (profileOverride?: UserProfile, historyOverride?: Message[]) => {
      const profile = profileOverride || userProfile;
      const history = historyOverride || messages;

      if (!profile.goalType) {
        setMessages(prev => [...prev, {
            id: Date.now().toString(), role: 'model', agent: AgentType.COACH, timestamp: Date.now(),
            text: language === 'zh' ? "先告诉我你的目标！是**减重**还是**增肌**？💪" : "Tell me your goal first! Do you want to **Lose Weight** or **Build Muscle**? 💪"
        }]);
          setActiveAgent(null);
          return;
      }

      setIsTyping(true);
      setActiveAgent(AgentType.WORKOUT);

    await new Promise(r => setTimeout(r, 600));

    setMessages(prev => [...prev, {
        id: Date.now().toString(), role: 'model', agent: AgentType.COACH, timestamp: Date.now(),
        text: language === 'zh' ? "正在联系**强壮教练**！🏋️‍♀️" : "Paging **Trainer Strong**! 🏋️‍♀️"
    }]);

      try {
          const plan = await generateWorkoutPlan(profile, history, language);
          setMessages(prev => [...prev, {
              id: (Date.now() + 1).toString(),
              role: 'model',
              text: "", 
              workoutPlan: plan,
              agent: AgentType.WORKOUT,
              timestamp: Date.now()
          }]);
      } catch (e) {
          console.error(e);
          setMessages(prev => [...prev, {
            id: Date.now().toString(), role: 'model', agent: AgentType.WORKOUT, timestamp: Date.now(),
            text: language === 'zh' ? "健身房爆满，稍后再试！" : "Sorry! The gym is packed. Try again in a moment!"
       }]);
      } finally {
          setIsTyping(false);
          setActiveAgent(null);
      }
  };

  const handleGenerateCharacter = async () => {
    setIsTyping(true);
    setActiveAgent(AgentType.PROFILE);

    setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: language === 'zh' ? "正在设计你的数字分身... 🎨" : "Designing your digital twin... 🎨",
        agent: AgentType.COACH,
        timestamp: Date.now()
    }]);

    try {
        const lastImageMsg = [...messages].reverse().find(m => m.role === 'user' && m.image);
        const character = await generateUserCharacter(userProfile, lastImageMsg?.image, language);
        
        setUserProfile(prev => ({ ...prev, character }));
        
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            role: 'model',
            text: "",
            userCharacter: character, 
            agent: AgentType.COACH,
            timestamp: Date.now()
        }]);

    } catch (e) {
        console.error(e);
        setMessages(prev => [...prev, {
             id: Date.now().toString(), role: 'model', text: language === 'zh' ? "无法召唤... 请重试！" : "Couldn't conjure the spirit... try again!", agent: AgentType.COACH, timestamp: Date.now()
        }]);
    } finally {
        setIsTyping(false);
        setActiveAgent(null);
    }
  };

  const handleStartHeroChat = () => {
      if (!userProfile.character) {
          handleSendMessage(language === 'zh' ? "我需要先创建一个角色！" : "I need to create a hero first!");
          return;
      }
      setActiveAgent(AgentType.HERO);
      setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'model',
          text: language === 'zh' 
             ? `*气场变了...* ${userProfile.character?.name} 向前一步。"来吧！"`
             : `*A presence shifts...* ${userProfile.character?.name} steps forward. "Let's do this!"`,
          agent: AgentType.HERO,
          senderAvatarUrl: userProfile.character?.avatarUrl,
          timestamp: Date.now()
      }]);
  };

  const handleScanFood = () => {
      setIsWaitingForFoodInput(true);
      setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'model',
          text: language === 'zh' 
            ? "噢！你在吃什么？😋 上传照片或描述一下，我来帮你算算热量！📸" 
            : "Ooh! What are you eating? 😋 Upload a photo or type it out, and I'll calculate the macros for you! 📸",
          agent: AgentType.FOOD_ANALYZER,
          timestamp: Date.now()
      }]);
  };

  const handleConnectWearable = () => {
    const initialData: WearableData = {
        steps: 0, activeMinutes: 0, restingHeartRate: 0, sleepHours: 0, lastSync: Date.now(), isConnected: true
    };
    setUserProfile(prev => ({ ...prev, wearableData: initialData }));
    handleSyncWearable(initialData);
  };

  const handleSyncWearable = (currentData?: WearableData) => {
    setActiveAgent(AgentType.PROFILE);
    const newData: WearableData = {
        steps: Math.floor(Math.random() * 8000) + 4000,
        activeMinutes: Math.floor(Math.random() * 60) + 20, 
        restingHeartRate: Math.floor(Math.random() * 15) + 55, 
        sleepHours: Number((Math.random() * 4 + 5).toFixed(1)),
        lastSync: Date.now(),
        isConnected: true
    };
    setUserProfile(prev => ({ ...prev, wearableData: newData }));
    setTimeout(() => setActiveAgent(null), 1000);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        handleSendMessage(language === 'zh' ? "这张照片有帮助吗？" : "Does this photo help?", base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  // UI Strings
  const ui = {
      planMeals: language === 'zh' ? '🍏 膳食计划' : '🍏 Plan Meals',
      planWorkout: language === 'zh' ? '🏋️ 训练计划' : '🏋️ Plan Workout',
      myTargets: language === 'zh' ? '🎯 我的目标' : '🎯 My Targets',
      bodyFat: language === 'zh' ? '📉 体脂估算' : '📉 Body Fat %',
      createHero: language === 'zh' ? '🎨 创建角色' : '🎨 Create Hero',
      scanMeal: language === 'zh' ? '🍔 扫描食物' : '🍔 Scan Meal',
      backToCoach: language === 'zh' ? '🔙 返回教练' : '🔙 Back to Coach',
      placeholder: isWaitingForFoodInput 
         ? (language === 'zh' ? "描述你的食物... (或上传)" : "Describe your food... (or upload)")
         : (activeAgent === AgentType.HERO 
             ? (language === 'zh' ? `与 ${userProfile.character?.name} 对话...` : `Chat with ${userProfile.character?.name}...`) 
             : (language === 'zh' ? "给教练发消息 (或上传照片...)" : "Message Coach (or upload a photo...)"))
  };

  return (
    <div className="flex flex-col md:flex-row h-screen bg-[#F0F4F8] text-slate-700 overflow-hidden font-nunito">
      
      {/* Mobile Header */}
      <div className="md:hidden bg-white p-4 border-b border-slate-100 flex justify-between items-center z-20 shadow-sm">
        <h1 className="text-xl font-black text-indigo-500 tracking-tight">FitBuddy 🤖</h1>
        <button onClick={handleLanguageToggle} className="text-xl bg-slate-50 p-1 rounded-md">{language === 'en' ? '🇺🇸' : '🇨🇳'}</button>
      </div>

      <div className="flex-1 flex flex-col h-full relative">
        {/* Chat Header (Desktop) */}
        <div className="hidden md:flex absolute top-0 left-0 right-0 h-20 bg-white/80 backdrop-blur border-b border-white items-center px-8 z-10 justify-between">
          <div className="flex items-center gap-4">
             <div className="w-10 h-10 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-2xl">🤖</div>
             <div>
                <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">
                    {activeAgent === AgentType.HERO ? userProfile.character?.name || 'Your Hero' : (language === 'zh' ? 'FitBuddy 智能教练' : 'FitBuddy Coach')}
                </h1>
                <p className="text-xs text-slate-500 font-medium">
                    {activeAgent === AgentType.HERO 
                        ? userProfile.character?.class 
                        : (language === 'zh' ? '时刻在线，为你加油！' : 'Always online & cheering for you!')}
                </p>
             </div>
          </div>
          <div className="flex items-center gap-3">
             <button 
                onClick={handleLanguageToggle} 
                className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 rounded-full text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
             >
                <span>{language === 'en' ? '🇺🇸 EN' : '🇨🇳 中文'}</span>
             </button>
             {activeAgent && (
                <div className="flex items-center gap-2 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                    </span>
                    <span className="text-xs font-bold text-indigo-500">{activeAgent} {language === 'zh' ? '工作中...' : 'working...'}</span>
                </div>
             )}
          </div>
        </div>

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 pt-20 pb-40 scroll-smooth">
          <div className="max-w-4xl mx-auto">
            {messages.map((msg) => (
              <ChatMessage 
                key={msg.id} 
                message={msg} 
                onChatWithHero={handleStartHeroChat}
              />
            ))}
            {isTyping && activeAgent && activeAgent !== AgentType.COACH && (
                 <div className="flex justify-start mb-6 gap-3">
                    <Avatar 
                        role="model" 
                        agent={activeAgent} 
                        src={activeAgent === AgentType.HERO ? userProfile.character?.avatarUrl : undefined}
                        className="w-10 h-10" 
                    />
                    <div className="flex items-center gap-2 px-5 py-4 bg-white rounded-3xl rounded-tl-none border border-slate-100 cute-shadow">
                         <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                         <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100"></div>
                         <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200"></div>
                    </div>
                 </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur border-t border-white p-4 md:p-6 pb-8 z-20">
          <div className="max-w-3xl mx-auto">
            
            <div className="flex gap-2 mb-4 justify-center flex-wrap">
                 {activeAgent === AgentType.HERO ? (
                     <button 
                        onClick={() => { setActiveAgent(null); handleSendMessage(language === 'zh' ? "谢谢，我想找教练了。" : "Thanks, I'll talk to Coach now."); }}
                        className="px-4 py-2 bg-slate-100 text-slate-500 rounded-full text-xs font-bold hover:bg-slate-200 transition-all"
                     >
                         {ui.backToCoach}
                     </button>
                 ) : (
                    <>
                        <button 
                            onClick={() => handleGenerateMealPlan()}
                            className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 rounded-full text-xs font-bold transition-all transform hover:scale-105 active:scale-95 flex items-center gap-1 shadow-sm"
                        >
                            {ui.planMeals}
                        </button>
                        
                        <button 
                            onClick={() => handleGenerateWorkoutPlan()}
                            className="px-4 py-2 bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 rounded-full text-xs font-bold transition-all transform hover:scale-105 active:scale-95 flex items-center gap-1 shadow-sm"
                        >
                            {ui.planWorkout}
                        </button>

                        <button 
                            onClick={() => handleSendMessage(language === 'zh' ? "我的每日热量和蛋白质目标是多少？📊" : "What are my daily calorie and protein targets? 📊")}
                            className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 rounded-full text-xs font-bold transition-all transform hover:scale-105 active:scale-95 flex items-center gap-1 shadow-sm"
                        >
                            {ui.myTargets}
                        </button>

                        <button 
                            onClick={() => handleSendMessage(language === 'zh' ? "我想看看我的体脂率 📉" : "I want to check my Body Fat % 📉")}
                            className="px-4 py-2 bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-600 border border-fuchsia-200 rounded-full text-xs font-bold transition-all transform hover:scale-105 active:scale-95 flex items-center gap-1 shadow-sm"
                        >
                            {ui.bodyFat}
                        </button>
                        
                        <button 
                            onClick={() => handleGenerateCharacter()}
                            className="px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-200 rounded-full text-xs font-bold transition-all transform hover:scale-105 active:scale-95 flex items-center gap-1 shadow-sm"
                        >
                            {ui.createHero}
                        </button>

                        <button 
                            onClick={() => handleScanFood()}
                            className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-full text-xs font-bold transition-all transform hover:scale-105 active:scale-95 flex items-center gap-1 shadow-sm"
                        >
                            {ui.scanMeal}
                        </button>
                    </>
                 )}
            </div>

            <div className="relative flex items-center shadow-lg rounded-full">
              <input 
                type="file" 
                ref={fileInputRef}
                className="hidden" 
                accept="image/*"
                onChange={handleFileSelect}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute left-2 p-2 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-full transition-colors"
                title="Upload Photo"
              >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                </svg>
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder={ui.placeholder}
                disabled={isTyping}
                className={`w-full bg-white text-slate-700 placeholder-slate-400 rounded-full py-4 pl-14 pr-14 focus:outline-none focus:ring-4 border border-slate-200 disabled:opacity-50 font-medium ${isWaitingForFoodInput ? 'ring-4 ring-rose-100 border-rose-200' : (activeAgent === AgentType.HERO ? 'focus:ring-purple-100' : 'focus:ring-indigo-100')}`}
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!input.trim() || isTyping}
                className={`absolute right-2 p-2.5 rounded-full text-white disabled:opacity-50 transition-colors shadow-md transform hover:scale-105 ${isWaitingForFoodInput ? 'bg-rose-500 hover:bg-rose-600' : (activeAgent === AgentType.HERO ? 'bg-purple-500 hover:bg-purple-600' : 'bg-indigo-500 hover:bg-indigo-600')}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                  <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="hidden md:block w-96 p-6 border-l border-white bg-[#F8FAFC]">
        <ProfilePanel 
            profile={userProfile} 
            activeAgent={activeAgent} 
            onConnectWearable={handleConnectWearable}
            onSyncWearable={() => handleSyncWearable()}
            onGenerateCharacter={() => handleGenerateCharacter()}
            onChatWithHero={handleStartHeroChat}
            language={language}
        />
      </div>
    </div>
  );
};

export default App;
