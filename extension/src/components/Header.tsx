import React from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowPathIcon,
  Cog6ToothIcon,
  BellIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { useAppStore } from '../store';
import { formatDistanceToNow } from 'date-fns';

interface HeaderProps {
  onRefresh: () => void;
}

export function Header({ onRefresh }: HeaderProps) {
  const {
    getUnreadCount,
    lastSync,
    toggleSettings,
    selectedEmails,
    toggleBulkActions,
    isLoading
  } = useAppStore();

  const unreadCount = getUnreadCount();
  const hasSelectedEmails = selectedEmails.size > 0;

  return (
    <header className="bg-black text-white p-3 border-b-4 border-black">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-white text-black flex items-center justify-center font-black text-xs border-2 border-black">
              S
            </div>
            <h1 className="font-black text-lg uppercase tracking-wide">SIFTLY</h1>
          </div>
          
          {unreadCount > 0 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="bg-red-500 text-white text-xs font-black px-2 py-1 border-2 border-black shadow-[3px_3px_0_0_#000] uppercase"
            >
              {unreadCount}
            </motion.div>
          )}
        </div>

        <div className="flex items-center space-x-1">
          {/* Bulk Actions Button */}
          {hasSelectedEmails && (
            <motion.button
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              onClick={toggleBulkActions}
              className="p-2 bg-white text-black border-2 border-black shadow-[3px_3px_0_0_#000] hover:shadow-[1px_1px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] transition-all active:shadow-none active:translate-x-[3px] active:translate-y-[3px]"
              title={`${selectedEmails.size} selected`}
            >
              <CheckCircleIcon className="w-4 h-4" />
            </motion.button>
          )}

          {/* Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="p-2 bg-white text-black border-2 border-black shadow-[3px_3px_0_0_#000] hover:shadow-[1px_1px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] transition-all active:shadow-none active:translate-x-[3px] active:translate-y-[3px] disabled:opacity-50 disabled:cursor-not-allowed"
            title="Refresh emails"
          >
            <motion.div
              animate={isLoading ? { rotate: 360 } : { rotate: 0 }}
              transition={{ duration: 1, repeat: isLoading ? Infinity : 0, ease: "linear" }}
            >
              <ArrowPathIcon className="w-4 h-4" />
            </motion.div>
          </button>

          {/* Notifications Indicator */}
          <button
            className="p-2 bg-white text-black border-2 border-black shadow-[3px_3px_0_0_#000] hover:shadow-[1px_1px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] transition-all active:shadow-none active:translate-x-[3px] active:translate-y-[3px]"
            title="Notifications enabled"
          >
            <BellIcon className="w-4 h-4" />
          </button>

          {/* Settings Button */}
          <button
            onClick={toggleSettings}
            className="p-2 bg-white text-black border-2 border-black shadow-[3px_3px_0_0_#000] hover:shadow-[1px_1px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] transition-all active:shadow-none active:translate-x-[3px] active:translate-y-[3px]"
            title="Settings"
          >
            <Cog6ToothIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Last Sync Info */}
      {lastSync && (
        <div className="mt-2 pt-2 border-t-2 border-white flex items-center justify-between text-xs text-white font-bold uppercase tracking-wide">
          <span>
            SYNC: {formatDistanceToNow(lastSync, { addSuffix: true })}
          </span>
          {hasSelectedEmails && (
            <span className="bg-white text-black px-2 py-1 border-2 border-black">
              {selectedEmails.size} SELECTED
            </span>
          )}
        </div>
      )}
    </header>
  );
}