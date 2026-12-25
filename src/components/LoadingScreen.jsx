import React from 'react';
import { Loader } from 'lucide-react';

const LoadingScreen = () => {
  return (
    <div className="fixed inset-0 bg-white z-[9999] flex flex-col items-center justify-center">
      <div className="animate-pulse flex flex-col items-center">
        <img src="/logo.png" alt="REX360 Solutions" width="150" height="54" className="mb-8 h-auto w-32 object-contain" />
        
        {/* Spinner */}
        <Loader className="animate-spin text-slate-400" size={24} />
      </div>
    </div>
  );
};

export default LoadingScreen;
