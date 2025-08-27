import { gmailAPI } from './services/gmail-api';
import { classificationService } from './services/classification-service';
import { aiService } from './services/ai-service';
import type { UserPreferences } from './types';

/**
 * Background Service Worker for Siftly Gmail Assistant
 * Handles Gmail API interactions, periodic sync, and notifications
 */

// Keep service worker alive
let keepAlive: number;

// Initialize on startup
chrome.runtime.onStartup.addListener(initialize);
chrome.runtime.onInstalled.addListener(initialize);

async function initialize() {
  console.log('Siftly: Initializing background service...');
  
  // Keep service worker alive
  resetKeepAlive();
  
  try {
    // Load user preferences
    const preferences = await loadPreferences();
    
    // Initialize AI service if API key is available
    if (preferences.apiKey) {
      const aiProvider = (preferences as any).aiProvider || 'openai';
      const endpoint = aiProvider === 'openai' 
        ? 'https://api.openai.com/v1/chat/completions'
        : 'https://api.anthropic.com/v1/messages';
        
      aiService.configureProvider({
        name: aiProvider,
        apiKey: preferences.apiKey,
        endpoint
      });
      
      aiService.setActiveProvider(aiProvider);
    }
    
    // Initialize classification service
    await classificationService.initialize(preferences.apiKey);
    
    // Set up periodic email sync if enabled
    if (preferences.autoCategorizationEnabled) {
      await setupPeriodicSync();
    }
    
    // Set up notification badge
    await updateBadge();
    
    console.log('Siftly: Background service initialized successfully');
  } catch (error) {
    console.error('Siftly: Failed to initialize background service:', error);
  }
}

/**
 * Handle messages from popup and content scripts
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender)
    .then(sendResponse)
    .catch(error => {
      console.error('Message handler error:', error);
      sendResponse({ error: error.message });
    });
  
  return true; // Keep channel open for async response
});

/**
 * Handle different message types
 */
async function handleMessage(request: any, _sender: chrome.runtime.MessageSender) {
  resetKeepAlive();
  
  switch (request.action) {
    case 'authenticate':
      return await authenticate();
    
    case 'getEmails':
      return await getEmails(request.query, request.maxResults);
    
    case 'classifyEmails':
      return await classifyEmails(request.messageIds);
    
    case 'emptyTrash':
      return await emptyTrash();
    
    case 'deleteSpam':
      return await deleteSpam();
    
    case 'addLabel':
      return await addLabel(request.messageIds, request.labelId);
    
    case 'removeLabel':
      return await removeLabel(request.messageIds, request.labelId);
    
    case 'markAsRead':
      return await markAsRead(request.messageIds);
    
    case 'markAsUnread':
      return await markAsUnread(request.messageIds);
    
    case 'archiveMessages':
      return await archiveMessages(request.messageIds);
    
    case 'trashMessages':
      return await trashMessages(request.messageIds);
    
    case 'getLabels':
      return await getLabels();
    
    case 'savePreferences':
      return await savePreferences(request.preferences);
    
    case 'getPreferences':
      return await loadPreferences();
    
    case 'addCustomRule':
      return await addCustomRule(request.rule);
    
    case 'removeCustomRule':
      return await removeCustomRule(request.ruleId);
    
    case 'syncEmails':
      return await syncEmails();
    
    default:
      throw new Error(`Unknown action: ${request.action}`);
  }
}

/**
 * Authenticate with Gmail
 */
async function authenticate() {
  try {
    // Development mode: Check if we're in development
    const isDevelopment = !chrome.identity;
    
    if (isDevelopment) {
      console.log('Running in development mode - bypassing authentication');
      return { success: true, development: true };
    }
    
    await gmailAPI.authenticate();
    await updateBadge();
    return { success: true };
  } catch (error) {
    console.error('Authentication failed:', error);
    
    // Fallback: Return development mode if Chrome signin is disabled
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes('browser signin')) {
      console.log('Chrome signin disabled - enabling development mode');
      return { success: true, development: true };
    }
    
    throw error;
  }
}

/**
 * Get emails with optional classification
 */
async function getEmails(query?: string, maxResults: number = 50) {
  try {
    // Check if running in development mode
    const authResult = await authenticate();
    if (authResult.development) {
      return getMockEmails(maxResults);
    }
    
    const response = await gmailAPI.listMessages(maxResults, undefined, query);
    
    // Classify emails if auto-categorization is enabled
    const preferences = await loadPreferences();
    if (preferences.autoCategorizationEnabled && response.messages.length > 0) {
      const classified = await classificationService.classifyBatch(response.messages);
      return {
        messages: classified,
        nextPageToken: response.nextPageToken
      };
    }
    
    return response;
  } catch (error) {
    console.error('Failed to get emails:', error);
    
    // Fallback to mock data in case of errors
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes('browser signin')) {
      return getMockEmails(maxResults);
    }
    
    throw error;
  }
}

/**
 * Get mock emails for development/demo
 */
function getMockEmails(maxResults: number) {
  const mockEmails = [
    {
      id: '1',
      threadId: '1',
      from: 'John Doe <john@example.com>',
      to: 'you@gmail.com',
      subject: 'Quarterly Report Ready for Review',
      snippet: 'Hi there! The Q3 quarterly report is now ready for your review. Please find the attached document with all the key metrics and insights...',
      date: new Date(Date.now() - 1000 * 60 * 30),
      category: 'work' as const,
      confidence: 0.95,
      labels: ['INBOX'],
      isImportant: true,
      isUnread: true
    },
    {
      id: '2',
      threadId: '2',
      from: 'Amazon <noreply@amazon.com>',
      to: 'you@gmail.com',
      subject: 'Your order has been shipped!',
      snippet: 'Great news! Your recent order has been shipped and is on its way to you. Track your package using the link below...',
      date: new Date(Date.now() - 1000 * 60 * 60 * 2),
      category: 'shopping' as const,
      confidence: 0.88,
      labels: ['INBOX'],
      isImportant: false,
      isUnread: true
    },
    {
      id: '3',
      threadId: '3',
      from: 'Sarah Johnson <sarah@gmail.com>',
      to: 'you@gmail.com',
      subject: 'Coffee catch-up this weekend?',
      snippet: 'Hey! Hope youre doing well. Would love to catch up over coffee this weekend if youre free. Let me know what works for you!',
      date: new Date(Date.now() - 1000 * 60 * 60 * 5),
      category: 'friends' as const,
      confidence: 0.92,
      labels: ['INBOX'],
      isImportant: false,
      isUnread: false
    },
    {
      id: '4',
      threadId: '4',
      from: 'Bank of America <alerts@bankofamerica.com>',
      to: 'you@gmail.com',
      subject: 'Monthly Statement Available',
      snippet: 'Your monthly statement for account ending in 1234 is now available. Log in to view your statement and recent transactions...',
      date: new Date(Date.now() - 1000 * 60 * 60 * 24),
      category: 'finance' as const,
      confidence: 0.97,
      labels: ['INBOX'],
      isImportant: true,
      isUnread: false
    },
    {
      id: '5',
      threadId: '5',
      from: 'TechCrunch <newsletter@techcrunch.com>',
      to: 'you@gmail.com',
      subject: 'Daily Crunch: Latest tech news and startup funding',
      snippet: 'Todays top stories include major funding rounds, product launches, and industry analysis. Stay up to date with the latest...',
      date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
      category: 'news' as const,
      confidence: 0.85,
      labels: ['INBOX'],
      isImportant: false,
      isUnread: false
    }
  ];

  return {
    messages: mockEmails.slice(0, maxResults),
    nextPageToken: null
  };
}

/**
 * Classify specific emails by ID
 */
async function classifyEmails(messageIds: string[]) {
  try {
    const messages = await Promise.all(
      messageIds.map((id: string) => gmailAPI.getMessage(id))
    );
    
    const validMessages = messages.filter(m => m !== null);
    const classified = await classificationService.classifyBatch(validMessages);
    
    return { messages: classified };
  } catch (error) {
    console.error('Failed to classify emails:', error);
    throw error;
  }
}

/**
 * Empty trash
 */
async function emptyTrash() {
  try {
    const result = await gmailAPI.emptyTrash();
    await showNotification('Trash Emptied', `Deleted ${result.processed} messages`);
    await updateBadge();
    return result;
  } catch (error) {
    console.error('Failed to empty trash:', error);
    throw error;
  }
}

/**
 * Delete spam
 */
async function deleteSpam() {
  try {
    const result = await gmailAPI.deleteSpam();
    await showNotification('Spam Deleted', `Deleted ${result.processed} spam messages`);
    await updateBadge();
    return result;
  } catch (error) {
    console.error('Failed to delete spam:', error);
    throw error;
  }
}

/**
 * Add label to messages
 */
async function addLabel(messageIds: string[], labelId: string) {
  return await gmailAPI.addLabel(messageIds, labelId);
}

/**
 * Remove label from messages
 */
async function removeLabel(messageIds: string[], labelId: string) {
  return await gmailAPI.removeLabel(messageIds, labelId);
}

/**
 * Mark messages as read
 */
async function markAsRead(messageIds: string[]) {
  const result = await gmailAPI.markAsRead(messageIds);
  await updateBadge();
  return result;
}

/**
 * Mark messages as unread
 */
async function markAsUnread(messageIds: string[]) {
  const result = await gmailAPI.markAsUnread(messageIds);
  await updateBadge();
  return result;
}

/**
 * Archive messages
 */
async function archiveMessages(messageIds: string[]) {
  return await gmailAPI.archiveMessages(messageIds);
}

/**
 * Trash messages
 */
async function trashMessages(messageIds: string[]) {
  return await gmailAPI.trashMessages(messageIds);
}

/**
 * Get all Gmail labels
 */
async function getLabels() {
  return await gmailAPI.getLabels();
}

/**
 * Save user preferences
 */
async function savePreferences(preferences: UserPreferences) {
  return new Promise<void>((resolve) => {
    chrome.storage.sync.set({ preferences }, async () => {
      // Reinitialize AI service if API key changed
      if (preferences.apiKey) {
        const aiProvider = (preferences as any).aiProvider || 'openai';
        const endpoint = aiProvider === 'openai' 
          ? 'https://api.openai.com/v1/chat/completions'
          : 'https://api.anthropic.com/v1/messages';
          
        aiService.configureProvider({
          name: aiProvider,
          apiKey: preferences.apiKey,
          endpoint
        });
        
        aiService.setActiveProvider(aiProvider);
        
        // Also initialize classification service for backward compatibility
        await classificationService.initialize(preferences.apiKey);
      }
      
      // Update periodic sync
      if (preferences.autoCategorizationEnabled) {
        await setupPeriodicSync();
      } else {
        chrome.alarms.clear('emailSync');
      }
      
      resolve();
    });
  });
}

/**
 * Load user preferences
 */
async function loadPreferences(): Promise<UserPreferences> {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['preferences'], (result) => {
      const defaultPreferences: UserPreferences = {
        autoCategorizationEnabled: true,
        notificationsEnabled: true,
        categories: ['work', 'personal', 'friends', 'finance', 'shopping', 'social', 'news', 'spam', 'other', 'promotions', 'newsletters'],
        customRules: []
      };
      
      resolve(result.preferences || defaultPreferences);
    });
  });
}

/**
 * Add custom classification rule
 */
async function addCustomRule(rule: any) {
  await classificationService.addRule(rule);
  return { success: true };
}

/**
 * Remove custom classification rule
 */
async function removeCustomRule(ruleId: string) {
  await classificationService.removeRule(ruleId);
  return { success: true };
}

/**
 * Setup periodic email sync
 */
async function setupPeriodicSync() {
  // Clear existing alarm
  await chrome.alarms.clear('emailSync');
  
  // Create new alarm for every 5 minutes
  chrome.alarms.create('emailSync', {
    delayInMinutes: 5,
    periodInMinutes: 5
  });
}

/**
 * Handle alarm events
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'emailSync') {
    await syncEmails();
  }
});

/**
 * Sync and classify new emails
 */
async function syncEmails() {
  try {
    resetKeepAlive();
    
    const preferences = await loadPreferences();
    if (!preferences.autoCategorizationEnabled) {
      return { success: false, message: 'Auto-categorization disabled' };
    }
    
    // Get recent unread emails
    const response = await gmailAPI.listMessages(20, undefined, 'is:unread');
    
    if (response.messages.length > 0) {
      // Classify new emails
      const classified = await classificationService.classifyBatch(response.messages);
      
      // Update badge count
      await updateBadge();
      
      // Show notification for important emails
      const importantEmails = classified.filter(email => 
        email.isImportant || email.category === 'work'
      );
      
      if (importantEmails.length > 0 && preferences.notificationsEnabled) {
        await showNotification(
          'New Important Emails',
          `You have ${importantEmails.length} new important email(s)`
        );
      }
    }
    
    return { success: true, processed: response.messages.length };
  } catch (error) {
    console.error('Email sync failed:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

/**
 * Update extension badge with unread count
 */
async function updateBadge() {
  try {
    const response = await gmailAPI.listMessages(1, undefined, 'is:unread');
    const count = response.messages.length > 0 ? response.messages.length.toString() : '';
    
    chrome.action.setBadgeText({ text: count });
    chrome.action.setBadgeBackgroundColor({ color: '#4285F4' });
  } catch (error) {
    console.error('Failed to update badge:', error);
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setBadgeBackgroundColor({ color: '#EA4335' });
  }
}

/**
 * Show notification
 */
async function showNotification(title: string, message: string) {
  const preferences = await loadPreferences();
  if (!preferences.notificationsEnabled) return;
  
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title,
    message
  });
}

/**
 * Keep service worker alive by resetting timer
 */
function resetKeepAlive() {
  if (keepAlive) globalThis.clearTimeout(keepAlive);
  keepAlive = globalThis.setTimeout(() => {
    console.log('Keeping service worker alive...');
  }, 20000); // Reset every 20 seconds
}

// Export for testing
export {
  handleMessage,
  authenticate,
  getEmails,
  classifyEmails,
  syncEmails
};