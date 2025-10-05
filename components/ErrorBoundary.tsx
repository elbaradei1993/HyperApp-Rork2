import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { AlertTriangle, RefreshCw, Wifi, WifiOff, AlertCircle } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  context?: string;
  showDetails?: boolean;
  onRetry?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  retryCount: number;
  isNetworkError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  private retryTimeout: NodeJS.Timeout | null = null;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0,
      isNetworkError: false
    };
  }

  static getDerivedStateFromError(error: Error): State {
    // Check if it's a network-related error
    const isNetworkError = error.message?.toLowerCase().includes('network') ||
                          error.message?.toLowerCase().includes('fetch') ||
                          error.message?.toLowerCase().includes('connection') ||
                          error.message?.toLowerCase().includes('timeout');

    return {
      hasError: true,
      error,
      errorInfo: null,
      retryCount: 0,
      isNetworkError
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error details for debugging
    console.error('ErrorBoundary caught an error:', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      context: this.props.context,
      timestamp: new Date().toISOString()
    });

    // Store error for potential reporting
    this.logErrorToStorage(error, errorInfo);

    this.setState({
      errorInfo,
      isNetworkError: this.isNetworkError(error)
    });
  }

  componentWillUnmount() {
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
    }
  }

  private isNetworkError = (error: Error): boolean => {
    const networkKeywords = ['network', 'fetch', 'connection', 'timeout', 'offline', 'internet'];
    return networkKeywords.some(keyword =>
      error.message?.toLowerCase().includes(keyword)
    );
  };

  private logErrorToStorage = async (error: Error, errorInfo: ErrorInfo) => {
    try {
      const errorLog = {
        timestamp: new Date().toISOString(),
        context: this.props.context || 'unknown',
        error: {
          message: error.message,
          stack: error.stack,
          name: error.name
        },
        componentStack: errorInfo.componentStack,
        platform: Platform.OS,
        version: '1.0.0' // Should be dynamic
      };

      const existingLogs = await AsyncStorage.getItem('@error_logs') || '[]';
      const logs = JSON.parse(existingLogs);

      // Keep only last 50 errors
      logs.unshift(errorLog);
      if (logs.length > 50) {
        logs.splice(50);
      }

      await AsyncStorage.setItem('@error_logs', JSON.stringify(logs));
    } catch (storageError) {
      console.error('Failed to log error to storage:', storageError);
    }
  };

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0,
      isNetworkError: false
    });
  };

  handleRetry = () => {
    const { onRetry } = this.props;
    const { retryCount } = this.state;

    // Exponential backoff: 1s, 2s, 4s, 8s, then stop
    const delay = Math.min(1000 * Math.pow(2, retryCount), 8000);

    this.setState({ retryCount: retryCount + 1 });

    if (onRetry) {
      this.retryTimeout = setTimeout(() => {
        onRetry();
        this.handleReset();
      }, delay);
    } else {
      this.retryTimeout = setTimeout(() => {
        this.handleReset();
      }, delay);
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return <>{this.props.fallback}</>;
      }

      const { error, isNetworkError, retryCount } = this.state;
      const { showDetails = __DEV__ } = this.props; // Show details only in development

      return (
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.errorIcon}>
            {isNetworkError ? (
              <WifiOff size={48} color="#ff4757" />
            ) : (
              <AlertTriangle size={48} color="#ff4757" />
            )}
          </View>

          <Text style={styles.title}>
            {isNetworkError ? 'Connection Problem' : 'Something went wrong'}
          </Text>

          <Text style={styles.message}>
            {error?.message || 'An unexpected error occurred'}
          </Text>

          {isNetworkError && (
            <View style={styles.networkHint}>
              <Wifi size={16} color="#8e8e93" />
              <Text style={styles.networkHintText}>
                Check your internet connection and try again
              </Text>
            </View>
          )}

          {showDetails && error?.stack && (
            <View style={styles.errorDetails}>
              <Text style={styles.detailsTitle}>Error Details:</Text>
              <ScrollView style={styles.stackTrace} horizontal showsHorizontalScrollIndicator={false}>
                <Text style={styles.stackTraceText}>{error.stack}</Text>
              </ScrollView>
            </View>
          )}

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.retryButton]}
              onPress={this.handleRetry}
              disabled={retryCount >= 4}
            >
              <RefreshCw size={16} color="#ffffff" />
              <Text style={styles.buttonText}>
                {retryCount >= 4 ? 'Max Retries Reached' : `Try Again${retryCount > 0 ? ` (${retryCount}/4)` : ''}`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.resetButton]}
              onPress={this.handleReset}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#1a1a2e',
  },
  errorIcon: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#8e8e93',
    textAlign: 'center',
    marginBottom: 16,
  },
  networkHint: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 16,
  },
  networkHintText: {
    fontSize: 14,
    color: '#8e8e93',
    marginLeft: 8,
  },
  errorDetails: {
    width: '100%',
    marginBottom: 16,
  },
  detailsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  stackTrace: {
    maxHeight: 100,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 4,
    padding: 8,
  },
  stackTraceText: {
    fontSize: 10,
    color: '#ff6b6b',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButton: {
    backgroundColor: '#ff4757',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  resetButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#8e8e93',
  },
  resetButtonText: {
    color: '#8e8e93',
    fontSize: 14,
    fontWeight: '600',
  },
});
