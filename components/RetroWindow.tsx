
import React from 'react';

interface RetroWindowProps {
  title: string;
  children: React.ReactNode;
  onClose?: () => void;
  className?: string;
}

export const RetroWindow: React.FC<RetroWindowProps> = ({ title, children, onClose, className = '' }) => {
  return (
    <div className={`bg-[#D1D1F0] p-[4px] border-2 border-t-white border-l-white border-b-indigo-900 border-r-indigo-900 ${className}`}>
      {/* Title Bar - Indigo gradient */}
      <div className="bg-gradient-to-r from-[#1A1A40] via-[#483D8B] to-[#1A1A40] p-1 flex items-center justify-between select-none shadow-[inset_1px_1px_rgba(255,255,255,0.3)]">
        <div className="flex items-center gap-2">
           <span className="text-white text-xs font-bold px-1 flex items-center gap-1 drop-shadow-sm">
             <span className="text-sm">🎧</span> {title}
           </span>
        </div>
        <div className="flex items-center gap-[2px]">
          <WindowButton label="_" />
          <WindowButton label="□" />
          <WindowButton label="X" onClick={onClose} />
        </div>
      </div>
      
      {/* Menu bar - Lavender themed with Darker Lavender bottom border */}
      <div className="flex gap-4 px-2 py-0.5 text-[11px] border-b-2 border-[#A5A5FF] mb-1 text-indigo-900">
        <span className="hover:bg-indigo-700 hover:text-white cursor-default px-1 transition-colors">File</span>
        <span className="hover:bg-indigo-700 hover:text-white cursor-default px-1 transition-colors">View</span>
        <span className="hover:bg-indigo-700 hover:text-white cursor-default px-1 transition-colors">Options</span>
        <span className="hover:bg-indigo-700 hover:text-white cursor-default px-1 transition-colors">Help</span>
      </div>

      {/* Content Area */}
      <div className="p-3 bg-[#D1D1F0] border-t border-white shadow-sm">
        {children}
      </div>
    </div>
  );
};

const WindowButton: React.FC<{ label: string; onClick?: () => void }> = ({ label, onClick }) => (
  <button 
    onClick={onClick}
    className="w-[16px] h-[14px] bg-[#D1D1F0] border-t-white border-l-white border-b-indigo-900 border-r-indigo-900 border flex items-center justify-center text-[10px] font-bold pb-1 hover:bg-[#E8E8FF] active:border-b-white active:border-r-white active:border-t-indigo-900 active:border-l-indigo-900 shadow-sm text-indigo-900"
  >
    {label}
  </button>
);
