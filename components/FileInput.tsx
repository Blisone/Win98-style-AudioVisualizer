
import React from 'react';

interface FileInputProps {
  onFileSelected: (file: File) => void;
}

export const FileInput: React.FC<FileInputProps> = ({ onFileSelected }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div className="flex flex-col gap-2 p-1 bg-[#D1D1F0]">
      <div className="flex items-center gap-2">
        <label className="text-xs font-bold w-24 text-indigo-900">LOAD TRACK:</label>
        <div className="relative flex-grow">
          <input 
            type="file" 
            accept="audio/mp3,audio/*"
            onChange={handleFileChange}
            id="file-upload"
            className="hidden"
          />
          <label 
            htmlFor="file-upload"
            className="block text-[11px] bg-white border border-indigo-400 p-1 px-3 text-indigo-900 cursor-pointer hover:bg-indigo-50 active:bg-indigo-100 truncate shadow-[inset_1px_1px_#B0B0D0,inset_-1px_-1px_#fff]"
          >
            Click here to select an audio file...
          </label>
        </div>
      </div>
      <p className="text-[9px] text-indigo-600 italic px-2">
        Supported formats: MP3, WAV, OGG. Direct file analysis ensures zero lag.
      </p>
    </div>
  );
};
