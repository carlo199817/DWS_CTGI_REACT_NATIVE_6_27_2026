import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Linking,
  StatusBar,
  ScrollView,
  Dimensions,
  Platform,
} from 'react-native';
import DeviceInfo from 'react-native-device-info';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface VersionProps {
  data: {
    description?: string;
    version?: string;
    link?: string;
  };
}

export const Version: React.FC<VersionProps> = ({ data }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const localVersion = DeviceInfo.getVersion();

  useEffect(() => {
    if (data?.version) {
      const needsUpdate = isNewerVersion(localVersion, data.version);
      setIsModalVisible(needsUpdate);
    }
  }, [data, localVersion]);

  const isNewerVersion = (local: string, remote: string) => {
    const vLocal = local.split('.').map(Number);
    const vRemote = remote.split('.').map(Number);
    for (let i = 0; i < Math.max(vLocal.length, vRemote.length); i++) {
      const numLocal = vLocal[i] || 0;
      const numRemote = vRemote[i] || 0;
      if (numRemote > numLocal) return true; 
      if (numRemote < numLocal) return false; 
    }
    return false; 
  };

  const handleDownload = () => {
    if (data?.link) {
      Linking.openURL(data.link).catch(err => console.error("Link Error:", err));
    }
  };

  if (!isModalVisible || !data?.version) return null;

  return (
    <Modal visible={isModalVisible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
        
        <View style={styles.modalCard}>
          {/* Top Decorative Element */}
          <View style={styles.topAccent} />

          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Text style={styles.iconText}>🚀</Text>
            </View>
            <Text style={styles.mainTitle}>New Update Ready</Text>
            <Text style={styles.subTitle}>A new version is available</Text>
          </View>

          {/* Version Emphasis Section */}
          <View style={styles.versionRow}>
            <View style={styles.versionBox}>
              <Text style={styles.vLabel}>CURRENT</Text>
              <Text style={styles.vNumCurrent}>{localVersion}</Text>
            </View>
            
            <View style={styles.arrowCircle}>
              <Text style={styles.arrowText}>→</Text>
            </View>

            <View style={styles.versionBox}>
              <Text style={styles.vLabel}>LATEST</Text>
              <Text style={styles.vNumLatest}>{data.version}</Text>
            </View>
          </View>

          {/* Long Description Section */}
          <View style={styles.descriptionWrapper}>
            <View style={styles.descHeader}>
              <Text style={styles.descLabel}>WHAT'S NEW</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>v{data.version}</Text>
              </View>
            </View>
            
            <ScrollView 
              style={styles.scrollArea} 
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled
              contentContainerStyle={styles.scrollContent}
            >
              <Text style={styles.descriptionText}>
                {data.description || "We've made some behind-the-scenes improvements to make your app run smoother and faster."}
              </Text>
            </ScrollView>
          </View>

          {/* Action Button */}
          <TouchableOpacity 
            style={styles.primaryButton} 
            onPress={handleDownload} 
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>UPDATE NOW</Text>
          </TouchableOpacity>

          <Text style={styles.notNowText}>Essential internal system update</Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)', // Dark background for focus
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    padding: 25,
    alignItems: 'center',
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20 },
      android: { elevation: 15 },
    }),
  },
  topAccent: {
    position: 'absolute',
    top: 0,
    width: SCREEN_WIDTH,
    height: 6,
    backgroundColor: '#E31E24',
  },
  header: {
    alignItems: 'center',
    marginBottom: 25,
    marginTop: 10,
  },
  iconCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FFF5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  iconText: { fontSize: 35 },
  mainTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1A1A1A',
    letterSpacing: -0.5,
  },
  subTitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
    fontWeight: '400',
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 20,
    borderRadius: 20,
    width: '100%',
    marginBottom: 20,
  },
  versionBox: { flex: 1, alignItems: 'center' },
  vLabel: { fontSize: 10, fontWeight: '800', color: '#999', marginBottom: 5, letterSpacing: 1 },
  vNumCurrent: { fontSize: 18, fontWeight: '700', color: '#444' },
  vNumLatest: { fontSize: 26, fontWeight: '900', color: '#E31E24' },
  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EEE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: { color: '#888', fontWeight: 'bold', fontSize: 16 },
  descriptionWrapper: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    padding: 15,
    maxHeight: SCREEN_HEIGHT * 0.25,
    marginBottom: 25,
  },
  descHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
    paddingBottom: 8,
  },
  descLabel: { fontSize: 11, fontWeight: '900', color: '#1A1A1A', letterSpacing: 0.5 },
  badge: {
    backgroundColor: '#E31E24',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  scrollArea: { flexGrow: 0 },
  scrollContent: { paddingRight: 10 },
  descriptionText: {
    fontSize: 14,
    color: '#4A4A4A',
    lineHeight: 22,
    fontWeight: '400',
  },
  primaryButton: {
    backgroundColor: '#E31E24',
    width: '100%',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#E31E24',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  buttonText: { color: '#FFF', fontWeight: '900', letterSpacing: 1, fontSize: 16 },
  notNowText: {
    marginTop: 15,
    fontSize: 11,
    color: '#AAA',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});