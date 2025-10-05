import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from '@/lib/supabase';

interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

interface QueuedAction {
  id: string;
  type: string;
  payload: any;
  timestamp: number;
  retries: number;
}

export class OfflineManager {
  private static instance: OfflineManager;
  private isOnline: boolean = true;
  private listeners: Set<(isOnline: boolean) => void> = new Set();
  private actionQueue: QueuedAction[] = [];
  private readonly QUEUE_KEY = '@offline_queue';
  private readonly CACHE_PREFIX = '@cache_';

  private constructor() {
    this.initializeNetworkListener();
    this.loadQueue();
  }

  static getInstance(): OfflineManager {
    if (!OfflineManager.instance) {
      OfflineManager.instance = new OfflineManager();
    }
    return OfflineManager.instance;
  }

  private async initializeNetworkListener(): Promise<void> {
    // Check initial network state
    const state = await NetInfo.fetch();
    this.isOnline = state.isConnected ?? true;

    // Listen for network changes
    NetInfo.addEventListener(state => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected ?? true;
      
      if (!wasOnline && this.isOnline) {
        // Back online - process queued actions
        this.processQueue();
      }
      
      // Notify listeners
      this.listeners.forEach(listener => listener(this.isOnline));
    });
  }

  // Cache Management
  async setCache<T>(key: string, data: T, ttlMinutes: number = 60): Promise<void> {
    const cacheItem: CacheItem<T> = {
      data,
      timestamp: Date.now(),
      expiresAt: Date.now() + (ttlMinutes * 60 * 1000)
    };
    
    try {
      await AsyncStorage.setItem(
        `${this.CACHE_PREFIX}${key}`,
        JSON.stringify(cacheItem)
      );
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  async getCache<T>(key: string): Promise<T | null> {
    try {
      const cached = await AsyncStorage.getItem(`${this.CACHE_PREFIX}${key}`);
      if (!cached) return null;
      
      const cacheItem: CacheItem<T> = JSON.parse(cached);
      
      // Check if cache is expired
      if (Date.now() > cacheItem.expiresAt) {
        await this.removeCache(key);
        return null;
      }
      
      return cacheItem.data;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  async removeCache(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${this.CACHE_PREFIX}${key}`);
    } catch (error) {
      console.error('Cache remove error:', error);
    }
  }

  async clearAllCache(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));
      await AsyncStorage.multiRemove(cacheKeys);
    } catch (error) {
      console.error('Clear cache error:', error);
    }
  }

  // Queue Management for Offline Actions
  async queueAction(type: string, payload: any): Promise<void> {
    const action: QueuedAction = {
      id: `${Date.now()}_${Math.random()}`,
      type,
      payload,
      timestamp: Date.now(),
      retries: 0
    };
    
    this.actionQueue.push(action);
    await this.saveQueue();
    
    // Try to process immediately if online
    if (this.isOnline) {
      this.processQueue();
    }
  }

  private async loadQueue(): Promise<void> {
    try {
      const queueData = await AsyncStorage.getItem(this.QUEUE_KEY);
      if (queueData) {
        this.actionQueue = JSON.parse(queueData);
      }
    } catch (error) {
      console.error('Load queue error:', error);
    }
  }

  private async saveQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(this.QUEUE_KEY, JSON.stringify(this.actionQueue));
    } catch (error) {
      console.error('Save queue error:', error);
    }
  }

  private async processQueue(): Promise<void> {
    if (!this.isOnline || this.actionQueue.length === 0) return;
    
    const processedIds: string[] = [];
    
    for (const action of this.actionQueue) {
      try {
        // Process action based on type
        await this.processAction(action);
        processedIds.push(action.id);
      } catch (error) {
        console.error(`Failed to process action ${action.id}:`, error);
        action.retries++;
        
        // Remove if too many retries
        if (action.retries > 3) {
          processedIds.push(action.id);
        }
      }
    }
    
    // Remove processed actions
    this.actionQueue = this.actionQueue.filter(
      action => !processedIds.includes(action.id)
    );
    await this.saveQueue();
  }

  private async processAction(action: QueuedAction): Promise<void> {
    console.log('Processing queued action:', action.type, action.payload);

    try {
      switch (action.type) {
        case 'UPDATE_PROFILE':
          await this.processProfileUpdate(action);
          break;

        case 'SEND_ALERT':
          await this.processAlertSend(action);
          break;

        case 'UPDATE_LOCATION':
          await this.processLocationUpdate(action);
          break;

        case 'JOIN_GROUP':
          await this.processGroupJoin(action);
          break;

        case 'SEND_MESSAGE':
          await this.processMessageSend(action);
          break;

        case 'UPDATE_VIBE':
          await this.processVibeUpdate(action);
          break;

        default:
          console.warn('Unknown action type:', action.type);
          throw new Error(`Unknown action type: ${action.type}`);
      }
    } catch (error: any) {
      // Enhanced error handling with retry logic
      console.error(`Failed to process action ${action.id}:`, error);

      // Check if it's a recoverable error
      if (this.isRecoverableError(error)) {
        // Increment retry count and re-queue if under limit
        action.retries = (action.retries || 0) + 1;
        if (action.retries < 3) {
          console.log(`Retrying action ${action.id} (attempt ${action.retries + 1})`);
          // Re-queue with exponential backoff
          setTimeout(() => {
            this.actionQueue.unshift(action); // Add to front for priority
            this.saveQueue();
          }, Math.pow(2, action.retries) * 1000);
          return;
        }
      }

      // Log permanent failure
      await this.logFailedAction(action, error);
      throw error;
    }
  }

  private async processProfileUpdate(action: QueuedAction): Promise<void> {
    const { error } = await supabase
      .from('profiles')
      .update(action.payload.updates)
      .eq('id', action.payload.userId);

    if (error) {
      // Check for conflict (someone else updated the profile)
      if (error.code === 'PGRST116') {
        console.warn('Profile update conflict, will retry with latest data');
        throw new Error('Profile conflict - will retry');
      }
      throw error;
    }
  }

  private async processAlertSend(action: QueuedAction): Promise<void> {
    const { data, error } = await supabase
      .from('alerts')
      .insert(action.payload)
      .select()
      .single();

    if (error) {
      // Check for duplicate key error (alert already exists)
      if (error.code === '23505') {
        console.warn('Alert already exists, skipping duplicate');
        return; // This is not an error, just skip
      }
      throw error;
    }

    // Update local cache with server response
    if (data) {
      await this.updateLocalCache('alerts', data);
    }
  }

  private async processLocationUpdate(action: QueuedAction): Promise<void> {
    const { error } = await (supabase
      .from('user_locations') as any)
      .upsert({
        user_id: action.payload.userId,
        latitude: action.payload.latitude,
        longitude: action.payload.longitude,
        updated_at: action.payload.timestamp
      }, {
        onConflict: 'user_id'
      });

    if (error) throw error;
  }

  private async processGroupJoin(action: QueuedAction): Promise<void> {
    // First check if already a member
    const { data: existing } = await supabase
      .from('group_members')
      .select('id')
      .eq('group_id', action.payload.groupId)
      .eq('user_id', action.payload.userId)
      .single();

    if (existing) {
      console.log('User already in group, skipping');
      return;
    }

    const { error } = await (supabase
      .from('group_members') as any)
      .insert({
        group_id: action.payload.groupId,
        user_id: action.payload.userId,
        role: action.payload.role || 'member'
      });

    if (error) {
      // Check for foreign key constraint (group doesn't exist)
      if (error.code === '23503') {
        throw new Error('Group no longer exists');
      }
      throw error;
    }
  }

  private async processMessageSend(action: QueuedAction): Promise<void> {
    const { error } = await supabase
      .from('group_messages')
      .insert(action.payload);

    if (error) {
      // Check for foreign key constraint (group or user doesn't exist)
      if (error.code === '23503') {
        throw new Error('Cannot send message - group or user no longer exists');
      }
      throw error;
    }
  }

  private async processVibeUpdate(action: QueuedAction): Promise<void> {
    const { error } = await supabase
      .from('vibe_history')
      .insert(action.payload);

    if (error) {
      // Vibe history is less critical, log but don't fail
      console.warn('Failed to sync vibe history:', error);
      // Don't throw - this is not critical
    }
  }

  private isRecoverableError(error: any): boolean {
    // Network errors
    if (error.message?.includes('fetch') || error.message?.includes('network')) {
      return true;
    }

    // Timeout errors
    if (error.message?.includes('timeout')) {
      return true;
    }

    // Rate limiting
    if (error.status === 429) {
      return true;
    }

    // Temporary server errors
    if (error.status >= 500 && error.status < 600) {
      return true;
    }

    // Conflict errors that might resolve
    if (error.code === 'PGRST116') {
      return true;
    }

    return false;
  }

  private async logFailedAction(action: QueuedAction, error: any): Promise<void> {
    try {
      const failedActionLog = {
        actionId: action.id,
        type: action.type,
        payload: action.payload,
        error: error.message,
        timestamp: Date.now(),
        retryCount: action.retries
      };

      const existingLogs = await AsyncStorage.getItem('@failed_actions') || '[]';
      const logs = JSON.parse(existingLogs);
      logs.push(failedActionLog);

      // Keep only last 50 failed actions
      if (logs.length > 50) {
        logs.splice(0, logs.length - 50);
      }

      await AsyncStorage.setItem('@failed_actions', JSON.stringify(logs));
    } catch (logError) {
      console.error('Failed to log failed action:', logError);
    }
  }

  private async updateLocalCache(table: string, data: any): Promise<void> {
    try {
      // Update any relevant local caches
      const cacheKey = `@cache_${table}`;
      const existingCache = await AsyncStorage.getItem(cacheKey);

      if (existingCache) {
        const cacheData = JSON.parse(existingCache);
        // Simple cache update - in a real app, you'd want more sophisticated merging
        await AsyncStorage.setItem(cacheKey, JSON.stringify({
          ...cacheData,
          data: { ...cacheData.data, ...data },
          timestamp: Date.now()
        }));
      }
    } catch (error) {
      console.error('Failed to update local cache:', error);
    }
  }

  // Network Status
  getIsOnline(): boolean {
    return this.isOnline;
  }

  addNetworkListener(listener: (isOnline: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Data Sync
  async syncData(): Promise<void> {
    if (!this.isOnline) {
      throw new Error('Cannot sync while offline');
    }
    
    // Process any queued actions
    await this.processQueue();
    
    // Clear expired cache
    await this.cleanupExpiredCache();
  }

  private async cleanupExpiredCache(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));
      
      for (const key of cacheKeys) {
        const cached = await AsyncStorage.getItem(key);
        if (cached) {
          const cacheItem = JSON.parse(cached);
          if (Date.now() > cacheItem.expiresAt) {
            await AsyncStorage.removeItem(key);
          }
        }
      }
    } catch (error) {
      console.error('Cleanup cache error:', error);
    }
  }
}

// Export singleton instance
export const offlineManager = OfflineManager.getInstance();
