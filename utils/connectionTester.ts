import { supabase, testSupabaseConnection } from '@/lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

export interface ConnectionTestResult {
  isConnected: boolean;
  hasInternet: boolean;
  supabaseReachable: boolean;
  latency?: number;
  error?: string;
  timestamp: number;
}

export interface ConnectionHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  score: number; // 0-100
  issues: string[];
  lastTested: number;
}

class ConnectionTester {
  private static instance: ConnectionTester;
  private testHistory: ConnectionTestResult[] = [];
  private readonly MAX_HISTORY = 10;
  private readonly CACHE_KEY = '@connection_health';

  private constructor() {}

  static getInstance(): ConnectionTester {
    if (!ConnectionTester.instance) {
      ConnectionTester.instance = new ConnectionTester();
    }
    return ConnectionTester.instance;
  }

  /**
   * Comprehensive connection test
   */
  async testConnection(): Promise<ConnectionTestResult> {
    const startTime = Date.now();
    const result: ConnectionTestResult = {
      isConnected: false,
      hasInternet: false,
      supabaseReachable: false,
      timestamp: startTime,
    };

    try {
      // Test 1: Network connectivity
      const netInfo = await NetInfo.fetch();
      result.hasInternet = netInfo.isConnected ?? false;

      if (!result.hasInternet) {
        result.error = 'No internet connection';
        return this.saveTestResult(result);
      }

      // Test 2: Supabase connection
      const supabaseStart = Date.now();
      const supabaseConnected = await testSupabaseConnection();
      const supabaseEnd = Date.now();

      result.supabaseReachable = supabaseConnected;
      result.latency = supabaseEnd - supabaseStart;

      if (supabaseConnected) {
        result.isConnected = true;
      } else {
        result.error = 'Supabase server unreachable';
      }

    } catch (error: any) {
      result.error = error.message || 'Connection test failed';
      console.error('Connection test error:', error);
    }

    return this.saveTestResult(result);
  }

  /**
   * Test with invalid credentials (for testing error handling)
   */
  async testInvalidCredentials(): Promise<ConnectionTestResult> {
    const result: ConnectionTestResult = {
      isConnected: false,
      hasInternet: true, // Assume internet is available
      supabaseReachable: false,
      timestamp: Date.now(),
      error: 'Invalid Supabase credentials'
    };

    try {
      // Try to connect with invalid credentials
      const { error } = await supabase.auth.getSession();
      if (error) {
        result.error = `Authentication failed: ${error.message}`;
      }
    } catch (error: any) {
      result.error = `Connection failed: ${error.message}`;
    }

    return this.saveTestResult(result);
  }

  /**
   * Test with network timeout simulation
   */
  async testTimeoutScenario(): Promise<ConnectionTestResult> {
    const result: ConnectionTestResult = {
      isConnected: false,
      hasInternet: true,
      supabaseReachable: false,
      timestamp: Date.now(),
    };

    try {
      // Create a promise that times out
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), 5000);
      });

      // Race against Supabase call
      await Promise.race([
        supabase.from('alerts').select('count').limit(1),
        timeoutPromise
      ]);

      result.supabaseReachable = true;
      result.isConnected = true;

    } catch (error: any) {
      result.error = error.message.includes('timeout') ? 'Request timeout' : error.message;
    }

    return this.saveTestResult(result);
  }

  /**
   * Get overall connection health
   */
  async getConnectionHealth(): Promise<ConnectionHealth> {
    const recentTests = this.testHistory.slice(-5); // Last 5 tests

    if (recentTests.length === 0) {
      return {
        status: 'unhealthy',
        score: 0,
        issues: ['No connection tests performed'],
        lastTested: Date.now()
      };
    }

    const successfulTests = recentTests.filter(test => test.isConnected).length;
    const avgLatency = recentTests
      .filter(test => test.latency)
      .reduce((sum, test) => sum + (test.latency || 0), 0) / recentTests.length;

    const successRate = (successfulTests / recentTests.length) * 100;
    let score = successRate;

    // Penalize high latency
    if (avgLatency > 2000) score -= 20;
    else if (avgLatency > 1000) score -= 10;

    score = Math.max(0, Math.min(100, score));

    let status: 'healthy' | 'degraded' | 'unhealthy';
    const issues: string[] = [];

    if (score >= 80) {
      status = 'healthy';
    } else if (score >= 50) {
      status = 'degraded';
      issues.push('Intermittent connectivity');
    } else {
      status = 'unhealthy';
      issues.push('Poor connection reliability');
    }

    if (avgLatency > 2000) {
      issues.push('High latency detected');
    }

    const lastTest = recentTests[recentTests.length - 1];
    if (lastTest.error) {
      issues.push(`Last error: ${lastTest.error}`);
    }

    return {
      status,
      score: Math.round(score),
      issues,
      lastTested: lastTest.timestamp
    };
  }

  /**
   * Get connection test history
   */
  getTestHistory(): ConnectionTestResult[] {
    return [...this.testHistory];
  }

  /**
   * Clear test history
   */
  clearHistory(): void {
    this.testHistory = [];
  }

  /**
   * Load cached health data
   */
  async loadCachedHealth(): Promise<ConnectionHealth | null> {
    try {
      const cached = await AsyncStorage.getItem(this.CACHE_KEY);
      if (cached) {
        const health: ConnectionHealth = JSON.parse(cached);
        // Only return if less than 5 minutes old
        if (Date.now() - health.lastTested < 5 * 60 * 1000) {
          return health;
        }
      }
    } catch (error) {
      console.error('Failed to load cached health:', error);
    }
    return null;
  }

  /**
   * Save health data to cache
   */
  private async saveHealthToCache(health: ConnectionHealth): Promise<void> {
    try {
      await AsyncStorage.setItem(this.CACHE_KEY, JSON.stringify(health));
    } catch (error) {
      console.error('Failed to save health to cache:', error);
    }
  }

  private saveTestResult(result: ConnectionTestResult): ConnectionTestResult {
    this.testHistory.push(result);

    // Keep only recent history
    if (this.testHistory.length > this.MAX_HISTORY) {
      this.testHistory = this.testHistory.slice(-this.MAX_HISTORY);
    }

    // Update cached health
    this.getConnectionHealth().then(health => {
      this.saveHealthToCache(health);
    });

    return result;
  }
}

// Export singleton instance
export const connectionTester = ConnectionTester.getInstance();

// Utility functions for testing scenarios
export const simulateInvalidCredentials = async (): Promise<ConnectionTestResult> => {
  return connectionTester.testInvalidCredentials();
};

export const simulateTimeout = async (): Promise<ConnectionTestResult> => {
  return connectionTester.testTimeoutScenario();
};

export const simulateNetworkFailure = async (): Promise<ConnectionTestResult> => {
  // This would require mocking NetInfo, but for now return a failed test
  const result: ConnectionTestResult = {
    isConnected: false,
    hasInternet: false,
    supabaseReachable: false,
    timestamp: Date.now(),
    error: 'Simulated network failure'
  };

  connectionTester['saveTestResult'](result);
  return result;
};
