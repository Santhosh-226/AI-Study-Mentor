# AI Study Mentor 🎓

An AI-powered study platform designed to help students learn smarter. Upload study materials, ask questions, generate quizzes, and organize your learning with AI assistance.

## 🚀 Features

- **AI Tutor:** Ask questions and get AI-generated explanations.
- **Document Processing:** Upload PDF study materials and extract useful content.
- **AI Study Planner:** Generate personalized study schedules.
- **Quiz Generator:** Create quizzes from learning materials and test your knowledge.
- **Quiz Practice:** Attempt quizzes and review your performance.
- **Flashcards:** Support active recall and revision.
- **Progress Tracking:** Monitor learning activity and performance.
- **Authentication:** Secure user login, registration, and password management.
- **Theme Customization:** Switch between light and dark modes.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, TypeScript |
| Styling | Tailwind CSS |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Storage | Supabase Storage |
| Serverless Backend | Supabase Edge Functions |
| AI Integration | Groq API |
| Version Control | Git, GitHub |

## 🏗️ Architecture

- **Frontend:** React application built with Vite.
- **Backend:** Supabase manages authentication, database operations, and file storage.
- **AI Services:** Supabase Edge Functions securely communicate with the Groq API.
- **Database:** PostgreSQL stores application and learning data.

## ⚙️ Getting Started

### Prerequisites

- Node.js and npm
- Git
- A Supabase project
- A Groq API key

### 1. Clone the repository

```bash
git clone https://github.com/Santhosh-226/AI-Study-Mentor.git
cd AI-Study-Mentor
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Never place your Groq API key or Supabase service-role key in frontend environment variables.

### 4. Configure Supabase

- Create a Supabase project.
- Configure the required database tables and migrations.
- Configure Supabase Authentication and Storage.
- Add the Groq API key as a Supabase Edge Function secret.

### 5. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## 🧪 Build and Quality Checks

Run the following commands:

```bash
npm run lint
npm run build
```

## 🔐 Security

- API secrets are handled through Supabase Edge Functions.
- Authentication is managed using Supabase Auth.
- Database access is protected using Row Level Security (RLS).
- Environment files containing secrets should never be committed to GitHub.

## 📂 Project Structure

```text
AI-Study-Mentor/
├── src/
│   ├── components/
│   ├── context/
│   ├── features/
│   ├── hooks/
│   ├── services/
│   └── App.tsx
├── supabase/
│   ├── functions/
│   ├── migrations/
│   └── config.toml
├── public/
├── .env.example
├── package.json
└── README.md
```

## 🔮 Future Improvements

- Enhanced learning analytics.
- More personalized AI recommendations.
- Additional assessment and revision tools.
- Improved mobile responsiveness.

## 👨‍💻 Author

**Santhosh K**

B.Tech – Artificial Intelligence and Machine Learning

Kongu Engineering College

## 📌 Repository

[AI Study Mentor – GitHub](https://github.com/Santhosh-226/AI-Study-Mentor)

---

*AI Study Mentor – Learn smarter, plan better, and improve continuously.*
