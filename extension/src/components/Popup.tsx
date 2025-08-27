import React, { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { EmailList } from './EmailList';
import { BulkActions } from './BulkActions';
import { Settings } from './Settings';
import { LoadingSpinner } from './ui/LoadingSpinner';
import { AuthPrompt } from './AuthPrompt';

export function Popup() {
  const {
    isAuthenticated,
    isLoading,
    activeView,
    isSettingsOpen,
    isBulkActionsOpen,
    selectedEmails,
    setAuthenticated,
    setLoading,
    setEmails,
    setLabels,
    setPreferences,
    updateCategoryStats,
    setLastSync
  } = useAppStore();

  // Initialize app on mount
  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      setLoading(true);
      
      // Check authentication status and try to authenticate
      const authResult = await chrome.runtime.sendMessage({ action: 'authenticate' });
      
      if (authResult.success) {
        setAuthenticated(true);
        
        // Load user preferences
        const preferences = await chrome.runtime.sendMessage({ action: 'getPreferences' });
        setPreferences(preferences);
        
        // Load Gmail labels
        const labels = await chrome.runtime.sendMessage({ action: 'getLabels' });
        setLabels(labels);
        
        // Load initial emails
        await loadEmails();
        
        // Update stats
        updateCategoryStats();
        
        // Set last sync time
        setLastSync(new Date());
      } else {
        setAuthenticated(false);
      }
    } catch (error) {
      console.error('Failed to initialize app:', error);
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const loadEmails = async (query?: string, maxResults = 50) => {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getEmails',
        query,
        maxResults
      });
      
      if (response.messages) {
        setEmails(response.messages);
        updateCategoryStats();
      }
    } catch (error) {
      console.error('Failed to load emails:', error);
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    await loadEmails();
    setLoading(false);
  };

  if (isLoading) {
    return (
      <div className="w-80 h-96 bg-white border-4 border-black shadow-[8px_8px_0_0_#000] flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="w-80 h-96 bg-white border-4 border-black shadow-[8px_8px_0_0_#000]">
        <AuthPrompt onAuthenticate={initializeApp} />
        <Toaster position="top-center" />
      </div>
    );
  }

  return (
    <div className="w-80 h-96 bg-white border-4 border-black shadow-[8px_8px_0_0_#000] flex flex-col overflow-hidden font-bold">
      <Header onRefresh={handleRefresh} />
      
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        
        <main className="flex-1 flex flex-col overflow-hidden">
          <AnimatePresence mode="wait">
            {activeView === 'inbox' && (
              <motion.div
                key="inbox"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 overflow-hidden"
              >
                <EmailList onLoadMore={loadEmails} />
              </motion.div>
            )}
            
            {activeView === 'categories' && (
              <motion.div
                key="categories"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 overflow-hidden p-4"
              >
                <div className="text-sm text-gray-600">
                  Category view coming soon...
                </div>
              </motion.div>
            )}
            
            {activeView === 'actions' && (
              <motion.div
                key="actions"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 overflow-hidden p-4"
              >
                <div className="text-sm text-gray-600">
                  Quick actions view coming soon...
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
      
      {/* Bulk Actions Modal */}
      <AnimatePresence>
        {isBulkActionsOpen && selectedEmails.size > 0 && (
          <BulkActions />
        )}
      </AnimatePresence>
      
      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <Settings />
        )}
      </AnimatePresence>
      
      {/* Toast Notifications */}
      <Toaster 
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            fontSize: '12px',
            maxWidth: '300px'
          }
        }}
      />
    </div>
  );
}