// Email category types based on project requirements
export type EmailCategory =
  | "work"
  | "personal"
  | "friends"
  | "finance"
  | "shopping"
  | "social"
  | "news"
  | "spam"
  | "other"
  | "promotions"
  | "newsletters";

// Gmail message structure from API
export interface GmailMessage {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string; // Preview text of email
  payload: {
    headers: Array<{
      name: string;
      value: string;
    }>;
    body?: {
      data?: string; // Base64 encoded body
    };
    parts?: Array<{
      mimeType: string;
      body: {
        data?: string;
      };
    }>;
  };
  internalDate: string; // Unix timestamp in milliseconds
  sizeEstimate: number;
}

// Processed email for application
export interface ProcessedEmail {
  id: string;
  threadId: string;
  from: string;
  to: string;
  subject: string;
  snippet: string;
  body?: string;
  date: Date;
  category: EmailCategory;
  confidence: number; // AI confidence score (0-1)
  labels: string[];
  isImportant: boolean;
  isUnread: boolean;
}

// Category statistics for dashboard
export interface CategoryStats {
  category: EmailCategory;
  count: number;
  unreadCount: number;
  lastUpdated: Date;
}

// User preferences stored in Chrome storage
export interface UserPreferences {
  autoCategorizationEnabled: boolean;
  notificationsEnabled: boolean;
  categories: EmailCategory[];
  customRules: CategoryRule[];
  apiKey?: string; // For AI service (encrypted)
  aiProvider?: 'openai' | 'anthropic'; // AI provider selection
}

// Rule for custom categorization
export interface CategoryRule {
  id: string;
  name: string;
  conditions: {
    from?: string; // Email or domain pattern
    subject?: string; // Subject pattern
    contains?: string; // Body content pattern
  };
  category: EmailCategory;
  priority: number; // Higher priority rules apply first
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

// Batch operation result
export interface BatchOperationResult {
  processed: number;
  failed: number;
  errors: Array<{
    id: string;
    error: string;
  }>;
}

// Gmail response types
export interface GmailListResponse {
  messages?: Array<{ id: string; threadId: string }>;
  nextPageToken?: string;
  resultSizeEstimate?: number;
}

// Gmail API error response
export interface GmailApiError extends Error {
  code?: number;
  retryable?: boolean;
}

// Rate limiter for API calls
export interface RateLimiter {
  lastRequest: number;
  requestCount: number;
  resetTime: number;
}

// Cache entry structure
export interface CacheEntry<T = unknown> {
  data: T;
  expiry: number;
}

// Gmail label structure
export interface GmailLabel {
  id: string;
  name: string;
  type: string;
}

// AI Service types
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

// Email data structure for AI processing
export interface EmailData {
  id: string;
  subject: string;
  sender: string;
  recipient: string;
  body?: string;
  snippet: string;
  date: Date;
  labels: string[];
}