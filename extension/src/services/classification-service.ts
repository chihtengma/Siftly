import type { 
  GmailMessage, 
  EmailCategory, 
  ProcessedEmail, 
  CategoryRule 
} from '@/types';

interface ClassificationResult {
  category: EmailCategory;
  confidence: number;
  reasoning?: string;
}

interface AIProvider {
  classify(email: ProcessedEmail): Promise<ClassificationResult>;
}

/**
 * Email Classification Service
 * Handles email categorization using AI and rule-based classification
 */
export class ClassificationService {
  private aiProvider: AIProvider | null = null;
  private customRules: CategoryRule[] = [];
  private apiKey: string | null = null;
  
  // Classification thresholds
  private readonly MIN_CONFIDENCE_THRESHOLD = 0.6;
  
  // Cache for recent classifications
  private classificationCache = new Map<string, ClassificationResult>();
  private readonly CACHE_SIZE = 1000;

  /**
   * Initialize the service with API key
   */
  async initialize(apiKey?: string): Promise<void> {
    if (apiKey) {
      this.apiKey = apiKey;
      // Initialize AI provider based on available API key
      this.aiProvider = await this.createAIProvider(apiKey);
    } else {
      console.log('No API key provided, AI classification disabled');
    }
    
    // Load custom rules from storage
    await this.loadCustomRules();
  }

  /**
   * Classify a single email
   */
  async classifyEmail(message: GmailMessage): Promise<ProcessedEmail> {
    // Convert Gmail message to processed email format
    const processedEmail = this.parseGmailMessage(message);
    
    // Check cache first
    const cached = this.classificationCache.get(message.id);
    if (cached) {
      return {
        ...processedEmail,
        category: cached.category,
        confidence: cached.confidence
      };
    }

    // Try rule-based classification first
    const ruleResult = this.applyRules(processedEmail);
    if (ruleResult) {
      this.cacheResult(message.id, ruleResult);
      return {
        ...processedEmail,
        category: ruleResult.category,
        confidence: ruleResult.confidence
      };
    }

    // If AI provider is available and API key is set, use it
    if (this.aiProvider && this.apiKey) {
      try {
        const aiResult = await this.aiProvider.classify(processedEmail);
        
        // Only use AI result if confidence is above threshold
        if (aiResult.confidence >= this.MIN_CONFIDENCE_THRESHOLD) {
          this.cacheResult(message.id, aiResult);
          return {
            ...processedEmail,
            category: aiResult.category,
            confidence: aiResult.confidence
          };
        }
      } catch (error) {
        console.warn('AI classification failed:', error);
      }
    }

    // Fallback to heuristic classification
    const heuristicResult = this.heuristicClassify(processedEmail);
    this.cacheResult(message.id, heuristicResult);
    
    return {
      ...processedEmail,
      category: heuristicResult.category,
      confidence: heuristicResult.confidence
    };
  }

  /**
   * Batch classify multiple emails
   */
  async classifyBatch(messages: GmailMessage[]): Promise<ProcessedEmail[]> {
    const results = await Promise.all(
      messages.map(message => this.classifyEmail(message))
    );
    
    return results;
  }

  /**
   * Apply custom rules to classify email
   */
  private applyRules(email: ProcessedEmail): ClassificationResult | null {
    // Sort rules by priority (higher priority first)
    const sortedRules = [...this.customRules].sort((a, b) => b.priority - a.priority);
    
    for (const rule of sortedRules) {
      if (this.matchesRule(email, rule)) {
        return {
          category: rule.category,
          confidence: 1.0, // Rules have 100% confidence
          reasoning: `Matched rule: ${rule.name}`
        };
      }
    }
    
    return null;
  }

  /**
   * Check if email matches a rule
   */
  private matchesRule(email: ProcessedEmail, rule: CategoryRule): boolean {
    const { conditions } = rule;
    
    // Check from condition
    if (conditions.from) {
      const pattern = new RegExp(conditions.from, 'i');
      if (!pattern.test(email.from)) {
        return false;
      }
    }
    
    // Check subject condition
    if (conditions.subject) {
      const pattern = new RegExp(conditions.subject, 'i');
      if (!pattern.test(email.subject)) {
        return false;
      }
    }
    
    // Check body content condition
    if (conditions.contains && email.body) {
      const pattern = new RegExp(conditions.contains, 'i');
      if (!pattern.test(email.body)) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Heuristic classification based on patterns
   */
  private heuristicClassify(email: ProcessedEmail): ClassificationResult {
    const { from, subject, body, labels } = email;
    const content = `${from} ${subject} ${body || ''}`.toLowerCase();
    
    // Work patterns
    const workPatterns = [
      '@company.com', 'meeting', 'deadline', 'project', 'report',
      'urgent', 'asap', 'quarterly', 'budget', 'invoice', 'contract'
    ];
    
    // Promotions patterns
    const promoPatterns = [
      'sale', 'discount', 'offer', 'deal', 'save', 'limited time',
      'exclusive', 'promo', 'coupon', 'free shipping', '% off'
    ];
    
    // Social patterns
    const socialPatterns = [
      'facebook', 'twitter', 'instagram', 'linkedin', 'youtube',
      'notification', 'commented', 'liked', 'shared', 'tagged'
    ];
    
    // Newsletter patterns
    const newsletterPatterns = [
      'newsletter', 'digest', 'weekly', 'monthly', 'subscribe',
      'unsubscribe', 'update', 'news', 'bulletin'
    ];
    
    // Friends patterns (personal emails)
    const friendsPatterns = [
      'hey', 'hi there', 'what\'s up', 'how are you', 'miss you',
      'catch up', 'hang out', 'party', 'birthday', 'wedding'
    ];
    
    // Check Gmail labels for hints
    if (labels.includes('SPAM')) {
      return { category: 'spam', confidence: 0.95 };
    }
    
    if (labels.includes('CATEGORY_PROMOTIONS')) {
      return { category: 'promotions', confidence: 0.85 };
    }
    
    if (labels.includes('CATEGORY_SOCIAL')) {
      return { category: 'social', confidence: 0.85 };
    }
    
    // Pattern matching with scoring
    const scores: Record<EmailCategory, number> = {
      work: this.calculatePatternScore(content, workPatterns),
      personal: 0,
      friends: this.calculatePatternScore(content, friendsPatterns),
      finance: 0,
      shopping: 0,
      social: this.calculatePatternScore(content, socialPatterns),
      news: this.calculatePatternScore(content, newsletterPatterns),
      spam: 0,
      other: 0,
      promotions: this.calculatePatternScore(content, promoPatterns),
      newsletters: this.calculatePatternScore(content, newsletterPatterns)
    };
    
    // Domain-based scoring
    const domain = from.split('@')[1]?.toLowerCase();
    if (domain) {
      if (domain.includes('gmail') || domain.includes('yahoo') || domain.includes('hotmail')) {
        scores.personal += 0.3;
        scores.friends += 0.2;
      }
      
      if (domain.includes('noreply') || domain.includes('no-reply')) {
        scores.newsletters += 0.4;
        scores.promotions += 0.2;
        scores.news += 0.3;
      }

      // Financial domains
      if (domain.includes('bank') || domain.includes('paypal') || domain.includes('stripe')) {
        scores.finance += 0.6;
      }

      // Shopping domains  
      if (domain.includes('amazon') || domain.includes('shop') || domain.includes('store')) {
        scores.shopping += 0.5;
      }
    }
    
    // Find category with highest score
    let maxScore = 0;
    let bestCategory: EmailCategory = 'other';
    
    for (const [category, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        bestCategory = category as EmailCategory;
      }
    }
    
    // Calculate confidence based on score
    const confidence = Math.min(0.95, maxScore * 0.7 + 0.3);
    
    return {
      category: bestCategory,
      confidence
    };
  }

  /**
   * Calculate pattern matching score
   */
  private calculatePatternScore(content: string, patterns: string[]): number {
    let matches = 0;
    
    for (const pattern of patterns) {
      if (content.includes(pattern)) {
        matches++;
      }
    }
    
    return matches / patterns.length;
  }

  /**
   * Parse Gmail message to processed email
   */
  private parseGmailMessage(message: GmailMessage): ProcessedEmail {
    // Extract headers
    const headers = message.payload.headers;
    const getHeader = (name: string) => 
      headers.find(h => h.name === name)?.value || '';
    
    // Parse email addresses
    const from = getHeader('From');
    const to = getHeader('To');
    const subject = getHeader('Subject');
    
    // Extract body (simplified - in production, handle multipart better)
    let body = '';
    if (message.payload.body?.data) {
      try {
        body = globalThis.atob(message.payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
      } catch (e) {
        console.warn('Failed to decode body:', e);
      }
    }
    
    // Parse date
    const date = new Date(parseInt(message.internalDate));
    
    // Check if important
    const isImportant = message.labelIds.includes('IMPORTANT');
    const isUnread = message.labelIds.includes('UNREAD');
    
    return {
      id: message.id,
      threadId: message.threadId,
      from,
      to,
      subject,
      snippet: message.snippet,
      body,
      date,
      category: 'personal', // Default, will be updated
      confidence: 0,
      labels: message.labelIds,
      isImportant,
      isUnread
    };
  }

  /**
   * Load custom rules from Chrome storage
   */
  private async loadCustomRules(): Promise<void> {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['customRules'], (result) => {
        if (result.customRules) {
          this.customRules = result.customRules;
        }
        resolve();
      });
    });
  }

  /**
   * Save custom rules to Chrome storage
   */
  async saveCustomRules(rules: CategoryRule[]): Promise<void> {
    this.customRules = rules;
    
    return new Promise((resolve) => {
      chrome.storage.sync.set({ customRules: rules }, () => {
        resolve();
      });
    });
  }

  /**
   * Add or update a custom rule
   */
  async addRule(rule: CategoryRule): Promise<void> {
    const existingIndex = this.customRules.findIndex(r => r.id === rule.id);
    
    if (existingIndex >= 0) {
      this.customRules[existingIndex] = rule;
    } else {
      this.customRules.push(rule);
    }
    
    await this.saveCustomRules(this.customRules);
  }

  /**
   * Remove a custom rule
   */
  async removeRule(ruleId: string): Promise<void> {
    this.customRules = this.customRules.filter(r => r.id !== ruleId);
    await this.saveCustomRules(this.customRules);
  }

  /**
   * Cache classification result
   */
  private cacheResult(messageId: string, result: ClassificationResult): void {
    // Limit cache size
    if (this.classificationCache.size >= this.CACHE_SIZE) {
      const firstKey = this.classificationCache.keys().next().value as string | undefined;
      if (firstKey) {
        this.classificationCache.delete(firstKey);
      }
    }
    
    this.classificationCache.set(messageId, result);
  }

  /**
   * Create AI provider (placeholder for actual implementation)
   */
  private async createAIProvider(apiKey: string): Promise<AIProvider | null> {
    // This would create actual AI provider (OpenAI, Claude, etc.)
    // For now, returning null - implement based on your AI service choice
    console.log('AI provider would be initialized with key:', apiKey.substring(0, 8) + '...');
    
    // Store for later use in classification
    this.apiKey = apiKey;
    
    return null;
  }

  /**
   * Clear classification cache
   */
  clearCache(): void {
    this.classificationCache.clear();
  }
}

// Export singleton instance
export const classificationService = new ClassificationService();