import React, { useState, useEffect, useRef } from 'react';
import { CheckServer } from '../security/CheckServer';
import { Version } from '../version/Version';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
  StatusBar,
  Dimensions,
  Platform,
  Modal,
  TouchableWithoutFeedback,
  Animated,
  Easing,
  Alert
} from 'react-native';
import RNFS from 'react-native-fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native'; 
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import useLocationTracking from '../hooks/useLocationTracking'; 
import MerchandiserScreen from '../screens/MerchandiserScreen'; 
import EntriesHistoryScreen from '../screens/EntriesHistoryScreen';
import SearchBplusStore from '../utils/SearchBplusStore'
import NotificationHistory from './NotificationHistory'
import QRCode from 'react-native-qrcode-svg';
import { HEI_URLSAFE, DLI_URLSAFE, HEI } from '../security/Encryption';
import { useNotifications } from '../hooks/useNotification';
import NetInfo from "@react-native-community/netinfo";
import {  
  PROTOCOL,
  HOST,
  NEXT_PUBLIC_GET_META,
  NEXT_PUBLIC_GET_USER_PROFILE,
  NEXT_PUBLIC_GET_CTGI_LOGO,
  NEXT_PUBLIC_POST_ADD_NEW_SCHEDULE,
  NEXT_PUBLIC_POST_GET_ALL_BPLUS_STORE_V3,
  NEXT_PUBLIC_GET_ANDROID_VERSION,
  NEXT_PUBLIC_POST_MY_BROADCAST_COUNT
} from '@env';

type MainScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'MainScreen'>;
const { width } = Dimensions.get('window'); 

export default function MainScreen() {
  useLocationTracking();
  const navigation = useNavigation<MainScreenNavigationProp>();
  
  const [isOnline, setIsOnline] = useState<boolean | null>(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [set_notification_count, setNotificationcount] = useState(0);  
  const [set_version_data, setVersiondata] = useState("{}");  
  const [activeTab, setActiveTab] = useState('HOME');
  const [set_bplus_store_data, setBplusstoredata] = useState("[]");
  const [isStoreModalVisible, setStoreModalVisible] = useState(false);
  const [isQRVisible, setQRVisible] = useState(false);
  const [my_logo, setLogo] = useState('');
  const [myUserProfile, setUserProfile] = useState<any>({});
  const [isMenuVisible, setMenuVisible] = useState(false);
  
  
  // ANIMATION REFS
  const slideAnim = useRef(new Animated.Value(width)).current; 
  const fadeAnim = useRef(new Animated.Value(0)).current; 

  const [lastSynced, setLastSynced] = useState('Never');

// Tawagin ito sa useEffect o tuwing bubuksan ang menu
const loadLastSynced = async () => {
  const val = await AsyncStorage.getItem('last_synced');
  if (val) setLastSynced(val);
};

// I-update ang openMenu function para mag-load ng sync time

  const openMenu = () => {
      loadLastSynced();
    setMenuVisible(true);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start();
  };

  
  const closeMenu = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: width,
        duration: 250,
        easing: Easing.in(Easing.poly(4)),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      })
    ]).start(() => {
      setMenuVisible(false);
    });
  };

  const handleLogout = async () => {
  Alert.alert(
    "Confirm Logout",
    "Are you sure you want to logout?",
    [
      {
        text: "Cancel",
        style: "cancel"
      },
      {
        text: "Yes",
        style: "destructive",
        onPress: async () => {
          try {
            await AsyncStorage.removeItem('token');
            await AsyncStorage.removeItem('global_platform');
            navigation.reset({
              index: 0,
              routes: [{ name: 'LoginScreen' as any }],
            });
          } catch (error) {
            console.error("Logout failed", error);
          }
        }
      }
    ],
    { cancelable: true }
  );
  };

  const [statusCode, setStatusCode] = useState<number | null>(null);
 
  const get_verson = async () => {    
  
    try { 
      const response = await fetch(    
        `${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_ANDROID_VERSION}`,
        { method: 'GET' }  
      );  
      const json = await response.json();  
      if (response.status === 200) {
        setVersiondata(JSON.stringify(json))
      }
    } catch (error) {  

    }
  };
 



const get_meta = async () => {
  setStatusCode(null); 

  try {
    const response = await fetch( 
      `${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_META}`, 
      { method: 'GET' }
    );
    const json = await response.json(); 

    if (response.status === 200) {
      // --- BANNER SYNC LOGIC ---
      const remoteBannerUrl = json.banner; 
      const localPath = `${RNFS.DocumentDirectoryPath}/app_banner.png`;

      try {
        const lastBannerUrl = await AsyncStorage.getItem('last_banner_url');
        const fileExists = await RNFS.exists(localPath);

        // Kung nagbago ang URL sa server o wala pang file, download uli
        if (!fileExists || lastBannerUrl !== remoteBannerUrl) {
          const download = RNFS.downloadFile({
            fromUrl: remoteBannerUrl,
            toFile: localPath,
          });

          await download.promise;
          await AsyncStorage.setItem('last_banner_url', remoteBannerUrl);
          
          // Force refresh gamit ang timestamp para makita agad ang update
          setLogo(`file://${localPath}?t=${new Date().getTime()}`);
        } else {
          // Kung walang bago, load agad mula local para mabilis
          setLogo(`file://${localPath}`);
        }
      } catch (err) {
        // Fallback sa direct URL kung may error sa storage
        setLogo(remoteBannerUrl);
      }
      // -------------------------

      setStatusCode(response.status);
      get_verson();
    }
  } catch (error) {
    setStatusCode(0);

    // OFFLINE FALLBACK: Ipakita ang huling banner na na-save kahit walang internet
    const localPath = `${RNFS.DocumentDirectoryPath}/app_banner.png`;
    const exists = await RNFS.exists(localPath);
    if (exists) {
      setLogo(`file://${localPath}`);
    }
  } finally {  
  } 
};

  const get_notification_count = async () => {

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;
      
      const response = await fetch(
        `${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_MY_BROADCAST_COUNT}`, 
        { 
        method: 'POST', 
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,  
        }}
        
      ); 

      const json = await response.json();  
      if (response.status === 200) {
       setNotificationcount(json['count'])
      }
    } catch (error) {
    } 

  };
 
 
useEffect(() => {
  get_meta();
}, []); 

 
useEffect(() => {
  get_notification_count()
}, [refreshTrigger]); 

// REFRESH TRIGGER

  // ROTATION ANIMATION
  const syncRotate = useRef(new Animated.Value(0)).current;

const handleSyncPress = async () => {
    // 1. Simulan ang ikot
    syncRotate.setValue(0);
    Animated.timing(syncRotate, {
      toValue: 1,
      duration: 1000, // Gawin nating 1 second para damang-dama
      easing: Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: true,
    }).start(async () => {
      // 2. Pagkatapos ng ikot, kunin ang Current Date/Time
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = { 
        month: 'short', day: 'numeric', year: 'numeric',  
        hour: '2-digit', minute: '2-digit', hour12: true 
      };
      const formattedDate = now.toLocaleString('en-US', options);
      
      try {
        // 3. I-save sa AsyncStorage
        await AsyncStorage.setItem('last_synced', formattedDate);
        
        // 4. I-trigger ang refresh sa data 
        setRefreshTrigger(prev => prev + 1);

        // 5. Magpakita ng Alert/Message
      Alert.alert(
          "Sync Status", 
          `Sync Completed\n\nTime: ${formattedDate}\nStatus: All logs are up to date.`
        );
      } catch (e) {
        console.error("Failed to save sync time", e);
      }
    });
  };
  const spin = syncRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        await Promise.all([getMeta(), getUserProfile()]);
      } catch (error) {
        console.error("Fetch Error:", error);
      }
    };
    fetchInitialData();
  }, []);

  const getUserProfile = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;
      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_USER_PROFILE}`, {
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      });
      const json = await response.json(); 
      if (response.status === 200) {
        const redirectURL = `${PROTOCOL}${HOST}/EmployeeInfo.html?id=${HEI_URLSAFE(JSON.stringify(json['id']))}`;  
        setUserProfile(json); 
        setUserProfile({ 
        ...json,
        redirectURL: redirectURL
      });
    
      }    
    } catch (error) {} 
  };

const add_new_schedule = async (data: any) => {


    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_ADD_NEW_SCHEDULE}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bplus_store_id: data.store.id,
          schedule_date: data.date,
          start_day: data.start,
          end_day: data.end
        }),
      });

      const json = await response.json();

      if (response.status === 200) {
        // Lalabas ang Alert gamit ang message galing sa JSON
        Alert.alert(
          "Success",
          json['Message'], // Eto yung "Schedule added successfully."
          [
            {
              text: "OK",
              onPress: () => { 
                setStoreModalVisible(false);
                handleSyncPress()
              }
            }
          ]
        );
      } else {
        // Alert para sa error message kung hindi 200 ang status
        Alert.alert("Error", json['Message'] || "Failed to add schedule.");
      }

    } catch (error) {
      console.log(error); 
      Alert.alert("Error", "An unexpected error occurred.");
    }
  };

   const search_bplus_store = async (search:any) => {

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return; 

      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_GET_ALL_BPLUS_STORE_V3}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
              search:search
        }),   
      }); 
 
      const json = await response.json();
      if (response.status === 200){
       setBplusstoredata(JSON.stringify(json))
      }
       
    } catch (error) {
      console.log(error);
    }
  }; 


  const getMeta = async () => {
    
    try {
      const response = await fetch(`${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_META}`);
      if (response.status === 200) {
        setLogo(`${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_CTGI_LOGO}`);
      }
    } catch (error) {}
  };
 

  useEffect(() => {
    // Pakikinggan ng listener na ito kung mag-on o off ang internet
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected);
      
      // OPTIONAL: Pag bumalik ang internet, auto-retry ang server check
      if (state.isConnected) {
        get_meta();
      }
    });

    return () => unsubscribe(); // Clean up pag-alis sa screen
  }, []);
  
useEffect(() => {
  const timer = setTimeout(() => { 
    // Ipasa ang get_notification_count bilang callback
    useNotifications(() => {
      get_notification_count();
    });
  }, 3000);

  return () => clearTimeout(timer);
}, []);

// Updated type definition to include 'inventory' and 'history'
const renderMenuItem = (
  type: 'add' | 'logout' | 'inventory' | 'history', 
  label: string, 
  onPress: () => void
) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.flatIconBox}>
      {/* ADD ICON */}
      {type === 'add' && (
        <View style={styles.cssPlusContainer}>
          <View style={[styles.cssPlusVertical, { backgroundColor: '#fff' }]} />
          <View style={[styles.cssPlusHorizontal, { backgroundColor: '#fff' }]} />
        </View>
      )}

      {/* LOGOUT ICON */}
      {type === 'logout' && (
        <View style={styles.cssLogoutContainer}>
          <View style={[styles.cssLogoutArrowBar, { backgroundColor: '#fff' }]} />
          <View style={[styles.cssLogoutArrowHead, { borderLeftColor: '#fff' }]} />
        </View>
      )}
    </View>
    <Text style={styles.flatMenuLabel}>{label}</Text>
  </TouchableOpacity>
);

  return (
    <View style={{ flex: 1 }}> 
      {/* {statusCode !== 200 && (
     <CheckServer   
       status_code={statusCode} 
       onRetry={get_meta}     
     />
      )} */}
            <Version
              data={JSON.parse(set_version_data)} 
            />
    
    <View style={styles.container}>
      <StatusBar backgroundColor="#E31E24" barStyle="light-content" />

{/* QR CODE VIEWER MODAL */}
<Modal
  visible={isQRVisible}
  transparent={true}
  animationType="fade"
  onRequestClose={() => setQRVisible(false)}
>
  <TouchableOpacity 
    style={styles.qrModalOverlay} 
    activeOpacity={1} 
    onPress={() => setQRVisible(false)}
  >
    {/* Pag-click sa loob ng card, hindi ito magsasara */}
    <TouchableWithoutFeedback>
      <View style={styles.qrMainContainer}>
        
        {/* RED HEADER (Upper Part) */}
        <View style={styles.qrRedHeader}>
        <View style={styles.qrAvatarCircle}>
  {myUserProfile.picture ? ( 
    <Image 
      source={{ uri: myUserProfile.picture }} 
      style={{ width: '100%', height: '100%', borderRadius: 50 }} // Siguraduhing bilog din ang Image
      resizeMode="cover"
    />
  ) : (
    /* Fallback kung loading o walang picture */
    <Text style={{ fontSize: 45 }}>👤</Text>
  )}
</View>
          <View style={{alignItems: 'flex-end', flex: 1}}>
            <Text style={styles.qrNameText}>
              {myUserProfile?.last_name || 'User'}, {myUserProfile?.first_name || ''}
            </Text>
            <Text style={styles.qrIdText}>ID: {myUserProfile?.employee_id || '-----'}</Text>
          </View>
        </View>

        {/* WHITE BODY (QR Part) */}
        <View style={styles.qrWhiteBody}>
          <View style={styles.qrWrapper}>
            {/* ACTUAL QR CODE - Value is from myUserProfile.id */}
            {myUserProfile?.redirectURL ? (
              <QRCode
                value={myUserProfile.redirectURL.toString()}
                size={190}
                color="black"
                backgroundColor="white"
                quietZone={10}
              />
            ) : (
              <Text>No ID Found</Text>
            )}
          </View>
        </View>

        {/* CLOSE BUTTON (Optional but good for UX) */}
        <TouchableOpacity 
          style={styles.qrCloseBtn}
          onPress={() => setQRVisible(false)}
        >
          <Text style={styles.qrCloseBtnText}>CLOSE</Text>
        </TouchableOpacity>
      </View>
    </TouchableWithoutFeedback>
  </TouchableOpacity>
</Modal>

{/* SIMPLE STORE MODAL */}
<Modal
  visible={isStoreModalVisible}
  animationType="slide"
  transparent={true}
  onRequestClose={() => setStoreModalVisible(false)}
>
  <View style={styles.modalOverlayFull}>
    <View style={styles.storeModalContent}>
      
      {/* HEADER */}
      <View style={styles.storeModalHeader}>
        <Text style={styles.storeModalTitle}>ADD NEW SCHEDULE</Text>
        <TouchableOpacity onPress={() => setStoreModalVisible(false)}>
          <Text style={styles.closeModalX}>✕</Text>
        </TouchableOpacity>
      </View>

      {/* CONTENT AREA (Empty muna) */}
      <View style={styles.emptyContent}>
      {/* Store Search and Scheduling Section */}
      {/* module: BPlus Store Manager
            desc: Provides interface for searching stores and creating new schedules for BPlus
            date created: 2025-03-06
            created by: Carlo Parungao
          */} 
       <SearchBplusStore
        data={JSON.parse(set_bplus_store_data)}
        onSearchTrigger={(data)=>{
          search_bplus_store(data) 
        }} 
        onCreateConfirm={(data)=>{ 
          add_new_schedule(data)
        }}
       />
      </View>
    </View>
  </View>
</Modal>

      {/* DRAWER MODAL */}
      <Modal
        transparent={true}
        visible={isMenuVisible}
        onRequestClose={closeMenu}
        animationType="none" 
      >
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={closeMenu}>
            <Animated.View 
              style={[
                StyleSheet.absoluteFill, 
                { backgroundColor: 'rgba(0,0,0,0.5)', opacity: fadeAnim }
              ]} 
            />
          </TouchableWithoutFeedback>

          <TouchableWithoutFeedback onPress={closeMenu}>
            <View style={styles.modalCloseArea} />
          </TouchableWithoutFeedback>

          <Animated.View 
            renderToHardwareTextureAndroid={true} // For Smooth Animation
            style={[
              styles.drawerContainer, 
              { transform: [{ translateX: slideAnim }] }
            ]}
          >
          <View style={styles.drawerHeader}>
  {/* Profile Picture Placeholder */}
<View style={styles.profilePicPlaceholder}>
    {myUserProfile?.picture ? (
      <Image 
        source={{ uri: myUserProfile.picture }} 
        // Siguraduhin na ang size ay sakto sa profilePicPlaceholder (60x60)
        style={{ width: 60, height: 60, borderRadius: 30 }} 
        resizeMode="cover"
      />
    ) : (
      /* Fallback emoji habang naglo-load o kung walang picture */
      <Text style={{ fontSize: 40 }}>👤</Text>
    )}
  </View>

  {/* User Info Section */}
  <View style={{ flex: 1 }}>
    <Text style={styles.profileName}>
      {myUserProfile?.first_name} {myUserProfile?.last_name || 'User'}
    </Text>
    <Text style={styles.profileId}>
      ID: {myUserProfile?.employee_id || '-----'} 
    </Text>
  </View>

  {/* QR BUTTON (Yung puting box sa screenshot) */}
  <TouchableOpacity 
    onPress={() => setQRVisible(true)} 
    style={styles.qrButtonSmall}
    activeOpacity={0.7}
  >
    {/* Preview ng QR Code gamit ang myUserProfile?.id */}
    {myUserProfile?.redirectURL ? (
      <QRCode
        value={myUserProfile.redirectURL.toString()}
        size={25}
        color="#333"
        backgroundColor="white"
      />
    ) : (
      <View style={styles.qrPlaceholderBox} />
    )}
  </TouchableOpacity>
</View>

        <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 15 }}>
  
  {/* GROUP 1: OPERATIONS / FILING */}
  <Text style={styles.groupLabel}>OPERATIONS</Text>
  
  {renderMenuItem('add', 'ADD NEW SCHEDULE', () => {
    closeMenu();
    setStoreModalVisible(true);
  })}

  <View style={styles.drawerDivider} />

  {/* GROUP 2: ACCOUNT & SYSTEM */}
  <Text style={styles.groupLabel}>SYSTEM</Text>

  {renderMenuItem('logout', 'LOGOUT', handleLogout)}

  <View style={styles.drawerDivider} />
  
  <Text style={styles.lastSyncedText}>
    LAST SYNCED: {lastSynced}
  </Text>
</ScrollView> 
          </Animated.View>
        </View>
      </Modal>

      {/* HEADER */}
<View style={styles.topHeader}>
        <View style={styles.logoWrapper}>
          {my_logo ? (
            <Image source={{ uri: my_logo }} style={styles.logo} resizeMode="contain" />
          ) : (
            <Text style={styles.logoTextFallback}>CHOOKS TO GO</Text>
          )}
        </View>
 
<View style={styles.headerIcons}>
  {/* NOTIFICATION BELL */}
  <TouchableOpacity 
    onPress={() => setActiveTab('NOTIFICATION')}
    style={styles.headerSyncBtn} // Gamitin ang parehong style para pantay
    activeOpacity={0.7}
  >
<View style={styles.bellContainer}>
  {/* Bell Visuals */}
  <View style={styles.bellTop} /> 
  <View style={styles.bellBody} />
  <View style={styles.bellClapper} />

  {/* NOTIFICATION BADGE */}
  {set_notification_count > 0 && (
    <View style={styles.notificationBadge}>
      <Text style={styles.badgeText}>
        {set_notification_count > 9 ? '9+' : set_notification_count}
      </Text>
    </View>
  )}
</View>
  </TouchableOpacity>

  {/* EXISTING SYNC BUTTON */}
  <TouchableOpacity 
    onPress={handleSyncPress}  
    style={styles.headerSyncBtn}
    activeOpacity={0.7}
  >
    {/* ... (Yung dating Animated.View ng Sync) ... */}
    <Animated.View style={[styles.customIconContainer, { transform: [{ rotate: spin }] }]}>
       <View style={styles.arrowCircle}>
          <View style={[styles.arrowHead, styles.arrowHeadTop]} />
       </View>
       <View style={[styles.arrowCircle, { transform: [{ rotate: '180deg' }] }]}>
          <View style={[styles.arrowHead, styles.arrowHeadTop]} />
       </View>
    </Animated.View>
    <Text style={styles.syncTextStyle}>SYNC</Text>
  </TouchableOpacity>

  <TouchableOpacity onPress={openMenu} style={styles.menuIconButton}>
    <Text style={styles.iconStyle}>☰</Text>
  </TouchableOpacity>
</View>


      </View> 
<View style={[
      styles.connBar, 
      { backgroundColor: isOnline ? '#2ecc71' : '#e74c3c' } // Green if online, Red if offline
    ]}>
      <View style={styles.connRow}>
        <View style={[styles.connDot, { backgroundColor: isOnline ? '#fff' : '#ffeb3b' }]} />
        <Text style={styles.connText}>
          {isOnline ? 'SYSTEM ONLINE' : 'OFFLINE MODE - CHECK CONNECTION'}
        </Text>
      </View>
      {!isOnline && (
        <Text style={styles.connSubText}>Local Storage Active</Text>
      )}
    </View>
<View style={{ flex: 1, marginBottom: Platform.OS === 'ios' ? 115 : 110 }}>
    {/* Screen Navigation Handler */}
    {/* module: Merchandiser Navigation
      desc: Switches between the main Merchandiser Screen and the Entries History view based on the active tab
      date created: 2025-03-06
      created by: Carlo Parungao
    */}
  {activeTab === 'HOME' ? (
    <MerchandiserScreen 
    refreshTrigger={refreshTrigger} 
    isOnline={isOnline ?? false}
    />
  ): activeTab === 'NOTIFICATION' ? (
    <NotificationHistory 
    refreshTrigger={refreshTrigger}
    refreshParent={()=>{
      get_notification_count()
    }}
    />
  ) : (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
   {/* Activity Logs Section */}
          {/* module: Entries History
            desc: Displays the historical list of user entries and transaction records
            date created: 2025-03-06
            created by: Carlo Parungao
          */}
    <EntriesHistoryScreen refreshTrigger={refreshTrigger} />
    </View>
  )}
</View>

      {/* MODERN BOTTOM NAV (FIXED ANIMATION LAG) */}
    <View 
  style={[ 
    styles.bottomNav, 
    { opacity: isMenuVisible ? 0 : 1 } 
  ]}
  pointerEvents={isMenuVisible ? 'none' : 'auto'}
>
  {/* --- HOME BUTTON --- */}
  <TouchableOpacity 
    style={styles.navBtn} 
    onPress={() => setActiveTab('HOME')}
    activeOpacity={1}
  > 


    <View style={[
      styles.floatingActiveCircle, 
      activeTab === 'HOME' ? styles.activeGlow : styles.inactiveState
    ]}>
      <Text style={{ fontSize: 24, color: '#FFFFFF', fontWeight: 'bold' }}>⊞</Text> 
    </View>
    <Text style={[
      styles.activeNavLabel, 
      activeTab === 'HOME' ? styles.activeTextBold : styles.inactiveText
    ]}>HOME</Text>
  </TouchableOpacity>

  {/* --- ENTRIES BUTTON --- */}
  <TouchableOpacity 
    style={styles.navBtn} 
    onPress={() => setActiveTab('ENTRIES')}
    activeOpacity={1}
  >


    <View style={[
      styles.floatingActiveCircle, 
      activeTab === 'ENTRIES' ? styles.activeGlow : styles.inactiveState
    ]}>
      <Text style={{ fontSize: 24, color: '#FFFFFF', fontWeight: 'bold' }}>☷</Text> 
    </View>
    <Text style={[
      styles.activeNavLabel, 
      activeTab === 'ENTRIES' ? styles.activeTextBold : styles.inactiveText
    ]}>ENTRIES</Text>
  </TouchableOpacity>
</View>
    </View>
  
      </View>
  );
}

const styles = StyleSheet.create({
  connBar: {
    width: '100%',
    paddingVertical: 3,
    paddingHorizontal: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // Shadow effect para magmukhang hiwalay sa content
    zIndex: 10,
    elevation: 2,
  },
  connRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  connText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  connSubText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 8,
    fontWeight: 'bold',
    fontStyle: 'italic',
  },
  bellContainer: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellBody: {
    width: 17,
    height: 13,
    backgroundColor: 'white',
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
  },
  bellTop: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'white',
    marginBottom: -1,
  },
  bellClapper: {
    width: 7,
    height: 3,
    backgroundColor: 'white',
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },

  // --- ORANGE BADGE STYLE ---
  notificationBadge: {
    position: 'absolute',
    top: -1,          // Medyo itinaas natin
    right: -3,         // Medyo inilabas sa bell para 'di matabunan
    backgroundColor: '#FF9800', // Orange (Pwede mong palitan ng #FFEB3B kung gusto mo ng Yellow)
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E31E24', // Red border para humiwalay sa header
    elevation: 4,
    zIndex: 10,
  },
  badgeText: {
    color: '#FFFFFF', // White text para sa Orange background
    // Kung YELLOW ang pinili mo, gamitin mo: color: '#E31E24' (Red text)
    fontSize: 10,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 14, 
  },
qrModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)', // Dark background overlay
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrMainContainer: {
    width: width * 0.85,
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
  },
  qrRedHeader: {
    backgroundColor: '#E31E24',
    flexDirection: 'row',
    padding: 20,
    alignItems: 'center',
    height: 120,
  },
  qrAvatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4A90E2', // Blue avatar background color
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  qrNameText: { 
    color: 'white', 
    fontWeight: '900', 
    fontSize: 18, 
    textTransform: 'uppercase' 
  },
  qrIdText: { 
    color: 'white', 
    fontSize: 15, 
    fontWeight: '400',
    marginTop: 2
  },
  qrWhiteBody: {
    paddingVertical: 35,
    alignItems: 'center',
    backgroundColor: 'white',
  },
  qrWrapper: {
    padding: 10,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    marginBottom: 15,
  },
  qrFooterName: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#333' 
  },
  qrFooterId: { 
    fontSize: 15, 
    color: '#777',
    marginTop: 2 
  },
  qrCloseBtn: {
    backgroundColor: '#E31E24',
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: -10, // Adjust overlap
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  qrCloseBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 1,
  },
qrButtonSmall: {
    backgroundColor: '#FFFFFF', // Puting background box
    width: 45,
    height: 45,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    marginLeft: 10,
  },
  qrPlaceholderBox: {
    width: 25,
    height: 25,
    borderWidth: 1,
    borderColor: '#ccc',
    borderStyle: 'dashed',
  },
  drawerHeader: {
    backgroundColor: '#E31E24',
    paddingTop: Platform.OS === 'ios' ? 60 : 50,
    paddingBottom: 20,
    paddingHorizontal: 15,
    flexDirection: 'row', // Para magkakatabi sila (Avatar, Info, Button)
    alignItems: 'center',
  },
  activeGlow: {
    backgroundColor: '#FF0000', // Solid Red
    borderWidth: 3,
    borderColor: '#FFFFFF',    // White Border
    shadowColor: '#FF0000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.6,
    shadowRadius: 10, 
    elevation: 15,             // Ito yung "Glow"
    transform: [{ scale: 1.1 }], 
  },

  // --- INACTIVE STATE (SOLID RED - NO GLOW) ---
  inactiveState: {
    backgroundColor: '#FF0000', // Solid Red pa rin (Same as Active)
    borderWidth: 3,
    borderColor: '#FFFFFF',    // White Border pa rin (Same as Active)
    elevation: 4,              // Standard shadow lang, hindi glow
    transform: [{ scale: 0.95 }],
    opacity: 0.6,                // Sinigurado nating FULL OPACITY
  },

  // --- TEXT STYLES ---
  activeTextBold: {
    color: '#FF0000',
    fontSize: 13,
    fontWeight: '900',         // Super Bolder
    letterSpacing: 0.8,
  },
  inactiveText: {
    color: '#FF0000',
    fontSize: 11,
    fontWeight: '500',         // Manipis na text para sa inactive
    opacity: 0.7,
  },
  cssStockContainer: { width: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
  cssStockBox: { width: 16, height: 14, borderWidth: 2, borderColor: '#555', borderRadius: 2 },
  cssStockLine: { position: 'absolute', width: 10, height: 2, backgroundColor: '#555', top: 6 },

  // Clock Icon (OT)
  cssClockContainer: { width: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
  cssClockCircle: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#555' },
  cssClockHand: { position: 'absolute', width: 2, height: 6, backgroundColor: '#555', top: 5, left: 9 },

  // User Icon (Profile)
  cssUserContainer: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  cssUserHead: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#555' },
  cssUserBody: { width: 14, height: 6, backgroundColor: '#555', borderTopLeftRadius: 7, borderTopRightRadius: 7, marginTop: 2 },
  groupLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#999',
    marginLeft: 20,
    marginTop: 15,
    marginBottom: 5,
    letterSpacing: 1, // Makes it look like a standard mobile menu
  },
  drawerDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 10,
    marginHorizontal: 20,
  },
  lastSyncedText: {
    fontSize: 10,
    color: '#bbb',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  flatIconBox: {
    backgroundColor: '#E31E24',
    width: 36,
    height: 36,
    borderRadius: 6, // Sharp flat look
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  flatMenuLabel: {
    color: '#333',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  // --- CSS PLUS ICON ---
  cssPlusContainer: {
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cssPlusVertical: {
    position: 'absolute',
    width: 3,
    height: 16,
    backgroundColor: 'white',
    borderRadius: 2,
  },
  cssPlusHorizontal: {
    position: 'absolute',
    width: 16,
    height: 3,
    backgroundColor: 'white',
    borderRadius: 2,
  },

  // --- CSS LOGOUT ICON (Arrow Pointing Right) ---
  cssLogoutContainer: {
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  cssLogoutArrowBar: {
    width: 12,
    height: 3,
    backgroundColor: 'white',
    borderRadius: 2,
    marginLeft: -4,
  },
  cssLogoutArrowHead: {
    width: 8,
    height: 8,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: 'white',
    transform: [{ rotate: '45deg' }],
    marginLeft: -6,
  },

  headerIcons: { 
    flexDirection: 'row', 
    alignItems: 'center', // Ito ang pinaka-importante para pantay sila
    justifyContent: 'flex-end',
  },
  syncContainer: {
    backgroundColor: '#FFFFFF',
    width: 38, // Binawasan natin ng konti para hindi masyadong dambuhala sa header
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    elevation: 4, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  menuButtonContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 5,
  },
  iconStyle: { 
    color: 'white', 
    fontSize: 32, // Pinalaki ng konti para bumagay sa laki ng Sync circle
    lineHeight: 35, // Force center alignment
  },

  container: { flex: 1, backgroundColor: '#FFFFFF' },
  topHeader: {
    backgroundColor: '#E31E24',
    paddingTop: Platform.OS === 'ios' ? 60 : 50,
    paddingBottom: 10,
    paddingRight:15,
    paddingLeft:5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  logoWrapper: { flex: 1 },
  logo: { width: 70, height: 40 },
  logoTextFallback: { color: 'white', fontWeight: 'bold', fontSize: 16 },


  // DRAWER STYLES
  modalOverlay: { flex: 1, flexDirection: 'row' },
  modalCloseArea: { flex: 1 },
  drawerContainer: {
    width: width * 0.75,
    backgroundColor: 'white',
    height: '100%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: -5, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  profilePicPlaceholder: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: 'white', 
    justifyContent: 'center', alignItems: 'center', marginRight: 15,
  },
  profileName: { color: 'white', fontWeight: 'bold', fontSize: 18 },
  profileId: { color: 'white', fontSize: 14, opacity: 0.8 },

  menuIcon: { fontSize: 20, marginRight: 20 },
  menuLabel: { fontSize: 15, color: '#333' },

  // BOTTOM NAV STYLES
    navBtn: { alignItems: 'center', justifyContent: 'center', flex: 1 },
bottomNav: {
    position: 'absolute', 
    bottom: 0, 
    flexDirection: 'row', 
    backgroundColor: '#FFFFFF', 
    // Sagad na taas para sa Android clearance
    height: Platform.OS === 'ios' ? 115 : 110, 
    // Nilayo natin ang icons/text sa pinaka-bottom
    paddingBottom: Platform.OS === 'ios' ? 45 : 40, 
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    width: '100%', 
    alignItems: 'center', 
    justifyContent: 'space-around', 
    elevation: 25, 
    zIndex: 1000,
    // Rounded top corners para magmukhang modernong "dock"
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },
  floatingActiveCircle: {
    backgroundColor: '#E31E24', 
    width: 56, 
    height: 56, 
    borderRadius: 28, 
    justifyContent: 'center', 
    alignItems: 'center', 
    // Itinulak pa natin pataas yung bilog
    marginTop: -50, 
    elevation: 12,
    shadowColor: '#E31E24',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    borderWidth: 4,
    borderColor: '#FFFFFF', 
  },
  activeNavLabel: { 
    color: '#E31E24', 
    fontSize: 11, // Pinalaki ng konti para mas readable
    fontWeight: '900', 
    marginTop: 8, 
    letterSpacing: 1.5,
  },
headerSyncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  customIconContainer: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  arrowCircle: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: 'white',
    // Ginagawa nating "hati" yung bilog para magmukhang arrow path
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  },
  arrowHead: {
    position: 'absolute',
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'white', // Kulay ng dulo ng arrow
  },
  arrowHeadTop: {
    top: -2,
    right: -2,
    transform: [{ rotate: '45deg' }],
  },
  syncTextStyle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  menuIconButton: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalOverlayFull: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)', // Semi-transparent black background
    justifyContent: 'flex-end',
  },
  storeModalContent: {
    backgroundColor: 'white',
    height: '80%', // 80% ng screen height
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingTop: 20,
    elevation: 20,
  },
  storeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  storeModalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#E31E24',
  },
  closeModalX: {
    fontSize: 24,
    color: '#333',
    padding: 5,
  },
  emptyContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  
});