# AI Fitness Coach 💪

A multi-agent AI-powered fitness coaching application built with React and TypeScript. Get personalized fitness, nutrition, and workout plans powered by Google's Gemini AI.

## 🌟 Features

### Multi-Agent System
- **FitBuddy Coach**: Your main AI coach that guides your fitness journey
- **Profile & Goal Agent**: Extracts and manages your fitness profile data
- **Nutrition Planner (Chef Yummy)**: Creates personalized meal plans
- **Workout Planner (Trainer Strong)**: Designs custom workout routines
- **Calorie Scanner**: Analyzes food images to estimate calories and macros
- **Hero Creator**: Generates personalized virtual fitness characters

### Core Functionality
- 🤖 **Chat Interface**: Interactive conversation with your AI fitness coach
- 📊 **Profile Management**: Track age, height, weight, goals, and activity levels
- 🍽️ **Meal Planning**: Personalized daily meal plans with calorie and macro tracking
- 🏋️ **Workout Plans**: Weekly workout routines tailored to your goals
- 📸 **Food Analysis**: Upload food photos for instant calorie and nutrition analysis
- 📈 **Progress Tracking**: Weight history visualization with charts
- 🌍 **Bilingual Support**: English and Chinese (Simplified) language support
- 👤 **Virtual Hero**: Create and customize your fitness character/avatar

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript
- **Build Tool**: Vite
- **AI/ML**: Google Gemini AI (@google/genai)
- **Charts**: Recharts
- **Markdown**: react-markdown

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Google Gemini API Key ([Get one here](https://makersuite.google.com/app/apikey))

## 🚀 Getting Started

### Installation

1. Clone the repository:
```bash
git clone https://github.com/chloezhangzzc/ai-fitness-coach.git
cd ai-fitness-coach
```

2. Install dependencies:
```bash
npm install
```

3. Configure your API key:

Create a `.env.local` file in the root directory:
```env
GEMINI_API_KEY=your_api_key_here
```

Alternatively, if running in AI Studio, the API key selection will be handled automatically.

4. Start the development server:
```bash
npm run dev
```

5. Open your browser and navigate to the URL shown in the terminal (typically `http://localhost:5173`)

## 📁 Project Structure

```
ai-fitness-coach/
├── components/          # React components
│   ├── AgentBadge.tsx   # Agent type badge display
│   ├── Avatar.tsx       # Avatar component
│   ├── ChatMessage.tsx  # Chat message UI
│   ├── PlanRenderer.tsx # Meal/workout plan renderer
│   └── ProfilePanel.tsx # User profile panel
├── services/            # API services
│   └── gemini.ts        # Gemini AI service layer
├── App.tsx              # Main application component
├── types.ts             # TypeScript type definitions
├── index.tsx            # Application entry point
└── vite.config.ts       # Vite configuration
```

## 🎯 Usage

1. **Start a Conversation**: The AI coach will greet you and ask about your fitness goals
2. **Provide Your Profile**: Share your age, height, weight, activity level, and goals
3. **Get Personalized Plans**: Request meal plans or workout routines
4. **Track Progress**: Update your weight to see progress charts
5. **Analyze Food**: Upload food photos to get instant nutrition analysis
6. **Create Your Hero**: Generate a personalized virtual fitness character

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## 🎨 Features in Detail

### Profile Management
The app automatically extracts fitness-related information from your conversations, including:
- Age, Height, Weight
- Gender and Activity Level
- Fitness Goals (Lose Weight, Maintain, Gain Muscle)
- TDEE (Total Daily Energy Expenditure) calculation
- Target calories and macronutrient breakdown

### Meal Planning
Get personalized daily meal plans with:
- Breakfast, Lunch, Dinner, and Snack suggestions
- Calorie and macro breakdown
- Dietary tips and recommendations
- Customizable based on your goals and preferences

### Workout Planning
Receive weekly workout routines featuring:
- 3-4 day workout plans
- Exercise descriptions with sets and reps
- Duration estimates
- Focus areas (e.g., Legs & Glutes, Upper Body)
- Customized to your fitness level and goals

### Food Analysis
Upload photos of your meals to:
- Estimate calories
- Analyze macronutrients (protein, carbs, fats)
- Get nutrition insights
- Receive suggestions for remaining daily intake

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is private and proprietary.

## 🙏 Acknowledgments

- Built with [Google Gemini AI](https://deepmind.google/technologies/gemini/)
- UI components styled with modern CSS
- Charts powered by [Recharts](https://recharts.org/)

---

Made with ❤️ for fitness enthusiasts
