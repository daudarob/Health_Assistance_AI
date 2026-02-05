<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# HealthGuard Symptom Assistant

A secure AI-powered healthcare assistant specializing in Nairobi, Kenya. This app provides symptom analysis, medical guidance, and healthcare facility recommendations using Google's Gemini AI.

## Features

- **Secure Backend**: API keys are kept server-side, never exposed to the browser
- **Voice & Text Chat**: Real-time voice conversations and text messaging
- **Nairobi Healthcare Focus**: Specialized recommendations for healthcare facilities in Nairobi
- **Emergency Support**: Direct access to emergency services (911)
- **Safety-First**: Comprehensive safety checks and medical disclaimers

## Prerequisites

- Node.js (v16 or higher)
- A valid [Gemini API key](https://ai.google.dev/)

## Setup & Installation

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Get your Gemini API key:**
   - Visit [Google AI Studio](https://ai.google.dev/)
   - Create a new project or select existing one
   - Generate an API key
   - Copy the API key

3. **Configure the API key:**
   - Open `.env.local` file
   - Replace `YOUR_API_KEY_HERE` with your actual Gemini API key:
   ```
   GEMINI_API_KEY=your_actual_api_key_here
   ```

4. **Run the application:**
   ```bash
   npm run dev
   ```

   This will start both the backend server (port 3001) and frontend (port 3000).

5. **Access the app:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Health check: http://localhost:3001/health

## Project Structure

```
├── server/           # Backend server
│   └── index.js      # Express server with Gemini integration
├── src/
│   ├── components/   # React components
│   ├── services/     # API services
│   └── ...
├── .env.local        # Environment variables (API key)
└── package.json      # Dependencies and scripts
```

## API Endpoints

- `POST /api/chat` - Send chat messages to Gemini AI
- `GET /health` - Health check endpoint
- `POST /api/voice/start` - Start voice session (placeholder)
- `POST /api/voice/end` - End voice session (placeholder)

## Security

- API keys are stored server-side only
- CORS enabled for frontend communication
- Helmet.js for security headers
- Input validation and error handling
