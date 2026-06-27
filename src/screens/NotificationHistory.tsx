import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  Modal,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNotifications } from '../hooks/useNotification';
import Notification from '../utils/Notification';

import {
  PROTOCOL,
  HOST,
  NEXT_PUBLIC_GET_MY_BROADCAST
} from '@env';


interface MerchandiserProps {
  refreshTrigger: number;
  refreshParent: () => void; 
}

const EntriesHistoryScreen: React.FC<MerchandiserProps> = ({ refreshTrigger,refreshParent }) => {
   const [set_notification_data, setNotificationdata] = useState("[]");



  useEffect(() => {
   get_all_notification()
  }, [ refreshTrigger ]); 
  
useEffect(() => { 
  const timer = setTimeout(() => { 
    // Ipasa ang get_notification_count bilang callback
    useNotifications(() => {
        get_all_notification()
    });
  }, 3000);

  return () => clearTimeout(timer);
}, []);

  const get_all_notification = async () => {

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;
      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_MY_BROADCAST}`, {
        method: 'POST', 
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,  
        }
      }); 

      const json = await response.json();
      if (response.status === 200){    
        setNotificationdata(JSON.stringify(json))  
        refreshParent()
      }
    } catch (error) {
      console.log(error);
    }
  };



  return (
    <View style={styles.container}>
    
      <Notification
       data={JSON.parse(set_notification_data)}
       refreshParent={get_all_notification}
      />
     
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // 50% opacity na itim
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCardContainer: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    // Shadow para sa iOS
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    // Elevation para sa Android
    elevation: 5,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },

  modalCard: {
    backgroundColor: "#fff",
    width: 350,
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
  },

  previewBox: {
    width: 320,
    height: 400,
    backgroundColor: "#000",
    borderRadius: 12,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },

  cameraView: {
    width: "100%",
    height: "100%",
  },

  capturedImage: {
    width: "100%",
    height: "100%",
  },

  selfieButton: {
    marginTop: 12,
    backgroundColor: "#000",
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },

  confirmText: {
    color: "#111",
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 16,
    marginBottom: 12,
  },

  selfieText: {
    color: "#fff",
    fontSize: 16,
  },

  actionRow: {
    flexDirection: "row",
    marginTop: 12,
    gap: 10,
    flexWrap: "wrap",
    justifyContent: "center",
  },

  btn: { 
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },

  btnText: {
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
  },
  

  officeCameraCard: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
    paddingBottom: 40,
    alignItems: "center",
    width: "100%",
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: "#e0e0e0",
    borderRadius: 2,
    marginBottom: 15,
  },
  modalOfficeTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#1a3a5f",
    letterSpacing: 1.5,
    marginBottom: 20,
  },


  // CAPTURE SECTION
  captureActionRow: {
    alignItems: "center",
    marginTop: 20,
    width: "100%",
  },

});


export default EntriesHistoryScreen;