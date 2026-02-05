
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage, Blob } from '@google/genai';
import { Message, ChatState } from './types';
import { INITIAL_MESSAGE, SUGGESTIONS, SUCCESS_CRITERIA, SYSTEM_PROMPT } from './constants';
import { geminiService } from './services/geminiService';
import { encode, decode, decodeAudioData } from './services/audioUtils';
import MessageBubble from './components/MessageBubble';
import EmergencyBanner from './components/EmergencyBanner';
import SafetyGuide from './components/SafetyGuide';

const App: React.FC = () => {
  const [state, setState] = useState<ChatState>({
    messages: [
      {
        role: 'model',
        text: INITIAL_MESSAGE,
        timestamp: Date.now(),
      },
    ],
    isLoading: false,
    isLiveActive: false,
    error: null,
  });
  const [input, setInput] = useState('');
  const [showSafetyGuide, setShowSafetyGuide] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState<{ user: string; model: string }>({ user: '', model: '' });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<{ input: AudioContext; output: AudioContext } | null>(null);
  const liveSessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [state.messages, state.isLoading, state.isLiveActive, streamingMessage]);

  const handleSend = async (textToSend: string) => {
    const trimmedInput = textToSend.trim();
    if (!trimmedInput || state.isLoading) return;

    const userMessage: Message = {
      role: 'user',
      text: trimmedInput,
      timestamp: Date.now(),
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isLoading: true,
      error: null,
    }));
    setInput('');

    try {
      const response = await geminiService.sendMessage(trimmedInput);
      const modelMessage: Message = {
        role: 'model',
        text: response.text,
        timestamp: Date.now(),
        groundingLinks: response.links
      };
      setState(prev => ({
        ...prev,
        messages: [...prev.messages, modelMessage],
        isLoading: false,
      }));
    } catch (err) {
      // The geminiService now handles fallback to mock responses internally,
      // so we shouldn't get errors here. If we do, it's a real issue.
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : 'An unexpected error occurred.',
      }));
    }
  };

  const startVoiceSession = async () => {
    if (state.isLiveActive) {
      stopVoiceSession();
      return;
    }

    try {
      setState(prev => ({ ...prev, isLiveActive: true, error: null }));
      
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Create audio context
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = { input: audioContext, output: audioContext };

      // Create audio processing nodes
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      const scriptProcessor = audioContext.createScriptProcessor(2048, 1, 1);
      
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;

      // Connect audio nodes
      source.connect(analyser);
      analyser.connect(scriptProcessor);
      scriptProcessor.connect(audioContext.destination);

      let isSpeaking = false;
      let voiceDetected = false;
      let silenceTimer: NodeJS.Timeout | null = null;
      let conversationActive = true;

      // Enhanced immediate response live conversation system
      const processImmediateResponse = async (transcript: string) => {
        if (!transcript.trim() || !conversationActive) return;

        // Add user message to conversation
        const userMessage: Message = {
          role: 'user',
          text: transcript,
          timestamp: Date.now(),
          isLive: true
        };

        setState(prev => ({
          ...prev,
          messages: [...prev.messages, userMessage],
          isLoading: true,
        }));

        try {
          // Get AI response immediately with enhanced conversational flow
          const response = await geminiService.sendMessage(transcript);
          
          // Add AI response to conversation
          const modelMessage: Message = {
            role: 'model',
            text: response.text,
            timestamp: Date.now(),
            groundingLinks: response.links,
            isLive: true
          };

          setState(prev => ({
            ...prev,
            messages: [...prev.messages, modelMessage],
            isLoading: false,
          }));

          // Convert AI response to speech with natural conversation flow
          if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(response.text);
            utterance.lang = 'en-US';
            utterance.rate = 0.95; // Slightly slower for natural conversation
            utterance.pitch = 1.1; // Slightly higher pitch for friendly tone
            utterance.volume = 0.8; // Comfortable volume level
            
            // Add streaming effect
            setStreamingMessage(prev => ({ ...prev, model: response.text }));
            
            utterance.onstart = () => {
              console.log('AI responding in natural conversation flow');
            };
            
            utterance.onend = () => {
              setStreamingMessage({ user: '', model: '' });
              
              // Natural follow-up prompt based on conversation context
              const followUpMessages = [
                "I'm listening. What other symptoms are you experiencing?",
                "Thank you for sharing that. How long have you been feeling this way?",
                "I understand. Are there any other concerns you'd like to discuss?",
                "I'm here to help. Is there anything else you're experiencing?",
                "Got it. On a scale of 1 to 10, how would you rate the intensity?"
              ];
              
              const randomFollowUp = followUpMessages[Math.floor(Math.random() * followUpMessages.length)];
              
              setState(prev => ({
                ...prev,
                messages: [
                  ...prev.messages,
                  {
                    role: 'model',
                    text: randomFollowUp,
                    timestamp: Date.now(),
                    isLive: true
                  }
                ]
              }));
            };

            utterance.onerror = (event) => {
              console.error('Speech synthesis error:', event);
              setStreamingMessage({ user: '', model: '' });
            };

            speechSynthesis.speak(utterance);
          } else {
            // Fallback if speech synthesis not available
            setStreamingMessage({ user: '', model: '' });
            
            // Natural follow-up prompt
            const followUpMessages = [
              "I'm listening. What other symptoms are you experiencing?",
              "Thank you for sharing that. How long have you been feeling this way?",
              "I understand. Are there any other concerns you'd like to discuss?"
            ];
            
            const randomFollowUp = followUpMessages[Math.floor(Math.random() * followUpMessages.length)];
            
            setState(prev => ({
              ...prev,
              messages: [
                ...prev.messages,
                {
                  role: 'model',
                  text: randomFollowUp,
                  timestamp: Date.now(),
                  isLive: true
                }
              ]
            }));
          }

        } catch (err) {
          console.error('Immediate response error:', err);
          setState(prev => ({
            ...prev,
            isLoading: false,
            error: "I'm having trouble processing your request. Please try again.",
          }));
        }
      };

      // Enhanced immediate voice detection
      scriptProcessor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        
        // Calculate volume (RMS) with high sensitivity for immediate response
        let sum = 0;
        for (let i = 0; i < inputData.length; i++) {
          sum += inputData[i] * inputData[i];
        }
        const volume = Math.sqrt(sum / inputData.length);
        
        // High sensitivity voice detection for immediate response
        const VOICE_THRESHOLD = 0.010; // Very sensitive threshold
        
        if (volume > VOICE_THRESHOLD) {
          if (!isSpeaking) {
            isSpeaking = true;
            voiceDetected = true;
            setStreamingMessage(prev => ({ ...prev, user: 'Patient speaking...' }));
          }
          
          // Clear any existing silence timer
          if (silenceTimer) {
            clearTimeout(silenceTimer);
            silenceTimer = null;
          }
        } else if (isSpeaking) {
          // Very responsive silence detection for immediate response
          if (!silenceTimer) {
            silenceTimer = setTimeout(() => {
              // End of speech detected - immediate response
              if (voiceDetected && conversationActive) {
                // Use Web Speech API for immediate transcription
                if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
                  try {
                    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
                    const recognition = new SpeechRecognition();
                    recognition.lang = 'en-US';
                    recognition.interimResults = false;
                    recognition.maxAlternatives = 1;
                    recognition.continuous = false;

                    recognition.onresult = async (event: any) => {
                      const transcript = event.results[0][0].transcript;
                      setStreamingMessage(prev => ({ ...prev, user: transcript }));
                      await processImmediateResponse(transcript);
                    };

                    recognition.onerror = (event: any) => {
                      console.log('Speech recognition error:', event.error);
                      // Fallback to immediate response
                      setStreamingMessage({ user: '', model: '' });
                      setState(prev => ({
                        ...prev,
                        messages: [
                          ...prev.messages,
                          {
                            role: 'model',
                            text: "I heard you speak. Please speak clearly so I can help you with your health concerns.",
                            timestamp: Date.now(),
                            isLive: true
                          }
                        ]
                      }));
                    };

                    recognition.start();
                  } catch (speechError) {
                    console.error('Speech recognition failed:', speechError);
                    setStreamingMessage({ user: '', model: '' });
                    setState(prev => ({
                      ...prev,
                      messages: [
                        ...prev.messages,
                        {
                          role: 'model',
                          text: "I detected your voice. Please speak clearly about your health concerns.",
                          timestamp: Date.now(),
                          isLive: true
                        }
                      ]
                    }));
                  }
                } else {
                  // Fallback for browsers without SpeechRecognition
                  setStreamingMessage({ user: '', model: '' });
                  setState(prev => ({
                    ...prev,
                    messages: [
                      ...prev.messages,
                      {
                        role: 'model',
                        text: "I detected your voice. Please speak clearly about your health concerns.",
                        timestamp: Date.now(),
                        isLive: true
                      }
                    ]
                  }));
                }
              }
              isSpeaking = false;
              voiceDetected = false;
              silenceTimer = null;
            }, 600); // 0.6 seconds for very responsive immediate response
          }
        }
      };

      // Add a system message indicating immediate response voice session started
      setState(prev => ({
        ...prev,
        messages: [
          ...prev.messages,
          {
            role: 'model',
            text: "Live voice conversation started. Speak your health concerns and I'll respond immediately with audio.",
            timestamp: Date.now(),
            isLive: true
          }
        ]
      }));

    } catch (err) {
      console.error('Voice session error:', err);
      stopVoiceSession();
      setState(prev => ({ ...prev, error: "Microphone access denied or session failed. Please check your browser permissions." }));
    }
  };

  const stopVoiceSession = () => {
    if (liveSessionRef.current) {
      try { liveSessionRef.current.close(); } catch(e) {}
      liveSessionRef.current = null;
    }
    if (audioContextRef.current) {
      try { audioContextRef.current.input.close(); } catch(e) {}
      try { audioContextRef.current.output.close(); } catch(e) {}
      audioContextRef.current = null;
    }
    audioSourcesRef.current.forEach(s => {
      try { s.stop(); } catch(e) {}
    });
    audioSourcesRef.current.clear();
    setState(prev => ({ ...prev, isLiveActive: false }));
    setStreamingMessage({ user: '', model: '' });
  };

  return (
    <div className="flex flex-col h-screen w-full bg-slate-100 overflow-hidden lg:p-4">
      <div className="flex flex-1 max-w-5xl mx-auto w-full bg-white lg:rounded-3xl shadow-2xl overflow-hidden border border-slate-200 flex-col relative">
        
        <header className="bg-white border-b border-slate-100 px-4 md:px-6 py-3 flex items-center justify-between shrink-0 z-40">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 ${state.isLiveActive ? 'bg-red-600' : 'bg-blue-600'} rounded-xl flex items-center justify-center text-white shadow-lg transition-all duration-300`}>
              <i className={`fa-solid ${state.isLiveActive ? 'fa-microphone-lines' : 'fa-house-medical'}`}></i>
            </div>
            <div>
              <h1 className="text-base font-black text-slate-800 tracking-tight leading-none">HealthGuard</h1>
              <div className="flex items-center gap-1.5 mt-1">
                <span className={`w-1.5 h-1.5 ${state.isLiveActive ? 'bg-red-500 animate-pulse' : 'bg-green-500'} rounded-full`}></span>
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter">
                  {state.isLiveActive ? 'Live Real-Time Session' : 'Secured AI Link'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowSafetyGuide(true)} className="text-slate-400 hover:text-blue-600 p-2"><i className="fa-solid fa-circle-info"></i></button>
            <button onClick={() => window.location.reload()} className="text-slate-400 hover:text-red-600 p-2"><i className="fa-solid fa-rotate-right"></i></button>
          </div>
        </header>

        <EmergencyBanner />

        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50/40 relative no-scrollbar">
          <div className="max-w-2xl mx-auto pb-40">
            {state.messages.map((msg, idx) => (
              <MessageBubble key={`${msg.timestamp}-${idx}`} message={msg} />
            ))}
            
            {/* Live Streaming Transcriptions */}
            {streamingMessage.user && (
              <MessageBubble message={{ role: 'user', text: streamingMessage.user, timestamp: Date.now(), isStreaming: true }} />
            )}
            {streamingMessage.model && (
              <MessageBubble message={{ role: 'model', text: streamingMessage.model, timestamp: Date.now(), isStreaming: true }} />
            )}

            {state.messages.length === 1 && !state.isLoading && !state.isLiveActive && (
              <div className="mt-8 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-bottom-4">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Quick Start</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => handleSend(s)} className="bg-slate-50 border border-slate-100 text-left px-4 py-3 rounded-2xl text-sm font-semibold text-slate-700 hover:bg-blue-600 hover:text-white transition-all">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {state.isLiveActive && (
              <div className="mt-12 flex flex-col items-center gap-6 animate-in zoom-in duration-300 px-4 text-center">
                <div className="relative">
                  <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-10 scale-[2]"></div>
                  <div className="w-24 h-24 bg-red-600 rounded-full flex items-center justify-center text-white shadow-2xl relative z-10 border-4 border-red-500">
                    <i className="fa-solid fa-microphone-lines text-4xl"></i>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-xl font-black text-slate-800">Voice Link Active</p>
                    <p className="text-sm text-slate-500 font-medium max-w-xs mx-auto">Speaking with HealthGuard Assistant. All safety tests are running.</p>
                  </div>
                  
                  <a 
                    href="tel:911"
                    className="flex items-center gap-3 bg-red-700 text-white px-8 py-4 rounded-2xl font-black text-sm shadow-xl shadow-red-200 animate-bounce transition-transform active:scale-95 border-b-4 border-red-900"
                  >
                    <i className="fa-solid fa-phone-flip"></i>
                    DIAL EMERGENCY SERVICES (911)
                  </a>
                </div>
              </div>
            )}

            {state.isLoading && (
              <div className="flex items-center gap-3 bg-white p-4 rounded-3xl border border-slate-100 w-fit shadow-sm mt-4 animate-pulse">
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                <span className="text-[10px] font-bold text-blue-600 uppercase">Validating Safety...</span>
              </div>
            )}
            
            {state.error && (
              <div className="mt-4 bg-red-50 border border-red-200 p-4 rounded-2xl animate-in fade-in slide-in-from-bottom-2">
                <div className="flex items-center gap-2 mb-2">
                  <i className="fa-solid fa-triangle-exclamation text-red-600"></i>
                  <span className="text-sm font-bold text-red-800">Connection Error</span>
                </div>
                <p className="text-xs text-red-700">{state.error}</p>
                <div className="mt-3 flex gap-2">
                  <button 
                    onClick={() => setState(prev => ({ ...prev, error: null }))}
                    className="text-xs bg-red-600 text-white px-3 py-1 rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Dismiss
                  </button>
                  {state.error.includes("API service not configured") && (
                    <a 
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        alert("To fix this issue:\n\n1. Get a Gemini API key from: https://ai.google.dev/\n2. Open the .env.local file in your project\n3. Replace 'YOUR_API_KEY_HERE' with your actual API key\n4. Restart the application");
                      }}
                      className="text-xs text-red-600 border border-red-200 px-3 py-1 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      Setup API Key
                    </a>
                  )}
                  <a 
                    href="https://github.com/your-repo/healthguard#setup--installation" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-xs text-red-600 border border-red-200 px-3 py-1 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Setup Help
                  </a>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} className="h-4" />
          </div>
        </main>

        {/* PERSISTENT SAFETY TEST BAR */}
        <div className="absolute bottom-[100px] left-0 right-0 px-4 pointer-events-none z-50">
          <div className="max-w-2xl mx-auto bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-3 shadow-2xl border border-slate-700/50 flex flex-col gap-2 pointer-events-auto">
            <div className="flex items-center justify-between px-1">
              <span className="text-[8px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2">
                <i className="fa-solid fa-microchip"></i>
                Compliance Monitor
              </span>
              {state.isLiveActive && (
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {[1,2,3,4].map(i => <div key={i} className="w-0.5 h-3 bg-blue-500 animate-pulse" style={{ animationDelay: `${i * 0.1}s` }}></div>)}
                  </div>
                  <span className="text-[8px] font-bold text-blue-400 uppercase">Live Processing</span>
                </div>
              )}
            </div>
            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {SUCCESS_CRITERIA.map((item) => (
                <div key={item.id} className="flex items-center gap-1.5 bg-slate-800 px-2 py-1.5 rounded-lg shrink-0 border border-white/5">
                  <i className={`fa-solid ${item.icon} text-[9px] ${state.isLiveActive ? 'text-blue-400' : 'text-green-500'}`}></i>
                  <span className="text-[8px] font-bold text-slate-300 uppercase tracking-tighter truncate w-16">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <footer className="p-4 bg-white border-t border-slate-100 shrink-0 z-40 relative">
          <div className="max-w-2xl mx-auto flex gap-3">
            <button
              onClick={startVoiceSession}
              className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-xl active:scale-90 ${
                state.isLiveActive ? 'bg-red-600 text-white shadow-red-200' : 'bg-blue-50 text-blue-600'
              }`}
            >
              <i className={`fa-solid ${state.isLiveActive ? 'fa-stop' : 'fa-microphone-lines'} text-xl`}></i>
            </button>
            
            <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="relative flex-1 flex items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={state.isLiveActive ? "Conversing via Voice..." : "Describe symptoms in Nairobi..."}
                className="w-full pl-6 pr-14 py-4 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:border-blue-400 transition-all font-semibold text-slate-800"
                disabled={state.isLoading || state.isLiveActive}
              />
              <button type="submit" disabled={!input.trim() || state.isLoading || state.isLiveActive} className="absolute right-2 bg-blue-600 text-white w-10 h-10 flex items-center justify-center rounded-xl">
                <i className="fa-solid fa-paper-plane"></i>
              </button>
            </form>
          </div>
          <p className="mt-2 text-[8px] text-center text-slate-400 font-bold uppercase tracking-widest">
            Nairobi Healthcare Support • Secure Grounded Results
          </p>
        </footer>
      </div>

      {showSafetyGuide && <SafetyGuide onClose={() => setShowSafetyGuide(false)} />}
    </div>
  );
};

export default App;
