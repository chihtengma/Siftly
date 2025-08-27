/**
 * Siftly Gmail Assistant - Content Script
 * Integrates Siftly features directly into Gmail's interface
 */

import { GmailInjector } from './gmail-injector';

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

function initialize() {
  console.log('🚀 Siftly Gmail Assistant initializing...');
  
  // Check if we're on Gmail
  if (!isGmailPage()) {
    console.log('Not on Gmail page, Siftly inactive');
    return;
  }

  // Create Gmail injector
  const injector = new GmailInjector();
  
  // Store reference for cleanup
  (window as any).__siftlyInjector = injector;
  
  // Listen for extension messages
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Content script received message:', request);
    
    switch (request.action) {
      case 'ping':
        sendResponse({ status: 'active' });
        break;
        
      case 'reload':
        window.location.reload();
        break;
        
      case 'getPageInfo':
        sendResponse({
          url: window.location.href,
          title: document.title,
          isGmail: isGmailPage()
        });
        break;
        
      default:
        sendResponse({ error: 'Unknown action' });
    }
    
    return true;
  });
  
  console.log('✅ Siftly Gmail Assistant initialized successfully');
}

/**
 * Check if current page is Gmail
 */
function isGmailPage(): boolean {
  return window.location.hostname === 'mail.google.com';
}

/**
 * Clean up on unload
 */
window.addEventListener('beforeunload', () => {
  const injector = (window as any).__siftlyInjector;
  if (injector) {
    injector.destroy();
  }
});

export {};