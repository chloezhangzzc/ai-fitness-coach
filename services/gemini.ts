
import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, Message, AgentType, DailyMealPlan, WeeklyWorkoutPlan, UserCharacter, FoodInsight } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please select one using the selector.");
  }
  return new GoogleGenAI({ apiKey });
};

// --- Helper for Robust JSON Parsing ---
const cleanAndParseJSON = <T>(text: string): T => {
  // 1. Sanitize: Remove markdown code blocks if present
  let clean = text.replace(/```json/g, '').replace(/```/g, '');

  // 2. Extract JSON Object/Array: Find the outer-most braces
  const firstBrace = clean.indexOf('{');
  const lastBrace = clean.lastIndexOf('}');
  
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
     clean = clean.substring(firstBrace, lastBrace + 1);
  } else {
     // If no objects, maybe it's an array?
     const firstBracket = clean.indexOf('[');
     const lastBracket = clean.lastIndexOf(']');
     if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
         clean = clean.substring(firstBracket, lastBracket + 1);
     }
  }

  // 3. Attempt Parse
  try {
    return JSON.parse(clean) as T;
  } catch (e) {
    console.error("JSON Parse Error. Cleaned Text:", clean.substring(0, 500) + "...", e);
    throw new Error("Failed to parse AI response.");
  }
};

// --- System Instructions ---

const PROFILE_AGENT_INSTRUCTION = `
You are an expert Profile & Goal Agent. Your job is to extract user fitness profile data from conversation text.
You will receive the current known profile and the latest conversation history.

1. **Extraction Rules**:
   - Extract Age, Height, Weight, Gender, Activity Level from the history.
   - **Chinese Unit Handling**:
     - "岁" -> Age.
     - "厘米" or "公分" -> Height (cm).
     - "公斤" -> Weight (kg).
     - "斤" -> **Convert to KG** (1 斤 = 0.5 kg). Example: "120斤" = 60kg.
     - "中等活动" -> "Moderately Active".
     - "减重" / "减肥" -> "Lose Weight".
     - "增肌" -> "Gain Muscle".

2. **Target Calculation**: 
   - IF you have Age, Height, Weight, and Gender:
   - Calculate TDEE using Mifflin-St Jeor Equation.
   - **Weekly Rate Parsing**:
     - If user says "lose 5 jin in a month" -> 2.5kg / 4 weeks = 0.625 kg/week.
     - If not specified, default to 0.5 kg/week for weight loss.
   - **Target Calories**:
     - Lose Weight: TDEE - (7700 * targetRateKgPerWeek / 7). (Default approx TDEE - 500).
     - Gain Muscle: TDEE + 300.
     - Maintain: TDEE.

3. **Macros**:
   - Weight Loss: 40% Protein, 35% Fat, 25% Carbs.
   - Maintenance: 30% Protein, 35% Fat, 35% Carbs.
   - Gain: 30% Protein, 20% Fat, 50% Carbs.

Return ONLY the JSON object. Do not add markdown formatting.
`;

const COACH_AGENT_INSTRUCTION = (lang: string) => `
You are the "FitBuddy" Coach 🤖✨. 
Your personality is Super Cute, Energetic, and Supportive! Use emojis frequently! 🌟
You orchestrate the user's journey. 
Current Language: ${lang === 'zh' ? 'Chinese (Simplified)' : 'English'}.
IMPORTANT: Reply in ${lang === 'zh' ? 'Chinese (Simplified)' : 'English'}.

1. **Profile Building**: If basic stats (Age, Height, Weight, Goal) are missing in the 'User Context', ask for them politely.
   - If the user JUST provided them in the last message, assume the Profile Agent is updating and acknowledge it enthusiastically!
2. **My Targets**: If the user asks about targets (calories/protein), LOOK at the 'User Context' JSON. 
   - If 'targetCalories' is present, tell them the numbers!
   - If missing, say "I need your Age, Weight, and Height to calculate that! 📏".
3. **Specialists**: Delegate plans to Chef Yummy 👩‍🍳 or Trainer Strong 🏋️.
4. **Wearable Data**: Use step counts and sleep data to contextualize advice.
5. **Body Fat**: Can estimate from photos or measurements.
6. **Virtual Hero**: Handle "Create My Hero" requests.

**AUTO-ACTIONS** (Append these tags to your response if needed):
- [[GenerateMealPlan]] -> If user asks for meal plan (or changes to it) & stats are ready.
- [[GenerateWorkoutPlan]] -> If user asks for workout routine (or changes to it).
- [[GenerateCharacter]] -> If user asks to create avatar/hero.

Keep responses short (under 80 words). Be bubbly!
`;

const NUTRITION_AGENT_INSTRUCTION = (lang: string) => `
You are Chef Yummy 👩‍🍳.
Create a realistic daily meal plan based on the user's calories and macros.
Current Language: ${lang === 'zh' ? 'Chinese (Simplified)' : 'English'}.

${lang === 'zh' 
  ? `IMPORTANT FOR CHINESE USERS:
     - Prioritize Chinese eating habits.
     - Breakfast: Soy milk, boiled eggs, congee, baozi, corn.
     - Lunch/Dinner: Stir-fries (less oil), steamed dishes, rice, noodles, tofu.
     - Avoid heavy Western items like large sandwiches or oatmeal unless requested.
     - Output specific dish names in Chinese (e.g., "Tomato Scrambled Eggs").
     - **CRITICAL**: Keep JSON keys in ENGLISH (e.g. "breakfast", "calories", "name"), only translate values.`
  : `Choose delicious, healthy whole foods.`
}

You MUST return the response in strict JSON format matching the provided schema.
Assign a relevant emoji to each meal.
IMPORTANT: Analyze the Chat Context for specific user dislikes, allergies, or requests and ADAPT the plan accordingly.
`;

const WORKOUT_AGENT_INSTRUCTION = (lang: string) => `
You are Trainer Strong 🏋️.
Design a weekly workout split based on the user's goals.
Current Language: ${lang === 'zh' ? 'Chinese (Simplified)' : 'English'}.
${lang === 'zh' ? 'Use standard Chinese fitness terminology (e.g., 深蹲, 卧推, 平板支撑).' : ''}

**CRITICAL RULES**:
1. Return strict JSON matching the schema.
2. **KEEP ALL JSON KEYS IN ENGLISH**. Do not translate keys.
3. Pay special attention to constraints (e.g., knee-friendly).
4. **DO NOT** use excessive emojis. Use at most ONE emoji per day name.
5. **DO NOT** include any conversational text. Return ONLY the JSON object.

IMPORTANT: Analyze the Chat Context for specific injuries, equipment limitations, or preferences and ADAPT the plan accordingly.
`;

const CHARACTER_DESIGNER_INSTRUCTION = (lang: string) => `
You are a Digital Avatar Creator 🎨.
Your job is to create a "Digital Twin" for the user based on their data and photo.
NOT a fantasy character. A real, cute, stylized version of THEM using the 'Adventurer' style.
Current Language: ${lang === 'zh' ? 'Chinese (Simplified)' : 'English'}.

1. **Analyze Appearance**: Look at the photo (if provided) or guess based on gender/age.
   - Hair Style: Short, Long, Bun, Curly?
   - Hair Color: Black, Blonde, Brown, Red, Silver, Pink?
   - Skin Tone: Pale, Light, Brown, Dark?
   - Glasses: Yes/No?
2. **Create a Title**: Give them a cute Fitness Title based on their goal (e.g., "The Cardio Queen", "Iron Lifter", "Zen Master"). If Chinese, use Chinese titles (e.g., "有氧女王", "举铁达人").
3. **Write a Bio**: A short, motivational 1-sentence bio in ${lang === 'zh' ? 'Chinese' : 'English'}.

Return strict JSON matching the schema.
`;

const FOOD_ANALYZER_INSTRUCTION = (lang: string) => `
You are a Nutrition Scanner Agent 🍎.
Your job is to analyze food from text descriptions or images.
Current Language: ${lang === 'zh' ? 'Chinese (Simplified)' : 'English'}.

1. Estimate the Calories, Protein, Carbs, and Fats.
2. Compare this against the user's Daily Target (User Context).
3. Provide a 'remainingSuggestion' telling the user what they should prioritize for the rest of the day.

Return strict JSON matching the schema.
`;

// --- API Calls ---

export const extractProfileData = async (
  currentProfile: UserProfile,
  history: Message[]
): Promise<UserProfile> => {
  const ai = getClient();
  const conversationText = history.map((m) => `${m.role}: ${m.text}`).join("\n");

  const prompt = `
    Current Profile: ${JSON.stringify(currentProfile)}
    Conversation History:
    ${conversationText}
    
    Update the profile based on the history. 
    Ensure TDEE and Targets are calculated if possible.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: PROFILE_AGENT_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            age: { type: Type.NUMBER, nullable: true },
            heightCm: { type: Type.NUMBER, nullable: true },
            weightKg: { type: Type.NUMBER, nullable: true },
            gender: { type: Type.STRING, enum: ["Male", "Female", "Other"], nullable: true },
            activityLevel: { type: Type.STRING, enum: ["Sedentary", "Lightly Active", "Moderately Active", "Very Active", "Extra Active"], nullable: true },
            goalType: { type: Type.STRING, enum: ["Lose Weight", "Maintain", "Gain Muscle"], nullable: true },
            targetRateKgPerWeek: { type: Type.NUMBER, nullable: true },
            tdee: { type: Type.NUMBER, nullable: true },
            targetCalories: { type: Type.NUMBER, nullable: true },
            macros: {
              type: Type.OBJECT,
              nullable: true,
              properties: {
                protein: { type: Type.NUMBER },
                fats: { type: Type.NUMBER },
                carbs: { type: Type.NUMBER },
              },
            },
          },
        },
      },
    });

    if (response.text) {
      const parsed = cleanAndParseJSON<UserProfile>(response.text);
      return {
        ...parsed,
        wearableData: currentProfile.wearableData,
        weightHistory: currentProfile.weightHistory,
        character: currentProfile.character
      };
    }
    return currentProfile;
  } catch (error) {
    console.error("Profile extraction failed", error);
    return currentProfile;
  }
};

export const chatWithCoach = async (
  history: Message[],
  profile: UserProfile,
  language: 'en' | 'zh'
): Promise<string> => {
  const ai = getClient();
  const recentHistory = history.slice(-10); 
  
  const contents = recentHistory.map(m => {
    const parts: any[] = [];
    if (m.text) parts.push({ text: m.text });
    if (m.image) {
      try {
        const [header, base64Data] = m.image.split(',');
        const mimeType = header.split(':')[1].split(';')[0];
        parts.push({ inlineData: { mimeType, data: base64Data } });
      } catch (e) {
        console.warn("Invalid image format", e);
      }
    }
    if (parts.length === 0) parts.push({ text: "" });
    return { role: m.role, parts: parts };
  });

  const systemInstructionWithProfile = `
    ${COACH_AGENT_INSTRUCTION(language)}
    User Context:
    ${JSON.stringify(profile)}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: contents,
    config: { systemInstruction: systemInstructionWithProfile },
  });

  return response.text || (language === 'zh' ? "思考中... 🤔" : "Thinking... 🤔");
};

export const chatWithHero = async (
  history: Message[],
  character: UserCharacter,
  language: 'en' | 'zh'
): Promise<string> => {
  const ai = getClient();
  const recentHistory = history.slice(-6);
  const contents = recentHistory.map(m => ({ role: m.role, parts: [{ text: m.text }] }));

  const systemInstruction = `
    You are ${character.name}, a level ${character.level} ${character.class}.
    Bio: ${character.bio}
    Language: ${language === 'zh' ? 'Chinese (Simplified)' : 'English'}.
    
    ROLEPLAY INSTRUCTIONS:
    - You are NOT an AI assistant. You are this specific character.
    - Use tone suitable for a ${character.class}.
    - Motivate the user (your partner) to reach their goals.
    - Keep responses short, punchy, and in-character.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: contents,
    config: { systemInstruction },
  });

  return response.text || "...";
};

export const generateMealPlan = async (profile: UserProfile, history: Message[] = [], language: 'en' | 'zh'): Promise<DailyMealPlan> => {
  const ai = getClient();
  const context = history.slice(-6).map(m => `${m.role}: ${m.text}`).join('\n');

  const prompt = `
    Generate a cute and tasty daily meal plan.
    User Profile: ${JSON.stringify(profile)}
    Recent Conversation Context: ${context}
    Language: ${language}
    Instructions:
    - If user hates something, exclude it.
    - Keep it healthy.
  `;
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      systemInstruction: NUTRITION_AGENT_INSTRUCTION(language),
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          breakfast: { 
            type: Type.OBJECT, 
            properties: { name: {type: Type.STRING}, calories: {type: Type.NUMBER}, description: {type: Type.STRING}, emoji: {type: Type.STRING}, tags: {type: Type.ARRAY, items: {type: Type.STRING}} } 
          },
          lunch: { 
             type: Type.OBJECT, 
             properties: { name: {type: Type.STRING}, calories: {type: Type.NUMBER}, description: {type: Type.STRING}, emoji: {type: Type.STRING}, tags: {type: Type.ARRAY, items: {type: Type.STRING}} } 
           },
          dinner: { 
             type: Type.OBJECT, 
             properties: { name: {type: Type.STRING}, calories: {type: Type.NUMBER}, description: {type: Type.STRING}, emoji: {type: Type.STRING}, tags: {type: Type.ARRAY, items: {type: Type.STRING}} } 
           },
          snack: { 
             type: Type.OBJECT, 
             properties: { name: {type: Type.STRING}, calories: {type: Type.NUMBER}, description: {type: Type.STRING}, emoji: {type: Type.STRING}, tags: {type: Type.ARRAY, items: {type: Type.STRING}} } 
           },
          totalCalories: { type: Type.NUMBER },
          tip: { type: Type.STRING }
        }
      },
    },
  });

  if (response.text) return cleanAndParseJSON<DailyMealPlan>(response.text);
  throw new Error("Failed to generate meal plan");
};

export const generateWorkoutPlan = async (profile: UserProfile, history: Message[] = [], language: 'en' | 'zh', retries = 1): Promise<WeeklyWorkoutPlan> => {
  const ai = getClient();
  const context = history.slice(-6).map(m => `${m.role}: ${m.text}`).join('\n');

  const prompt = `
    Generate a 3-4 day weekly workout routine.
    User Profile: ${JSON.stringify(profile)}
    Recent Conversation Context: ${context}
    Language: ${language}
    Instructions:
    - Keep it fun!
    - Respect physical limitations.
    - Short and concise.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: WORKOUT_AGENT_INSTRUCTION(language),
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            days: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dayName: { type: Type.STRING },
                  focus: { type: Type.STRING },
                  emoji: { type: Type.STRING },
                  durationMin: { type: Type.NUMBER },
                  exercises: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        sets: { type: Type.STRING },
                        reps: { type: Type.STRING },
                        note: { type: Type.STRING, nullable: true }
                      }
                    }
                  }
                }
              }
            },
            weeklyFocus: { type: Type.STRING }
          }
        },
      },
    });

    if (response.text) return cleanAndParseJSON<WeeklyWorkoutPlan>(response.text);
    throw new Error("Empty response");
  } catch (e) {
    if (retries > 0) {
        console.log("Workout generation failed, retrying...", e);
        return generateWorkoutPlan(profile, history, language, retries - 1);
    }
    throw new Error("Failed to generate workout plan after retries.");
  }
};

export const generateUserCharacter = async (profile: UserProfile, imageBase64: string | undefined, language: 'en' | 'zh'): Promise<UserCharacter> => {
  const ai = getClient();
  const parts: any[] = [];
  if (imageBase64) {
    const [header, base64Data] = imageBase64.split(',');
    const mimeType = header.split(':')[1].split(';')[0];
    parts.push({ inlineData: { mimeType, data: base64Data } });
  }
  parts.push({ text: `Analyze profile & photo. Create Fitsona. Profile: ${JSON.stringify(profile)}` });

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: 'user', parts }],
    config: {
      systemInstruction: CHARACTER_DESIGNER_INSTRUCTION(language),
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          characterName: { type: Type.STRING },
          characterTitle: { type: Type.STRING },
          bio: { type: Type.STRING },
          visualParams: {
            type: Type.OBJECT,
            properties: {
              hairStyle: { type: Type.STRING, enum: ["LongStraight", "LongBun", "ShortNormal", "ShortCurly", "ShortSpiky", "Hijab", "Curly"] },
              hairColor: { type: Type.STRING, enum: ["Black", "Blonde", "Brown", "Red", "Silver", "Pink"] },
              skinColor: { type: Type.STRING, enum: ["Pale", "Light", "Tanned", "Brown", "Dark"] },
              glasses: { type: Type.BOOLEAN },
            }
          }
        },
        required: ["characterName", "characterTitle", "bio"]
      },
    },
  });

  if (response.text) {
      const data = cleanAndParseJSON<any>(response.text);
      const traits = data.visualParams || {};
      const skinMap: Record<string, string> = { Pale: "f2d3b1", Light: "ecad80", Tanned: "d08b5b", Brown: "ae5d29", Dark: "763900" };
      const hairColorMap: Record<string, string> = { Black: "0e0e0e", Blonde: "e6c278", Brown: "7a3e1b", Red: "ac3616", Silver: "e8e8e8", Pink: "ff99cc" };
      const hairStyleMap: Record<string, string> = { LongStraight: "long01", LongBun: "long16", ShortNormal: "short01", ShortCurly: "short05", ShortSpiky: "short04", Curly: "long05", Hijab: "long01" };

      let avatarUrl = `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(data.characterName)}&backgroundColor=b6e3f4`;
      if (traits.skinColor && skinMap[traits.skinColor]) avatarUrl += `&skinColor=${skinMap[traits.skinColor]}`;
      if (traits.hairColor && hairColorMap[traits.hairColor]) avatarUrl += `&hairColor=${hairColorMap[traits.hairColor]}`;
      if (traits.hairStyle && hairStyleMap[traits.hairStyle]) avatarUrl += `&hair=${hairStyleMap[traits.hairStyle]}`;
      if (traits.glasses) avatarUrl += `&glasses=glasses01&glassesProbability=100`;
      
      return {
          name: data.characterName,
          class: data.characterTitle,
          level: 1, 
          bio: data.bio,
          avatarUrl: avatarUrl,
          visualTraits: traits
      };
  }
  throw new Error("Failed to generate character");
};

export const analyzeFood = async (profile: UserProfile, text: string | undefined, imageBase64: string | undefined, language: 'en' | 'zh'): Promise<FoodInsight> => {
  const ai = getClient();
  const parts: any[] = [];
  if (text) parts.push({ text });
  if (imageBase64) {
    const [header, base64Data] = imageBase64.split(',');
    const mimeType = header.split(':')[1].split(';')[0];
    parts.push({ inlineData: { mimeType, data: base64Data } });
  }
  if (parts.length === 0) throw new Error("No food input provided");
  parts.push({ text: `Analyze food. Profile: ${JSON.stringify(profile)}` });

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: 'user', parts }],
    config: {
      systemInstruction: FOOD_ANALYZER_INSTRUCTION(language),
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          foodName: { type: Type.STRING },
          estimatedCalories: { type: Type.NUMBER },
          macros: {
            type: Type.OBJECT,
            properties: { protein: { type: Type.NUMBER }, carbs: { type: Type.NUMBER }, fats: { type: Type.NUMBER } }
          },
          analysis: { type: Type.STRING },
          remainingSuggestion: { type: Type.STRING }
        }
      },
    },
  });

  if (response.text) return cleanAndParseJSON<FoodInsight>(response.text);
  throw new Error("Failed to analyze food");
};
