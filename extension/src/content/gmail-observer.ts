/**
 * Gmail DOM Observer
 * Watches for Gmail interface changes and provides hooks for feature injection
 */

export class GmailObserver {
  private observer: MutationObserver | null = null;
  private callbacks: Map<string, Function[]> = new Map();
  private selectors = {
    // Gmail UI elements
    composeButton: 'div[gh="cm"]',
    emailList: 'div[role="main"] .UI',
    emailThread: 'div[role="listitem"]',
    toolbar: 'div[gh="mtb"]',
    sidebar: 'div[role="navigation"]',
    composeWindow: 'div[role="dialog"]',
    emailContent: 'div[class*="ii gt"]',
    subject: 'h2[data-legacy-thread-id]',
    sender: 'span[email]',
    recipientArea: 'div[aria-label*="To"]',
    composeBody: 'div[role="textbox"][aria-label*="Message Body"]',
    sendButton: 'div[aria-label*="Send"]',
    moreActionsMenu: 'div[role="menu"]',
    labelButton: 'div[aria-label*="Labels"]',
    archiveButton: 'div[aria-label*="Archive"]',
    deleteButton: 'div[aria-label*="Delete"]',
    spamButton: 'div[aria-label*="Report spam"]',
    searchBox: 'input[aria-label="Search mail"]',
    settingsButton: 'div[aria-label*="Settings"]'
  };

  constructor() {
    this.init();
  }

  /**
   * Initialize the observer
   */
  private init() {
    // Wait for Gmail to load
    this.waitForGmail().then(() => {
      console.log('Siftly: Gmail interface detected');
      this.startObserving();
      this.trigger('gmail-ready');
    });
  }

  /**
   * Wait for Gmail interface to be ready
   */
  private waitForGmail(): Promise<void> {
    return new Promise((resolve) => {
      const checkGmail = () => {
        // Check if Gmail's main container is loaded
        const mainContainer = document.querySelector('div[role="main"]');
        const toolbar = document.querySelector(this.selectors.toolbar);
        
        if (mainContainer && toolbar) {
          resolve();
        } else {
          setTimeout(checkGmail, 500);
        }
      };
      
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', checkGmail);
      } else {
        checkGmail();
      }
    });
  }

  /**
   * Start observing Gmail DOM changes
   */
  private startObserving() {
    this.observer = new MutationObserver((mutations) => {
      this.handleMutations(mutations);
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'role', 'aria-label']
    });

    // Initial detection
    this.detectCurrentView();
  }

  /**
   * Handle DOM mutations
   */
  private handleMutations(mutations: MutationRecord[]) {
    for (const mutation of mutations) {
      // Detect compose window
      if (this.isComposeWindow(mutation)) {
        this.trigger('compose-opened', this.getComposeWindow());
      }

      // Detect email list changes
      if (this.isEmailListChange(mutation)) {
        this.trigger('email-list-updated', this.getEmailList());
      }

      // Detect email thread view
      if (this.isEmailThreadView(mutation)) {
        this.trigger('email-opened', this.getCurrentEmail());
      }

      // Detect toolbar changes
      if (this.isToolbarChange(mutation)) {
        this.trigger('toolbar-updated', this.getToolbar());
      }
    }
  }

  /**
   * Check if mutation is a compose window
   */
  private isComposeWindow(mutation: MutationRecord): boolean {
    if (mutation.type === 'childList') {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) {
          const compose = node.querySelector(this.selectors.composeWindow) || 
                         (node.matches?.(this.selectors.composeWindow) ? node : null);
          if (compose) return true;
        }
      }
    }
    return false;
  }

  /**
   * Check if mutation is email list change
   */
  private isEmailListChange(mutation: MutationRecord): boolean {
    const target = mutation.target as Element;
    return target.matches?.('div[role="main"]') || 
           target.closest('div[role="main"]') !== null;
  }

  /**
   * Check if mutation is email thread view
   */
  private isEmailThreadView(mutation: MutationRecord): boolean {
    const target = mutation.target as Element;
    return target.querySelector('h2[data-legacy-thread-id]') !== null;
  }

  /**
   * Check if mutation is toolbar change
   */
  private isToolbarChange(mutation: MutationRecord): boolean {
    const target = mutation.target as Element;
    return target.matches?.(this.selectors.toolbar) || 
           target.closest(this.selectors.toolbar) !== null;
  }

  /**
   * Detect current Gmail view
   */
  detectCurrentView(): string {
    const url = window.location.hash;
    
    if (url.includes('#inbox')) return 'inbox';
    if (url.includes('#sent')) return 'sent';
    if (url.includes('#drafts')) return 'drafts';
    if (url.includes('#imp')) return 'important';
    if (url.includes('#starred')) return 'starred';
    if (url.includes('#trash')) return 'trash';
    if (url.includes('#spam')) return 'spam';
    if (url.includes('#all')) return 'all';
    if (url.includes('#search')) return 'search';
    if (url.match(/#[a-zA-Z0-9]+/)) return 'email';
    
    return 'inbox';
  }

  /**
   * Get compose window element
   */
  getComposeWindow(): Element | null {
    return document.querySelector(this.selectors.composeWindow);
  }

  /**
   * Get email list container
   */
  getEmailList(): Element[] {
    return Array.from(document.querySelectorAll(this.selectors.emailThread));
  }

  /**
   * Get current email content
   */
  getCurrentEmail(): Element | null {
    return document.querySelector(this.selectors.emailContent);
  }

  /**
   * Get toolbar element
   */
  getToolbar(): Element | null {
    return document.querySelector(this.selectors.toolbar);
  }

  /**
   * Get sidebar element
   */
  getSidebar(): Element | null {
    return document.querySelector(this.selectors.sidebar);
  }

  /**
   * Register event callback
   */
  on(event: string, callback: Function) {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, []);
    }
    this.callbacks.get(event)?.push(callback);
  }

  /**
   * Remove event callback
   */
  off(event: string, callback: Function) {
    const callbacks = this.callbacks.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  /**
   * Trigger event
   */
  private trigger(event: string, data?: any) {
    const callbacks = this.callbacks.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(data));
    }
  }

  /**
   * Get email data from list item
   */
  getEmailDataFromElement(element: Element): any {
    const subjectEl = element.querySelector('.y6 span[id]:not([aria-label])');
    const senderEl = element.querySelector('.yW span[email]');
    const snippetEl = element.querySelector('.y2');
    const dateEl = element.querySelector('.xW span[title]');
    
    return {
      subject: subjectEl?.textContent?.trim() || '',
      sender: senderEl?.getAttribute('email') || senderEl?.textContent?.trim() || '',
      snippet: snippetEl?.textContent?.trim() || '',
      date: dateEl?.getAttribute('title') || dateEl?.textContent?.trim() || '',
      isUnread: element.classList.contains('zE'),
      isImportant: element.querySelector('.pG') !== null,
      hasAttachment: element.querySelector('.aZo') !== null,
      element: element
    };
  }

  /**
   * Inject element into Gmail interface
   */
  injectElement(target: 'toolbar' | 'sidebar' | 'compose' | 'email', element: HTMLElement) {
    let container: Element | null = null;
    
    switch (target) {
      case 'toolbar':
        container = this.getToolbar();
        if (container) {
          const actionsContainer = container.querySelector('div.G-tF') || container;
          actionsContainer.appendChild(element);
        }
        break;
        
      case 'sidebar':
        container = this.getSidebar();
        if (container) {
          container.appendChild(element);
        }
        break;
        
      case 'compose':
        container = this.getComposeWindow();
        if (container) {
          const toolbar = container.querySelector('div[command="docs"]')?.parentElement;
          if (toolbar) {
            toolbar.appendChild(element);
          }
        }
        break;
        
      case 'email':
        container = this.getCurrentEmail();
        if (container) {
          container.parentElement?.insertBefore(element, container);
        }
        break;
    }
    
    return container !== null;
  }

  /**
   * Clean up observer
   */
  destroy() {
    this.observer?.disconnect();
    this.callbacks.clear();
  }
}