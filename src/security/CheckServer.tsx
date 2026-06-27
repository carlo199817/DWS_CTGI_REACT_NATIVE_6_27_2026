import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Animated,
  TouchableOpacity,
  Dimensions,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

// --- TYPES ---
interface CheckServerProps {
  // Inalis lang ang loading prop dito
  status_code?: number | null;
  onRetry?: () => void;
}

export const CheckServer: React.FC<CheckServerProps> = ({
  status_code,
  onRetry,
}) => {
  const [forceLoading, setForceLoading] = useState(true);
  const [lastLog, setLastLog] = useState<string | null>(null);
  const fadeText = useRef(new Animated.Value(0.3)).current;

  // --- LOGGING LOGIC ---
  const saveErrorLog = async (code: number | null | undefined) => {
    if (code === 200 || code === null || code === undefined) return;

    try {
      const now = new Date();
      const timestamp = `${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;
      const logEntry = {
        timestamp,
        status_code: code || 'OFFLINE',
        message: getErrorConfig(code).title
      };

      const existingLogs = await AsyncStorage.getItem('server_error_logs');
      let logs = existingLogs ? JSON.parse(existingLogs) : [];
      
      logs.unshift(logEntry);
      const updatedLogs = logs.slice(0, 50);

      await AsyncStorage.setItem('server_error_logs', JSON.stringify(updatedLogs));
      setLastLog(timestamp);
      console.log("Error Logged:", logEntry);
    } catch (error) {
      console.error("Failed to save log", error);
    }
  };

  // --- TRIGGER LOGIC (3-SECOND DELAY) ---
  useEffect(() => {
    setForceLoading(true);

    const timer = setTimeout(() => {
      setForceLoading(false);
      if (status_code !== 200 && status_code !== null && status_code !== undefined) {
        saveErrorLog(status_code); 
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [status_code]);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(fadeText, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(fadeText, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  const getErrorConfig = (code?: number | null) => {
    if (code === 503 || code === 504) {
      return {
        icon: '🛠️',
        title: 'SYSTEM UPGRADE',
        message: 'The system is under scheduled maintenance to serve you better.',
        color: '#F39C12',
        status: 'UNDER MAINTENANCE'
      };
    }
    if (!code || code === 0) {
      return {
        icon: '📡',
        title: 'NETWORK INTERRUPTED',
        message: 'Oops! We can\'t reach the server. Please check your data connection.',
        color: '#E31E24',
        status: 'OFFLINE'
      };
    }
    return {
      icon: '⚠️',
      title: 'SERVICE ADVISORY',
      message: 'The system is experiencing a temporary hiccup. Please try again later.',
      color: '#333333',
      status: `TECHNICAL ISSUE (${code})`
    };
  };

  const active = getErrorConfig(status_code);

  const handleOpenLink = () => {
    Linking.openURL('https://techassist.bounty.org.ph/');
  };

  // UI RENDERING
  if (forceLoading || status_code === null || status_code === undefined) {
    return (
      <View style={styles.loadingFullContainer}>
        <StatusBar backgroundColor="#E31E24" barStyle="light-content" />
        <View style={styles.loadingCard}>
          <View style={styles.loadingLogoWrapper}>
            <Text style={styles.loadingLogoText}>CHOOKS</Text>
            <Text style={[styles.loadingLogoText, { color: '#333', marginTop: -5 }]}>TO GO</Text>
            <View style={styles.redDivider} />
          </View>
          <View style={styles.indicatorWrapper}>
            <ActivityIndicator size="large" color="#E31E24" />
          </View>
          <Animated.View style={{ opacity: fadeText, alignItems: 'center' }}>
            <Text style={styles.connectingText}>ESTABLISHING CONNECTION</Text>
            <View style={styles.dotContainer}>
              <Text style={styles.loadingSubText}>Securing data with Main Office...</Text>
            </View>
          </Animated.View>
        </View>
        <Text style={styles.versionText}>v2.0.26 • Internal Systems</Text>
      </View>
    );
  }

  if (status_code !== 200) {
    return (
      <View style={styles.generalErrorContainer}>
        <StatusBar backgroundColor={active.color} barStyle="light-content" />
        <View style={[styles.errorCircle, { borderColor: active.color }]}>
          <Text style={{ fontSize: 50 }}>{active.icon}</Text>
        </View>
        <Text style={[styles.generalErrorTitle, { color: active.color }]}>{active.title}</Text>
        <View style={styles.generalMessageWrapper}>
          <Text style={styles.generalMessageText}>{active.message}</Text>
          {lastLog && (
             <Text style={styles.logTimestamp}>System logged on: {lastLog}</Text>
          )}
        </View>
        <View style={styles.statusBox}>
          <Text style={styles.statusLabel}>SERVER STATUS:</Text>
          <Text style={[styles.statusValue, { color: active.color }]}>{active.status}</Text>
        </View>
        <TouchableOpacity 
          style={[styles.generalRetryBtn, { backgroundColor: active.color }]} 
          onPress={onRetry}
          activeOpacity={0.8}
        >
          <Text style={styles.generalRetryText}>RECONNECT NOW</Text>
        </TouchableOpacity>
        <View style={styles.supportContainer}>
          <View style={styles.supportHeaderRow}>
            <View style={styles.supportLine} />
            <Text style={styles.supportHeaderText}>INTERNAL SYSTEM ADVISORY</Text>
            <View style={styles.supportLine} />
          </View>
          <View style={styles.supportCard}>
            <Text style={styles.instructionText}>
              If the issue persists, please take a screenshot and coordinate directly with your:
            </Text>
            <Text style={styles.contactTarget}>IMMEDIATE SUPERVISOR</Text>
            <Text style={styles.supportNote}>
              Reports will be escalated to the IT Department for further technical review.
            </Text>
            <View style={styles.linkDivider} />
            <Text style={styles.portalLabel}>Official Support Portal:</Text>
            <TouchableOpacity onPress={handleOpenLink} activeOpacity={0.7}>
              <Text style={styles.portalLinkText}>techassist.bounty.org.ph</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  loadingFullContainer: { flex: 1, backgroundColor: '#F4F6F8', justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingCard: { backgroundColor: '#FFFFFF', width: '100%', maxWidth: 320, paddingVertical: 40, borderRadius: 30, alignItems: 'center', elevation: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20 },
  loadingLogoWrapper: { alignItems: 'center', marginBottom: 10 },
  loadingLogoText: { fontSize: 28, fontWeight: '900', color: '#E31E24', letterSpacing: 1 },
  redDivider: { width: 40, height: 4, backgroundColor: '#E31E24', borderRadius: 2, marginTop: 10 },
  indicatorWrapper: { marginVertical: 35, padding: 15, backgroundColor: '#FFF5F5', borderRadius: 50 },
  connectingText: { fontSize: 14, fontWeight: '800', color: '#E31E24', letterSpacing: 2, textAlign: 'center' },
  dotContainer: { marginTop: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  loadingSubText: { fontSize: 12, color: '#888', fontWeight: '600', textAlign: 'center', fontStyle: 'italic' },
  versionText: { position: 'absolute', bottom: 30, fontSize: 10, color: '#BBB', fontWeight: '700', letterSpacing: 1 },
  generalErrorContainer: { flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', padding: 35 },
  errorCircle: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderWidth: 3, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 10 },
  generalErrorTitle: { fontSize: 22, fontWeight: '900', textAlign: 'center', letterSpacing: 1 },
  generalMessageWrapper: { marginVertical: 20, paddingHorizontal: 10, alignItems: 'center' },
  generalMessageText: { textAlign: 'center', color: '#666', lineHeight: 22, fontSize: 15 },
  logTimestamp: { fontSize: 11, color: '#999', marginTop: 8, fontStyle: 'italic' },
  statusBox: { flexDirection: 'row', backgroundColor: '#F2F2F2', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 50, alignItems: 'center', marginBottom: 25 },
  statusLabel: { fontSize: 11, fontWeight: '800', color: '#888', marginRight: 10 },
  statusValue: { fontSize: 11, fontWeight: '900' },
  generalRetryBtn: { width: '100%', paddingVertical: 18, borderRadius: 15, alignItems: 'center', elevation: 8, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3 },
  generalRetryText: { color: 'white', fontWeight: '900', fontSize: 16, letterSpacing: 1.5 },
  supportContainer: { width: '100%', marginTop: 30 },
  supportHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  supportLine: { flex: 1, height: 1, backgroundColor: '#EEEEEE' },
  supportHeaderText: { fontSize: 9, fontWeight: '800', color: '#BBB', marginHorizontal: 10, letterSpacing: 1.5 },
  supportCard: { backgroundColor: '#F9FAFB', width: '100%', padding: 18, borderRadius: 15, borderWidth: 1, borderColor: '#F0F0F0', alignItems: 'center' },
  instructionText: { fontSize: 11, color: '#777', textAlign: 'center', lineHeight: 16, marginBottom: 8 },
  contactTarget: { fontSize: 14, fontWeight: '900', color: '#E31E24', letterSpacing: 0.5 },
  supportNote: { fontSize: 10, color: '#999', marginTop: 8, textAlign: 'center', fontStyle: 'italic' },
  linkDivider: { width: '80%', height: 1, backgroundColor: '#EEEEEE', marginVertical: 12 },
  portalLabel: { fontSize: 10, color: '#888', marginBottom: 2 },
  portalLinkText: { fontSize: 12, fontWeight: '800', color: '#0056b3', textDecorationLine: 'underline' }
});