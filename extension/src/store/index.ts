import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { 
  ProcessedEmail, 
  EmailCategory, 
  UserPreferences,
  GmailLabel,
  CategoryRule
} from '../types';

interface AppState {
  // Auth state
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Email data
  emails: ProcessedEmail[];
  selectedEmails: Set<string>;
  currentFilter: EmailCategory | 'all' | 'unread' | 'important';
  searchQuery: string;
  
  // UI state
  activeView: 'inbox' | 'categories' | 'settings' | 'actions';
  isSettingsOpen: boolean;
  isBulkActionsOpen: boolean;
  
  // Labels and categories
  labels: GmailLabel[];
  categories: EmailCategory[];
  
  // User preferences
  preferences: UserPreferences;
  customRules: CategoryRule[];
  
  // Statistics
  categoryStats: Record<EmailCategory, { count: number; unread: number }>;
  
  // Last sync time
  lastSync: Date | null;
}

interface AppActions {
  // Auth actions
  setAuthenticated: (authenticated: boolean) => void;
  setLoading: (loading: boolean) => void;
  
  // Email actions
  setEmails: (emails: ProcessedEmail[]) => void;
  addEmails: (emails: ProcessedEmail[]) => void;
  updateEmail: (emailId: string, updates: Partial<ProcessedEmail>) => void;
  removeEmails: (emailIds: string[]) => void;
  
  // Selection actions
  selectEmail: (emailId: string) => void;
  deselectEmail: (emailId: string) => void;
  selectAll: () => void;
  deselectAll: () => void;
  toggleEmailSelection: (emailId: string) => void;
  
  // Filter actions
  setCurrentFilter: (filter: EmailCategory | 'all' | 'unread' | 'important') => void;
  setSearchQuery: (query: string) => void;
  
  // UI actions
  setActiveView: (view: 'inbox' | 'categories' | 'settings' | 'actions') => void;
  toggleSettings: () => void;
  toggleBulkActions: () => void;
  
  // Data actions
  setLabels: (labels: GmailLabel[]) => void;
  setPreferences: (preferences: UserPreferences) => void;
  updatePreference: <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => void;
  
  // Rules actions
  addCustomRule: (rule: CategoryRule) => void;
  updateCustomRule: (rule: CategoryRule) => void;
  removeCustomRule: (ruleId: string) => void;
  
  // Stats actions
  updateCategoryStats: () => void;
  
  // Sync actions
  setLastSync: (date: Date) => void;
  
  // Computed getters
  getFilteredEmails: () => ProcessedEmail[];
  getSelectedEmails: () => ProcessedEmail[];
  getUnreadCount: () => number;
  getCategoryCount: (category: EmailCategory) => number;
}

const initialState: AppState = {
  // Auth state
  isAuthenticated: false,
  isLoading: false,
  
  // Email data
  emails: [],
  selectedEmails: new Set(),
  currentFilter: 'all',
  searchQuery: '',
  
  // UI state
  activeView: 'inbox',
  isSettingsOpen: false,
  isBulkActionsOpen: false,
  
  // Labels and categories
  labels: [],
  categories: ['work', 'personal', 'friends', 'promotions', 'newsletters', 'social'],
  
  // User preferences
  preferences: {
    autoCategorizationEnabled: true,
    notificationsEnabled: true,
    categories: ['work', 'personal', 'friends', 'finance', 'shopping', 'social', 'news', 'spam', 'other', 'promotions', 'newsletters'],
    customRules: []
  },
  customRules: [],
  
  // Statistics
  categoryStats: {
    work: { count: 0, unread: 0 },
    personal: { count: 0, unread: 0 },
    friends: { count: 0, unread: 0 },
    finance: { count: 0, unread: 0 },
    shopping: { count: 0, unread: 0 },
    social: { count: 0, unread: 0 },
    news: { count: 0, unread: 0 },
    spam: { count: 0, unread: 0 },
    other: { count: 0, unread: 0 },
    promotions: { count: 0, unread: 0 },
    newsletters: { count: 0, unread: 0 }
  },
  
  // Last sync time
  lastSync: null
};

export const useAppStore = create<AppState & AppActions>()(
  devtools(
    (set, get) => ({
      ...initialState,
      
      // Auth actions
      setAuthenticated: (authenticated) => 
        set({ isAuthenticated: authenticated }, false, 'setAuthenticated'),
      
      setLoading: (loading) => 
        set({ isLoading: loading }, false, 'setLoading'),
      
      // Email actions
      setEmails: (emails) => 
        set({ emails }, false, 'setEmails'),
      
      addEmails: (newEmails) => 
        set((state) => {
          const existingIds = new Set(state.emails.map(e => e.id));
          const uniqueNewEmails = newEmails.filter(e => !existingIds.has(e.id));
          return { emails: [...state.emails, ...uniqueNewEmails] };
        }, false, 'addEmails'),
      
      updateEmail: (emailId, updates) => 
        set((state) => ({
          emails: state.emails.map(email => 
            email.id === emailId ? { ...email, ...updates } : email
          )
        }), false, 'updateEmail'),
      
      removeEmails: (emailIds) => 
        set((state) => {
          const idsToRemove = new Set(emailIds);
          return {
            emails: state.emails.filter(email => !idsToRemove.has(email.id)),
            selectedEmails: new Set([...state.selectedEmails].filter(id => !idsToRemove.has(id)))
          };
        }, false, 'removeEmails'),
      
      // Selection actions
      selectEmail: (emailId) => 
        set((state) => ({
          selectedEmails: new Set([...state.selectedEmails, emailId])
        }), false, 'selectEmail'),
      
      deselectEmail: (emailId) => 
        set((state) => {
          const newSelected = new Set(state.selectedEmails);
          newSelected.delete(emailId);
          return { selectedEmails: newSelected };
        }, false, 'deselectEmail'),
      
      selectAll: () => 
        set(() => {
          const filteredEmails = get().getFilteredEmails();
          return {
            selectedEmails: new Set(filteredEmails.map(email => email.id))
          };
        }, false, 'selectAll'),
      
      deselectAll: () => 
        set({ selectedEmails: new Set() }, false, 'deselectAll'),
      
      toggleEmailSelection: (emailId) => 
        set((state) => {
          const newSelected = new Set(state.selectedEmails);
          if (newSelected.has(emailId)) {
            newSelected.delete(emailId);
          } else {
            newSelected.add(emailId);
          }
          return { selectedEmails: newSelected };
        }, false, 'toggleEmailSelection'),
      
      // Filter actions
      setCurrentFilter: (filter) => 
        set({ currentFilter: filter }, false, 'setCurrentFilter'),
      
      setSearchQuery: (query) => 
        set({ searchQuery: query }, false, 'setSearchQuery'),
      
      // UI actions
      setActiveView: (view) => 
        set({ activeView: view }, false, 'setActiveView'),
      
      toggleSettings: () => 
        set((state) => ({ isSettingsOpen: !state.isSettingsOpen }), false, 'toggleSettings'),
      
      toggleBulkActions: () => 
        set((state) => ({ isBulkActionsOpen: !state.isBulkActionsOpen }), false, 'toggleBulkActions'),
      
      // Data actions
      setLabels: (labels) => 
        set({ labels }, false, 'setLabels'),
      
      setPreferences: (preferences) => 
        set({ 
          preferences,
          categories: preferences.categories,
          customRules: preferences.customRules
        }, false, 'setPreferences'),
      
      updatePreference: (key, value) => 
        set((state) => ({
          preferences: { ...state.preferences, [key]: value }
        }), false, 'updatePreference'),
      
      // Rules actions
      addCustomRule: (rule) => 
        set((state) => ({
          customRules: [...state.customRules, rule],
          preferences: {
            ...state.preferences,
            customRules: [...state.preferences.customRules, rule]
          }
        }), false, 'addCustomRule'),
      
      updateCustomRule: (rule) => 
        set((state) => {
          const updatedRules = state.customRules.map(r => r.id === rule.id ? rule : r);
          return {
            customRules: updatedRules,
            preferences: {
              ...state.preferences,
              customRules: updatedRules
            }
          };
        }, false, 'updateCustomRule'),
      
      removeCustomRule: (ruleId) => 
        set((state) => {
          const updatedRules = state.customRules.filter(r => r.id !== ruleId);
          return {
            customRules: updatedRules,
            preferences: {
              ...state.preferences,
              customRules: updatedRules
            }
          };
        }, false, 'removeCustomRule'),
      
      // Stats actions
      updateCategoryStats: () => 
        set((state) => {
          const stats: Record<EmailCategory, { count: number; unread: number }> = {
            work: { count: 0, unread: 0 },
            personal: { count: 0, unread: 0 },
            friends: { count: 0, unread: 0 },
            finance: { count: 0, unread: 0 },
            shopping: { count: 0, unread: 0 },
            social: { count: 0, unread: 0 },
            news: { count: 0, unread: 0 },
            spam: { count: 0, unread: 0 },
            other: { count: 0, unread: 0 },
            promotions: { count: 0, unread: 0 },
            newsletters: { count: 0, unread: 0 }
          };
          
          state.emails.forEach(email => {
            stats[email.category].count++;
            if (email.isUnread) {
              stats[email.category].unread++;
            }
          });
          
          return { categoryStats: stats };
        }, false, 'updateCategoryStats'),
      
      // Sync actions
      setLastSync: (date) => 
        set({ lastSync: date }, false, 'setLastSync'),
      
      // Computed getters
      getFilteredEmails: () => {
        const state = get();
        let filtered = state.emails;
        
        // Apply category/special filters
        if (state.currentFilter !== 'all') {
          if (state.currentFilter === 'unread') {
            filtered = filtered.filter(email => email.isUnread);
          } else if (state.currentFilter === 'important') {
            filtered = filtered.filter(email => email.isImportant);
          } else {
            filtered = filtered.filter(email => email.category === state.currentFilter);
          }
        }
        
        // Apply search query
        if (state.searchQuery) {
          const query = state.searchQuery.toLowerCase();
          filtered = filtered.filter(email => 
            email.subject.toLowerCase().includes(query) ||
            email.from.toLowerCase().includes(query) ||
            email.snippet.toLowerCase().includes(query)
          );
        }
        
        // Sort by date (newest first)
        return filtered.sort((a, b) => b.date.getTime() - a.date.getTime());
      },
      
      getSelectedEmails: () => {
        const state = get();
        return state.emails.filter(email => state.selectedEmails.has(email.id));
      },
      
      getUnreadCount: () => {
        const state = get();
        return state.emails.filter(email => email.isUnread).length;
      },
      
      getCategoryCount: (category) => {
        const state = get();
        return state.emails.filter(email => email.category === category).length;
      }
    }),
    { name: 'siftly-store' }
  )
);