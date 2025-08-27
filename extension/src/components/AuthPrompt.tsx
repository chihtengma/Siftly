import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  EnvelopeIcon,
  ShieldCheckIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';

interface AuthPromptProps {
  onAuthenticate: () => Promise<void>;
}

export function AuthPrompt({ onAuthenticate }: AuthPromptProps) {
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const handleAuthenticate = async () => {
    setIsAuthenticating(true);
    try {
      await onAuthenticate();
    } catch (error) {
      console.error('Authentication failed:', error);
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 bg-white">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        {/* Logo */}
        <div className="w-16 h-16 bg-black border-4 border-black shadow-[6px_6px_0_0_#000] flex items-center justify-center mx-auto mb-6">
          <span className="text-2xl font-black text-white">S</span>
        </div>

        {/* Title */}
        <h1 className="text-2xl font-black text-black mb-2 uppercase tracking-wide border-b-4 border-black pb-2">
          WELCOME TO SIFTLY
        </h1>
        
        <p className="text-sm font-bold text-black mb-6 uppercase">
          YOUR BRUTAL GMAIL ASSISTANT
        </p>

        {/* Features */}
        <div className="space-y-3 mb-8 border-4 border-black p-4 bg-gray-100 shadow-[6px_6px_0_0_#000]">
          <div className="flex items-center space-x-3 text-left">
            <div className="w-8 h-8 bg-blue-400 border-2 border-black shadow-[3px_3px_0_0_#000] flex items-center justify-center">
              <SparklesIcon className="w-4 h-4 text-white stroke-[3]" />
            </div>
            <span className="text-sm font-black text-black uppercase">AUTO-CATEGORIZE WITH AI</span>
          </div>
          
          <div className="flex items-center space-x-3 text-left">
            <div className="w-8 h-8 bg-green-400 border-2 border-black shadow-[3px_3px_0_0_#000] flex items-center justify-center">
              <EnvelopeIcon className="w-4 h-4 text-white stroke-[3]" />
            </div>
            <span className="text-sm font-black text-black uppercase">ONE-CLICK BULK ACTIONS</span>
          </div>
          
          <div className="flex items-center space-x-3 text-left">
            <div className="w-8 h-8 bg-red-400 border-2 border-black shadow-[3px_3px_0_0_#000] flex items-center justify-center">
              <ShieldCheckIcon className="w-4 h-4 text-white stroke-[3]" />
            </div>
            <span className="text-sm font-black text-black uppercase">DESTROY SPAM</span>
          </div>
        </div>

        {/* Auth Button */}
        <motion.button
          onClick={handleAuthenticate}
          disabled={isAuthenticating}
          className="w-full bg-black text-white font-black py-4 px-6 border-4 border-black shadow-[6px_6px_0_0_#000] hover:shadow-[3px_3px_0_0_#000] hover:translate-x-[3px] hover:translate-y-[3px] active:shadow-none active:translate-x-[6px] active:translate-y-[6px] disabled:opacity-50 disabled:cursor-not-allowed transition-all uppercase tracking-wide text-lg"
          whileTap={{ scale: 0.98 }}
        >
          {isAuthenticating ? (
            <div className="flex items-center justify-center space-x-3">
              <motion.div
                className="w-5 h-5 border-4 border-white border-t-transparent"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
              <span>CONNECTING...</span>
            </div>
          ) : (
            'CONNECT GMAIL ACCOUNT'
          )}
        </motion.button>

        {/* Privacy Note */}
        <div className="mt-4 p-3 bg-yellow-200 border-4 border-black shadow-[4px_4px_0_0_#000]">
          <p className="text-xs font-black text-black uppercase text-center">
            WE ONLY ACCESS YOUR GMAIL WITH PERMISSION. YOUR DATA STAYS SECURE.
          </p>
        </div>
      </motion.div>
    </div>
  );
}