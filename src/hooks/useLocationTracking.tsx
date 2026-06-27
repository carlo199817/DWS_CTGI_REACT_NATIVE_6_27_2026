import { useEffect, useRef } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PROTOCOL,
  HOST,
  NEXT_PUBLIC_POST_INSERT_USER_COORDINATE
} from '@env';
/**
 * Replace this with your real server call.
 */
const insert_user_coordinate = async (latitude: number, longitude: number) => {

  try { 
          const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('No token found');
        return;
      }


      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_INSERT_USER_COORDINATE}`, {
          method: 'POST',
          body: JSON.stringify({
            latitude:latitude, 
            longitude:longitude
          }),
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        }  
      );
      
      const json = await response.json(); 
      if (response.status === 200) {

      }

    } catch (error) {


    } 

};

const HEI = (text: string) => text; // Your encryption logic placeholder

export default function useLocationTracking() {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const watchId = useRef<number | null>(null);

  useEffect(() => {
    const requestPermission = async () => {
      if (Platform.OS !== 'android') return true;

      const fine = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );

      if (fine !== PermissionsAndroid.RESULTS.GRANTED) {
        console.log('❌ Fine location permission denied');
        return false;
      }

      const androidVersion = Number(Platform.Version);
      if (androidVersion >= 29) {
        const bg = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION
        );
        if (bg !== PermissionsAndroid.RESULTS.GRANTED) {
          console.log('⚠️ Background location permission denied');
        }
      }

      return true;
    };

    const updateLocationForServer = () => {
      Geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          await insert_user_coordinate(latitude, longitude);
        },
        (error) => {
          console.error('getCurrentPosition error:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 60000,
        }
      );
    };

    const startTracking = async () => {
      const granted = await requestPermission();
      if (!granted) return;

      // initial send
      updateLocationForServer();

      // every 15s update to server
      intervalRef.current = setInterval(updateLocationForServer, 15000);

      // live coordinate storage
      watchId.current = Geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const coord = HEI(`${latitude},${longitude}`);
          await AsyncStorage.setItem('coordinates', coord); 
        },
        (error) => {
          console.error('watchPosition error:', error);
        },
        {
          enableHighAccuracy: true,
          distanceFilter: 0,
          interval: 5000,
          fastestInterval: 2000,
        }
      );
    };

    startTracking();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (watchId.current !== null) {
        Geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
    };
  }, []);
}
