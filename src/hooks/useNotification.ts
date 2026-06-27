import { Platform, PermissionsAndroid } from 'react-native';
import { getMessaging, getToken, onMessage } from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PROTOCOL,
  HOST,
  NEXT_PUBLIC_POST_SAVE_SUBSCRIPTION
} from '@env';

import { HEI, DLI } from '../security/Encryption';

/**
 * @param onRefresh - Optional callback function to trigger UI updates in the parent component
 */
export const useNotifications = async (onRefresh?: () => void) => {
  try {
    const messaging = getMessaging();

    // 1. Android 13+ Permission Request
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const status = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      if (status !== PermissionsAndroid.RESULTS.GRANTED) return;
    }

    // 2. Kunin ang Token at i-save sa Backend
    const fcmToken = await getToken(messaging);
    if (fcmToken) { 
      await saveTokenToBackend(fcmToken); 
    }

    // 3. Foreground Listener (App is open)
    onMessage(messaging, async (remoteMessage) => {
      console.log("Notification received in foreground:", remoteMessage.data);

      const channelId = await notifee.createChannel({
        id: 'default',
        name: 'Default Channel',
        importance: AndroidImportance.HIGH,
      });

      // Ipakita ang visual notification
      await notifee.displayNotification({
        title: remoteMessage.notification?.title || 'System Alert',
        body: remoteMessage.notification?.body || 'New Update.',
        android: {
          channelId,
          importance: AndroidImportance.HIGH, 
          pressAction: { id: 'default' },
        },
      });

      // --- TRIGGER REFRESH SA MAIN SCREEN ---
      if (onRefresh) {
        onRefresh(); 
      }
    });
 
  } catch (error) {
    console.error("Setup Notifications Error:", error);
  }
};

const saveTokenToBackend = async (fcmToken: string) => { 
  try {
    const encryptedSavedToken = await AsyncStorage.getItem('firebase_token');

    if (encryptedSavedToken) {
      try {
        const decryptedToken = DLI(encryptedSavedToken);
        if (decryptedToken === fcmToken) {
          return; // Token hasn't changed, skip update
        }
      } catch (decryptError) {
        console.log("Token decryption failed, proceeding with update.");
      }
    }

    const encryptedCurrentToken = HEI(fcmToken);
    const apiUrl = `${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_SAVE_SUBSCRIPTION}`;
    const token = await AsyncStorage.getItem('token');
    
    if (!token) return; 

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
      },  
      body: JSON.stringify({ description: fcmToken, mobile: true }),
    });

    if (response.ok) {
      await AsyncStorage.setItem('firebase_token', encryptedCurrentToken);
    }
  } catch (e) {
    console.error('Error in saveTokenToBackend:', e);
  }
};