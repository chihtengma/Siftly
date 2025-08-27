import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { XMarkIcon, Cog6ToothIcon } from '@heroicons/react/24/outline';
import { useAppStore } from '../store';
import { aiService } from '../services/ai-service';

export function Settings() {
  const { toggleSettings, preferences, updatePreference } = useAppStore();
  const [apiKey, setApiKey] = useState(preferences.apiKey || '');
  const [aiProvider, setAiProvider] = useState<'openai' | 'anthropic'>('openai');
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<string>('');

  const handleSaveApiKey = async () => {
    updatePreference('apiKey', apiKey);
    
    // Configure AI service
    if (apiKey.trim()) {
      const endpoint = aiProvider === 'openai' 
        ? 'https://api.openai.com/v1/chat/completions'
        : 'https://api.anthropic.com/v1/messages';
        
      aiService.configureProvider({
        name: aiProvider,
        apiKey: apiKey.trim(),
        endpoint
      });
      
      aiService.setActiveProvider(aiProvider);
    }
    
    await chrome.runtime.sendMessage({
      action: 'savePreferences',
      preferences: { ...preferences, apiKey, aiProvider }
    });
    
    setConnectionStatus('Configuration saved!');
    setTimeout(() => setConnectionStatus(''), 3000);
  };

  const handleTestConnection = async () => {
    if (!apiKey.trim()) return;
    
    setTestingConnection(true);
    setConnectionStatus('Testing connection...');
    
    try {
      const endpoint = aiProvider === 'openai' 
        ? 'https://api.openai.com/v1/chat/completions'
        : 'https://api.anthropic.com/v1/messages';
        
      aiService.configureProvider({
        name: aiProvider,
        apiKey: apiKey.trim(),
        endpoint
      });
      
      // Test with a simple categorization
      const testEmail = {
        id: 'test',
        subject: 'Test email',
        sender: 'test@example.com',
        recipient: '',
        snippet: 'This is a test email',
        date: new Date(),
        labels: []
      };
      
      await aiService.categorizeEmail(testEmail);
      setConnectionStatus('✅ Connection successful!');
    } catch (error) {
      setConnectionStatus('❌ Connection failed. Check your API key.');
      console.error('AI connection test failed:', error);
    } finally {
      setTestingConnection(false);
      setTimeout(() => setConnectionStatus(''), 5000);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50"
      onClick={toggleSettings}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white border-4 border-black shadow-[10px_10px_0_0_#000] w-full max-w-md p-6 m-4 font-bold"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6 border-b-4 border-black pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-black border-2 border-black shadow-[3px_3px_0_0_#000] flex items-center justify-center">
              <Cog6ToothIcon className="w-5 h-5 text-white stroke-[3]" />
            </div>
            <h3 className="text-xl font-black text-black uppercase tracking-wide">SETTINGS</h3>
          </div>
          <button
            onClick={toggleSettings}
            className="p-2 bg-red-400 border-2 border-black shadow-[3px_3px_0_0_#000] hover:shadow-[1px_1px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] active:shadow-none active:translate-x-[3px] active:translate-y-[3px] transition-all"
          >
            <XMarkIcon className="w-5 h-5 text-white stroke-[3]" />
          </button>
        </div>

        {/* Settings Content */}
        <div className="space-y-6">
          {/* Auto Categorization */}
          <div>
            <label className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium text-gray-900">Auto Categorization</h4>
                <p className="text-xs text-gray-500">Automatically categorize incoming emails</p>
              </div>
              <input
                type="checkbox"
                checked={preferences.autoCategorizationEnabled}
                onChange={(e) => updatePreference('autoCategorizationEnabled', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
            </label>
          </div>

          {/* Notifications */}
          <div>
            <label className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium text-gray-900">Notifications</h4>
                <p className="text-xs text-gray-500">Show notifications for important emails</p>
              </div>
              <input
                type="checkbox"
                checked={preferences.notificationsEnabled}
                onChange={(e) => updatePreference('notificationsEnabled', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
            </label>
          </div>

          {/* AI Configuration */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-3">AI Configuration (Optional)</h4>
            <p className="text-xs text-gray-500 mb-3">
              Configure AI provider for enhanced email categorization and assistance
            </p>
            
            {/* Provider Selection */}
            <div className="mb-3">
              <label className="text-xs text-gray-700 mb-1 block">AI Provider</label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as 'openai' | 'anthropic')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="openai">OpenAI (GPT)</option>
                <option value="anthropic">Anthropic (Claude)</option>
              </select>
            </div>

            {/* API Key Input */}
            <div className="mb-3">
              <label className="text-xs text-gray-700 mb-1 block">API Key</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={aiProvider === 'openai' ? 'sk-...' : 'sk-ant-api03-...'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              {apiKey !== (preferences.apiKey || '') && (
                <button
                  onClick={handleSaveApiKey}
                  className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg font-medium"
                >
                  Save Configuration
                </button>
              )}
              {apiKey.trim() && (
                <button
                  onClick={handleTestConnection}
                  disabled={testingConnection}
                  className="text-xs bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-lg font-medium"
                >
                  {testingConnection ? 'Testing...' : 'Test Connection'}
                </button>
              )}
            </div>

            {/* Connection Status */}
            {connectionStatus && (
              <div className={`mt-2 text-xs p-2 rounded-lg ${
                connectionStatus.includes('✅') ? 'bg-green-50 text-green-700' :
                connectionStatus.includes('❌') ? 'bg-red-50 text-red-700' :
                'bg-blue-50 text-blue-700'
              }`}>
                {connectionStatus}
              </div>
            )}

            {/* Provider Info */}
            <div className="mt-3 p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600">
                {aiProvider === 'openai' ? (
                  <>Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank" className="text-blue-600 hover:underline">OpenAI Platform</a></>
                ) : (
                  <>Get your API key from <a href="https://console.anthropic.com/keys" target="_blank" className="text-blue-600 hover:underline">Anthropic Console</a></>
                )}
              </p>
            </div>
          </div>

          {/* Version Info */}
          <div className="pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              Siftly Gmail Assistant v1.0.0
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}