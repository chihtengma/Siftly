/// <reference types="chrome" />

import type {
	GmailMessage,
	BatchOperationResult,
	GmailListResponse,
	GmailApiError,
	RateLimiter,
	CacheEntry,
	GmailLabel
} from '@/types';

/**
 * Gmail API Service - Service for Gmail API interactions
 * Features: OAtuh2 auth, batch operations, retry logic, rate limiting, caching
 */
export class GmailAPIService {
	private accessToken: string | null = null;
	private tokenExpiry: number | null = null;
	private rateLimiter: RateLimiter = {
		lastRequest: 0,
		requestCount: 0,
		resetTime: Date.now() + 60000 // 1 minute
	}

	// Cache for frequently accessed data
	private cache = new Map<string, CacheEntry>();

	// API Configuration
	private readonly BASE_URL = "https://www.googleapis.com/gmail/v1";
	private readonly BATCH_URL = "https://www.googleapis.com/batch/gmail/v1";
	private readonly BATCH_LIMIT = 100;
	private readonly DEFAULT_PAGE_SIZE = 50;
	private readonly MAX_PAGE_SIZE = 500;
	private readonly MAX_RETRIES = 3;
	private readonly RETRY_DELAY_MS = 1000; // 1 second
	private readonly RATE_LIMIT_PER_MINUTE = 250; // 250 requests per minute
	private readonly CACHE_TTL_MS = 60000; // 1 minute

	/**
	 * Authenticate using Chrom Identity API with token refresh support
	 */
	async authenticate(): Promise<void> {
		if (this.isTokenValid()) return;

		return new Promise((resolve, reject) => {
			chrome.identity.getAuthToken({ interactive: true }, (result) => {
				if (chrome.runtime.lastError) {
					reject(this.createError(chrome.runtime.lastError.message || 'Auth error'));
					return;
				}

				const token = typeof result === "string" ? result : result?.token;

				if (!token) {
					reject(this.createError("Failed to obtain authentication token"));
					return;
				}

				this.accessToken = token;
				this.tokenExpiry = Date.now() + (3600 * 1000); // 1 hour expiry
				resolve();
			});
		});
	}

	/**
	 * Force token refresh
	 */
	async refreshToken(): Promise<void> {
		if (!this.accessToken) {
			return this.authenticate();
		}

		return new Promise((resolve, reject) => {
			chrome.identity.removeCachedAuthToken({ token: this.accessToken! }, () => {
				this.accessToken = null;
				this.tokenExpiry = null;
				this.authenticate().then(resolve).catch(reject);
			});
		})
	}

	/**
	 * List messages with optimized pagination and caching
	 */
	async listMessages(
		maxResults: number = this.DEFAULT_PAGE_SIZE,
		pageToken?: string,
		query?: string
	): Promise<{ messages: GmailMessage[]; nextPageToken?: string }> {
		await this.ensureAuthenticated();
		await this.enforceRateLimit();

		const validMaxResults = Math.min(maxResults, this.MAX_PAGE_SIZE);
		const cacheKey = `list:${query}:${validMaxResults}:${pageToken}`;

		// Check cache
		const cached = this.getFromCache<{ messages: GmailMessage[], nextPageToken?: string }>(cacheKey);
		if (cached) {
			return cached;
		}

		const params = this.buildQueryParams({
			maxResults: validMaxResults.toString(),
			pageToken,
			q: query
		});

		const listResponse = await this.makeAPIRequest<GmailListResponse>(
			`${this.BASE_URL}/users/me/messages?${params}`
		);

		// If no messages, return empty array and nextPageToken
		if (!listResponse.messages?.length) {
			const result = { messages: [], nextPageToken: listResponse.nextPageToken };
			this.setCache(cacheKey, result);
			return result;
		}

		// If messages, fetch details for each
		const messages = await this.batchGetMessages(listResponse.messages.map(m => m.id));
		const result = {
			messages,
			nextPageToken: listResponse.nextPageToken,
		};

		this.setCache(cacheKey, result);
		return result;
	}

	/**
	 * Get a single message by ID
	 */
	async getMessage(messageId: string): Promise<GmailMessage | null> {
		await this.ensureAuthenticated();
		await this.enforceRateLimit();

		// Check cache
		const cacheKey = `message:${messageId}`
		const cached = this.getFromCache<GmailMessage>(cacheKey);

		// If cached, return it
		if (cached) return cached;

		try {
			// Fetch message metadata
			const message = await this.makeAPIRequest<GmailMessage>(
				`${this.BASE_URL}/users/me/messages/${messageId}?format=metadata`
			);

			// Set cache and return message
			this.setCache(cacheKey, message);
			return message;
		} catch (error) {
			console.error(`Faield to get message ${messageId}:`, error);
			return null;
		}
	}

	/**
	 * Empty trash with pagination handling
	 */
	async emptyTrash(): Promise<BatchOperationResult> {
		await this.ensureAuthenticated();

		return this.deleteMessagesByQuery("in:trash");
	}

	/**
	 * Delete spam with pagination handling
	 */
	async deleteSpam(): Promise<BatchOperationResult> {
		await this.ensureAuthenticated();

		return this.deleteMessagesByQuery("in:spam")
	}

	/**
	 * Apply label to messages
	 */
	async addLabel(messageIds: string[], labelId: string): Promise<BatchOperationResult> {
		await this.ensureAuthenticated();

		// If no messages, return empty result
		if (!messageIds.length) {
			return this.createEmptyResult();
		}

		return this.batchModify(messageIds, { addLabelIds: [labelId] });
	}

	/**
	 * remove label from messages
	 */
	async removeLabel(messageIds: string[], labelId: string): Promise<BatchOperationResult> {
		await this.enforceRateLimit();

		if (!messageIds.length) {
			return this.createEmptyResult();
		}

		return this.batchModify(messageIds, { removeLabelIds: [labelId] });
	}

	/**
	 * Mark messages as read
	 */
	async markAsRead(messageIds: string[]): Promise<BatchOperationResult> {
		return this.removeLabel(messageIds, 'UNREAD');
	}

	/**
	 * Mark messages as unread
	 */
	async markAsUnread(messageIds: string[]): Promise<BatchOperationResult> {
		return this.addLabel(messageIds, 'UNREAD');
	}

	/**
	 * Archive messages
	 */
	async archiveMessages(messageIds: string[]): Promise<BatchOperationResult> {
		return this.removeLabel(messageIds, 'INBOX');
	}

	/**
	 * Move messages to trash
	 */
	async trashMessages(messageIds: string[]): Promise<BatchOperationResult> {
		return this.addLabel(messageIds, 'TRASH');
	}

	/**
	 * Get all  labels
	 */
	async getLabels(): Promise<GmailLabel[]> {
		await this.ensureAuthenticated();

		const cacheKey = "labels";
		const cached = this.getFromCache<GmailLabel[]>(cacheKey);
		
		if (cached) return cached;

		const response = await this.makeAPIRequest<{ labels: GmailLabel[] }>(
			`${this.BASE_URL}/users/me/labels`
		);

		const labels = response.labels || [];
		this.setCache(cacheKey, labels);
		return labels;
	}

	/**
	 * Private: Delete messages matching a query
	 */
	private async deleteMessagesByQuery(query: string): Promise<BatchOperationResult> {
		const allMessageIds: string[] = [];
		let pageToken: string | undefined;

		// Collect all message IDs with pagination
		do {
			// Fetch messages with pagination
			const response = await this.listMessages(this.MAX_PAGE_SIZE, pageToken, query);
			// Add message IDs to list
			allMessageIds.push(...response.messages.map(m => m.id));
			// Update page token for next iteration
			pageToken = response.nextPageToken
		} while (pageToken);

		if (!allMessageIds.length) {
			return this.createEmptyResult();
		}

		return this.batchDelete(allMessageIds);
	}

	/**
	 * Private: Batch delete with chunking
	 */
	private async batchDelete(messageIds: string[]): Promise<BatchOperationResult> {
		await this.ensureAuthenticated();

		// Chunk messages into 1000 per batch
		const chunks = this.chunkArray(messageIds, 1000); // 1000 messages per chunk
		// Initialize result object
		const results: BatchOperationResult = this.createEmptyResult();

		for (const chunk of chunks) {
			try {
				await this.enforceRateLimit();

				const response = await this.makeAPIRequest(
					`${this.BASE_URL}/users/me/messages/batchDelete`,
					{
						method: 'POST',
						headers: this.getHeaders(),
						body: JSON.stringify({
							ids: chunk,
						}),
					}
				);

				// If response is not empty, update results
				if (response) {
					results.processed += chunk.length;
				}
			} catch (error) {
				// If error, update results
				results.failed += chunk.length;
				// Add error to results
				results.errors.push({
					id: `batch-${chunks.indexOf(chunk)}`,
					error: error instanceof Error ? error.message : 'Unknown error'
				});
			}
		}

		return results;
	}

	/**
	 * Private: Batch modify messages
	 */
	private async batchModify(
		messageIds: string[],
		modifications: {
			addLabelIds?: string[];
			removeLabelIds?: string[];
		}
	): Promise<BatchOperationResult> {
		const chunks = this.chunkArray(messageIds, 1000); // 1000 messages per chunk
		const results: BatchOperationResult = this.createEmptyResult(); // Initialize result object

		for (const chunk of chunks) {
			try {
				await this.enforceRateLimit();

				await this.makeAPIRequest(
					`${this.BASE_URL}/users/me/messages/batchModify`,
					{
						method: 'POST',
						headers: this.getHeaders(),
						body: JSON.stringify({
							ids: chunk,
							...modifications,
						}),
					}
				);

				results.processed += chunk.length;
			} catch (error) {
				results.failed += chunk.length;
				results.errors.push({
					id: `batch-${chunks.indexOf(chunk)}`,
					error: error instanceof Error ? error.message : 'Unknown error'
				});
			}
		}

		return results;
	}

	/**
	 * Private: Batch get messages with proper parsing
	 */
	private async batchGetMessages(ids: string[]): Promise<GmailMessage[]> {
		if (!ids.length) return [];
		const chunks = this.chunkArray(ids, this.BATCH_LIMIT);
		const allMessages: GmailMessage[] = [];

		await Promise.all(
			chunks.map(async (chunk) => {
				const messages = await this.executeBatchRequest(chunk);
				allMessages.push(...messages)
			})
		);

		return allMessages;
	}

	/**
	 * Private: Execute batch request for message fetching
	 */
	private async executeBatchRequest(messageIds: string[]): Promise<GmailMessage[]> {
		await this.enforceRateLimit();

		const boundary = `batch_${Date.now()}`;
		const batchBody = this.createBatchRequestBody(messageIds, boundary);

		const response = await fetch(this.BATCH_URL, {
			method: 'POST',
			headers: {
				'Authorization': `Bearer ${this.accessToken}`,
				'Content-Type': `multipart/mixed; boundary="${boundary}"`,
			},
			body: batchBody,
		});

		if (!response.ok) {
			throw this.createError(`Batch request failed: ${response.statusText}`, response.status)
		}

		const responseText = await response.text();
		return this.parseBatchResponse(responseText);
	}

	/**
	 * Private: Create batch request body
	 */
	private createBatchRequestBody(messageIds: string[], boundary: string): string {
		const requests = messageIds.map((id, index) =>
			`--${boundary}\r\n` +
			`Content-Type: application/http\r\n` +
			`Content-ID: <item${index}>\r\n\r\n` +
			`GET /gmail/v1/users/me/messages/${id}?format=metadata\r\n\r\n`
		);

		return requests.join("") + `--${boundary}--`;
	}

	/**
	 * Private: Parse multipart batch response
	 */
	private parseBatchResponse(responseText: string): GmailMessage[] {
		const messages: GmailMessage[] = [];
		const parts = responseText.split(/--batch_[^-]+/);

		for (const part of parts) {
			// Skip empty parts or boundary markers
			if (!part.trim() || part.includes("--")) continue;

			try {
				// Extract JSON payload
				const jsonMatch = part.match(/\{[\s\S]*\}/)

				// If JSON payload, parse and add to messages
				if (jsonMatch) {
					const message = JSON.parse(jsonMatch[0]);

					// If valid message, add to list
					if (message.id && message.threadId) {
						messages.push(message as GmailMessage);
					}
				}
			} catch (error) {
				console.warn("Failed to parse batch response part:", error)
			}
		}

		return messages;
	}

	/**
	 * Private: Make API request with retry logic
	 */
	private async makeAPIRequest<T = unknown>(
		url: string,
		options: RequestInit = {}
	): Promise<T> {
		let lastError: Error | null = null;

		for (let attempt = 0; attempt < this.MAX_RETRIES; attempt++) {
			try {
				const response = await fetch(url, {
					...options,
					headers: options.headers || this.getHeaders(),
				});

				// If successful, return data or empty object for DELETE/204
				if (response.ok) {
					return options.method === 'DELETE' || response.status === 204 ? {} as T : await response.json();
				}

				// If unauthorized, refresh token and continue
				if (response.status == 401) {
					await this.refreshToken();
					continue;
				}

				// If rate limited or server error, wait before retrying
				if (response.status === 429 || response.status >= 500) {
					await this.delay(this.RETRY_DELAY_MS * Math.pow(2, attempt));
				}

				// If not last attempt, throw error
				throw this.createError(
					`API request failed: ${response.statusText}`,
					response.status
				);
			} catch (error) {
				lastError = error as Error;

				// If not last attempt, wait before retrying
				if (attempt < this.MAX_RETRIES - 1) {
					await this.delay(this.RETRY_DELAY_MS * Math.pow(2, attempt));
				}
			}
		}

		throw lastError || this.createError("Max retries exceeded")
	}

	/**
	 * Utility: Ensure authenticated beofre API calls
	 */
	private async ensureAuthenticated(): Promise<void> {
		if (!this.isTokenValid()) {
			await this.authenticate();
		}
	}

	/**
	 * Utility: Check if token is valid
	 */
	private isTokenValid(): boolean {
		return !!(
			this.accessToken &&
			this.tokenExpiry &&
			Date.now() < this.tokenExpiry
		)
	}

	/**
	 * Utility: Get request headers
	 */
	private getHeaders(): HeadersInit {
		return {
			'Authorization': `Bearer ${this.accessToken}`,
			'Content-Type': 'application/json',
		}
	}

	/**
	 * Utility: Build query parameters
	 */
	private buildQueryParams(params: Record<string, string | undefined>): string {
		const searchParams = new URLSearchParams();

		Object.entries(params).forEach(([k, v]) => {
			if (v !== undefined) {
				searchParams.append(k, v);
			}
		});

		return searchParams.toString();
	}

	/**
	 * Utility: Chunk array into smaller arrays
	 */
	private chunkArray<T>(array: T[], size: number): T[][] {
		const chunks: T[][] = [];

		// Create chunks of specified size
		for (let i = 0; i < array.length; i += size) {
			chunks.push(array.slice(i, i + size));
		}

		return chunks;
	}

	/**
	 * Utility: Create empty result object
	 */
	private createEmptyResult(): BatchOperationResult {
		return {
			processed: 0,
			failed: 0,
			errors: [],
		}
	}

	/**
	 * Utility: Create error with metadata
	 */
	private createError(message: string, code?: number): GmailApiError {
		const error = new Error(message) as GmailApiError;
		error.code = code;
		error.retryable = code === 429 || !!(code && code >= 500);
		return error;
	}

	/**
	 * Utility: Delay helper for retry logic
	 */
	private delay(ms: number): Promise<void> {
		return new Promise(resolve => globalThis.setTimeout(resolve, ms));
	}

	/**
	 * Utility: Enforce rate limiting
	 */
	private async enforceRateLimit(): Promise<void> {
		const now = Date.now();

		// Reset counter if minute has passed
		if (now > this.rateLimiter.resetTime) {
			this.rateLimiter.requestCount = 0;
			this.rateLimiter.resetTime = now + 60000; // 1 minute
		}

		// If we've hit the rate limit, wait
		if (this.rateLimiter.requestCount >= this.RATE_LIMIT_PER_MINUTE) {
			const waitTime = this.rateLimiter.resetTime - now;
			await this.delay(waitTime);
			this.rateLimiter.requestCount = 0;
			this.rateLimiter.resetTime = Date.now() + 60000;
		}

		this.rateLimiter.requestCount++;
		this.rateLimiter.lastRequest = now;
	}

	/**
	 * Utility: Get from cache
	 */
	private getFromCache<T = unknown>(key: string): T | null {
		const cached = this.cache.get(key);
		// If cached and not expired, return data
		if (cached && cached.expiry > Date.now()) {
			return cached.data as T;
		}
		// If cached and expired, remove from cache
		if (cached) {
			this.cache.delete(key);
		}
		return null;
	}

	/**
	 * Utility: Set in cache
	 */
	private setCache(key: string, data: unknown): void {
		this.cache.set(key, {
			data,
			expiry: Date.now() + this.CACHE_TTL_MS
		});

		// Clean up old cache entries
		if (this.cache.size > 100) {
			const now = Date.now();

			for (const [k, v] of this.cache.entries()) {
				// Remove expired entries
				if (v.expiry < now) {
					this.cache.delete(k);
				}
			}
		}
	}

	/**
	 * Utility: Clear cache
	 */
	clearCache(): void {
		this.cache.clear();
	}
}

// Export singleton instance for easy use
export const gmailAPI = new GmailAPIService();