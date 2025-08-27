import React from 'react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';
import {
  CheckIcon,
  PaperClipIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { useAppStore } from '../store';
import type { ProcessedEmail } from '../types';

interface EmailCardProps {
  email: ProcessedEmail;
}

export function EmailCard({ email }: EmailCardProps) {
  const { selectedEmails, toggleEmailSelection } = useAppStore();
  
  const isSelected = selectedEmails.has(email.id);
  const hasAttachment = email.labels.includes('HAS_ATTACHMENT');

  const getCategoryColor = (category: string): string => {
    const colors = {
      work: 'bg-blue-400 text-white border-black',
      personal: 'bg-green-400 text-white border-black',
      friends: 'bg-purple-400 text-white border-black',
      finance: 'bg-emerald-400 text-white border-black',
      shopping: 'bg-amber-400 text-white border-black',
      social: 'bg-pink-400 text-white border-black',
      news: 'bg-indigo-400 text-white border-black',
      spam: 'bg-red-400 text-white border-black',
      other: 'bg-gray-400 text-white border-black',
      promotions: 'bg-orange-400 text-white border-black',
      newsletters: 'bg-cyan-400 text-white border-black'
    };
    return (colors as Record<string, string>)[category] || 'bg-gray-400 text-white border-black';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const extractSenderName = (from: string): string => {
    const match = from.match(/^([^<]+)/);
    return match?.[1]?.trim().replace(/"/g, '') || from;
  };

  const extractSenderEmail = (from: string): string => {
    const match = from.match(/<([^>]+)>/);
    return match?.[1] || from;
  };

  const senderName = extractSenderName(email.from);
  const senderEmail = extractSenderEmail(email.from);

  return (
    <motion.div
      className={clsx(
        'p-3 bg-white border-2 border-black shadow-[4px_4px_0_0_#000] cursor-pointer transition-all hover:shadow-[2px_2px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] active:shadow-none active:translate-x-[4px] active:translate-y-[4px] mb-3',
        isSelected && 'bg-yellow-200 border-black shadow-[6px_6px_0_0_#000]',
        !email.isUnread && 'opacity-75'
      )}
      onClick={() => toggleEmailSelection(email.id)}
      whileTap={{ scale: 0.98 }}
    >
      <div className="flex items-start space-x-3">
        {/* Selection Checkbox */}
        <div className="flex-shrink-0 mt-1">
          <div className={clsx(
            'w-5 h-5 border-3 border-black flex items-center justify-center transition-all font-black',
            isSelected
              ? 'bg-black text-white shadow-[2px_2px_0_0_#000]'
              : 'bg-white border-black hover:bg-gray-100'
          )}>
            {isSelected && <CheckIcon className="w-3 h-3 text-white stroke-[3]" />}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          {/* Header Row */}
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center space-x-2 min-w-0 flex-1">
              <h3 className={clsx(
                'text-sm truncate uppercase tracking-wide',
                email.isUnread ? 'font-black text-black' : 'font-bold text-gray-600'
              )}>
                {senderName}
              </h3>
              
              {email.isImportant && (
                <div className="w-5 h-5 bg-yellow-400 border-2 border-black flex items-center justify-center shadow-[2px_2px_0_0_#000]">
                  <StarIconSolid className="w-3 h-3 text-black" />
                </div>
              )}
              
              {hasAttachment && (
                <div className="w-5 h-5 bg-gray-400 border-2 border-black flex items-center justify-center shadow-[2px_2px_0_0_#000]">
                  <PaperClipIcon className="w-3 h-3 text-white stroke-[3]" />
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2 flex-shrink-0">
              {/* Category Badge */}
              <span className={clsx(
                'inline-flex items-center px-2 py-1 text-xs font-black uppercase border-2 shadow-[2px_2px_0_0_#000]',
                getCategoryColor(email.category)
              )}>
                {email.category}
              </span>

              {/* Time */}
              <span className="text-xs font-bold text-black bg-white border-2 border-black px-2 py-1 shadow-[2px_2px_0_0_#000] uppercase">
                {formatDistanceToNow(email.date, { addSuffix: true })}
              </span>
            </div>
          </div>

          {/* Subject */}
          <h4 className={clsx(
            'text-sm mb-2 truncate font-bold uppercase border-b-2 border-black pb-1',
            email.isUnread ? 'text-black' : 'text-gray-600'
          )}>
            {email.subject || '(NO SUBJECT)'}
          </h4>

          {/* Snippet */}
          <p className="text-xs text-black line-clamp-2 leading-relaxed font-semibold mb-2">
            {email.snippet}
          </p>

          {/* Footer */}
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center space-x-2">
              {/* Sender Email */}
              <span className="text-xs text-black bg-gray-200 border-2 border-black px-2 py-1 font-bold truncate max-w-32 uppercase">
                {senderEmail}
              </span>
              
              {/* Confidence Score */}
              {email.confidence < 1 && (
                <span className="text-xs font-black bg-yellow-400 border-2 border-black px-2 py-1 shadow-[2px_2px_0_0_#000]">
                  {Math.round(email.confidence * 100)}%
                </span>
              )}
            </div>

            {/* Status Indicators */}
            <div className="flex items-center space-x-1">
              {email.isUnread && (
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hover Actions */}
      <motion.div
        className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity"
        initial={{ opacity: 0 }}
        whileHover={{ opacity: 1 }}
      >
        <div className="flex items-center space-x-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              // Handle archive action
            }}
            className="p-1 hover:bg-gray-200 rounded text-gray-600 hover:text-gray-800"
            title="Archive"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4 3a2 2 0 100 4h12a2 2 0 100-4H4z" />
              <path fillRule="evenodd" d="M3 8h14v7a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          </button>
          
          <button
            onClick={(e) => {
              e.stopPropagation();
              // Handle delete action
            }}
            className="p-1 hover:bg-gray-200 rounded text-gray-600 hover:text-red-600"
            title="Delete"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}