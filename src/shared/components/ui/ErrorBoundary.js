/**
 * ErrorBoundary.js — 全局错误防护
 *
 * 职责：
 * 1. 捕获子组件树中的 JS 渲染错误，防止白屏崩溃
 * 2. 展示优雅的降级 UI，提供「重试」按钮
 * 3. 记录错误信息到 console.error（未来可对接 Sentry）
 *
 * 用法：在 App.js 的最外层包裹整个应用
 *
 * 注意：ErrorBoundary 只能用 Class Component 实现（React 限制）
 */

import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from './Bounceable';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // 未来可对接 Sentry / Crashlytics
    console.error('[ErrorBoundary] Caught error:', error, errorInfo?.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.container}>
          <View style={styles.content}>
            <View style={styles.iconCircle}>
              <Ionicons name="alert-circle-outline" size={48} color="#FF3B30" />
            </View>
            <Text style={styles.title}>出了点问题</Text>
            <Text style={styles.subtitle}>
              应用遇到了意外错误，请点击下方按钮重试。
            </Text>
            {__DEV__ && this.state.error && (
              <View style={styles.debugBox}>
                <Text style={styles.debugText} numberOfLines={6}>
                  {this.state.error.toString()}
                </Text>
              </View>
            )}
            <Bounceable
              style={styles.retryButton}
              onPress={this.handleRetry}
             
            >
              <Ionicons name="refresh-outline" size={18} color="#FFF" />
              <Text style={styles.retryText}>重新加载</Text>
            </Bounceable>
          </View>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 59, 48, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1C1C1E',
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  debugBox: {
    backgroundColor: 'rgba(0,0,0,0.04)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 24,
    width: '100%',
  },
  debugText: {
    fontSize: 11,
    fontFamily: 'Menlo',
    color: '#FF3B30',
    lineHeight: 16,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#007AFF',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  retryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});

export default ErrorBoundary;
