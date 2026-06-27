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

import MerchandiserCheckInOut from '../utils/MerchandiserCheckInOut';
import AddStock from '../utils/AddStock';
import FileOvertime from '../utils/FileOvertime';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Geolocation from 'react-native-geolocation-service'; 
import RNFS from 'react-native-fs';

import {
  PROTOCOL,
  HOST,
  NEXT_PUBLIC_POST_MY_LOG_LIST,
  NEXT_PUBLIC_POST_MY_LOG,
  NEXT_PUBLIC_POST_CHECK_OUT_IN,
  NEXT_PUBLIC_POST_UPLOAD_FILE,
  NEXT_PUBLIC_GET_MERCHANDISER_ITINERARY,
  NEXT_PUBLIC_POST_CHECK_STOCK,
  NEXT_PUBLIC_GET_CHECK_OVERTIME,
  NEXT_PUBLIC_POST_ADD_STOCK,
  NEXT_PUBLIC_POST_ADD_OVERTIME,
  NEXT_PUBLIC_GET_MY_OVERTIME_COMPUTATION
} from '@env';

import {
  Camera,
  useCameraDevices,
  type PhotoFile,
  type CameraDevice 
} from 'react-native-vision-camera';

interface MerchandiserProps {
  refreshTrigger: number;
  isOnline: boolean;
}

const MerchandiserScreen: React.FC<MerchandiserProps> = ({ refreshTrigger, isOnline }) => {

  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; // Radius ng mundo (6,371,000 meters)
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);

  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Resulta ay sa metro (m) 
  };

  const [isOvertimeModalVisible, setOvertimeModalVisible] = useState(false);
  const [isStockModalVisible, setStockModalVisible] = useState(false);
  const [set_mode, setMode] = useState("TODAY");
  const [loading, setLoading] = useState(false);
  const [set_merchandiser_itineraty_data, setMerchandiseritinerarydata] = useState("[]");
  const [log_data, setLogdata] = useState("[]");
  const [lock_data, setLockdata] = useState("{}");
  const [overtime_data, setOvertimedata] = useState("{}");

  const [cameraVisible, setCameraVisible] = useState(false);
  const [photo, setPhoto] = useState<PhotoFile | null>(null);
  const [actionType, setActionType] = useState<"IN" | "OUT" | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<CameraDevice | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);

  const cameraRef = useRef<Camera>(null);
  const devices = useCameraDevices();

  // -----------------------------
  // EFFECTS
  // -----------------------------
  useEffect(() => {
    if (refreshTrigger > 0) {
     massSyncItineraries()
     get_merchandiser_itinerary(set_mode)
    }  
  }, [refreshTrigger]); 

const massSyncItineraries = async () => {
  setLoading(true);
  const token = await AsyncStorage.getItem("token");
  const cacheKey = `itinerary_cache_${set_mode}`;
  const localDataRaw = await AsyncStorage.getItem(cacheKey);

  if (!localDataRaw || !token) {
    setLoading(false);
    Alert.alert("Sync Status", "No itinerary to be synced.");
    return;
  }

  let itinerary = JSON.parse(localDataRaw);
  const itemsToProcess = itinerary.filter((item: any) => item.log && (item.log.check_in_date_time || item.log.check_out_date_time));

  if (itemsToProcess.length === 0) {
    setLoading(false);
    Alert.alert("Sync Status", "No itinerary to be synced.");
    return;
  }

  // --- 🚀 PHASE 1: CHECK-INS ---
  for (const item of itemsToProcess) {
    if (item.log && item.log.check_in_date_time) {
      try {
        // 1️⃣ UPLOAD PHOTO FIRST (Just like your Online function)
        const formData = new FormData();
        formData.append("path", "merchandiser");
        formData.append("file", {
          uri: item.log.check_in_local_path, // Saved local path from offline capture
          name: item.log.check_in_image,
          type: "image/png",
        } as any);

        const uploadRes = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_UPLOAD_FILE}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const uploadData = await uploadRes.json();

        // 2️⃣ THEN SYNC LOG DATA
        if (uploadRes.status === 200) {
          await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_CHECK_OUT_IN}`, {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              latitude: item.log.check_in_latitude,
              longitude: item.log.check_in_longitude,
              image: uploadData.FileName || item.log.check_in_image,
              bplus_schedule_id: item.id,
              date_time: item.log.check_in_date_time
            }),
          });
        }
      } catch (err) { console.log("Check-in sync failed:", err); }
    }
  }

  // --- 🚀 PHASE 2: CHECK-OUTS ---
  for (const item of itemsToProcess) {
    if (item.check_out && item.log && item.log.check_out_date_time) {
      try {
        // 1️⃣ UPLOAD PHOTO FIRST
        const formData = new FormData();
        formData.append("path", "merchandiser");
        formData.append("file", {
          uri: item.log.check_out_local_path,
          name: item.log.check_out_image,
          type: "image/png",
        } as any);

        const uploadRes = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_UPLOAD_FILE}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const uploadData = await uploadRes.json();

        if (uploadRes.status === 200) {
          // 2️⃣ THEN SYNC LOG DATA
          await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_CHECK_OUT_IN}`, {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              latitude: item.log.check_out_latitude,
              longitude: item.log.check_out_longitude,
              image: uploadData.FileName || item.log.check_out_image,
              bplus_schedule_id: item.id,
              date_time: item.log.check_out_date_time
            }),
          });

          // 3️⃣ SYNC OVERTIME (IF ANY)
          if (item.log.ot_hrs > 0) {
            await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_ADD_OVERTIME}`, {
              method: 'POST',
              headers: {
                Accept: 'application/json',
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                bplus_schedule_id: item.id,
                remark: "Offline Mass Sync",
                latitude: item.log.check_out_latitude,
                longitude: item.log.check_out_longitude,
                excess: item.log.ot_hrs,
                date_time: item.log.check_out_date_time
              }),
            });
          }
        }
      } catch (err) { console.log("Check-out sync failed:", err); }
    }
  }

  await get_my_log(); 
  await get_log_data();
  await get_merchandiser_itinerary(set_mode); 

  setLoading(false);
  Alert.alert("Sync Status", "Sync Completed");
};

useEffect(() => {

  get_merchandiser_itinerary("TODAY")
  const timeout = setTimeout(async () => {
    const perm = await Camera.requestCameraPermission();
    if (perm !== "granted") {
      Alert.alert("Camera permission required for check-in/out.");
    }
  }, 2000);  

  return () => clearTimeout(timeout);
}, []);


  // ----------------------------- 
  // API FUNCTIONS
  // -----------------------------
  const parseCustomDate = (dateStr: string) => {
  if (!dateStr) return "";
  // Kung "4/29/2026" ang format:
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const month = parts[0].padStart(2, '0');
    const day = parts[1].padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`; // Lalabas: "2026-04-29"
  }
  return dateStr; // Ibalik as is kung ISO na siya
};

const get_merchandiser_itinerary = async (mode: any) => {
  const cacheKey = `itinerary_cache_${mode}`;

  const formatToISO = (dateStr: string) => {
    if (!dateStr || !dateStr.includes('/')) return dateStr;
    const [month, day, year] = dateStr.split('/');
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }; 

  try {
    const token = await AsyncStorage.getItem('token');
    if (!token) return;

    const localDataRaw = await AsyncStorage.getItem(cacheKey);
    let localItinerary = localDataRaw ? JSON.parse(localDataRaw) : [];

    // --- [DATE SETUP] ---
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    
    const threshold = new Date();
    threshold.setDate(now.getDate() - 14);
    const thresholdStr = threshold.toISOString().split('T')[0];

    // --- [1. FILTER RETENTION] ---
    localItinerary = localItinerary.filter((item: any) => {
      const itemDate = formatToISO(item.schedule_date);
      return itemDate >= thresholdStr;
    });

    // Display agad kung ano ang nasa local para mabilis ang UI
    const initialDisplay = localItinerary.filter((item: any) => {
      const itemDate = formatToISO(item.schedule_date);
      return mode === 'TODAY' ? itemDate === todayStr : itemDate >= todayStr;
    });
    setMerchandiseritinerarydata(JSON.stringify(initialDisplay));

    // --- [2. PREPARE API DATES] ---
    let start_date = todayStr;
    let end_date = todayStr;

    if (mode === 'THIS WEEK') {
      const first = now.getDate() - now.getDay();
      const last = first + 6;
      start_date = new Date(new Date().setDate(first)).toISOString().split('T')[0];
      end_date = new Date(new Date().setDate(last)).toISOString().split('T')[0];
    } else if (mode === 'THIS MONTH') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
      start_date = firstDay;
      end_date = lastDay;
    }

    // --- [3. FETCH SERVER] ---
    const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_MERCHANDISER_ITINERARY}`, {
      method: 'POST',
      body: JSON.stringify({ start_date, end_date }),
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const serverJson = await response.json();

    if (response.status === 200 && Array.isArray(serverJson)) {
      let updatedItinerary = [...localItinerary];
      let isChanged = false;

      serverJson.forEach((serverItem: any) => {
        // TINGNAN KUNG MERON NA ITONG ID SA LOCAL
        const exists = updatedItinerary.some(item => String(item.id) === String(serverItem.id));
        
        if (!exists) {
          // KUNG WALA PA, SAKA LANG NATIN I-PUSH
          updatedItinerary.push(serverItem);
          isChanged = true;

        } else {
          // KUNG EXISTING NA, IGNORE. 
          // Ito ang protection mo para hindi mawala ang check-in logs.

        }
      });

      // I-save at i-update ang UI lang kung may nadagdag na bago
      if (isChanged) {
        await AsyncStorage.setItem(cacheKey, JSON.stringify(updatedItinerary));
        
        const finalDisplay = updatedItinerary.filter((item: any) => {
           const itemDate = formatToISO(item.schedule_date);
           return mode === 'TODAY' ? itemDate === todayStr : itemDate >= todayStr;
        });
        setMerchandiseritinerarydata(JSON.stringify(finalDisplay));
      }
    }
  } catch (error) {

  }
};

  const add_overtime = async (data:any) => { 

    const bplus_schedule_id = await AsyncStorage.getItem('bplus_schedule_id');

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return; 

      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_ADD_OVERTIME}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
              bplus_schedule_id: bplus_schedule_id,
              remark:data.remark,
              latitude:data.latitude,
              longitude:data.longitude,
              excess:data.overtime_hrs
            }),
        }); 
 
      const json = await response.json();
    if (response.status === 200) {
      setOvertimeModalVisible(false); 

      // SUCCESS ALERT
      Alert.alert(
        "Success", 
        json['Message'] || "Overtime created successfully", // Default message kung sakaling empty
        [{ text: "OK", onPress: () => handleCheckOut() }] // I-refresh ang logs pag-click ng OK
      );
    } else {
      // ERROR ALERT (Optional pero recommended para alam ng user kung bakit nag-fail)
      Alert.alert("Error", json['Message'] || "Something went wrong.");
    }
    } catch (error) {
      console.log(error); 
    }
  }; 

  const add_stock = async (data:any) => {


    const bplus_schedule_id = await AsyncStorage.getItem('bplus_schedule_id');

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return; 

      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_ADD_STOCK}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
              bplus_schedule_id: bplus_schedule_id,
              whole_chicken: data.whole_chicken,
              cut_up: data.cut_up,
              marinated: data.marinated
            }),
        }); 
 
      const json = await response.json();
    if (response.status === 200) {
      // Isara muna ang modal bago i-alert para malinis tignan
      setStockModalVisible(false);

      // SUCCESS ALERT
      Alert.alert(
        "Success", 
        json['Message'] || "Stock successfully updated!", // Default message kung sakaling empty
        [{ text: "OK", onPress: () => handleCheckOut }] // I-refresh ang logs pag-click ng OK
      );
    } else {
      // ERROR ALERT (Optional pero recommended para alam ng user kung bakit nag-fail)
      Alert.alert("Error", json['Message'] || "Something went wrong.");
    }
    } catch (error) {
      console.log(error); 
    }
  }; 

  const get_my_log = async () => {

    const bplus_schedule_id = await AsyncStorage.getItem('bplus_schedule_id');

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return; 

      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_MY_LOG}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
              bplus_schedule_id: bplus_schedule_id
        }),
      }); 
 
      const json = await response.json();
       if (response.status === 200) setLockdata(JSON.stringify(json));
    } catch (error) {
      console.log(error);
    }
  }; 

  const get_inventory = async () => {
    let result = false;
    try {
        const token = await AsyncStorage.getItem('token');
        if (!token) return false;

         const bplus_schedule_id = await AsyncStorage.getItem('bplus_schedule_id');

        const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_CHECK_STOCK}`, {
            method: 'POST', 
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`, 
            },
            body: JSON.stringify({ 
              bplus_schedule_id: bplus_schedule_id
        }),
        }); 

        const json = await response.json();
        if (response.status === 200){ 
            result = json['result']; 
        } 
    } catch (error) {
        console.log(error);
    }
    return result;  
};

const get_overtime = async () => {
    let result = false;
    try {
        const token = await AsyncStorage.getItem('token');
        if (!token) return false;

        const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_CHECK_OVERTIME}`, {
            method: 'GET', 
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`, 
            }
        });   

        const json = await response.json(); 
        if (response.status === 200){ 
            result = json['result']; 
        } 
    } catch (error) {
        console.log(error);  
    } 
    return result; 
};

const get_my_overtime_computation_offline = async () => {
  try {
    setLoading(true);

    const bplus_schedule_id = await AsyncStorage.getItem('bplus_schedule_id');
    const cacheKey = `itinerary_cache_${set_mode}`;
    const localDataRaw = await AsyncStorage.getItem(cacheKey);
    const itinerary = localDataRaw ? JSON.parse(localDataRaw) : [];

    const currentSchedule = itinerary.find((item: any) => String(item.id) === String(bplus_schedule_id));
    if (!currentSchedule) return openCamera("OUT");

    // 1. KUNIN LAHAT NG STORES PARA SA ARAW NA ITO
    const sameDaySchedules = itinerary.filter(
      (item: any) => item.schedule_date === currentSchedule.schedule_date
    );

    let totalSeconds = 0;
    const now = new Date();

    sameDaySchedules.forEach((item: any) => {
      // Dapat may record ng check-in para maisama sa oras
      if (item.log && item.log.check_in_date_time) {
        const checkIn = new Date(item.log.check_in_date_time);
        
        let checkOut: Date;
        
        if (String(item.id) === String(bplus_schedule_id)) {
          // Kung ito yung kasalukuyang store (na i-o-out pa lang), gamitin ang ORAS NGAYON
          checkOut = now;
        } else if (item.log.check_out_date_time) {
          // Kung ibang store na tapos na, gamitin yung naka-save na check_out
          checkOut = new Date(item.log.check_out_date_time);
        } else {
          // Kung hindi pa nache-check out yung ibang store, i-skip o itrato na walang oras
          return;
        }

        const diffInSeconds = (checkOut.getTime() - checkIn.getTime()) / 1000;
        totalSeconds += diffInSeconds;
      }
    });

    // 2. CONVERT SECONDS TO HOURS (Same as PHP round($total_seconds / 3600, 2))
    const total_hrs = Math.round((totalSeconds / 3600) * 100) / 100;

    // 3. APPLY PHP LOGIC (Total Hrs >= 10, OT = Floor(Total - 9))
    let overtime_hrs = 0;
    let eligible = false;

    if (total_hrs >= 10) {
      overtime_hrs = Math.floor(total_hrs - 9);
      eligible = true;
    }

    const response = {
      total_hrs: total_hrs,
      overtime_hrs: overtime_hrs,
      eligible: eligible
    };



    if (eligible) {
      setOvertimedata(JSON.stringify(response));
      setOvertimeModalVisible(true);
    } else {
      openCamera("OUT");
    }

  } catch (error) {
    console.error("Offline Computation Error:", error);
    openCamera("OUT");
  } finally {
    setLoading(false);
  }
};


  const get_my_overtime_computation_online = async () => {

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_MY_OVERTIME_COMPUTATION}`, {
        method: 'GET', 
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`, 
        },
      }); 

      const json = await response.json();
      if (response.status === 200){ 
       setOvertimedata(JSON.stringify(json))
       if(json['eligible']){
            setOvertimeModalVisible(true)
            setLoading(false);
       }else{
            openCamera("OUT");
       }
      }
    } catch (error) {
      console.log(error);
    }
  };


  const get_log_data = async () => {

    const bplus_schedule_id = await AsyncStorage.getItem('bplus_schedule_id');

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_MY_LOG_LIST}`, {
        method: 'POST', 
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`, 
        },
        body: JSON.stringify({
              bplus_schedule_id: bplus_schedule_id
        }),
      }); 

      const json = await response.json();
      if (response.status === 200){ 
        setLogdata(JSON.stringify(json))
      }
    } catch (error) {
      console.log(error);
    }
  };

  // -----------------------------
  // CAMERA FUNCTIONS
  // -----------------------------
  const openCamera = async (type: "IN" | "OUT") => {
    // 1️⃣ Request camera permission first
    const perm = await Camera.requestCameraPermission();
    if (perm !== "granted") {
      Alert.alert("Camera permission denied", "You need to allow camera access to check in/out.");
      return;
    }

    // 2️⃣ Select device
    const availableDevices: CameraDevice[] = Object.values(devices).filter(Boolean) as CameraDevice[];
    if (availableDevices.length === 0) {
      Alert.alert("Error", "No camera available on this device.");
      return;
    }

    const frontCamera = availableDevices.find(d => d.position === "front");
    const selected = frontCamera ?? availableDevices[0];
    setSelectedDevice(selected);

    // 3️⃣ Set action type and show modal
    setActionType(type);
    setCameraVisible(true);
  };

  const takePhoto = async () => {
    if (!cameraRef.current) return;

    try {
      const result = await cameraRef.current.takePhoto({ flash: "off" });

      const action = actionType === "IN" ? "check_in" : "check_out";
      const date = new Date();
      const dateStr = `${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2,"0")}${date.getDate().toString().padStart(2,"0")}`;
      const ms = date.getTime();
      const randomLetter = String.fromCharCode(97 + Math.floor(Math.random() * 26));

      const customFileName = `merchandiser_${action}_${dateStr}_${ms}_${randomLetter}.png`;

      setPhoto(result);
      setPhotoName(customFileName); 
    } catch (err) {
      console.log("Error taking photo:", err);
    }
  };

  
const sendCheckInOutOnline = async () => {

  if (!photo || !photoName) {
    Alert.alert("No photo", "Please capture a photo first.");
    return;
  }

  setLoading(true);

  const maxRetries = 3;
  let attempt = 0;

  const token = await AsyncStorage.getItem("token");
  if (!token) {
    setLoading(false);
    return;
  }

  // --- 1️⃣ Upload photo first ---
  const formData = new FormData();
  formData.append("path", "merchandiser");
  formData.append("file", {
    uri: "file://" + photo.path,
    name: photoName,
    type: "image/png",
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
          },
          body: formData,
        }
      );

      const uploadResult = await uploadResponse.json();

      if (uploadResponse.status === 200) {
        uploadedFileName = uploadResult.FileName || photoName;
        break; // upload success → exit retry loop
      } else {
        attempt++;
        if (attempt >= maxRetries) {
          setLoading(false);
          Alert.alert(
            "Upload failed",
            uploadResult.Message || "Unable to upload selfie after 3 attempts."
          );
          return;
        }
      }
    } catch (err) {
      attempt++;
      if (attempt >= maxRetries) {
        setLoading(false);
        Alert.alert(
          "Upload failed",
          "Unable to upload selfie after 3 attempts."
        );
        return;
      }
    }
  }

  // --- 2️⃣ Geolocation + Check-in/out API ---
  attempt = 0;

  while (attempt < maxRetries) {
    try {
      await new Promise<void>((resolve, reject) => {
        Geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            const bplus_schedule_id = await AsyncStorage.getItem('bplus_schedule_id');

            const response = await fetch(
              `${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_CHECK_OUT_IN}`,
              {
                method: "POST",
                headers: {
                  Accept: "application/json",
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  latitude,
                  longitude,
                  image: uploadedFileName,
                  bplus_schedule_id: bplus_schedule_id
                }),
              } 
            );

            const json = await response.json();


if (response.status === 200) {
  Alert.alert(
    "Success",
    actionType === "IN" ? "Checked in!" : "Checked out!"
  );
  setCameraVisible(false);
  setPhoto(null);
  setPhotoName(null);
  get_my_log();
  get_log_data();
  resolve();
} else if (response.status === 403) {

  // Geofence error — no retry, show alert immediately
  let alertMessage = json.message || "Forbidden";
  if (json.distance !== undefined && json.allowed !== undefined) {
    alertMessage += `\nDistance: ${json.distance} m\nAllowed: ${json.allowed} m`;
  }
  setLoading(false);
  Alert.alert("Error", alertMessage);
  return; // EXIT completely, no attempt increment
} else {

  // Other errors — you can retry if you want
  attempt++;
  if (attempt >= maxRetries) {
    reject(new Error(json.message || "Check-in/out failed after 3 attempts."));
  } else {
    resolve(); // continue retry
  }
}

          },
          (error) => {
   
            attempt++;
            if (attempt >= maxRetries) {
              reject(new Error("Unable to get location after 3 attempts: " + error.message));
            } else {
              resolve(); // retry
            }
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
        );
      });
      break; // success → exit retry loop
    } catch (err: any) {
      if (attempt >= maxRetries) {
        setLoading(false);
        Alert.alert("Error", err.message);
        return;
      }
    }
  }

  setLoading(false);



}; 

const sendCheckInOutOffline = async (isSilent = false) => {
  // 1. Guard Clause: Siguraduhin na may picture
  if (!photo || !photo.path || !photoName) {
    if (!isSilent) Alert.alert("Required", "Please capture a photo first.");
    return;
  }
 
  if (!isSilent) setLoading(true);

  try {
    const bplus_schedule_id = await AsyncStorage.getItem('bplus_schedule_id');
    const cacheKey = `itinerary_cache_${set_mode}`; 
    const permanentFolder = `${RNFS.DocumentDirectoryPath}/merchandiser_photos`;
    const tempPath = photo.path;

    const localDataRaw = await AsyncStorage.getItem(cacheKey);
    let itinerary = localDataRaw ? JSON.parse(localDataRaw) : [];
    
    const index = itinerary.findIndex((item: any) => String(item.id) === String(bplus_schedule_id));

    if (index === -1) {
      if (!isSilent) {
        setLoading(false);
        Alert.alert("Error", `Schedule ID ${bplus_schedule_id} not found.`);
      }
      return;
    }

    // Get current GPS position
    Geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        // --- 📍 GEOFENCE START ---
        const item = itinerary[index];
        
        // Pick target coordinates based on Action Type (IN uses start, OUT uses end)
        const targetLat = actionType === "IN" ? item.start_latitude : item.end_latitude;
        const targetLng = actionType === "IN" ? item.start_longitude : item.end_longitude;
        const fence = actionType === "IN" ? item.start_geo_fence : item.end_geo_fence;

        // Calculate distance using your helper
        const distance = getDistance(
          latitude, 
          longitude, 
          parseFloat(targetLat), 
          parseFloat(targetLng)
        );

        // Block if outside the allowed 200m (or whatever is in your JSON)
        if (distance > fence) {
          if (!isSilent) {
            setLoading(false);
            Alert.alert(
              "Out of Range",
              `You are ${Math.round(distance)}m away from the store. You must be within ${fence}m to Check-${actionType}.`
            );
          }
          return; // Stop execution here
        }
        // --- 📍 GEOFENCE END ---

        try {
          // 2. I-save ang image permanently sa device
          await RNFS.mkdir(permanentFolder);
          const permanentFilePath = `${permanentFolder}/${photoName}`;
          await RNFS.copyFile(tempPath, permanentFilePath);

          // 3. I-update ang Log Data
          const currentLog = itinerary[index].log || { bplus_schedule_id: parseInt(bplus_schedule_id || "0") };

          if (actionType === "IN") {
            currentLog.check_in_latitude = latitude;
            currentLog.check_in_longitude = longitude;
            currentLog.check_in_image = photoName;
            currentLog.check_in_local_path = `file://${permanentFilePath}`;
            currentLog.check_in_date_time = new Date().toLocaleString();
            
            itinerary[index].check_in = true; 
          } else {
            // --- CHECK OUT LOGIC ---
            currentLog.check_out_latitude = latitude;
            currentLog.check_out_longitude = longitude;
            currentLog.check_out_image = photoName;
            currentLog.check_out_local_path = `file://${permanentFilePath}`;
            currentLog.check_out_date_time = new Date().toLocaleString();
            
            if (overtime_data) {
                const ot = JSON.parse(overtime_data);
                currentLog.ot_hrs = ot.overtime_hrs || 0;
                currentLog.total_hrs = ot.total_hrs || 0;
            }

            itinerary[index].check_out = true; 
          }

          itinerary[index].log = currentLog;
          itinerary[index].isSynced = false; 

          // 4. I-save ang buong array pabalik sa AsyncStorage
          const updatedDataString = JSON.stringify(itinerary);
          await AsyncStorage.setItem(cacheKey, updatedDataString);
          
          // 5. I-update ang UI states
          setMerchandiseritinerarydata(updatedDataString);

          setLockdata(JSON.stringify({
              "check_in": itinerary[index].check_in,
              "check_out": itinerary[index].check_out,
          }))

          if (!isSilent) {
            setLoading(false);
            Alert.alert("Success", `Check-${actionType} saved locally.`);
            setCameraVisible(false);
            setPhoto(null);
            setOvertimeModalVisible(false);
          }

        } catch (fileErr) {
          if (!isSilent) setLoading(false);
          console.error("File save error:", fileErr);
        }
      },
      (error) => {
        if (!isSilent) {
          setLoading(false);
          Alert.alert("GPS Error", "Please enable your GPS.");
        }
      }, 
      { enableHighAccuracy: true, timeout: 15000 }
    );
  } catch (err) {
    if (!isSilent) setLoading(false);
    console.error("System error:", err);
  }
};

const handleCheckIn = () => openCamera("IN");

const handleCheckOut = async () => {
  setLoading(true);

  try {
    // 1. Check muna ang Inventory (Stock)
    const inventory = await get_inventory();
    if (!inventory) {
      setStockModalVisible(true);
      setLoading(false);
      return;
    }

    if(isOnline){
      get_my_overtime_computation_online()
    }else{
      get_my_overtime_computation_offline()
    }
  } catch (error) {
    console.log("Check-out error:", error);
  } finally {
    setLoading(false);
  }
};

  // -----------------------------
  // CAMERA MODAL
  // -----------------------------
const renderCameraModal = () => (
    <Modal visible={cameraVisible} transparent animationType="slide">
      <View style={styles.modalBackground}>
        <View style={styles.officeCameraCard}>
          
          {/* HEADER / INDICATOR */}
          <View style={styles.modalHandle} />
          <Text style={styles.modalOfficeTitle}>
            {photo ? "CONFIRM ATTENDANCE" : "IDENTITY VERIFICATION"}
          </Text>

          <View style={styles.previewBox}>
            {!photo ? (
              selectedDevice ? (
                <Camera
                  ref={cameraRef}
                  style={styles.cameraView}
                  device={selectedDevice}
                  isActive={true}
                  photo={true}
                />
              ) : (
                <View style={styles.errorContainer}>
                  <Text style={{ color: "#fff" }}>Initializing Camera...</Text>
                </View>
              )
            ) : (
              <Image
                source={{ uri: "file://" + photo.path }}
                style={styles.capturedImage}
              />
            )}
          </View>

          {/* CONTROLS SECTION */}
          <View style={styles.controlsWrapper}>
            {!photo ? (
              <View style={styles.captureActionRow}>
                <TouchableOpacity style={styles.captureCircleBtn} onPress={takePhoto}>
                  <View style={styles.captureInnerCircle} />
                </TouchableOpacity>
                
              <TouchableOpacity 
      style={styles.textCloseBtn} 
      onPress={() => { setCameraVisible(false); setPhoto(null); }}
      hitSlop={{ top: 20, bottom: 20, left: 30, right: 30 }} // Mas malaking clickable area
    >
      <Text style={styles.textCloseBtnText}>CANCEL</Text>
    </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.confirmationWrapper}>
                <Text style={styles.confirmInstruction}>
                  {actionType === "IN"
                    ? "Confirm Check-In for today's schedule?"
                    : "Confirm Check-Out for this schedule?"}
                </Text>

                {loading ? (
                  <View style={styles.uploadingStatus}>
                    <ActivityIndicator size="small" color="#28a745" />
                    <Text style={styles.uploadingText}>UPLOADING RECORD...</Text>
                  </View>
                ) : (
                  <View style={styles.officeActionRow}>
                    <TouchableOpacity
                      style={[styles.officeMainBtn, { backgroundColor: "#28a745" }]}
                      onPress={async ()=>{
                        if(isOnline){
                          await sendCheckInOutOnline();
                          sendCheckInOutOffline()
                        }else{
                          sendCheckInOutOffline(false)
                        }
                      }}
                    >
                      <Text style={styles.officeMainBtnText}>YES, PROCEED</Text>
                    </TouchableOpacity>

                    <View style={styles.secondaryActionRow}>
                      <TouchableOpacity
                        style={styles.officeSecondaryBtn}
                        onPress={() => setPhoto(null)}
                      >
                        <Text style={styles.officeSecondaryBtnText}>RETAKE</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.officeSecondaryBtn, { borderColor: "#c0392b" }]}
                        onPress={() => { setCameraVisible(false); setPhoto(null); }}
                      >
                        <Text style={[styles.officeSecondaryBtnText, { color: "#c0392b" }]}>CANCEL</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );

  // -----------------------------
  // RENDER
  // -----------------------------
  return (
    <View style={styles.container}>
      {renderCameraModal()}

<Modal
  visible={isOvertimeModalVisible}
  animationType="fade" // Fade para mas smooth tignan
  transparent={true}
  onRequestClose={() => {
         setOvertimeModalVisible(false)
          openCamera("OUT") 
  }}
>
  {/* Ito ang magpapadilim sa background */}
  <View style={styles.modalOverlay}> 
    
    {/* Ito ang puting card */}
    <View style={styles.modalCardContainer}>
      <FileOvertime 
        data={JSON.parse(overtime_data)}
        onCancel={() => {
          setOvertimeModalVisible(false)
          openCamera("OUT") 
        }} 
        onSave={async (data) => { 
           add_overtime(data)
        }} 
      />
    </View>

  </View>
</Modal>

<Modal
  visible={isStockModalVisible}
  animationType="fade" // Fade para mas smooth tignan
  transparent={true}
  onRequestClose={() => setStockModalVisible(false)}
>
  {/* Ito ang magpapadilim sa background */}
  <View style={styles.modalOverlay}> 
    
    {/* Ito ang puting card */}
    <View style={styles.modalCardContainer}>
      <AddStock 
        onCancel={() => setStockModalVisible(false)} 
        onSave={async (data) => { 
          add_stock(data) 
        }} 
      />
    </View>

  </View>
</Modal>

       {/* Merchandiser Core Transaction Section */}
          {/* module: Merchandiser Check-In/Out
            desc: Main operational module for merchandisers to manage itineraries, log check-ins/outs, and access stock/overtime modules
            date created: 2025-03-06
            created by: Carlo Parungao
          */} 
      <MerchandiserCheckInOut 
        itinerary_data={JSON.parse(set_merchandiser_itineraty_data)}
        lock_data={JSON.parse(lock_data)}
        log_data={JSON.parse(log_data)}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        onItineraryChange={(data) => {
          if (isOnline) {
            if (data) {
              AsyncStorage.setItem('bplus_schedule_id', JSON.stringify(data.id)).then(() => {
                get_log_data();

                const currentItinerary = JSON.parse(set_merchandiser_itineraty_data || "[]");
                const selectedItem = currentItinerary.find((item: any) => String(item.id) === String(data.id));

                if (selectedItem) {
                  const status = {
                    check_in: selectedItem.check_in || false,
                    check_out: selectedItem.check_out || false
                  };

                  setLockdata(JSON.stringify(status)); 
                  

                } else {
                  // Default kung wala pang record
                  setLockdata(JSON.stringify({ check_in: false, check_out: false }));
                }


              });
            }
          } else {
            // --- OFFLINE MAPPING LOGIC ---
            if (data) {
              AsyncStorage.setItem('bplus_schedule_id', JSON.stringify(data.id)).then(() => {
                const currentItinerary = JSON.parse(set_merchandiser_itineraty_data || "[]");
                const selectedItem = currentItinerary.find((item: any) => String(item.id) === String(data.id));

                if (selectedItem) {
                  const status = {
                    check_in: selectedItem.check_in || false,
                    check_out: selectedItem.check_out || false
                  };

                  setLockdata(JSON.stringify(status)); 
                  

                } else {
                  // Default kung wala pang record
                  setLockdata(JSON.stringify({ check_in: false, check_out: false }));
                }
              });
            }
          }

        }}
        onBack={()=>{
          setLockdata("{}")  
        }}
        onMode={(data)=>{
          setMode(data)
          get_merchandiser_itinerary(data)
        }} 
        onPressAddStock={()=>{
          setStockModalVisible(true)
        }}  
        onPressFileOvertime={()=>{
          setOvertimeModalVisible(true)
        }}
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
  captureCircleBtn: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 4,
    borderColor: "#1a3a5f",
    justifyContent: "center",
    alignItems: "center",
  },
  captureInnerCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#1a3a5f",
  },
  textCloseBtn: {
    marginTop: 20,
  },
  textCloseBtnText: {
    color: "#7f8c8d",
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 1,
  },

  // CONFIRMATION SECTION
  confirmationWrapper: {
    width: "100%",
    alignItems: "center",
    marginTop: 15,
  },
  confirmInstruction: {
    fontSize: 14,
    color: "#34495e",
    textAlign: "center",
    marginBottom: 20,
    fontWeight: "500",
  },
  officeActionRow: {
    width: "100%",
    gap: 12,
  },
  officeMainBtn: {
    width: "100%",
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: "center",
    elevation: 2,
  },
  officeMainBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
    letterSpacing: 1,
  },
  secondaryActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5,
  },
  officeSecondaryBtn: {
    flex: 0.48,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#bdc3c7",
    alignItems: "center",
  },
  officeSecondaryBtnText: {
    color: "#7f8c8d",
    fontWeight: "bold",
    fontSize: 12,
  },
  uploadingStatus: {
    alignItems: "center",
    padding: 20,
  },
  uploadingText: {
    marginTop: 10,
    fontSize: 11,
    color: "#28a745",
    fontWeight: "bold",
    letterSpacing: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2c3e50', // Dark slate gray para professional pa rin tingnan
    padding: 20,
  },
  errorText: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
    opacity: 0.8,
  },
  controlsWrapper: {
    width: '100%',
    paddingTop: 10,
    alignItems: 'center',
    justifyContent: 'center', 
  },
});

 
export default MerchandiserScreen;