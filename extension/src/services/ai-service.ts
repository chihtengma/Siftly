/**
 * AI Service for Email Processing
 * Handles communication with various LLM providers for categorization and assistance
 */

import type { EmailData, EmailCategory } from '../types';

export interface AIProvider {
  name: string;
  apiKey: string;
  endpoint: string;
}

export interface CategoryResult {
  category: EmailCategory;
  confidence: number;
  reasoning: string;
}

export interface ComposeAssistance {
  suggestions: string[];
  improvedText?: string;
  tone: 'professional' | 'friendly' | 'casual';
}

export interface EmailSummary {
  summary: string;
  keyPoints: string[];
  sentiment: 'positive' | 'negative' | 'neutral';
  urgency: 'high' | 'medium' | 'low';
}

export class AIService {
  private static instance: AIService;
  private providers: Map<string, AIProvider> = new Map();
  private activeProvider: string | null = null;

  private constructor() {}

  static getInstance(): AIService {
    if (!AIService.instance) {
      AIService.instance = new AIService();
    }
    return AIService.instance;
  }

  /**
   * Configure AI provider
   */
  configureProvider(provider: AIProvider) {
    this.providers.set(provider.name, provider);
    if (!this.activeProvider) {
      this.activeProvider = provider.name;
    }
  }

  /**
   * Set active provider
   */
  setActiveProvider(name: string) {
    if (this.providers.has(name)) {
      this.activeProvider = name;
    } else {
      throw new Error(`Provider ${name} not configured`);
    }
  }

  /**
   * Get current provider
   */
  private getCurrentProvider(): AIProvider {
    if (!this.activeProvider || !this.providers.has(this.activeProvider)) {
      throw new Error('No AI provider configured');
    }
    return this.providers.get(this.activeProvider)!;
  }

  /**
   * Categorize email using AI
   */
  async categorizeEmail(emailData: EmailData): Promise<CategoryResult> {
    try {
      const provider = this.getCurrentProvider();
      const prompt = this.buildCategorizationPrompt(emailData);
      
      const response = await this.makeAPICall(provider, prompt);
      return this.parseCategorizationResponse(response);
    } catch (error) {
      console.error('AI categorization failed:', error);
      return this.fallbackCategorization(emailData);
    }
  }

  /**
   * Get compose assistance
   */
  async getComposeAssistance(
    text: string,
    context: { recipient?: string; purpose?: string }
  ): Promise<ComposeAssistance> {
    try {
      const provider = this.getCurrentProvider();
      const prompt = this.buildComposePrompt(text, context);
      
      const response = await this.makeAPICall(provider, prompt);
      return this.parseComposeResponse(response);
    } catch (error) {
      console.error('Compose assistance failed:', error);
      return {
        suggestions: ['Unable to provide AI assistance at this time.'],
        tone: 'professional'
      };
    }
  }

  /**
   * Summarize email
   */
  async summarizeEmail(emailData: EmailData): Promise<EmailSummary> {
    try {
      const provider = this.getCurrentProvider();
      const prompt = this.buildSummaryPrompt(emailData);
      
      const response = await this.makeAPICall(provider, prompt);
      return this.parseSummaryResponse(response);
    } catch (error) {
      console.error('Email summarization failed:', error);
      return {
        summary: 'Unable to generate summary',
        keyPoints: [],
        sentiment: 'neutral',
        urgency: 'medium'
      };
    }
  }

  /**
   * Build categorization prompt
   */
  private buildCategorizationPrompt(emailData: EmailData): string {
    return `
Analyze this email and categorize it. Consider sender, subject, and content.

Email Details:
- From: ${emailData.sender}
- Subject: ${emailData.subject}
- Content: ${emailData.body?.substring(0, 500) || emailData.snippet}

Categories:
- work: Professional emails, meetings, business
- personal: Family, friends, personal matters
- finance: Banking, bills, financial services
- shopping: E-commerce, receipts, promotions
- social: Social media, forums, communities
- news: Newsletters, news updates
- spam: Unwanted, promotional, suspicious
- other: Doesn't fit other categories

Respond in JSON format:
{
  "category": "category_name",
  "confidence": 0.85,
  "reasoning": "Brief explanation"
}
    `.trim();
  }

  /**
   * Build compose assistance prompt
   */
  private buildComposePrompt(text: string, context: any): string {
    return `
Help improve this email draft. Consider tone, clarity, and professionalism.

Draft: "${text}"
Context: ${JSON.stringify(context)}

Provide suggestions and improvements in JSON format:
{
  "suggestions": ["suggestion1", "suggestion2"],
  "improvedText": "improved version if significant changes needed",
  "tone": "professional|friendly|casual"
}
    `.trim();
  }

  /**
   * Build summary prompt
   */
  private buildSummaryPrompt(emailData: EmailData): string {
    return `
Summarize this email concisely. Extract key points and assess urgency.

Email:
- From: ${emailData.sender}
- Subject: ${emailData.subject}
- Content: ${emailData.body || emailData.snippet}

Provide response in JSON format:
{
  "summary": "Brief 1-2 sentence summary",
  "keyPoints": ["point1", "point2"],
  "sentiment": "positive|negative|neutral",
  "urgency": "high|medium|low"
}
    `.trim();
  }

  /**
   * Make API call to provider
   */
  private async makeAPICall(provider: AIProvider, prompt: string): Promise<any> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    // Configure headers based on provider
    if (provider.name === 'openai') {
      headers['Authorization'] = `Bearer ${provider.apiKey}`;
    } else if (provider.name === 'anthropic') {
      headers['x-api-key'] = provider.apiKey;
      headers['anthropic-version'] = '2023-06-01';
    }

    const body = this.buildRequestBody(provider.name, prompt);

    const response = await fetch(provider.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new Error(`API call failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Build request body based on provider
   */
  private buildRequestBody(providerName: string, prompt: string): any {
    switch (providerName) {
      case 'openai':
        return {
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: 'You are a helpful email assistant.' },
            { role: 'user', content: prompt }
          ],
          max_tokens: 500,
          temperature: 0.3
        };

      case 'anthropic':
        return {
          model: 'claude-3-haiku-20240307',
          max_tokens: 500,
          messages: [
            { role: 'user', content: prompt }
          ]
        };

      default:
        throw new Error(`Unsupported provider: ${providerName}`);
    }
  }

  /**
   * Parse categorization response
   */
  private parseCategorizationResponse(response: any): CategoryResult {
    let content = '';
    
    if (response.choices?.[0]?.message?.content) {
      // OpenAI format
      content = response.choices[0].message.content;
    } else if (response.content?.[0]?.text) {
      // Anthropic format
      content = response.content[0].text;
    }

    try {
      const parsed = JSON.parse(content);
      return {
        category: parsed.category as EmailCategory,
        confidence: parsed.confidence || 0.5,
        reasoning: parsed.reasoning || 'AI categorization'
      };
    } catch {
      return this.fallbackCategorization();
    }
  }

  /**
   * Parse compose response
   */
  private parseComposeResponse(response: any): ComposeAssistance {
    let content = '';
    
    if (response.choices?.[0]?.message?.content) {
      content = response.choices[0].message.content;
    } else if (response.content?.[0]?.text) {
      content = response.content[0].text;
    }

    try {
      const parsed = JSON.parse(content);
      return {
        suggestions: parsed.suggestions || [],
        improvedText: parsed.improvedText,
        tone: parsed.tone || 'professional'
      };
    } catch {
      return {
        suggestions: ['Unable to parse AI response'],
        tone: 'professional'
      };
    }
  }

  /**
   * Parse summary response
   */
  private parseSummaryResponse(response: any): EmailSummary {
    let content = '';
    
    if (response.choices?.[0]?.message?.content) {
      content = response.choices[0].message.content;
    } else if (response.content?.[0]?.text) {
      content = response.content[0].text;
    }

    try {
      const parsed = JSON.parse(content);
      return {
        summary: parsed.summary || 'No summary available',
        keyPoints: parsed.keyPoints || [],
        sentiment: parsed.sentiment || 'neutral',
        urgency: parsed.urgency || 'medium'
      };
    } catch {
      return {
        summary: 'Unable to generate summary',
        keyPoints: [],
        sentiment: 'neutral',
        urgency: 'medium'
      };
    }
  }

  /**
   * Fallback categorization using heuristics
   */
  private fallbackCategorization(emailData?: EmailData): CategoryResult {
    if (!emailData) {
      return {
        category: 'other',
        confidence: 0.1,
        reasoning: 'No data available for categorization'
      };
    }

    const sender = emailData.sender.toLowerCase();
    const subject = emailData.subject.toLowerCase();
    const content = (emailData.body || emailData.snippet || '').toLowerCase();

    // Work-related heuristics
    if (sender.includes('noreply') || 
        subject.includes('meeting') || 
        subject.includes('project') ||
        content.includes('deadline')) {
      return { category: 'work', confidence: 0.6, reasoning: 'Keyword-based detection' };
    }

    // Financial heuristics
    if (sender.includes('bank') || 
        subject.includes('statement') || 
        subject.includes('payment')) {
      return { category: 'finance', confidence: 0.7, reasoning: 'Financial keyword detection' };
    }

    // Shopping heuristics
    if (subject.includes('order') || 
        subject.includes('receipt') || 
        subject.includes('shipped')) {
      return { category: 'shopping', confidence: 0.7, reasoning: 'Shopping keyword detection' };
    }

    // Default to other
    return {
      category: 'other',
      confidence: 0.3,
      reasoning: 'No clear category pattern found'
    };
  }

  /**
   * Check if AI is available
   */
  isAvailable(): boolean {
    return this.activeProvider !== null && this.providers.size > 0;
  }

  /**
   * Get available providers
   */
  getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}

// Export singleton instance
export const aiService = AIService.getInstance();