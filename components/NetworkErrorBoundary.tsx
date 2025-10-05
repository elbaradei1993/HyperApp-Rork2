import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { WifiOff, RefreshCw } from 'lucide-react-native';
import NetInfo from '@react-native-community/netinfo';

interface Props {
  children: ReactNode;
  onRetry?: () => void;
}

interface State {
  hasError: boolean;
  isConnected: boolean;
  retryCount: number;
}

export class NetworkErrorBoundary extends Component<Props, State> {
  private retryTimeout: NodeJS.Timeout | null = null;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      isConnected: true,
      retryCount: 0
    };
  }

  componentDidMount() {
    // Listen for network changes
    const unsubscribe = NetInfo.addEventListener(state => {
      this.setState({ isConnected: state.isConnected ?? true });
    });

    return () => unsubscribe();
  }

  static getDerivedStateFromError(error: Error): State {
    // Check if it's a network-related error
    const isNetworkError = error.message?.toLowerCase().includes('network') ||
                          error.message?.toLowerCase().includes('fetch') ||
                          error.message?.toLowerCase().includes('connection') ||
                          error.message?.toLowerCase().includes('timeout') ||
                          error.message?.toLowerCase().includes('offline');

    if (isNetworkError) {
      return {
        hasError: true,
        isConnected: false,
        retryCount: 0
      };
    }

    // Re-throw non-network errors
    throw error;
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('NetworkErrorBoundary caught network error:', error.message);
  }

  componentWillUnmount() {
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
    }
  }

  handleRetry = async () => {
    const { onRetry } = this.props;
    const { retryCount } = this.state;

    // Check current network status
    const state = await NetInfo.fetch();
    const isConnected = state.isConnected ?? false;

    if (!isConnected) {
      // Still offline, show message but don't retry
      return;
    }

    // Exponential backoff: 1s, 2s, 4s, 8s
    const delay = Math.min(1000 * Math.pow(2, retryCount), 8000);

    this.setState({ retryCount: retryCount + 1 });

    if (onRetry) {
      this.retryTimeout = setTimeout(() => {
        onRetry();
        this.setState({ hasError: false, retryCount: 0 });
      }, delay);
    } else {
      this.retryTimeout = setTimeout(() => {
        this.setState({ hasError: false, retryCount: 0 });
      }, delay);
    }
  };

  render() {
    if (this.state.hasError) {
      const { isConnected, retryCount } = this.state;

      return (
        <View style={styles.container}>
          <WifiOff size={64} color="#ff4757" />
          <Text style={styles.title}>No Internet Connection</Text>
          <Text style={styles.message}>
            {isConnected
              ? "We're having trouble connecting to our servers. Please try again."
              : "Please check your internet connection and try again."
            }
          </Text>

          <View style={styles.statusContainer}>
            <Text style={[styles.statusText, isConnected ? styles.statusOnline : styles.statusOffline]}>
              {isConnected ? '● Online' : '● Offline'}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.button, !isConnected && styles.buttonDisabled]}
            onPress={this.handleRetry}
            disabled={!isConnected || retryCount >= 4}
          >
            <RefreshCw size={16} color="#ffffff" />
            <Text style={styles.buttonText}>
              {!isConnected
                ? 'Waiting for Connection'
                : retryCount >= 4
                ? 'Max Retries Reached'
                : `Try Again${retryCount > 0 ? ` (${retryCount}/4)` : ''}`
              }
            </Text>
          </TouchableOpacity>
        </View>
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
    marginBottom: 24,
    lineHeight: 22,
  },
  statusContainer: {
    marginBottom: 24,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  statusOnline: {
    color: '#4CAF50',
  },
  statusOffline: {
    color: '#ff4757',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ff4757',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonDisabled: {
    backgroundColor: '#8e8e93',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
