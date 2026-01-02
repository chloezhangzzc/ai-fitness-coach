
export enum AgentType {
  COACH = 'Coach',
  PROFILE = 'Profile & Goal',
  NUTRITION = 'Nutrition Planner',
  WORKOUT = 'Workout Planner',
  FOOD_ANALYZER = 'Calorie Scanner',
  HERO = 'Hero'
}

export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female',
  OTHER = 'Other'
}

export enum ActivityLevel {
  SEDENTARY = 'Sedentary',
  LIGHTLY_ACTIVE = 'Lightly Active',
  MODERATELY_ACTIVE = 'Moderately Active',
  VERY_ACTIVE = 'Very Active',
  EXTRA_ACTIVE = 'Extra Active'
}

export enum GoalType {
  LOSE_WEIGHT = 'Lose Weight',
  MAINTAIN = 'Maintain',
  GAIN_MUSCLE = 'Gain Muscle'
}

export interface WearableData {
  steps: number;
  activeMinutes: number;
  restingHeartRate: number;
  sleepHours: number;
  lastSync: number;
  isConnected: boolean;
}

export interface WeightEntry {
  date: number;
  weight: number;
}

export interface UserCharacter {
  name: string;
  class: string; // e.g. "Sprint Master", "Yoga Specialist"
  level: number;
  bio: string;
  avatarUrl: string;
  visualTraits?: {
    hairStyle?: string;
    hairColor?: string;
    skinColor?: string;
    glasses?: boolean;
    facialHair?: string;
  };
}

export interface UserProfile {
  age?: number;
  heightCm?: number;
  weightKg?: number;
  gender?: Gender;
  activityLevel?: ActivityLevel;
  goalType?: GoalType;
  targetRateKgPerWeek?: number;
  tdee?: number;
  targetCalories?: number;
  macros?: {
    protein: number;
    fats: number;
    carbs: number;
  };
  wearableData?: WearableData;
  weightHistory?: WeightEntry[];
  character?: UserCharacter;
}

// --- Visual Plan Types ---

export interface MealItem {
  name: string;
  calories: number;
  description: string;
  emoji: string;
  tags: string[]; // e.g., "High Protein", "Quick"
}

export interface DailyMealPlan {
  breakfast: MealItem;
  lunch: MealItem;
  dinner: MealItem;
  snack: MealItem;
  totalCalories: number;
  tip: string;
}

export interface Exercise {
  name: string;
  sets: string;
  reps: string;
  note?: string;
}

export interface WorkoutDay {
  dayName: string; // "Day 1", "Monday"
  focus: string; // "Legs & Glutes", "Active Recovery"
  emoji: string;
  durationMin: number;
  exercises: Exercise[];
}

export interface WeeklyWorkoutPlan {
  days: WorkoutDay[];
  weeklyFocus: string;
}

export interface FoodInsight {
  foodName: string;
  estimatedCalories: number;
  macros: {
    protein: number;
    carbs: number;
    fats: number;
  };
  analysis: string; // "High in protein, good for recovery!"
  remainingSuggestion: string; // "You have 1200kcal left. For dinner, try..."
}

// -------------------------

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string; // Fallback text or simple chat
  agent?: AgentType;
  timestamp: number;
  isThinking?: boolean;
  image?: string; // Base64 data URI
  senderAvatarUrl?: string; // Custom avatar for the sender (e.g. Hero)
  
  // Structured Content for Rich UI
  mealPlan?: DailyMealPlan;
  workoutPlan?: WeeklyWorkoutPlan;
  foodInsight?: FoodInsight;
  userCharacter?: UserCharacter; // For the unlock card
}

export interface ChatState {
  messages: Message[];
  isTyping: boolean;
  activeAgent: AgentType | null;
}
