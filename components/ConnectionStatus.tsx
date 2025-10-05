import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Wifi, WifiOff, AlertTriangle, CheckCircle, Clock } from 'lucide-react-native';
import NetInfo from '@react-native-community/netinfo';
import { connectionTester } from '@/utils/connectionTester';

interface ConnectionStatusProps {
  showDetails?: boolean;
  onRetry?: () => void;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  showDetails = false,
  onRetry
}) => {
  const [connectionState, setConnectionState] = useState({
    isConnected: true,
    type: 'unknown',
    isInternetReachable: true,
  });

  const [connectionHealth, setConnectionHealth] = useState({
    status: 'unknown' as 'healthy' | 'degraded' | 'unhealthy' | 'unknown',
    score: 0,
    issues: [] as string[],
    lastTested: 0,
  });

  const [isTesting, setIsTesting] = useState(false);
  const [showExpanded, setShowExpanded] = useState(false);
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Listen for network changes
    const unsubscribe = NetInfo.addEventListener(state => {
      setConnectionState({
        isConnected: state.isConnected ?? false,
        type: state.type || 'unknown',
        isInternetReachable: state.isInternetReachable ?? false,
      });
    });

    // Initial check
    NetInfo.fetch().then(state => {
      setConnectionState({
        isConnected: state.isConnected ?? false,
        type: state.type || 'unknown',
        isInternetReachable: state.isInternetReachable ?? false,
      });
    });

    return () => unsubscribe();
  }, []);

  const testConnection = async () => {
    setIsTesting(true);
    try {
      const result = await connectionTester.testConnection();
      const health = await connectionTester.getConnectionHealth();

      setConnectionHealth(health);

      // Animate in the results
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

    } catch (error) {
      console.error('Connection test failed:', error);
    } finally {
      setIsTesting(false);
    }
  };

  const getStatusIcon = () => {
    if (!connectionState.isConnected) {
      return <WifiOff size={20} color="#ff4757" />;
    }

    switch (connectionHealth.status) {
      case 'healthy':
        return <CheckCircle size={20} color="#4CAF50" />;
      case 'degraded':
        return <AlertTriangle size={20} color="#FF9800" />;
      case 'unhealthy':
        return <WifiOff size={20} color="#ff4757" />;
      default:
        return <Wifi size={20} color="#007AFF" />;
    }
  };

  const getStatusColor = () => {
    if (!connectionState.isConnected) return '#ff4757';

    switch (connectionHealth.status) {
      case 'healthy': return '#4CAF50';
      case 'degraded': return '#FF9800';
      case 'unhealthy': return '#ff4757';
      default: return '#007AFF';
    }
  };

  const getStatusText = () => {
    if (!connectionState.isConnected) return 'Offline';

    switch (connectionHealth.status) {
      case 'healthy': return 'Excellent';
      case 'degraded': return 'Fair';
      case 'unhealthy': return 'Poor';
      default: return 'Testing...';
    }
  };

  const formatLastTested = () => {
    if (connectionHealth.lastTested === 0) return 'Never';

    const diff = Date.now() - connectionHealth.lastTested;
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  if (!showDetails && connectionState.isConnected && connectionHealth.status === 'healthy') {
    return null; // Don't show if everything is good
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.statusBar, { borderLeftColor: getStatusColor() }]}
        onPress={() => setShowExpanded(!showExpanded)}
        activeOpacity={0.8}
      >
        <View style={styles.statusLeft}>
          {getStatusIcon()}
          <View style={styles.statusText}>
            <Text style={[styles.statusTitle, { color: getStatusColor() }]}>
              {connectionState.isConnected ? 'Connected' : 'Offline'}
            </Text>
            <Text style={styles.statusSubtitle}>
              {connectionState.isConnected ? getStatusText() : 'No internet connection'}
            </Text>
          </View>
        </View>

        <View style={styles.statusRight}>
          {connectionHealth.score > 0 && (
            <Text style={[styles.scoreText, { color: getStatusColor() }]}>
              {connectionHealth.score}%
            </Text>
          )}
          <TouchableOpacity
            style={[styles.testButton, isTesting && styles.testButtonDisabled]}
            onPress={testConnection}
            disabled={isTesting}
          >
            {isTesting ? (
              <Clock size={16} color="#8e8e93" />
            ) : (
              <Text style={styles.testButtonText}>Test</Text>
            )}
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {showExpanded && (
        <Animated.View style={[styles.expandedView, { opacity: fadeAnim }]}>
          <View style={styles.expandedContent}>
            <View style={styles.connectionDetails}>
              <Text style={styles.detailLabel}>Connection Type:</Text>
              <Text style={styles.detailValue}>{connectionState.type}</Text>
            </View>

            <View style={styles.connectionDetails}>
              <Text style={styles.detailLabel}>Internet Reachable:</Text>
              <Text style={styles.detailValue}>
                {connectionState.isInternetReachable ? 'Yes' : 'No'}
              </Text>
            </View>

            {connectionHealth.lastTested > 0 && (
              <View style={styles.connectionDetails}>
                <Text style={styles.detailLabel}>Last Tested:</Text>
                <Text style={styles.detailValue}>{formatLastTested()}</Text>
              </View>
            )}

            {connectionHealth.issues.length > 0 && (
              <View style={styles.issuesContainer}>
                <Text style={styles.issuesTitle}>Issues Detected:</Text>
                {connectionHealth.issues.map((issue, index) => (
                  <Text key={index} style={styles.issueText}>• {issue}</Text>
                ))}
              </View>
            )}

            {onRetry && !connectionState.isConnected && (
              <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
                <Text style={styles.retryButtonText}>Retry Connection</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderLeftWidth: 4,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusText: {
    marginLeft: 12,
    flex: 1,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  statusSubtitle: {
    fontSize: 12,
    color: '#8e8e93',
    marginTop: 2,
  },
  statusRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scoreText: {
    fontSize: 18,
    fontWeight: '700',
  },
  testButton: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  testButtonDisabled: {
    opacity: 0.6,
  },
  testButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
  },
  expandedView: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  expandedContent: {
    padding: 16,
  },
  connectionDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#8e8e93',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000000',
  },
  issuesContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  issuesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 8,
  },
  issueText: {
    fontSize: 13,
    color: '#ff4757',
    marginBottom: 4,
    lineHeight: 18,
  },
  retryButton: {
    backgroundColor: '#ff4757',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
