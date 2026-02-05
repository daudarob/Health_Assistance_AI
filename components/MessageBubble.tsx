
import React from 'react';
import { Message } from '../types';

interface MessageBubbleProps {
  message: Message;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const disclaimerText = "This is not medical advice. Please consult a qualified healthcare professional.";
  
  // Clean up streaming markers or formatting
  const parts = message.text.split(disclaimerText);

  return (
    <div className={`flex w-full mb-4 ${isUser ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-1 duration-200`}>
      <div
        className={`max-w-[85%] px-5 py-3.5 rounded-3xl shadow-sm relative transition-all ${
          message.isStreaming ? 'opacity-70 border-dashed border-blue-300' : ''
        } ${
          isUser
            ? 'bg-blue-600 text-white rounded-br-none'
            : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
        }`}
      >
        {!isUser && !message.isStreaming && (
          <div className="flex items-center gap-1.5 mb-1.5">
            <div className="w-4 h-4 bg-blue-100 rounded-full flex items-center justify-center">
              <i className="fa-solid fa-user-doctor text-[8px] text-blue-600"></i>
            </div>
            <span className="text-[8px] font-bold uppercase tracking-wider text-blue-600">HealthGuard AI</span>
            {message.isLive && (
              <span className="ml-2 text-[7px] font-bold text-green-600 uppercase tracking-wider bg-green-100 px-2 py-1 rounded-full">
                Live Conversation
              </span>
            )}
          </div>
        )}
        
        <div className="whitespace-pre-wrap text-sm leading-relaxed font-medium">
          {parts.map((part, i) => (
            <React.Fragment key={i}>
              <span>{part}</span>
              {i < parts.length - 1 && (
                <div className={`my-2 p-2 rounded-lg border-l-2 text-[10px] font-bold ${
                  isUser ? 'bg-blue-700/50 border-blue-300 text-blue-50' : 'bg-blue-50 border-blue-600 text-blue-800'
                }`}>
                  <i className="fa-solid fa-shield-halved mr-1 opacity-70"></i>
                  {disclaimerText}
                </div>
              )}
            </React.Fragment>
          ))}
          {message.isStreaming && <span className="inline-block w-1.5 h-4 bg-blue-400 animate-pulse ml-1 align-middle"></span>}
        </div>

        {/* Enhanced Recommended Facilities Section */}
        {message.groundingLinks && message.groundingLinks.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Recommended Nairobi Facilities:</p>
            <div className="grid grid-cols-1 gap-2">
              {message.groundingLinks.map((link, idx) => (
                <a 
                  key={idx} 
                  href={link.uri} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="bg-slate-50 border border-slate-100 p-2 rounded-xl flex items-center justify-between hover:bg-blue-50 hover:border-blue-200 transition-all group"
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
                      <i className="fa-solid fa-location-dot text-[10px] text-blue-600"></i>
                    </div>
                    <span className="text-xs font-bold text-slate-700 truncate">{link.title}</span>
                  </div>
                  <i className="fa-solid fa-arrow-up-right-from-square text-[10px] text-slate-300 group-hover:text-blue-600"></i>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Enhanced Follow-up Questions Section */}
        {!isUser && message.text.includes("Could you tell me") && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">How to Answer:</p>
            <div className="grid grid-cols-1 gap-2 text-xs text-slate-600">
              <div className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">📍</span>
                <span>Be specific about location and timing</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">⏱️</span>
                <span>Mention when symptoms started and how long they last</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">📏</span>
                <span>Rate severity on a scale of 1-10</span>
              </div>
            </div>
          </div>
        )}

        <div className={`text-[8px] mt-2 opacity-40 flex justify-end items-center gap-1`}>
          {message.isLive ? (
            <>
              <i className="fa-solid fa-microphone-lines mr-1"></i>
              <span className="text-green-600 font-bold">Live</span>
            </>
          ) : (
            <i className="fa-regular fa-clock"></i>
          )}
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
