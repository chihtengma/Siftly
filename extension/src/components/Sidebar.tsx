import React from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import {
  InboxIcon,
  TagIcon,
  BoltIcon,
  FunnelIcon,
  ExclamationCircleIcon,
  EnvelopeIcon,
  UserGroupIcon,
  MegaphoneIcon,
  NewspaperIcon,
  ShareIcon,
  BriefcaseIcon
} from '@heroicons/react/24/outline';
import { useAppStore } from '../store';
import type { EmailCategory } from '../types';

const categoryIcons: Record<EmailCategory, React.ComponentType<{ className?: string }>> = {
  work: BriefcaseIcon,
  personal: EnvelopeIcon,
  friends: UserGroupIcon,
  finance: TagIcon,
  shopping: BoltIcon,
  social: ShareIcon,
  news: NewspaperIcon,
  spam: ExclamationCircleIcon,
  other: FunnelIcon,
  promotions: MegaphoneIcon,
  newsletters: NewspaperIcon
};

const categoryColors: Record<EmailCategory, string> = {
  work: 'text-blue-600',
  personal: 'text-green-600',
  friends: 'text-purple-600',
  finance: 'text-emerald-600',
  shopping: 'text-amber-600',
  social: 'text-pink-600',
  news: 'text-indigo-600',
  spam: 'text-red-600',
  other: 'text-gray-600',
  promotions: 'text-orange-600',
  newsletters: 'text-cyan-600'
};

export function Sidebar() {
  const {
    currentFilter,
    categories,
    categoryStats,
    getUnreadCount,
    getCategoryCount,
    setCurrentFilter,
    setActiveView,
    activeView
  } = useAppStore();

  const unreadCount = getUnreadCount();

  const handleFilterChange = (filter: EmailCategory | 'all' | 'unread' | 'important') => {
    setCurrentFilter(filter);
    if (activeView !== 'inbox') {
      setActiveView('inbox');
    }
  };

  const navItems = [
    {
      id: 'inbox',
      label: 'Inbox',
      icon: InboxIcon,
      onClick: () => setActiveView('inbox'),
      active: activeView === 'inbox'
    },
    {
      id: 'categories',
      label: 'Categories',
      icon: TagIcon,
      onClick: () => setActiveView('categories'),
      active: activeView === 'categories'
    },
    {
      id: 'actions',
      label: 'Quick Actions',
      icon: BoltIcon,
      onClick: () => setActiveView('actions'),
      active: activeView === 'actions'
    }
  ];

  return (
    <aside className="w-20 bg-gray-50 border-r border-gray-200 overflow-y-auto">
      {/* Main Navigation */}
      <nav className="p-2 space-y-1">
        {navItems.map((item) => (
          <motion.button
            key={item.id}
            onClick={item.onClick}
            className={clsx(
              'w-full flex flex-col items-center justify-center p-2 rounded-lg transition-colors text-xs',
              item.active
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            )}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <item.icon className="w-5 h-5 mb-1" />
            <span className="font-medium">{item.label}</span>
          </motion.button>
        ))}
      </nav>

      {/* Filters Section (only show when inbox is active) */}
      {activeView === 'inbox' && (
        <>
          <div className="px-2 py-1">
            <div className="border-t border-gray-200"></div>
          </div>

          <div className="p-2 space-y-1">
            {/* Special Filters */}
            <motion.button
              onClick={() => handleFilterChange('all')}
              className={clsx(
                'w-full flex flex-col items-center justify-center p-2 rounded-lg transition-colors text-xs',
                currentFilter === 'all'
                  ? 'bg-gray-200 text-gray-900'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <FunnelIcon className="w-4 h-4 mb-1" />
              <span className="font-medium">All</span>
            </motion.button>

            <motion.button
              onClick={() => handleFilterChange('unread')}
              className={clsx(
                'w-full flex flex-col items-center justify-center p-2 rounded-lg transition-colors text-xs relative',
                currentFilter === 'unread'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <EnvelopeIcon className="w-4 h-4 mb-1" />
              <span className="font-medium">Unread</span>
              {unreadCount > 0 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </motion.div>
              )}
            </motion.button>

            <motion.button
              onClick={() => handleFilterChange('important')}
              className={clsx(
                'w-full flex flex-col items-center justify-center p-2 rounded-lg transition-colors text-xs',
                currentFilter === 'important'
                  ? 'bg-yellow-100 text-yellow-700'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <ExclamationCircleIcon className="w-4 h-4 mb-1" />
              <span className="font-medium">Important</span>
            </motion.button>
          </div>

          {/* Category Filters */}
          <div className="px-2 py-1">
            <div className="border-t border-gray-200"></div>
          </div>

          <div className="p-2 space-y-1">
            {categories.map((category) => {
              const IconComponent = categoryIcons[category];
              const count = getCategoryCount(category);
              const unreadInCategory = categoryStats[category]?.unread || 0;

              if (count === 0) return null;

              return (
                <motion.button
                  key={category}
                  onClick={() => handleFilterChange(category)}
                  className={clsx(
                    'w-full flex flex-col items-center justify-center p-2 rounded-lg transition-colors text-xs relative',
                    currentFilter === category
                      ? 'bg-white border border-gray-200 shadow-sm'
                      : 'hover:bg-gray-100'
                  )}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <IconComponent className={clsx('w-4 h-4 mb-1', 
                    currentFilter === category ? categoryColors[category] : 'text-gray-600'
                  )} />
                  <span className={clsx(
                    'font-medium capitalize',
                    currentFilter === category ? categoryColors[category] : 'text-gray-600'
                  )}>
                    {category}
                  </span>
                  <span className="text-xs text-gray-400">{count}</span>
                  
                  {unreadInCategory > 0 && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center"
                    >
                      {unreadInCategory > 9 ? '9+' : unreadInCategory}
                    </motion.div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </>
      )}
    </aside>
  );
}