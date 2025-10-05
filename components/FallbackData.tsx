import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { AlertTriangle, Clock, RefreshCw, WifiOff, Database } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { offlineManager } from '@/utils/offlineManager';

interface FallbackDataProps {
  dataType: 'alerts' | 'events' | 'vibes' | 'profile';
  children: React.ReactNode;
  fallbackData?: any;
  onRetry?: () => void;
  showWhenOnline?: boolean;
}

interface CachedDataInfo {
  timestamp: number;
  expiresAt: number;
  dataSize: number;
}

export const FallbackData: React.FC<FallbackDataProps> = ({
  dataType,
  children,
  fallbackData,
  onRetry,
  showWhenOnline = false
}) => {
  const [isOnline, setIsOnline] = useState(true);
  const [cachedData, setCachedData] = useState<any>(null);
  const [cachedDataInfo, setCachedDataInfo] = useState<CachedDataInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showFallback, setShowFallback] = useState(false);

  useEffect(() => {
    // Listen for network changes
    const unsubscribe = offlineManager.addNetworkListener(setIsOnline);

    // Load cached data on mount
    loadCachedData();

    return () => unsubscribe();
  }, [dataType]);

  const loadCachedData = async () => {
    try {
      const cacheKey = `fallback_${dataType}`;
      const cached = await offlineManager.getCache(cacheKey);

      if (cached) {
        const cacheInfo = await getCacheInfo(cacheKey);
        setCachedData(cached);
        setCachedDataInfo(cacheInfo);
      }
    } catch (error) {
      console.error('Failed to load cached data:', error);
    }
  };

  const getCacheInfo = async (key: string): Promise<CachedDataInfo | null> => {
    try {
      const cacheKey = `@cache_${key}`;
      const cached = await AsyncStorage.getItem(cacheKey);

      if (cached) {
        const cacheItem = JSON.parse(cached);
        return {
          timestamp: cacheItem.timestamp,
          expiresAt: cacheItem.expiresAt,
          dataSize: JSON.stringify(cacheItem.data).length
        };
      }
    } catch (error) {
      console.error('Failed to get cache info:', error);
    }
    return null;
  };

  const handleRetry = async () => {
    if (onRetry) {
      setIsLoading(true);
      try {
        await onRetry();
        setShowFallback(false);
      } catch (error) {
        console.error('Retry failed:', error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const formatDataAge = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const formatDataSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${Math.round(bytes / (1024 * 1024))} MB`;
  };

  // Determine if we should show fallback
  const shouldShowFallback = !isOnline || showFallback || (showWhenOnline && cachedData);

  if (!shouldShowFallback) {
    return <>{children}</>;
  }

  // If we have cached data, show it with a notice
  if (cachedData && cachedDataInfo) {
    return (
      <View style={styles.container}>
        {/* Fallback Notice Banner */}
        <View style={styles.fallbackBanner}>
          <View style={styles.bannerLeft}>
            {!isOnline ? (
              <WifiOff size={16} color="#ffffff" />
            ) : (
              <Database size={16} color="#ffffff" />
            )}
            <Text style={styles.bannerText}>
              {!isOnline ? 'Offline Mode' : 'Showing Cached Data'}
            </Text>
          </View>

          <View style={styles.bannerRight}>
            <Clock size={12} color="rgba(255,255,255,0.8)" />
            <Text style={styles.bannerTime}>
              {formatDataAge(cachedDataInfo.timestamp)}
            </Text>

            {onRetry && (
              <TouchableOpacity
                style={styles.retryButton}
                onPress={handleRetry}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <RefreshCw size={12} color="#ffffff" />
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Cached Data Content */}
        <View style={styles.contentContainer}>
          {React.cloneElement(children as React.ReactElement<any>, {
            data: cachedData,
            isOffline: !isOnline,
            isCached: true
          })}
        </View>

        {/* Data Info Footer */}
        <View style={styles.dataInfo}>
          <Text style={styles.dataInfoText}>
            Data size: {formatDataSize(cachedDataInfo.dataSize)} •
            Expires: {new Date(cachedDataInfo.expiresAt).toLocaleString()}
          </Text>
        </View>
      </View>
    );
  }

  // If no cached data and offline, show offline message
  if (!isOnline) {
    return (
      <View style={styles.offlineContainer}>
        <WifiOff size={48} color="#8e8e93" />
        <Text style={styles.offlineTitle}>No Internet Connection</Text>
        <Text style={styles.offlineMessage}>
          You're currently offline. Some features may not be available.
        </Text>

        {onRetry && (
          <TouchableOpacity
            style={styles.offlineRetryButton}
            onPress={handleRetry}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <RefreshCw size={16} color="#ffffff" />
            )}
            <Text style={styles.offlineRetryText}>
              {isLoading ? 'Retrying...' : 'Try Again'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  // If online but API failed, show error with retry
  return (
    <View style={styles.errorContainer}>
      <AlertTriangle size={48} color="#ff4757" />
      <Text style={styles.errorTitle}>Unable to Load Data</Text>
      <Text style={styles.errorMessage}>
        We're having trouble loading {dataType} data. Please try again.
      </Text>

      {onRetry && (
        <TouchableOpacity
          style={styles.errorRetryButton}
          onPress={handleRetry}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <RefreshCw size={16} color="#ffffff" />
          )}
          <Text style={styles.errorRetryText}>
            {isLoading ? 'Retrying...' : 'Retry'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// Higher-order component for easy usage
export const withFallbackData = (
  Component: React.ComponentType<any>,
  dataType: 'alerts' | 'events' | 'vibes' | 'profile',
  options?: {
    fallbackData?: any;
    onRetry?: () => void;
    showWhenOnline?: boolean;
  }
) => {
  const WrappedComponent = (props: any) => (
    <FallbackData
      dataType={dataType}
      fallbackData={options?.fallbackData}
      onRetry={options?.onRetry}
      showWhenOnline={options?.showWhenOnline}
    >
      <Component {...props} />
    </FallbackData>
  );

  WrappedComponent.displayName = `withFallbackData(${Component.displayName || Component.name})`;
  return WrappedComponent;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fallbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FF9800',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  bannerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerTime: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
  },
  retryButton: {
    padding: 4,
  },
  contentContainer: {
    flex: 1,
    opacity: 0.9,
  },
  dataInfo: {
    padding: 8,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
  },
  dataInfoText: {
    fontSize: 11,
    color: '#8e8e93',
  },
  offlineContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#FAFBFD',
  },
  offlineTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000000',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  offlineMessage: {
    fontSize: 16,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  offlineRetryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ff4757',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  offlineRetryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#FAFBFD',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000000',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 16,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  errorRetryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ff4757',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  errorRetryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
