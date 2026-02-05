import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

// Configure dotenv
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3005;

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Initialize Gemini AI (only if API key is provided)
let ai = null;
if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_API_KEY_HERE') {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
  });
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Check if AI is initialized
    if (!ai) {
      return res.status(503).json({
        error: 'AI service not configured. Please set up your Gemini API key in .env.local file.',
        setup_instructions: 'Visit https://ai.google.dev/ to get your API key, then update GEMINI_API_KEY in .env.local'
      });
    }

    // Prepare conversation history
    const contents = [
      ...history.map(h => ({
        role: h.role,
        parts: [{ text: h.text }]
      })),
      { role: 'user', parts: [{ text: message }] }
    ];

    // Nairobi, Kenya coordinates
    const NAIROBI_LAT = -1.2921;
    const NAIROBI_LNG = 36.8219;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
      config: {
        systemInstruction: `You are HealthGuard, an AI healthcare assistant specializing in Nairobi, Kenya. You provide medical guidance, symptom analysis, and healthcare facility recommendations.

Key guidelines:
- Always prioritize patient safety and emergency situations
- Recommend specific healthcare facilities in Nairobi when appropriate
- Provide evidence-based medical information
- Encourage professional medical consultation for serious conditions
- Be empathetic and supportive in your responses
- Include relevant safety disclaimers
- When suggesting facilities, recommend actual hospitals, clinics, and pharmacies in Nairobi

For emergencies: Always direct users to call emergency services (911) immediately.`,
        tools: [{ googleMaps: {} }, { googleSearch: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: {
              latitude: NAIROBI_LAT,
              longitude: NAIROBI_LNG
            }
          }
        }
      },
    });

    const text = response.text || "I'm sorry, I couldn't process that request. Please try again.";

    // Extract grounding links
    const links = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;

    if (chunks) {
      chunks.forEach((chunk) => {
        if (chunk.maps?.uri) {
          links.push({
            uri: chunk.maps.uri,
            title: chunk.maps.title || "View Medical Facility"
          });
        } else if (chunk.web?.uri) {
          links.push({
            uri: chunk.web.uri,
            title: chunk.web.title || "Read more"
          });
        }
      });
    }

    // Remove duplicates
    const uniqueLinks = links.length > 0
      ? Array.from(new Set(links.map(l => JSON.stringify(l)))).map(s => JSON.parse(s))
      : undefined;

    res.json({
      text,
      links: uniqueLinks,
      timestamp: Date.now()
    });

  } catch (error) {
    console.error('Chat API Error:', error);

    if (error.message?.includes('429')) {
      return res.status(429).json({
        error: 'Rate limit exceeded. Please wait a moment before trying again.'
      });
    }

    if (error.message?.includes('403') || error.message?.includes('API_KEY')) {
      return res.status(500).json({
        error: 'API configuration error. Please check your API key.'
      });
    }

    res.status(500).json({
      error: 'Something went wrong. Please try again later.'
    });
  }
});

// Voice session endpoint (placeholder for future implementation)
app.post('/api/voice/start', (req, res) => {
  res.json({
    sessionId: 'placeholder-session-id',
    message: 'Voice functionality not yet implemented on backend'
  });
});

app.post('/api/voice/end', (req, res) => {
  res.json({ success: true });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 HealthGuard Backend Server running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/health`);
});

export default app;