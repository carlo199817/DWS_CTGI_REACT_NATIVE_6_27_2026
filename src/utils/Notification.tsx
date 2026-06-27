import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  StatusBar,
  Modal,
  ActivityIndicator,
  Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NotificatonViewer from '../utils/NotificationViewer'
import Geolocation from 'react-native-geolocation-service'; 
import {  
  PROTOCOL,
  HOST,
  NEXT_PUBLIC_POST_UPDATE_BPLUS_BROADCAST_LOG,
  NEXT_PUBLIC_POST_VIEW_BPLUS_BROADCAST_LOG,
  NEXT_PUBLIC_POST_ADD_BPLUS_BROADCAST_LOG,
  NEXT_PUBLIC_POST_UPLOAD_FILE,
  NEXT_PUBLIC_POST_ADD_LOG_ATTACHMENT,
  NEXT_PUBLIC_POST_REMOVE_LOG_ATTACHMENT
} from '@env';

interface NotificationItem {
  id: number;
  title: string;
  photo: string;
  start_date: string;
  end_date: string;
  date_cancelled: string | null;
  clickable: boolean;
  with_attachment: number;
}

interface NotificationProps {
  data: NotificationItem[];
  refreshParent: () => void; 
}

const Notification: React.FC<NotificationProps> = ({ data, refreshParent }) => {
  
  const [isModalVisible, setModalVisible] = useState(false);
  const [notificationData, setNotificationData] = useState<any[]>([]);
  const [loadingId, setLoadingId] = useState<number | null>(null);

  
    const remove_log_attachment = async (bplus_broadcast_log_id: any, log_attachment_id:any) => {


      try {
        const token = await AsyncStorage.getItem('token');
        if (!token) {
          return;
        }

        const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_REMOVE_LOG_ATTACHMENT}`, {
          method: 'POST', 
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${token}`,  
          },
          body: JSON.stringify({
           bplus_broadcast_log_id: bplus_broadcast_log_id,
           log_attachment_id: log_attachment_id
          }),   
        }); 

        const resText = await response.text(); 

        try {
          const json = JSON.parse(resText);

          if (response.status === 200) {  
            // BINAGO: Mula "Remark saved" to "Photo report removed"
            Alert.alert("Success", "Photo report removed successfully!", [
              { 
                text: "OK", 
                onPress: () => {
                  view_bplus_broadcast_log();
                  refreshParent(); 
                } 
              }
            ]);
          } else {
            // BINAGO: Mula "Failed to save remark" to "Failed to remove photo"
            Alert.alert("Error", "Failed to remove photo report.");
          }
        } catch (e) {
          Alert.alert("Error", "Server returned an invalid format.");
        }

      } catch (error) { 
        Alert.alert("Error", "Cannot connect to server.");
      } finally {
      }
    };

    const save_remark = async (data: any) => {

      try {
        const token = await AsyncStorage.getItem('token');
        if (!token) return;

        const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_UPDATE_BPLUS_BROADCAST_LOG}`, {
          method: 'POST', 
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${token}`,  
          },
          body: JSON.stringify({
            bplus_broadcast_log_id: data.bplus_broadcast_log_id, 
            remark: data.remark 
          }),   
        }); 

        const resText = await response.text(); 

        try {
          const json = JSON.parse(resText);

          if (response.status === 200) {  
            Alert.alert("Success", "Remark saved successfully!", [
              { 
                text: "OK", 
                onPress: () => {
                  // FIXED: Ipasa ang ID para mag-refresh ang modal content
                  view_bplus_broadcast_log();
                } 
              }
            ]);
          } else {
            Alert.alert("Report", "Failed to save remark.");
          }
        } catch (e) {
          Alert.alert("Report", "Server returned an invalid format.");
        }

      } catch (error) { 
        Alert.alert("Report", "Cannot connect to server.");
      }
    };

    const add_bplus_broadcast_log = async () => {
      try {
        const storedId = await AsyncStorage.getItem('bplus_broadcast_id');
        
        if (!storedId) {
          Alert.alert("Report", "No Broadcast ID found.");
          return;
        }

        const token = await AsyncStorage.getItem('token');
        if (!token) return;

        // 2. API Call
        const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_ADD_BPLUS_BROADCAST_LOG}`, {
          method: 'POST', 
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${token}`,  
          },
          body: JSON.stringify({
            bplus_broadcast_id: storedId  
          }),    
        }); 

        const resText = await response.text(); 

        try {
          const json = JSON.parse(resText);

          if (response.status === 200) {  
            Alert.alert("Report", "Initialize success!", [
              { 
                text: "OK", 
                onPress: () => {
                  view_bplus_broadcast_log()
                } 
              }
            ]);
          } else {
            Alert.alert("Report", "Failed to initialize.");
          }
        } catch (e) {
          console.log("Server Response Error:", resText);
          Alert.alert("Report", "Server returned an invalid format.");
        }

      } catch (error) {
        console.log(error);
        Alert.alert("Report", "Cannot connect to server.");
      }
    };

    const view_bplus_broadcast_log = async () => {
      try {
        // 1. Kunin ang ID mula sa AsyncStorage
        const storedId = await AsyncStorage.getItem('bplus_broadcast_id');
        
        if (!storedId) {
          Alert.alert("Report", "No Broadcast ID found.");
          return;
        }

        const token = await AsyncStorage.getItem('token');
        if (!token) return;

        // 2. API Call (View Logic)
        const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_VIEW_BPLUS_BROADCAST_LOG}`, {
          method: 'POST', 
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${token}`,  
          },
          body: JSON.stringify({
            bplus_broadcast_id: storedId 
          }),    
        }); 

        const resText = await response.text(); 

        try {
          const json = JSON.parse(resText);
          
          if (response.status === 200) {  
            setNotificationData(Array.isArray(json) ? json : [json]);
            setModalVisible(true);
          } else {
            Alert.alert("Report", "Failed to fetch details.");
          }
        } catch (e) {
          console.log("Server Response Error:", resText);
          Alert.alert("Report", "Server returned an invalid format.");
        }

      } catch (error) {
        console.log(error);
        Alert.alert("Report", "Cannot connect to server.");
      }
    };

    const upload_image = async (
      bplus_broadcast_log_id: number, 
      photoPath: string, 
      photoName: string
    ) => {


      const maxRetries = 3;
      let attempt = 0;

      // --- 1️⃣ PREPARATION ---
      const token = await AsyncStorage.getItem("token");
      if (!token) {
    
        return;
      }

      // --- 2️⃣ STEP 1: UPLOAD PHOTO (RETRY LOOP) ---
      const formData = new FormData();
      formData.append("path", "attachment");
      
      // Saktong-sakto sa logic ng sendCheckInOut mo:
      formData.append("file", {
        uri: photoPath.startsWith("file://") ? photoPath : "file://" + photoPath,
        name: photoName,
        type: "image/jpeg",
      } as any);

      let uploadedFileName: string | null = null;

      while (attempt < maxRetries) {
        try {
          const uploadResponse = await fetch(
            `${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_UPLOAD_FILE}`,
            {
              method: "POST",
              headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
                // IMPORTANT: No Content-Type header here for FormData
              },
              body: formData,
            }
          );

          const uploadResult = await uploadResponse.json();

          if (uploadResponse.status === 200) {
            // Makuha ang actual filename galing server, fallback sa pinasa nating name
            uploadedFileName = uploadResult.FileName || photoName;
            break; // Upload Success -> Proceed to Geolocation
          } else {
            attempt++;
            if (attempt >= maxRetries) {
              Alert.alert("Upload Failed", uploadResult.Message || "Unable to upload after 3 attempts.");
              return;
            }
          }
        } catch (err) {
          console.log("Upload Attempt Error:", err);
          attempt++;
          if (attempt >= maxRetries) { 
            Alert.alert("Upload Error", "Network error during photo upload.");
            return;
          }
        }
      }

      // --- 3️⃣ STEP 2: GEOLOCATION + SAVE ATTACHMENT (RETRY LOOP) ---
      attempt = 0;

      while (attempt < maxRetries) {
        try {
          await new Promise<void>((resolve, reject) => {
            Geolocation.getCurrentPosition(
              async (position) => {
                const { latitude, longitude } = position.coords;

                try {
                  const response = await fetch(
                    `${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_ADD_LOG_ATTACHMENT}`,
                    {
                      method: "POST",
                      headers: {
                        Accept: "application/json",
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify({
                        bplus_broadcast_log_id: bplus_broadcast_log_id,
                        picture: uploadedFileName, 
                        latitude: latitude,
                        longitude: longitude
                      }),
                    } 
                  );

                  const json = await response.json();

                  if (response.status === 200) {
                    // Refresh records in the viewer
                    view_bplus_broadcast_log(); 
                    refreshParent(); 
                    resolve(); 
                  } else {
                    attempt++;
                    if (attempt >= maxRetries) {
                      reject(new Error(json.message || "Failed to save record after 3 attempts."));
                    } else {
                      resolve(); // Trigger retry
                    }
                  }
                } catch (innerErr) {
                  attempt++;
                  resolve(); // Trigger retry
                }
              },
              (error) => {
                attempt++;
                if (attempt >= maxRetries) {
                  reject(new Error("Unable to get location after 3 attempts: " + error.message));
                } else {
                  resolve(); // Trigger retry
                }
              },
              { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
            );
          });
          break; // Exit Step 2 retry loop on resolve()
        } catch (err: any) {
          if (attempt >= maxRetries) {
            Alert.alert("Error", err.message);
            return;
          }
        }
      }

    };  

  const NotificationCard = ({ item }: { item: NotificationItem }) => {
    const [imageError, setImageError] = useState(false);
    
    const isCancelled = item.date_cancelled !== null;
    const isActive = item.clickable === true && item.date_cancelled === null;
    const isComingSoon = item.clickable === false && item.date_cancelled === null;

    let statusLabel = isCancelled ? "CANCELLED" : isActive ? "ACTIVE PROMO" : "COMING SOON";
    let indicatorColor = isCancelled ? "#D32F2F" : isActive ? "#2E7D32" : "#EF6C00";
    
    return (
      <View style={[styles.card, isCancelled && styles.cancelledCard]}>
        <View style={styles.cardHeader}>
          <View style={[styles.dot, { backgroundColor: indicatorColor }]} />
          <Text style={[styles.title, isCancelled && { color: '#9E9E9E' }]} numberOfLines={2}>
            {item.title}
          </Text>
        </View>
        
        <View style={styles.cardBody}>
          <View style={styles.imageContainer}>
            {!imageError && item.photo ? (
              <Image 
                source={{ uri: item.photo }} 
                style={[styles.notifImage, isCancelled && { opacity: 0.4 }]} 
                resizeMode="cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <View style={styles.noImagePlaceholder}>
                <Text style={styles.noImageText}>Image Not Available</Text>
              </View>
            )}

            {isActive && (
              <View style={styles.attachmentLabel}>
                {item.with_attachment > 0 ? (
                  <Text style={styles.attachmentText}>
                    📎 {item.with_attachment} Attachment {item.with_attachment === 1 ? 'Report' : 'Reports'}
                  </Text>
                ) : (
                  <Text style={styles.noReportText}>No attachment reports yet</Text>
                )}
              </View>
            )}
          </View>

          <View style={styles.footerRow}>
            <View style={styles.infoColumn}>
                <View style={[styles.statusBadge, { borderColor: indicatorColor }]}>
                   <Text style={[styles.statusText, { color: indicatorColor }]}>{statusLabel}</Text>
                </View>
                <View style={styles.dateGroup}>
                    <Text style={styles.dateLabel}>{isCancelled ? "Cancelled on:" : "Promo Period:"}</Text>
                    <Text style={styles.dateValue}>
                      {isCancelled 
                        ? item.date_cancelled?.split(' ')[0] 
                        : `${item.start_date.split(' ')[0]} - ${item.end_date.split(' ')[0]}`}
                    </Text>
                </View>
            </View>
            
            {isActive && (    
          // Hanapin ang TouchableOpacity sa NotificationCard
            <TouchableOpacity 
              activeOpacity={0.6} 
              style={styles.openButton}
              onPress={async () => {
                try {
                  // 1. I-set ang loadingId para lumabas ang spinner sa card na pinindot
                  setLoadingId(item.id); 
                  
                  await AsyncStorage.setItem('bplus_broadcast_id', item.id.toString());
                  await view_bplus_broadcast_log();
                } catch (error) {
                  console.log(error);
                } finally {
                  // 2. I-reset ang loadingId pagkatapos (error man o success)
                  setLoadingId(null); 
                }
              }}
              disabled={loadingId !== null} // I-disable lahat ng buttons kung may naglo-load
            >
              {loadingId === item.id ? (
                <ActivityIndicator size="small" color="#2E7D32" />
              ) : (
                <Text style={styles.openButtonText}>Open ›</Text>
              )}
            </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* translucent={false} para hindi mag-overlap at mawala ang space */}
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7F9" translucent={false} />
      
      <FlatList
        data={data}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => <NotificationCard item={item} />}
        contentContainerStyle={styles.listPadding}
        showsVerticalScrollIndicator={false}
      />

      <Modal
        animationType="slide"
        visible={isModalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeModalBtn}>
              <Text style={styles.closeModalText}>✕ Close</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Promo Details</Text>
            <View style={{ width: 60 }} />
          </View>
          <NotificatonViewer 
          data={notificationData} 
          onAddReport={()=>{
            add_bplus_broadcast_log()
          }}
          onSaveRemark={(data)=>{
            save_remark(data)
          }}
          onUploadImage={async (bplus_broadcast_log_id, photoPath, photoName) => {
            await upload_image(bplus_broadcast_log_id, photoPath, photoName);
          }}
          onRemoveImage={(bplus_broadcast_log_id: number, log_attachment_id: number)=>{
            console.log(log_attachment_id)
            remove_log_attachment(bplus_broadcast_log_id, log_attachment_id)
          }}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F4F7F9',
    // Tinanggal ang paddingTop
  },
  modalContainer: { 
    flex: 1, 
    backgroundColor: '#fff',
    // Tinanggal ang paddingTop
  },
  listPadding: { padding: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
  },
  cancelledCard: { backgroundColor: '#F9F9F9' },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 10, marginTop: 7 },
  title: { flex: 1, fontSize: 17, fontWeight: 'bold', color: '#1A1A1A', lineHeight: 22 },
  cardBody: { width: '100%' },
  imageContainer: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    backgroundColor: '#E9EEF2',
    overflow: 'hidden',
    marginBottom: 16,
    position: 'relative',
  },
  notifImage: { width: '100%', height: '100%' },
  attachmentLabel: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  attachmentText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
  noReportText: { color: '#FFD180', fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  infoColumn: { flex: 1 },
  statusBadge: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  statusText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.3 },
  dateGroup: { marginTop: 2 },
  dateLabel: { fontSize: 11, color: '#7F8C8D', marginBottom: 1 },
  dateValue: { fontSize: 13, color: '#2C3E50', fontWeight: '700' },
  openButton: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C8E6C9',
    marginLeft: 10,
    minWidth: 70,
    alignItems: 'center'
  },
  openButtonText: { fontSize: 14, color: '#2E7D32', fontWeight: 'bold' },
  noImagePlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noImageText: { fontSize: 10, color: '#ADB5BD' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  closeModalBtn: { padding: 5 },
  closeModalText: { color: '#D32F2F', fontWeight: 'bold', fontSize: 15 },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#333' }
});

export default Notification;