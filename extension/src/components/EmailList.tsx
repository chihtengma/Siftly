import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  CheckIcon
} from '@heroicons/react/24/outline';
import { useAppStore } from '../store';
import { EmailCard } from './EmailCard';

interface EmailListProps {
  onLoadMore: (query?: string) => Promise<void>;
}

export function EmailList({ onLoadMore }: EmailListProps) {
  const {
    getFilteredEmails,
    searchQuery,
    currentFilter,
    selectedEmails,
    setSearchQuery,
    selectAll,
    deselectAll
  } = useAppStore();

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const filteredEmails = getFilteredEmails();
  const hasSelectedEmails = selectedEmails.size > 0;
  const allVisible = selectedEmails.size === filteredEmails.length && filteredEmails.length > 0;

  const handleSelectAll = () => {
    if (allVisible) {
      deselectAll();
    } else {
      selectAll();
    }
  };


  const getFilterTitle = () => {
    if (currentFilter === 'all') return 'All Emails';
    if (currentFilter === 'unread') return 'Unread Emails';
    if (currentFilter === 'important') return 'Important Emails';
    return `${currentFilter.charAt(0).toUpperCase() + currentFilter.slice(1)} Emails`;
  };

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Search and Filter Header */}
      <div className="p-3 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-gray-900">{getFilterTitle()}</h2>
          <span className="text-xs text-gray-500">{filteredEmails.length} emails</span>
        </div>

        {/* Search Bar */}
        <div className={clsx(
          'relative transition-all duration-200',
          isSearchFocused ? 'ring-2 ring-blue-500 ring-opacity-20' : ''
        )}>
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search emails..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            className="w-full pl-9 pr-8 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Bulk Selection */}
        {filteredEmails.length > 0 && (
          <div className="flex items-center justify-between mt-2">
            <button
              onClick={handleSelectAll}
              className="flex items-center space-x-2 text-xs text-blue-600 hover:text-blue-700 font-medium"
            >
              <div className={clsx(
                'w-4 h-4 border-2 rounded flex items-center justify-center',
                allVisible ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
              )}>
                {allVisible && <CheckIcon className="w-3 h-3 text-white" />}
              </div>
              <span>{allVisible ? 'Deselect All' : 'Select All'}</span>
            </button>

            {hasSelectedEmails && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-xs text-gray-600"
              >
                {selectedEmails.size} selected
              </motion.div>
            )}
          </div>
        )}
      </div>

      {/* Email List */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="popLayout">
          {filteredEmails.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex items-center justify-center p-8 text-center"
            >
              <div>
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <MagnifyingGlassIcon className="w-6 h-6 text-gray-400" />
                </div>
                <h3 className="text-sm font-medium text-gray-900 mb-1">
                  {searchQuery ? 'No emails found' : 'No emails'}
                </h3>
                <p className="text-xs text-gray-500">
                  {searchQuery 
                    ? `No emails match "${searchQuery}"`
                    : currentFilter === 'all' 
                    ? 'Your inbox is empty'
                    : `No ${currentFilter} emails found`
                  }
                </p>
              </div>
            </motion.div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredEmails.map((email, index) => (
                <motion.div
                  key={email.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: index * 0.02 }}
                >
                  <EmailCard email={email} />
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Load More Button */}
        {filteredEmails.length > 0 && filteredEmails.length % 50 === 0 && (
          <div className="p-4 text-center">
            <button
              onClick={() => onLoadMore()}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Load more emails
            </button>
          </div>
        )}
      </div>
    </div>
  );
}