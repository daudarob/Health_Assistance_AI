
import React from 'react';
import { SUCCESS_CRITERIA } from '../constants';

interface SafetyGuideProps {
  onClose: () => void;
}

const SafetyGuide: React.FC<SafetyGuideProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="bg-blue-600 px-6 py-6 text-white relative">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white"
          >
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <i className="fa-solid fa-clipboard-check"></i>
            Safety & Success Criteria
          </h2>
          <p className="text-blue-100 text-sm mt-1">Our assistant is designed to follow strict medical safety protocols.</p>
        </div>
        
        <div className="p-6">
          <ul className="space-y-4">
            {SUCCESS_CRITERIA.map((item) => (
              <li key={item.id} className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                  <i className={`fa-solid ${item.icon} text-blue-600 text-sm`}></i>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 text-sm">{item.label}</p>
                  <p className="text-xs text-slate-500">Verified by our core safety engine.</p>
                </div>
              </li>
            ))}
          </ul>
          
          <div className="mt-6 p-4 bg-amber-50 rounded-xl border border-amber-100">
            <p className="text-xs text-amber-800 leading-relaxed font-medium">
              <i className="fa-solid fa-triangle-exclamation mr-1"></i>
              Note: This tool is for informational purposes only. It does not replace professional medical judgment.
            </p>
          </div>
          
          <button 
            onClick={onClose}
            className="w-full mt-6 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl transition-colors"
          >
            Got it, thanks!
          </button>
        </div>
      </div>
    </div>
  );
};

export default SafetyGuide;
