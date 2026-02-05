
import React from 'react';

const EmergencyBanner: React.FC = () => {
  return (
    <div className="bg-red-600 border-b border-red-700 px-4 py-3 flex items-center justify-between shadow-lg z-50">
      <div className="flex items-center gap-3 text-white text-xs md:text-sm font-bold uppercase tracking-tight">
        <div className="bg-white/20 p-2 rounded-full">
          <i className="fa-solid fa-triangle-exclamation text-white animate-pulse"></i>
        </div>
        <span className="leading-tight">
          Life-threatening emergency?<br className="md:hidden" /> Call services immediately.
        </span>
      </div>
      <a 
        href="tel:911" 
        className="bg-white text-red-600 px-5 py-2 rounded-full text-xs font-black shadow-xl hover:bg-red-50 transition-all active:scale-95 flex items-center gap-2"
      >
        <i className="fa-solid fa-phone-flip"></i>
        DIAL 911 NOW
      </a>
    </div>
  );
};

export default EmergencyBanner;
