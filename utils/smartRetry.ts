import NetInfo from '@react-native-community/netinfo';

export interface RetryConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  retryableErrors: string[];
  timeoutMs?: number;
}

export interface RetryResult<T> {
  success: boolean;
  data?: T;
  error?: Error;
  attempts: number;
  totalDuration: number;
}

export class SmartRetry {
  private static instance: SmartRetry;

  private constructor() {}

  static getInstance(): SmartRetry {
    if (!SmartRetry.instance) {
      SmartRetry.instance = new SmartRetry();
    }
    return SmartRetry.instance;
  }

  /**
   * Execute a function with smart retry logic
   */
  async execute<T>(
    operation: () => Promise<T>,
    config: Partial<RetryConfig> = {}
  ): Promise<RetryResult<T>> {
    const fullConfig = this.getDefaultConfig(config);
    const startTime = Date.now();
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= fullConfig.maxAttempts; attempt++) {
      try {
        // Check network connectivity before attempting
        if (!(await this.isNetworkAvailable())) {
          throw new Error('No network connection available');
        }

        // Execute the operation with timeout
        const result = await this.executeWithTimeout(operation(), fullConfig.timeoutMs);

        return {
          success: true,
          data: result,
          attempts: attempt,
          totalDuration: Date.now() - startTime
        };

      } catch (error: any) {
        lastError = error;

        // Check if error is retryable
        if (!this.isRetryableError(error, fullConfig.retryableErrors)) {
          break; // Don't retry this type of error
        }

        // Don't wait after the last attempt
        if (attempt < fullConfig.maxAttempts) {
          const delay = this.calculateDelay(attempt, fullConfig);
          await this.wait(delay);
        }
      }
    }

    return {
      success: false,
      error: lastError || new Error('Unknown error'),
      attempts: fullConfig.maxAttempts,
      totalDuration: Date.now() - startTime
    };
  }

  /**
   * Execute operation with timeout
   */
  private async executeWithTimeout<T>(promise: Promise<T>, timeoutMs?: number): Promise<T> {
    if (!timeoutMs) return promise;

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error(`Operation timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      promise
        .then((result) => {
          clearTimeout(timeoutId);
          resolve(result);
        })
        .catch((error) => {
          clearTimeout(timeoutId);
          reject(error);
        });
    });
  }

  /**
   * Check if network is available
   */
  private async isNetworkAvailable(): Promise<boolean> {
    try {
      const state = await NetInfo.fetch();
      return state.isConnected ?? false;
    } catch (error) {
      console.warn('Failed to check network status:', error);
      return false;
    }
  }

  /**
   * Determine if an error is retryable
   */
  private isRetryableError(error: Error, retryableErrors: string[]): boolean {
    const errorMessage = error.message.toLowerCase();

    // Always retry network-related errors
    if (errorMessage.includes('network') ||
        errorMessage.includes('fetch') ||
        errorMessage.includes('connection') ||
        errorMessage.includes('timeout')) {
      return true;
    }

    // Check against configured retryable errors
    return retryableErrors.some(retryableError =>
      errorMessage.includes(retryableError.toLowerCase())
    );
  }

  /**
   * Calculate delay for next retry attempt using exponential backoff with jitter
   */
  private calculateDelay(attempt: number, config: RetryConfig): number {
    const exponentialDelay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1);
    const delay = Math.min(exponentialDelay, config.maxDelay);

    // Add jitter (±25% randomization)
    const jitter = delay * 0.25 * (Math.random() * 2 - 1);
    return Math.max(0, delay + jitter);
  }

  /**
   * Wait for specified duration
   */
  private wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get default retry configuration
   */
  private getDefaultConfig(config: Partial<RetryConfig>): RetryConfig {
    return {
      maxAttempts: 3,
      baseDelay: 1000, // 1 second
      maxDelay: 30000, // 30 seconds
      backoffMultiplier: 2,
      retryableErrors: [
        'network',
        'fetch',
        'connection',
        'timeout',
        'server error',
        'temporary failure',
        'rate limit'
      ],
      timeoutMs: 10000, // 10 seconds
      ...config
    };
  }

  /**
   * Create retry config for different scenarios
   */
  static createConfigForScenario(scenario: 'api' | 'network' | 'auth' | 'upload'): Partial<RetryConfig> {
    switch (scenario) {
      case 'api':
        return {
          maxAttempts: 3,
          baseDelay: 1000,
          maxDelay: 10000,
          retryableErrors: ['network', 'fetch', 'timeout', 'server error', '502', '503', '504']
        };

      case 'network':
        return {
          maxAttempts: 5,
          baseDelay: 2000,
          maxDelay: 60000,
          retryableErrors: ['network', 'connection', 'timeout', 'offline']
        };

      case 'auth':
        return {
          maxAttempts: 2,
          baseDelay: 2000,
          maxDelay: 5000,
          retryableErrors: ['network', 'timeout'] // Don't retry auth failures
        };

      case 'upload':
        return {
          maxAttempts: 3,
          baseDelay: 3000,
          maxDelay: 30000,
          timeoutMs: 60000, // Longer timeout for uploads
          retryableErrors: ['network', 'timeout', 'connection']
        };

      default:
        return {};
    }
  }
}

// Export singleton instance
export const smartRetry = SmartRetry.getInstance();

// Utility functions for common retry scenarios
export const retryApiCall = <T>(operation: () => Promise<T>): Promise<RetryResult<T>> => {
  return smartRetry.execute(operation, SmartRetry.createConfigForScenario('api'));
};

export const retryNetworkCall = <T>(operation: () => Promise<T>): Promise<RetryResult<T>> => {
  return smartRetry.execute(operation, SmartRetry.createConfigForScenario('network'));
};

export const retryAuthCall = <T>(operation: () => Promise<T>): Promise<RetryResult<T>> => {
  return smartRetry.execute(operation, SmartRetry.createConfigForScenario('auth'));
};

export const retryUpload = <T>(operation: () => Promise<T>): Promise<RetryResult<T>> => {
  return smartRetry.execute(operation, SmartRetry.createConfigForScenario('upload'));
};

// Hook for React components
export const useSmartRetry = () => {
  return {
    execute: smartRetry.execute.bind(smartRetry),
    retryApiCall,
    retryNetworkCall,
    retryAuthCall,
    retryUpload,
    createConfig: SmartRetry.createConfigForScenario
  };
};
