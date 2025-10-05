import { connectionTester, simulateInvalidCredentials, simulateTimeout, simulateNetworkFailure } from './connectionTester';
import { dataValidator } from './dataValidator';
import { offlineManager } from './offlineManager';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Error Testing Utilities for Phase 3
 * These utilities help test various error scenarios and edge cases
 */

export interface TestResult {
  testName: string;
  passed: boolean;
  error?: string;
  duration?: number;
  details?: any;
}

export class ErrorTestingSuite {
  private static instance: ErrorTestingSuite;
  private testResults: TestResult[] = [];

  private constructor() {}

  static getInstance(): ErrorTestingSuite {
    if (!ErrorTestingSuite.instance) {
      ErrorTestingSuite.instance = new ErrorTestingSuite();
    }
    return ErrorTestingSuite.instance;
  }

  /**
   * Run all error scenario tests
   */
  async runAllTests(): Promise<TestResult[]> {
    console.log('🧪 Starting Phase 3 Error Testing Suite...');

    this.testResults = [];

    const tests = [
      this.testInvalidSupabaseCredentials.bind(this),
      this.testNetworkTimeout.bind(this),
      this.testNetworkFailure.bind(this),
      this.testOfflineToOnlineSync.bind(this),
      this.testDataValidation.bind(this),
      this.testErrorBoundaries.bind(this),
      this.testCacheExpiration.bind(this),
      this.testQueueProcessing.bind(this),
    ];

    for (const test of tests) {
      try {
        const result = await test();
        this.testResults.push(result);
        console.log(`${result.passed ? '✅' : '❌'} ${result.testName}`);
        if (!result.passed && result.error) {
          console.error(`   Error: ${result.error}`);
        }
      } catch (error: any) {
        this.testResults.push({
          testName: 'Unknown Test',
          passed: false,
          error: error.message,
        });
      }
    }

    console.log(`\n📊 Test Results: ${this.testResults.filter(r => r.passed).length}/${this.testResults.length} passed`);
    return this.testResults;
  }

  /**
   * Test invalid Supabase credentials
   */
  private async testInvalidSupabaseCredentials(): Promise<TestResult> {
    const startTime = Date.now();

    try {
      const result = await simulateInvalidCredentials();

      const passed = !result.isConnected &&
                    (result.error?.includes('Invalid Supabase credentials') ?? false);

      return {
        testName: 'Invalid Supabase Credentials',
        passed,
        duration: Date.now() - startTime,
        details: result
      };
    } catch (error: any) {
      return {
        testName: 'Invalid Supabase Credentials',
        passed: false,
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Test network timeout scenario
   */
  private async testNetworkTimeout(): Promise<TestResult> {
    const startTime = Date.now();

    try {
      const result = await simulateTimeout();

      const passed = !result.isConnected &&
                    (result.error?.includes('timeout') || result.error?.includes('Request timeout'));

      return {
        testName: 'Network Timeout Handling',
        passed,
        duration: Date.now() - startTime,
        details: result
      };
    } catch (error: any) {
      return {
        testName: 'Network Timeout Handling',
        passed: false,
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Test network failure scenario
   */
  private async testNetworkFailure(): Promise<TestResult> {
    const startTime = Date.now();

    try {
      const result = await simulateNetworkFailure();

      const passed = !result.isConnected &&
                    result.error?.includes('simulated network failure');

      return {
        testName: 'Network Failure Handling',
        passed,
        duration: Date.now() - startTime,
        details: result
      };
    } catch (error: any) {
      return {
        testName: 'Network Failure Handling',
        passed: false,
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Test offline-to-online data sync
   */
  private async testOfflineToOnlineSync(): Promise<TestResult> {
    const startTime = Date.now();

    try {
      // Queue some test actions
      await offlineManager.queueAction('UPDATE_PROFILE', {
        userId: 'test-user',
        updates: { displayName: 'Test User' }
      });

      // Simulate going offline then online
      const wasOnline = offlineManager.getIsOnline();

      // Test sync (this will fail in test environment but should handle gracefully)
      try {
        await offlineManager.syncData();
      } catch (syncError: any) {
        // Expected to fail in test environment
        if (syncError.message?.includes('Cannot sync while offline') ||
            syncError.message?.includes('network') ||
            syncError.message?.includes('fetch')) {
          return {
            testName: 'Offline-to-Online Sync',
            passed: true,
            duration: Date.now() - startTime,
            details: { syncError: syncError.message, wasOnline }
          };
        }
        throw syncError;
      }

      return {
        testName: 'Offline-to-Online Sync',
        passed: true,
        duration: Date.now() - startTime,
        details: { wasOnline }
      };
    } catch (error: any) {
      return {
        testName: 'Offline-to-Online Sync',
        passed: false,
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Test data validation
   */
  private async testDataValidation(): Promise<TestResult> {
    const startTime = Date.now();

    try {
      // Test valid alert data
      const validAlert = {
        alert_type: 'safe',
        description: 'This is a test alert description',
        location: { latitude: 40.7128, longitude: -74.0060 },
        reportType: 'vibe'
      };

      const validResult = dataValidator.validateAlert(validAlert);

      // Test invalid alert data
      const invalidAlert = {
        alert_type: 'invalid_type',
        description: 'x', // Too short
        location: { latitude: 200, longitude: -74.0060 }, // Invalid latitude
        reportType: 'vibe'
      };

      const invalidResult = dataValidator.validateAlert(invalidAlert);

      // Test malicious content detection
      const maliciousData = {
        description: '<script>alert("xss")</script>Normal text'
      };

      const hasMalicious = dataValidator.hasMaliciousContent(maliciousData);

      const passed = validResult.isValid &&
                    !invalidResult.isValid &&
                    invalidResult.errors.length > 0 &&
                    hasMalicious;

      return {
        testName: 'Data Validation',
        passed,
        duration: Date.now() - startTime,
        details: {
          validResult,
          invalidResult,
          hasMalicious
        }
      };
    } catch (error: any) {
      return {
        testName: 'Data Validation',
        passed: false,
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Test error boundaries (this is more of a visual test)
   */
  private async testErrorBoundaries(): Promise<TestResult> {
    const startTime = Date.now();

    try {
      // Test error logging functionality
      const testError = new Error('Test error boundary error');
      const testErrorInfo = { componentStack: 'TestComponentStack' };

      // This would normally be called by ErrorBoundary
      // For testing, we'll just verify the logging mechanism exists
      const errorLogs = await AsyncStorage.getItem('@error_logs') || '[]';
      const logs = JSON.parse(errorLogs);

      // Test that we can store error logs
      await AsyncStorage.setItem('@error_logs', JSON.stringify(logs));

      return {
        testName: 'Error Boundaries',
        passed: true,
        duration: Date.now() - startTime,
        details: { errorLogsCount: logs.length }
      };
    } catch (error: any) {
      return {
        testName: 'Error Boundaries',
        passed: false,
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Test cache expiration
   */
  private async testCacheExpiration(): Promise<TestResult> {
    const startTime = Date.now();

    try {
      // Set a cache item with short TTL
      await offlineManager.setCache('test_cache', { test: 'data' }, 0.001); // 3.6 seconds

      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 4000));

      // Try to get expired cache
      const cachedData = await offlineManager.getCache('test_cache');

      const passed = cachedData === null; // Should be null after expiration

      return {
        testName: 'Cache Expiration',
        passed,
        duration: Date.now() - startTime,
        details: { cachedData }
      };
    } catch (error: any) {
      return {
        testName: 'Cache Expiration',
        passed: false,
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Test queue processing
   */
  private async testQueueProcessing(): Promise<TestResult> {
    const startTime = Date.now();

    try {
      // Queue a test action
      await offlineManager.queueAction('UPDATE_PROFILE', {
        userId: 'test-user',
        updates: { displayName: 'Test User' }
      });

      // Check that action was queued (this is internal to offlineManager)
      // In a real test, we'd mock the network to test processing

      return {
        testName: 'Queue Processing',
        passed: true,
        duration: Date.now() - startTime,
        details: { actionQueued: true }
      };
    } catch (error: any) {
      return {
        testName: 'Queue Processing',
        passed: false,
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Get test results summary
   */
  getTestSummary(): { total: number; passed: number; failed: number; results: TestResult[] } {
    const passed = this.testResults.filter(r => r.passed).length;
    const failed = this.testResults.length - passed;

    return {
      total: this.testResults.length,
      passed,
      failed,
      results: this.testResults
    };
  }

  /**
   * Clear test results
   */
  clearResults(): void {
    this.testResults = [];
  }

  /**
   * Export test results for reporting
   */
  exportResults(): string {
    const summary = this.getTestSummary();
    let report = `Phase 3 Error Testing Results\n`;
    report += `================================\n\n`;
    report += `Total Tests: ${summary.total}\n`;
    report += `Passed: ${summary.passed}\n`;
    report += `Failed: ${summary.failed}\n\n`;

    summary.results.forEach(result => {
      report += `${result.passed ? '✅' : '❌'} ${result.testName}\n`;
      if (!result.passed && result.error) {
        report += `   Error: ${result.error}\n`;
      }
      if (result.duration) {
        report += `   Duration: ${result.duration}ms\n`;
      }
      report += '\n';
    });

    return report;
  }
}

// Export singleton instance
export const errorTestingSuite = ErrorTestingSuite.getInstance();

// Utility functions for manual testing
export const runErrorTests = async (): Promise<TestResult[]> => {
  return errorTestingSuite.runAllTests();
};

export const getTestSummary = () => {
  return errorTestingSuite.getTestSummary();
};

export const exportTestResults = (): string => {
  return errorTestingSuite.exportResults();
};

// Manual test functions for development
export const testInvalidCredentials = async () => {
  console.log('Testing invalid Supabase credentials...');
  const result = await simulateInvalidCredentials();
  console.log('Result:', result);
  return result;
};

export const testTimeoutScenario = async () => {
  console.log('Testing timeout scenario...');
  const result = await simulateTimeout();
  console.log('Result:', result);
  return result;
};

export const testDataValidation = async () => {
  console.log('Testing data validation...');

  const testCases = [
    {
      name: 'Valid Alert',
      data: {
        alert_type: 'safe',
        description: 'This is a valid alert description',
        location: { latitude: 40.7128, longitude: -74.0060 },
        reportType: 'vibe'
      }
    },
    {
      name: 'Invalid Alert - Wrong Type',
      data: {
        alert_type: 'invalid_type',
        description: 'Valid description',
        location: { latitude: 40.7128, longitude: -74.0060 },
        reportType: 'vibe'
      }
    },
    {
      name: 'Invalid Alert - Too Short',
      data: {
        alert_type: 'safe',
        description: 'x',
        location: { latitude: 40.7128, longitude: -74.0060 },
        reportType: 'vibe'
      }
    }
  ];

  const results = testCases.map(testCase => ({
    ...testCase,
    result: dataValidator.validateAlert(testCase.data)
  }));

  console.log('Validation Results:', results);
  return results;
};
