/**
 * Gmail UI Injector
 * Injects Siftly features into Gmail's interface
 */

import { GmailObserver } from './gmail-observer';
import { aiService } from '../services/ai-service';
import type { EmailData, CategoryResult, ComposeAssistance, EmailSummary } from '../types';

export class GmailInjector {
  private observer: GmailObserver;
  private injectedElements: Set<Element> = new Set();
  private floatingWidget: HTMLElement | null = null;

  constructor() {
    this.observer = new GmailObserver();
    this.init();
  }

  /**
   * Initialize injector
   */
  private init() {
    // Listen for Gmail ready event
    this.observer.on('gmail-ready', () => {
      console.log('Siftly: Initializing Gmail integration');
      this.injectStyles();
      this.injectFloatingWidget();
      this.injectToolbarButtons();
      this.setupEventListeners();
    });

    // Listen for compose window
    this.observer.on('compose-opened', (composeWindow: Element) => {
      this.injectComposeAssistant(composeWindow);
    });

    // Listen for email list updates
    this.observer.on('email-list-updated', (emails: Element[]) => {
      this.enhanceEmailList(emails);
    });

    // Listen for email opened
    this.observer.on('email-opened', (email: Element) => {
      this.enhanceEmailView(email);
    });
  }

  /**
   * Inject custom styles
   */
  private injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      /* Siftly Custom Styles */
      .siftly-widget {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999;
        animation: siftly-slide-up 0.3s ease-out;
      }

      @keyframes siftly-slide-up {
        from {
          opacity: 0;
          transform: translateY(20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .siftly-button {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%);
        color: white;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
        transition: all 0.2s ease;
      }

      .siftly-button:hover {
        transform: scale(1.1);
        box-shadow: 0 6px 20px rgba(59, 130, 246, 0.5);
      }

      .siftly-panel {
        position: absolute;
        bottom: 70px;
        right: 0;
        width: 320px;
        max-height: 480px;
        background: white;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
        display: none;
        overflow: hidden;
        animation: siftly-fade-in 0.2s ease-out;
      }

      .siftly-panel.open {
        display: block;
      }

      @keyframes siftly-fade-in {
        from {
          opacity: 0;
          transform: scale(0.95);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      .siftly-panel-header {
        background: linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%);
        color: white;
        padding: 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .siftly-panel-body {
        padding: 16px;
        max-height: 400px;
        overflow-y: auto;
      }

      .siftly-category-badge {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: 500;
        margin-left: 8px;
      }

      .siftly-category-work {
        background: #DBEAFE;
        color: #1E40AF;
      }

      .siftly-category-personal {
        background: #D1FAE5;
        color: #065F46;
      }

      .siftly-category-promotions {
        background: #FED7AA;
        color: #C2410C;
      }

      .siftly-category-social {
        background: #FCE7F3;
        color: #BE185D;
      }

      .siftly-category-spam {
        background: #FEE2E2;
        color: #B91C1C;
      }

      .siftly-toolbar-button {
        display: inline-flex;
        align-items: center;
        padding: 8px 16px;
        margin-left: 8px;
        border-radius: 8px;
        background: #3B82F6;
        color: white;
        border: none;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.2s ease;
      }

      .siftly-toolbar-button:hover {
        background: #2563EB;
        transform: translateY(-1px);
      }

      .siftly-compose-assistant {
        border-top: 1px solid #E5E7EB;
        padding: 12px;
        background: #F9FAFB;
      }

      .siftly-suggestion {
        padding: 8px 12px;
        background: white;
        border: 1px solid #E5E7EB;
        border-radius: 6px;
        margin-bottom: 8px;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .siftly-suggestion:hover {
        border-color: #3B82F6;
        background: #EFF6FF;
      }

      .siftly-email-indicator {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
      }

      .siftly-confidence-bar {
        width: 40px;
        height: 4px;
        background: #E5E7EB;
        border-radius: 2px;
        overflow: hidden;
      }

      .siftly-confidence-fill {
        height: 100%;
        background: #10B981;
        transition: width 0.3s ease;
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Inject floating widget
   */
  private injectFloatingWidget() {
    this.floatingWidget = document.createElement('div');
    this.floatingWidget.className = 'siftly-widget';
    this.floatingWidget.innerHTML = `
      <button class="siftly-button" id="siftly-widget-button">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 8L12 13L4 8V6L12 11L20 6V8Z" fill="currentColor"/>
          <path d="M20 12L12 17L4 12V14L12 19L20 14V12Z" fill="currentColor"/>
          <path d="M4 18V4H20V18H4Z" stroke="currentColor" stroke-width="2"/>
        </svg>
      </button>
      <div class="siftly-panel" id="siftly-panel">
        <div class="siftly-panel-header">
          <div style="display: flex; align-items: center;">
            <span style="font-weight: 600; font-size: 16px;">Siftly Assistant</span>
          </div>
          <button id="siftly-panel-close" style="background: none; border: none; color: white; cursor: pointer; padding: 4px;">
            <svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
            </svg>
          </button>
        </div>
        <div class="siftly-panel-body">
          <div id="siftly-stats" style="margin-bottom: 16px;">
            <h3 style="font-size: 14px; font-weight: 600; margin-bottom: 12px;">Email Statistics</h3>
            <div id="siftly-stats-content">Loading...</div>
          </div>
          
          <div id="siftly-actions">
            <h3 style="font-size: 14px; font-weight: 600; margin-bottom: 12px;">Quick Actions</h3>
            <button class="siftly-action-button" data-action="categorize" style="width: 100%; padding: 10px; margin-bottom: 8px; background: #F3F4F6; border: none; border-radius: 6px; cursor: pointer;">
              🏷️ Auto-Categorize Inbox
            </button>
            <button class="siftly-action-button" data-action="cleanup" style="width: 100%; padding: 10px; margin-bottom: 8px; background: #F3F4F6; border: none; border-radius: 6px; cursor: pointer;">
              🧹 Clean Spam & Trash
            </button>
            <button class="siftly-action-button" data-action="summary" style="width: 100%; padding: 10px; margin-bottom: 8px; background: #F3F4F6; border: none; border-radius: 6px; cursor: pointer;">
              📊 Generate Daily Summary
            </button>
          </div>
          
          <div id="siftly-insights" style="margin-top: 16px;">
            <h3 style="font-size: 14px; font-weight: 600; margin-bottom: 12px;">AI Insights</h3>
            <div id="siftly-insights-content" style="padding: 12px; background: #F9FAFB; border-radius: 6px; font-size: 13px; color: #6B7280;">
              Click on an email to see AI-powered insights
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(this.floatingWidget);

    // Setup widget toggle
    const button = document.getElementById('siftly-widget-button');
    const panel = document.getElementById('siftly-panel');
    const closeBtn = document.getElementById('siftly-panel-close');

    button?.addEventListener('click', () => {
      panel?.classList.toggle('open');
      if (panel?.classList.contains('open')) {
        this.updateStats();
      }
    });

    closeBtn?.addEventListener('click', () => {
      panel?.classList.remove('open');
    });

    // Setup action buttons
    document.querySelectorAll('.siftly-action-button').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const action = (e.target as HTMLElement).dataset.action;
        this.handleQuickAction(action);
      });
    });
  }

  /**
   * Inject toolbar buttons
   */
  private injectToolbarButtons() {
    const toolbar = this.observer.getToolbar();
    if (!toolbar || this.injectedElements.has(toolbar)) return;

    const buttonContainer = document.createElement('div');
    buttonContainer.style.display = 'inline-flex';
    buttonContainer.style.marginLeft = '8px';
    
    // Categorize button
    const categorizeBtn = document.createElement('button');
    categorizeBtn.className = 'siftly-toolbar-button';
    categorizeBtn.innerHTML = '🏷️ Categorize';
    categorizeBtn.addEventListener('click', () => this.categorizeSelected());
    buttonContainer.appendChild(categorizeBtn);

    // Smart Clean button
    const cleanBtn = document.createElement('button');
    cleanBtn.className = 'siftly-toolbar-button';
    cleanBtn.innerHTML = '🧹 Smart Clean';
    cleanBtn.addEventListener('click', () => this.smartClean());
    buttonContainer.appendChild(cleanBtn);

    const actionsContainer = toolbar.querySelector('.G-Ni.J-J5-Ji') || toolbar;
    actionsContainer.appendChild(buttonContainer);
    
    this.injectedElements.add(toolbar);
  }

  /**
   * Inject compose assistant
   */
  private injectComposeAssistant(composeWindow: Element) {
    if (this.injectedElements.has(composeWindow)) return;

    const assistant = document.createElement('div');
    assistant.className = 'siftly-compose-assistant';
    assistant.innerHTML = `
      <div style="display: flex; align-items: center; margin-bottom: 8px;">
        <span style="font-weight: 500; font-size: 13px; color: #374151;">✨ AI Writing Assistant</span>
      </div>
      <div id="siftly-compose-suggestions">
        <div class="siftly-suggestion" data-template="professional">
          📧 Professional Response
        </div>
        <div class="siftly-suggestion" data-template="friendly">
          😊 Friendly Reply
        </div>
        <div class="siftly-suggestion" data-template="decline">
          ❌ Polite Decline
        </div>
      </div>
      <textarea 
        id="siftly-compose-prompt" 
        placeholder="Or describe what you want to write..." 
        style="width: 100%; padding: 8px; border: 1px solid #E5E7EB; border-radius: 6px; font-size: 13px; resize: none;"
        rows="2"
      ></textarea>
      <button 
        id="siftly-compose-generate"
        style="margin-top: 8px; padding: 8px 16px; background: #3B82F6; color: white; border: none; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;"
      >
        Generate with AI
      </button>
    `;

    const bodyArea = composeWindow.querySelector('.aoD.hl') || composeWindow.querySelector('.aO7');
    if (bodyArea) {
      bodyArea.appendChild(assistant);
      
      // Setup suggestion clicks
      assistant.querySelectorAll('.siftly-suggestion').forEach(suggestion => {
        suggestion.addEventListener('click', (e) => {
          const template = (e.target as HTMLElement).dataset.template;
          this.applyEmailTemplate(template, composeWindow);
        });
      });

      // Setup AI generation
      const generateBtn = document.getElementById('siftly-compose-generate');
      const promptArea = document.getElementById('siftly-compose-prompt') as HTMLTextAreaElement;
      
      generateBtn?.addEventListener('click', () => {
        if (promptArea?.value) {
          this.generateEmailContent(promptArea.value, composeWindow);
        }
      });
      
      this.injectedElements.add(composeWindow);
    }
  }

  /**
   * Enhance email list with categories
   */
  private enhanceEmailList(emails: Element[]) {
    emails.forEach(email => {
      if (this.injectedElements.has(email)) return;

      const emailData = this.observer.getEmailDataFromElement(email);
      
      // Get category using AI service
      this.categorizeEmailWithAI(email, emailData);

      this.injectedElements.add(email);
    });
  }

  /**
   * Categorize email with AI service
   */
  private async categorizeEmailWithAI(email: Element, emailData: any) {
    try {
      // Convert observer data to EmailData format
      const processedEmailData: EmailData = {
        id: emailData.element?.getAttribute('data-legacy-thread-id') || '',
        subject: emailData.subject,
        sender: emailData.sender,
        recipient: '',
        snippet: emailData.snippet,
        date: new Date(emailData.date || Date.now()),
        labels: []
      };

      // Get category from AI service if available
      if (aiService.isAvailable()) {
        const result: CategoryResult = await aiService.categorizeEmail(processedEmailData);
        
        const badge = document.createElement('span');
        badge.className = `siftly-category-badge siftly-category-${result.category}`;
        badge.textContent = result.category;
        badge.title = `${result.reasoning} (${Math.round(result.confidence * 100)}% confidence)`;
        
        const subjectLine = email.querySelector('.y6');
        if (subjectLine) {
          subjectLine.appendChild(badge);
        }

        // Add confidence indicator if confidence is less than perfect
        if (result.confidence < 1) {
          const indicator = document.createElement('div');
          indicator.className = 'siftly-email-indicator';
          indicator.innerHTML = `
            <div class="siftly-confidence-bar">
              <div class="siftly-confidence-fill" style="width: ${result.confidence * 100}%"></div>
            </div>
          `;
          (email as HTMLElement).style.position = 'relative';
          email.appendChild(indicator);
        }
      }
    } catch (error) {
      console.warn('Failed to categorize email:', error);
    }
  }

  /**
   * Enhance email view
   */
  private enhanceEmailView(email: Element) {
    if (!email || this.injectedElements.has(email)) return;

    const enhancementBar = document.createElement('div');
    enhancementBar.style.cssText = `
      background: linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%);
      padding: 12px;
      border-radius: 8px;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    `;
    
    enhancementBar.innerHTML = `
      <div style="display: flex; align-items: center;">
        <span style="font-weight: 500; color: #1E40AF; margin-right: 16px;">🤖 Siftly AI Analysis</span>
        <span id="siftly-email-category" style="padding: 4px 12px; background: white; border-radius: 12px; font-size: 12px; font-weight: 500;"></span>
      </div>
      <div style="display: flex; gap: 8px;">
        <button class="siftly-email-action" data-action="summarize" style="padding: 6px 12px; background: white; border: none; border-radius: 6px; font-size: 12px; cursor: pointer;">
          📝 Summarize
        </button>
        <button class="siftly-email-action" data-action="respond" style="padding: 6px 12px; background: white; border: none; border-radius: 6px; font-size: 12px; cursor: pointer;">
          💬 Smart Reply
        </button>
        <button class="siftly-email-action" data-action="translate" style="padding: 6px 12px; background: white; border: none; border-radius: 6px; font-size: 12px; cursor: pointer;">
          🌐 Translate
        </button>
      </div>
    `;

    email.parentElement?.insertBefore(enhancementBar, email);

    // Setup action buttons
    enhancementBar.querySelectorAll('.siftly-email-action').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const action = (e.target as HTMLElement).dataset.action;
        this.handleEmailAction(action, email);
      });
    });

    this.injectedElements.add(email);
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners() {
    // Listen for keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Alt + S for Siftly panel
      if (e.altKey && e.key === 's') {
        e.preventDefault();
        document.getElementById('siftly-widget-button')?.click();
      }

      // Alt + C for categorize
      if (e.altKey && e.key === 'c') {
        e.preventDefault();
        this.categorizeSelected();
      }
    });
  }

  /**
   * Handle quick actions
   */
  private handleQuickAction(action: string | undefined) {
    switch (action) {
      case 'categorize':
        this.categorizeInbox();
        break;
      case 'cleanup':
        this.cleanupEmails();
        break;
      case 'summary':
        this.generateDailySummary();
        break;
    }
  }

  /**
   * Handle email actions
   */
  private handleEmailAction(action: string | undefined, email: Element) {
    const emailContent = email.textContent || '';
    
    switch (action) {
      case 'summarize':
        this.summarizeEmail(emailContent);
        break;
      case 'respond':
        this.generateSmartReply(emailContent);
        break;
      case 'translate':
        this.translateEmail(emailContent);
        break;
    }
  }

  /**
   * Apply email template
   */
  private applyEmailTemplate(template: string | undefined, composeWindow: Element) {
    const messageBody = composeWindow.querySelector('div[role="textbox"]') as HTMLElement;
    if (!messageBody) return;

    const templates: Record<string, string> = {
      professional: `Dear [Name],

Thank you for your email. I appreciate you reaching out regarding this matter.

[Your response here]

Please let me know if you need any additional information.

Best regards,
[Your name]`,
      friendly: `Hi [Name],

Thanks for getting in touch! 

[Your response here]

Looking forward to hearing from you!

Cheers,
[Your name]`,
      decline: `Hi [Name],

Thank you for considering me for this opportunity. 

After careful consideration, I've decided that I won't be able to [participate/accept/proceed] at this time due to other commitments.

I appreciate your understanding and hope we can connect on future opportunities.

Best wishes,
[Your name]`
    };

    if (template && templates[template]) {
      messageBody.innerHTML = templates[template].replace(/\n/g, '<br>');
    }
  }

  /**
   * Generate email content with AI
   */
  private async generateEmailContent(prompt: string, composeWindow: Element) {
    const messageBody = composeWindow.querySelector('div[role="textbox"]') as HTMLElement;
    if (!messageBody) return;

    if (!aiService.isAvailable()) {
      console.warn('AI service not available for email generation');
      return;
    }

    try {
      // Get context from compose window
      const recipientEl = composeWindow.querySelector('input[aria-label*="To"]') as HTMLInputElement;
      const subjectEl = composeWindow.querySelector('input[aria-label*="Subject"]') as HTMLInputElement;
      
      const context = {
        recipient: recipientEl?.value || '',
        purpose: subjectEl?.value || ''
      };

      const assistance: ComposeAssistance = await aiService.getComposeAssistance(prompt, context);
      
      if (assistance.improvedText) {
        messageBody.innerHTML = assistance.improvedText.replace(/\n/g, '<br>');
      } else if (assistance.suggestions.length > 0) {
        // Show suggestions as a popup
        this.showComposeSuggestions(assistance.suggestions, messageBody);
      }
    } catch (error) {
      console.error('Failed to generate email content:', error);
    }
  }

  /**
   * Show compose suggestions as popup
   */
  private showComposeSuggestions(suggestions: string[], messageBody: HTMLElement) {
    // Remove existing suggestions popup
    const existingPopup = document.querySelector('.siftly-suggestions-popup');
    if (existingPopup) {
      existingPopup.remove();
    }

    const popup = document.createElement('div');
    popup.className = 'siftly-suggestions-popup';
    popup.style.cssText = `
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background: white;
      border: 1px solid #E5E7EB;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
      z-index: 1000;
      max-height: 200px;
      overflow-y: auto;
    `;

    const suggestionsList = suggestions.map(suggestion => `
      <div class="siftly-suggestion-item" style="
        padding: 12px;
        border-bottom: 1px solid #F3F4F6;
        cursor: pointer;
        transition: background 0.2s ease;
      " onmouseover="this.style.background='#F9FAFB'" onmouseout="this.style.background='white'">
        ${suggestion}
      </div>
    `).join('');

    popup.innerHTML = `
      <div style="padding: 8px 12px; background: #F3F4F6; font-weight: 500; font-size: 12px; color: #6B7280;">
        AI Suggestions
      </div>
      ${suggestionsList}
    `;

    // Position relative to message body
    (messageBody.parentElement! as HTMLElement).style.position = 'relative';
    messageBody.parentElement!.appendChild(popup);

    // Add click handlers
    popup.querySelectorAll('.siftly-suggestion-item').forEach((item, index) => {
      item.addEventListener('click', () => {
        messageBody.innerHTML = (suggestions[index] || '').replace(/\n/g, '<br>');
        popup.remove();
      });
    });

    // Auto-close after 10 seconds
    setTimeout(() => {
      if (popup.parentElement) {
        popup.remove();
      }
    }, 10000);
  }

  /**
   * Categorize selected emails
   */
  private categorizeSelected() {
    console.log('Categorizing selected emails...');
    chrome.runtime.sendMessage({ action: 'categorizeSelected' });
  }

  /**
   * Smart clean emails
   */
  private smartClean() {
    console.log('Running smart clean...');
    chrome.runtime.sendMessage({ action: 'smartClean' });
  }

  /**
   * Categorize inbox
   */
  private categorizeInbox() {
    console.log('Categorizing inbox...');
    chrome.runtime.sendMessage({ action: 'categorizeInbox' });
  }

  /**
   * Cleanup emails
   */
  private cleanupEmails() {
    console.log('Cleaning up emails...');
    chrome.runtime.sendMessage({ action: 'cleanupEmails' });
  }

  /**
   * Generate daily summary
   */
  private generateDailySummary() {
    console.log('Generating daily summary...');
    chrome.runtime.sendMessage({ action: 'generateSummary' });
  }

  /**
   * Summarize email
   */
  private async summarizeEmail(content: string) {
    if (!aiService.isAvailable()) {
      console.warn('AI service not available for summarization');
      return;
    }

    try {
      // Create basic EmailData for summarization
      const emailData: EmailData = {
        id: '',
        subject: '',
        sender: '',
        recipient: '',
        snippet: content.substring(0, 500),
        body: content,
        date: new Date(),
        labels: []
      };

      const summary: EmailSummary = await aiService.summarizeEmail(emailData);
      
      const insightsDiv = document.getElementById('siftly-insights-content');
      if (insightsDiv) {
        insightsDiv.innerHTML = `
          <div style="margin-bottom: 12px;">
            <strong>📝 Summary:</strong><br>
            ${summary.summary}
          </div>
          ${summary.keyPoints.length > 0 ? `
            <div style="margin-bottom: 12px;">
              <strong>🎯 Key Points:</strong><br>
              <ul style="margin: 4px 0; padding-left: 20px;">
                ${summary.keyPoints.map(point => `<li>${point}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
          <div style="display: flex; gap: 12px; font-size: 12px;">
            <span>📈 Sentiment: ${summary.sentiment}</span>
            <span>⚡ Urgency: ${summary.urgency}</span>
          </div>
        `;
      }
    } catch (error) {
      console.error('Failed to summarize email:', error);
      const insightsDiv = document.getElementById('siftly-insights-content');
      if (insightsDiv) {
        insightsDiv.innerHTML = '<span style="color: #EF4444;">Failed to generate summary</span>';
      }
    }
  }

  /**
   * Generate smart reply
   */
  private generateSmartReply(content: string) {
    chrome.runtime.sendMessage({
      action: 'generateReply',
      content: content
    }, (response) => {
      if (response?.reply) {
        // Open compose with pre-filled reply
        const composeButton = document.querySelector('div[gh="cm"]') as HTMLElement;
        composeButton?.click();
        
        setTimeout(() => {
          const messageBody = document.querySelector('div[role="textbox"]') as HTMLElement;
          if (messageBody) {
            messageBody.innerHTML = response.reply.replace(/\n/g, '<br>');
          }
        }, 500);
      }
    });
  }

  /**
   * Translate email
   */
  private translateEmail(content: string) {
    chrome.runtime.sendMessage({
      action: 'translateEmail',
      content: content
    }, (response) => {
      const insightsDiv = document.getElementById('siftly-insights-content');
      if (insightsDiv && response?.translation) {
        insightsDiv.innerHTML = `<strong>Translation:</strong><br>${response.translation}`;
      }
    });
  }

  /**
   * Update statistics
   */
  private updateStats() {
    chrome.runtime.sendMessage({ action: 'getStats' }, (response) => {
      const statsDiv = document.getElementById('siftly-stats-content');
      if (statsDiv && response) {
        statsDiv.innerHTML = `
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;">
            <div style="padding: 8px; background: #F3F4F6; border-radius: 6px;">
              <div style="font-size: 20px; font-weight: 600; color: #3B82F6;">${response.totalEmails || 0}</div>
              <div style="font-size: 11px; color: #6B7280;">Total Emails</div>
            </div>
            <div style="padding: 8px; background: #F3F4F6; border-radius: 6px;">
              <div style="font-size: 20px; font-weight: 600; color: #10B981;">${response.categorized || 0}</div>
              <div style="font-size: 11px; color: #6B7280;">Categorized</div>
            </div>
            <div style="padding: 8px; background: #F3F4F6; border-radius: 6px;">
              <div style="font-size: 20px; font-weight: 600; color: #F59E0B;">${response.unread || 0}</div>
              <div style="font-size: 11px; color: #6B7280;">Unread</div>
            </div>
            <div style="padding: 8px; background: #F3F4F6; border-radius: 6px;">
              <div style="font-size: 20px; font-weight: 600; color: #EF4444;">${response.spam || 0}</div>
              <div style="font-size: 11px; color: #6B7280;">Spam</div>
            </div>
          </div>
        `;
      }
    });
  }

  /**
   * Clean up
   */
  destroy() {
    this.observer.destroy();
    this.injectedElements.clear();
    this.floatingWidget?.remove();
  }
}