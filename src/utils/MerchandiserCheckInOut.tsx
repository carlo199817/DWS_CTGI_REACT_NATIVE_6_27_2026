import React, { useEffect, useState, useRef } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Linking, Alert, ActivityIndicator, Dimensions, Animated, Easing } from "react-native";

const { width } = Dimensions.get("window");

const CARD_WIDTH = width * 0.8; 
const CARD_MARGIN = 10;
const SNAP_INTERVAL = CARD_WIDTH + (CARD_MARGIN * 2);

// Imbes na SIDE_PADDING lang, gawin nating specific:
const LEFT_PADDING = 10; // Litan mo pa ito kung gusto mong mas dikit sa kaliwa
const RIGHT_PADDING = width - CARD_WIDTH - LEFT_PADDING;

interface LogItem {
  id: number;
  date_created: string;
  check_in: string | null;
  check_out: string | null;
}

interface LockData {
  check_in: boolean | null;
  check_out: boolean | null;
}

interface ItineraryItem {
  id: number;
  schedule_date: string;
  start_day: string;
  end_day: string;
  start_location: string;
  end_location: string;
  start_latitude?: number;
  start_longitude?: number;
  end_latitude?: number;
  end_longitude?: number;
  check_in?: boolean;
  check_out?: boolean;
  locked?: boolean;
}

interface Props {
  itinerary_data: ItineraryItem[];
  log_data: LogItem[];
  lock_data: LockData;
  onCheckIn: () => Promise<void>;
  onCheckOut: () => Promise<void>;
  onItineraryChange?: (itinerary: ItineraryItem | null) => void;
  onBack?: () => void;
  onMode?: (tab: string) => void;
  onPressAddStock?: () => void;
  onPressFileOvertime?: () => void;
}

const MerchandiserCheckInOut = ({
  itinerary_data,
  log_data,
  lock_data,
  onCheckIn,
  onCheckOut,
  onItineraryChange,
  onBack,
  onMode,
  onPressAddStock,
  onPressFileOvertime
  
}: Props) => {

  const [activeIndex, setActiveIndex] = useState(0);
  const [tabLoading, setTabLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const [now, setNow] = useState(new Date());
  const [selectedItinerary, setSelectedItinerary] = useState<ItineraryItem | null>(null);
  const [lock, setLock] = useState<LockData | {}>(lock_data);
  const [loadingItinerary, setLoadingItinerary] = useState(false);
  const [activeTab, setActiveTab] = useState('TODAY');

  // 1. Gawa ng reference para sa animation value
const pulseAnim = useRef(new Animated.Value(-150)).current;

// 2. useEffect para sa pag-trigger ng animation
useEffect(() => {
  if (tabLoading) {
    // I-reset muna sa simula (left side)
    pulseAnim.setValue(-150); 
 
    // Simulan ang Loop
    Animated.loop(
      Animated.timing(pulseAnim, {
        toValue: 250,           // Itatakbo hanggang sa kanang dulo
        duration: 1000,         // Bilis ng pagdaan (1 second)
        easing: Easing.linear,  // Linear para pantay ang bilis, walang hinto
        useNativeDriver: true,
      })
    ).start();
  } else {
    // Kapag tapos na ang loading, ihinto ang animation
    pulseAnim.stopAnimation();
  }
}, [tabLoading]);

  useEffect(() => {
    setLock(lock_data);
  }, [lock_data]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

useEffect(() => {
  if (scrollViewRef.current && itinerary_data.length > 0) {
    scrollViewRef.current.scrollTo({ x: 0, animated: true });
  }
}, [itinerary_data.length]); 

  const formatDate = (d: Date) => {
    const mm = (d.getMonth() + 1).toString().padStart(2, "0");
    const dd = d.getDate().toString().padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${mm}/${dd}/${yyyy}`; 
  };
 
  const weekday = now.toLocaleString("en-US", { weekday: "long" });
  const secondsDeg = now.getSeconds() * 6;
  const minutesDeg = now.getMinutes() * 6 + secondsDeg / 60;
  const hoursDeg = ((now.getHours() % 12) / 12) * 360 + minutesDeg / 12;

  const checkInDisabled = (lock as LockData).check_in === true;
  const checkInColor = checkInDisabled ? "green" : "#999";
  const checkOutDisabled = (lock as LockData).check_out === true || (lock as LockData).check_in !== true;
  const checkOutColor = (lock as LockData).check_out === true ? "green" : "#999";

  const getStatus = (item: ItineraryItem) => {
    if (item.check_in && item.check_out) return { text: "Completed", color: "green" };
    if (item.check_in && !item.check_out) return { text: "Pending Out", color: "orange" };
    return { text: "No Activity", color: "gray" };
  };

  const onScrollEnd = (e: any) => {
   const contentOffset = e.nativeEvent.contentOffset.x;
   const index = Math.round(contentOffset / SNAP_INTERVAL);
   setActiveIndex(index); 
  };
 
  const handleSelectItinerary = (item: ItineraryItem) => {
    const status = getStatus(item);
    const hasIncompleteOther = itinerary_data.some(
      (i) => i.id !== item.id && i.check_in && !i.check_out
    );

    if (hasIncompleteOther && status.text !== "Completed") {
      Alert.alert("Incomplete Itinerary", "You cannot open a new itinerary until the previous one is fully checked out.");
      return;
    }

    setSelectedItinerary(item);
    setLock({});
    setLoadingItinerary(true);

    setTimeout(() => {
      setLock(lock_data); 
      setLoadingItinerary(false);
      if (onItineraryChange) onItineraryChange(item);
    }, 1000); 
  };

  
const handleBack = () => {
    setSelectedItinerary(null);
    setLock(lock_data);
    setLoadingItinerary(false);
    if (onItineraryChange) onItineraryChange(null);
    
    // Heto yung gusto mong mangyari:
    // Kung anong tab ang huling pinili (activeTab), iyon ang i-trigger sa onMode
    if (onMode) onMode(activeTab); 
    
    // Optional: kung may extra logic pa sa onBack prop
    if (onBack) onBack();
  };



  const openMapApp = (lat?: number, lng?: number) => {
    if (!lat || !lng) {
      Alert.alert("Coordinates not available");
      return;
    }
    Alert.alert("Open Map", "Choose app to open:", [
      { text: "Google Maps", onPress: () => Linking.openURL(`http://maps.google.com/maps?q=${lat},${lng}`) },
      { text: "Waze", onPress: () => Linking.openURL(`waze://?ll=${lat},${lng}&navigate=yes`).catch(() => Alert.alert("Waze not installed")) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleCheckIn = async () => {
    await onCheckIn();
  };

const handleCheckOut = async () => {
  const latestLog = log_data[0];
  
  // 1. Kunin ang check-in record
  if (!latestLog?.check_in || !latestLog?.date_created) {
    await onCheckOut();
    return;
  }

  // 2. I-format ang Check-In String para mabasa ng JS (YYYY-MM-DD HH:mm:ss)
  // Ina-assume natin na ang format mo ay "MM/DD/YYYY" at "HH:mm AM/PM"
  const dateParts = latestLog.date_created.split('/'); // [MM, DD, YYYY]
  const formattedDate = `${dateParts[2]}-${dateParts[0]}-${dateParts[1]}`; // YYYY-MM-DD
  
  // Gawa ng saktong Check-in Date Object
  const checkInDateTime = new Date(`${formattedDate} ${latestLog.check_in}`);
  const now = new Date();

  // 3. Kalkulahin ang Time Difference
  const diffInMs = now.getTime() - checkInDateTime.getTime();
  const totalHoursRendered = diffInMs / (1000 * 60 * 60);

  // --- PREVENTION LOGIC ---
  
  // A. Iwas sa "Future" Check-in (Kung binago ng user ang clock ng phone pabalik)
  if (diffInMs < 0) {
    Alert.alert("Time Error", "Mukhang hindi tugma ang oras ng iyong phone sa aming records. Pakiset ang Time sa 'Automatic'.");
    return;
  }

  // B. Threshold Validation (10 Hours)
  if (totalHoursRendered >= 10) {
    Alert.alert(
      "Overtime Filing ⏰",
      `Naka-${totalHoursRendered.toFixed(1)} hours ka na. Gusto mo bang mag-file ng Overtime?`,
      [
        { text: "FILE OT", onPress: () => onPressFileOvertime && onPressFileOvertime() },
        { text: "CHECK OUT ONLY", onPress: async () => await onCheckOut(), style: "destructive" },
        { text: "CANCEL", style: "cancel" }
      ]
    );
  } else {
    // Kung 1 second hanggang 9.9 hours lang ang pagitan, diretso check out
    await onCheckOut();
  }
};

  
const handleTabPress = async (tab: string) => {
  if (tab === activeTab) return; // Wag mag-load kung iyon pa rin ang tab

  setActiveTab(tab);
  setTabLoading(true); // Simulan ang loading

  try {
    if (onMode) {
      await onMode(tab); // Siguraduhin na ang onMode sa parent ay nag-reresolve ng Promise
    }
  } catch (error) {
    console.error("Error loading tab:", error);
  } finally {  
    // Mag-delay ng konti para hindi "flicker" tignan kung sobrang bilis ng net
    setTimeout(() => {
      setTabLoading(false); // Tapos na ang loading
    }, 500);
  }
};
  return (
    <ScrollView style={styles.container}>
      {!selectedItinerary && (
        <>
          <View style={styles.tabBar}>
            {['TODAY', 'THIS WEEK', 'THIS MONTH'].map((tab) => (  
              <TouchableOpacity 
                key={tab}  
                onPress={() => handleTabPress(tab)}
                style={[styles.tabItem, activeTab === tab && styles.activeTabItem]}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </View>


<View style={styles.sliderWrapper}>
  
  {/* LEFT ARROW: Lalabas lang kung HINDI ito ang unang card (index > 0) */}
  {activeIndex > 0 && (
    <TouchableOpacity 
      style={[styles.arrowBtn, { left: -5 }]} 
      onPress={() => scrollViewRef.current?.scrollTo({ x: (activeIndex - 1) * SNAP_INTERVAL, animated: true })}
    >
      <Text style={styles.arrowIcon}>❮</Text>
    </TouchableOpacity>
  )}
<ScrollView 
  ref={scrollViewRef}
  horizontal  
  showsHorizontalScrollIndicator={false} 
  snapToInterval={SNAP_INTERVAL} 
  snapToAlignment="start"
  decelerationRate="fast"
  onMomentumScrollEnd={onScrollEnd}
  disableIntervalMomentum={true}
  contentContainerStyle={{ 
    flexGrow: 1,  
    // Mapapansin mo dito, kung tabLoading, 'center' para nasa gitna ang loader
    justifyContent: (tabLoading || itinerary_data.length <= 1) ? 'center' : 'flex-start',
    paddingHorizontal: LEFT_PADDING, 
    paddingTop: 10, 
    paddingBottom: 20 
  }}
>
  {tabLoading ? (
    // 1. LOADING STATE: Ito lang ang lalabas habang naghihintay ng data
    <View style={{ 
      width: width - (LEFT_PADDING * 3), 
      height: 220, 
      justifyContent: 'center', 
      alignItems: 'center',
      marginLeft: -LEFT_PADDING 
    }}>
      <View style={styles.modernLoaderCard}>
        <View style={styles.loaderCircle}>
          <ActivityIndicator size="large" color="#007bff" />
        </View>
        <Text style={styles.loaderTextMain}>Updating Itinerary</Text>
        <Text style={styles.loaderTextSub}>Fetching {activeTab.toLowerCase()} records...</Text>
        
        <View style={styles.pulseLineContainer}>
          <Animated.View 
            style={[
              styles.pulseLine, 
              { 
                width: '40%', 
                transform: [{ translateX: pulseAnim }] 
              }
            ]} 
          />
        </View>
      </View>
    </View>
  ) : (
    // 2. DATA LOADED STATE: Dito lang lalabas ang listahan OR yung "No records found"
    <>
      {itinerary_data.length > 0 ? (
        itinerary_data.map((item) => {
          const status = getStatus(item);
          const isLocked = item.locked; 

          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => {
                if (!isLocked) {
                  handleSelectItinerary(item);
                } else {
                  Alert.alert("Locked", "This itinerary is not yet available for check-in.");
                }
              }}
              style={[
                styles.horizontalCard,
                isLocked && { opacity: 0.6, backgroundColor: '#f5f5f5' }
              ]}
              activeOpacity={isLocked ? 1 : 0.9}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.cardDate}>📅 {item.schedule_date}</Text>
                <View style={[styles.statusBadge, { backgroundColor: status.color + '15' }]}>
                  <Text style={{ fontSize: 10, fontWeight: "bold", color: status.color }}>
                    {status.text.toUpperCase()}
                  </Text>
                </View>
              </View>
              
              <View style={styles.cardInfoSection}>
                <Text style={styles.infoLabel}>TIME SCHEDULE</Text>
                <Text style={styles.infoValue}>🕒 {item.start_day} - {item.end_day}</Text>
                <View style={styles.divider} />
                <Text style={styles.infoLabel}>LOCATION DETAILS</Text>
                <Text style={styles.infoValue} numberOfLines={1}>📍 Start: {item.start_location}</Text>
                <Text style={styles.infoValue} numberOfLines={1}>🏁 End: {item.end_location}</Text>
              </View>

              <View style={styles.footerContainer}>
                <Text style={[styles.tapToOpen, isLocked && { color: "#999" }]}>
                  {isLocked ? "LOCKED 🔒" : "TAP TO VIEW DETAILS →"}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })
      ) : (
        // 3. EMPTY STATE: Lalabas lang kung tapos na ang loading at walang data
        <View style={{ 
            width: width - (LEFT_PADDING * 2), 
            justifyContent: 'center', 
            alignItems: 'center', 
            height: 220  
        }}>
          <Text style={{ color: '#999' }}>No itineraries found for {activeTab.toLowerCase()}.</Text>
        </View>
      )}
    </>
  )}
</ScrollView>
{/* RIGHT ARROW: Lalabas lang kung may kasunod pang card */}
  {activeIndex < itinerary_data.length - 1 && (
    <TouchableOpacity 
      style={[styles.arrowBtn, { right: -5 }]} 
      onPress={() => scrollViewRef.current?.scrollTo({ x: (activeIndex + 1) * SNAP_INTERVAL, animated: true })}
    >
      <Text style={styles.arrowIcon}>❯</Text>
    </TouchableOpacity>
  )}

</View>
        </>
      )}

{selectedItinerary && !loadingItinerary && (
  <>
    {/* 1. COMPACT HEADER SECTION */}
<View style={styles.detailsHeader}>
  <TouchableOpacity onPress={handleBack} style={styles.headerBackBtn}>
    <Text style={styles.headerBackIcon}>←</Text> 
    <Text style={styles.headerBackBtnText}>BACK</Text>
  </TouchableOpacity>
</View>
    {/* 2. ACTIVITY LOGS (TAAS pa rin) */}
    <View style={styles.logContainer}>
      <View style={styles.tableHeaderNew}>
        <Text style={styles.thNew}>Date</Text>
        <Text style={styles.thNew}>Time In</Text>
        <Text style={styles.thNew}>Time Out</Text>
      </View>
      {log_data.map((item, index) => (
        <View key={item.id} style={[styles.tableRowNew, index % 2 === 0 && { backgroundColor: '#f9f9f9' }]}>
          <Text style={styles.tdNew}>{item.date_created}</Text>
          <Text style={[styles.tdNew, { color: 'green', fontWeight: 'bold' }]}>{item.check_in || "--:--"}</Text>
          <Text style={[styles.tdNew, { color: 'red', fontWeight: 'bold' }]}>{item.check_out || "--:--"}</Text>
        </View>
      ))}
    </View> 

    <View style={styles.separatorNew} />

    {/* 3. TIME & CLOCK SECTION (Main Body) */}
    <View style={styles.clockSectionCard}>
      <Text style={styles.clockTitle}>DIGITAL CLOCK</Text>
      <Text style={styles.clockTimeText}>{now.toLocaleTimeString()}</Text>
      <Text style={styles.clockDateText}>{formatDate(now)} • {weekday}</Text>

      {/* ANALOG CLOCK */}
      <View style={styles.analogClockContainer}>
        <View style={styles.clockFace}>
          {Array.from({ length: 12 }).map((_, i) => (
            <Text key={i} style={[styles.clockNumber, { 
              left: 100 + 80 * Math.cos(((i + 1) * 30 - 90) * (Math.PI / 180)) - 8, 
              top: 100 + 80 * Math.sin(((i + 1) * 30 - 90) * (Math.PI / 180)) - 10 
            }]}>{i + 1}</Text>
          ))}
          <View style={[styles.hourHand, { transform: [{ rotate: `${hoursDeg}deg` }] }]} />
          <View style={[styles.minuteHand, { transform: [{ rotate: `${minutesDeg}deg` }] }]} />
          <View style={[styles.secondHand, { transform: [{ rotate: `${secondsDeg}deg` }] }]} />
          <View style={styles.centerDot} />
        </View>
      </View>

<View style={[styles.btnRowNew, { marginBottom: 10 }]}>
  {/* CHECK IN BUTTON - Nanatiling Green kung checked in na, Grayish kung hindi pa */}
  <TouchableOpacity 
    disabled={checkInDisabled} 
    style={[
      styles.officeBtn, 
      { backgroundColor: (lock as LockData)?.check_in ? '#28a745' : '#6c757d' } 
    ]} 
    onPress={handleCheckIn}
  >
    <Text style={styles.officeBtnText}>
      {(lock as LockData)?.check_in ? 'CHECKED IN' : 'CHECK IN'}
    </Text>
  </TouchableOpacity>
  
  {/* CHECK OUT BUTTON - Eto ang binago natin ang logic */}
  <TouchableOpacity 
    disabled={checkOutDisabled} 
    style={[
      styles.officeBtn, 
      {  
        backgroundColor: (lock as LockData)?.check_out 
          ? '#28a745' // 1. PAG MAY CHECK OUT NA: GREEN
          : (lock as LockData)?.check_in 
            ? '#6c757d' // 2. PAG MAY CHECK IN NA: DARK GRAY (Pwedeng pindutin)
            : '#a4a8ac' // 3. PAG NULL PA ANG CHECK IN: LIGHT GRAY (Mukhang disabled)
      }
    ]} 
    onPress={handleCheckOut}
  >
    <Text style={styles.officeBtnText}>
      {(lock as LockData)?.check_out ? 'CHECKED OUT' : 'CHECK OUT'}
    </Text>
  </TouchableOpacity>
</View>

{/* {lock && (lock as LockData).check_in && (
  <View style={styles.extraActionsContainer}>
    <Text style={styles.extraActionsTitle}>QUICK FILING</Text>
    <View style={styles.extraActionsRow}>
      <TouchableOpacity 
        style={[styles.extraActionBtn, { borderColor: '#f39c12' }]} 
        onPress={onPressAddStock}
      >
        <Text style={{fontSize: 18}}>📦</Text>
        <Text style={[styles.extraActionText, { color: '#e67e22' }]}>UPDATE STOCK</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={[styles.extraActionBtn, { borderColor: '#8e44ad' }]} 
        onPress={onPressFileOvertime}
      >
        <Text style={{fontSize: 18}}>⏰</Text>
        <Text style={[styles.extraActionText, { color: '#8e44ad' }]}>FILE OVERTIME</Text>
      </TouchableOpacity>
    </View>
  </View>
)} */}

{lock && (lock as LockData).check_in && (lock as LockData).check_out && (
  <View style={{ width: '100%', borderTopWidth: 1, borderTopColor: '#f0f0f0', marginTop: 15, alignItems: 'center' }}>
    <View style={styles.successBadge}>
      <Text style={styles.successText}>✨ Shift Completed Successfully</Text>
    </View>
  </View>
)}
    </View>
  </>
)}
      
  {selectedItinerary && loadingItinerary && (
  <View style={styles.officeLoaderContainer}>
    <View style={styles.loaderContent}>
      {/* Minimalist Spinner */}
      <ActivityIndicator size="small" color="#1a3a5f" style={{ marginBottom: 15 }} />
      
      {/* Text Section */}
      <Text style={styles.officeLoaderTitle}>SYNCHRONIZING DATA</Text>
      <View style={styles.loaderLine} />
      <Text style={styles.officeLoaderSubtext}>
        Updating your itinerary logs, please wait...
      </Text>
    </View>
  </View>
)}
    </ScrollView>
  );
};

export default MerchandiserCheckInOut;

const styles = StyleSheet.create({
detailsHeader: { 
  flexDirection: 'row', 
  width: '100%', 
  marginBottom: 15, // Binawasan ang gap sa ilalim para mas compact
},

headerBackBtn: {
  flex: 1,                
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center', 
  paddingVertical: 8,       // <-- DITO NATIN PINALIIT ANG HEIGHT
  borderRadius: 6,          // Mas manipis na kanto para sa maliit na height
  backgroundColor: '#fff', 
  borderWidth: 1.5,         // Binawasan ang kapal ng border para mag-match sa height
  borderColor: '#333',     
  elevation: 2,
},

headerBackIcon: {
  fontSize: 16,             // Pinaliit ang icon para mag-fit
  fontWeight: 'bold',
  color: '#333',
  marginRight: 10,          
},

headerBackBtnText: {
  fontSize: 11,             // Pinaliit ang font size para maging "Header" style
  fontWeight: '800',
  color: '#333',
  letterSpacing: 1.2,       
  textTransform: 'uppercase'
},
  extraActionsContainer: {
    width: '100%',
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  extraActionsTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#95a5a6',
    letterSpacing: 1.5,
    marginBottom: 10,
    textAlign: 'center',
  },
  extraActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  extraActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    backgroundColor: '#fff',
    gap: 8,
    // Shadow
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
  },
  extraActionText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  container: { flex: 1, backgroundColor: "#fff", padding: 16 },
  tabBar: { flexDirection: 'row', backgroundColor: '#f0f0f0', borderRadius: 8, padding: 4, marginBottom: 16 },
  tabItem: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 6 },
  activeTabItem: { backgroundColor: '#fff', elevation: 2 },
  tabText: { fontSize: 12, fontWeight: 'bold', color: '#666' },
  activeTabText: { color: '#007bff' },

  // Updated Horizontal Card Styles
  horizontalCard: { 
    width: CARD_WIDTH, 
    padding: 18, 
    borderWidth: 1, 
    borderColor: "#eee", 
    borderRadius: 16, 
    marginHorizontal: CARD_MARGIN, // Balanseng gap
    backgroundColor: "#fff",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    minHeight: 220,
    justifyContent: 'space-between'
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  cardDate: { fontWeight: "bold", fontSize: 14, color: "#333" },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  cardInfoSection: { flex: 1, marginVertical: 5 },
  infoLabel: { fontSize: 10, color: "#999", fontWeight: "bold", marginBottom: 4, letterSpacing: 0.5 },
  infoValue: { fontSize: 13, color: "#444", marginBottom: 8, fontWeight: '500' },
  divider: { height: 1, backgroundColor: "#f0f0f0", marginVertical: 8 },
  footerContainer: { borderTopWidth: 1, borderTopColor: '#f9f9f9', paddingTop: 10, alignItems: 'center' },
  tapToOpen: { fontSize: 10, color: "#007bff", fontWeight: "bold" },

  // Preserved Original Styles
  title: { color: "#0000FF", fontSize: 18, fontWeight: "bold" },
  dateText: { color: "red", marginBottom: 10 },
  analogClock: { alignItems: "center", marginVertical: 20 },
  clockFace: { width: 200, height: 200, borderRadius: 100, borderColor: "#000", backgroundColor: "#fff", position: "relative"},
  clockNumber: { position: "absolute", fontSize: 16, fontWeight: "bold", color: "#000" },
  hourHand: { position: "absolute", width: 6, height: 50, backgroundColor: "#000", top: 50, left: 97, borderRadius: 3, transformOrigin: "bottom center" },
  minuteHand: { position: "absolute", width: 4, height: 60, backgroundColor: "#000", top: 40, left: 98, borderRadius: 2, transformOrigin: "bottom center" },
  secondHand: { position: "absolute", width: 2, height: 70, backgroundColor: "red", top: 30, left: 99, borderRadius: 1, transformOrigin: "bottom center" },
  centerDot: { width: 12, height: 12, backgroundColor: "red", borderRadius: 6, position: "absolute", top: 94, left: 94 },
  btnRow: { flexDirection: "row", justifyContent: "center", marginVertical: 20 },
  btn: { paddingVertical: 12, paddingHorizontal: 30, borderRadius: 6, marginHorizontal: 10 },
  btnText: { color: "#fff", fontWeight: "bold" },
  btnDisabled: { opacity: 0.5 },
  doneMessageBox: { backgroundColor: "#e0ffe0", padding: 16, borderRadius: 8, marginVertical: 20, borderWidth: 1, borderColor: "green" },
  doneMessageText: { textAlign: "center", fontSize: 16, fontWeight: "bold", color: "green" },
  tableWrapper: { borderWidth: 1, borderColor: "#000", marginBottom: 40 }, 
  timeTableHeader: { backgroundColor: "#fff", borderBottomWidth: 1, borderColor: "#000", paddingVertical: 8 },
  timeTableHeaderText: { textAlign: "center", fontWeight: "bold", color: "blue", fontSize: 16 },
  tableRowHeader: { flexDirection: "row", backgroundColor: "#fff", borderBottomWidth: 1, borderColor: "#000" },
  th: { flex: 1, textAlign: "center", paddingVertical: 6, fontWeight: "bold", borderRightWidth: 1, borderColor: "#000" },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#000" },
  td: { flex: 1, textAlign: "center", paddingVertical: 6, borderRightWidth: 1, borderColor: "#000" },
  backBtn: { marginBottom: 16, padding: 8, backgroundColor: "#ccc", borderRadius: 6, alignSelf: "flex-start" },
  viewMapBtnText: { color: "#fff", fontWeight: "bold", fontSize: 12 },
  section: { marginBottom: 10 },   
  separator: { height: 2, backgroundColor: "#ccc", marginVertical: 5 }, 
  locationRow: { flexDirection: "row", justifyContent: "space-between" },
  locationBox: { flex: 0.48, padding: 10, borderWidth: 1, borderColor: "#ccc", borderRadius: 6, alignItems: "center", backgroundColor: "#f9f9f9" },
  locationEmoji: { fontSize: 24, marginBottom: 4 },
  locationName: { fontWeight: "bold", textAlign: "center", marginBottom: 6 },
  viewMapBtn: { backgroundColor: "#007bff", paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 },
  startHighlight: { backgroundColor: "#e0f7ff", borderColor: "#00aaff", borderWidth: 1 }, 
  endHighlight: { backgroundColor: "#e0f7ff", borderColor: "#00aaff", borderWidth: 1 },
  locationLabel: { fontWeight: "bold", marginBottom: 4, color: "#555" },
  loaderContainer: { padding: 50, justifyContent: "center", alignItems: "center" },

  modernLoaderCard: {
    width: CARD_WIDTH,
    height: 200,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    // Soft shadow para magmukhang lumulutang
    shadowColor: "#007bff",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(0,123,255,0.05)'
  },
  loaderCircle: {
    width: 60,
    height: 60,
    backgroundColor: '#f0f7ff',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15
  },
  loaderTextMain: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4
  },
  loaderTextSub: {
    fontSize: 12,
    color: '#999',
    letterSpacing: 0.3
  },
  pulseLineContainer: {
    width: '60%',
    height: 3,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    marginTop: 20,
    overflow: 'hidden'
  },
  pulseLine: {
    width: '40%',
    height: '100%',
    backgroundColor: '#007bff',
    borderRadius: 10,
    // Note: If you want this to move, you'd need Animated API, 
    // but even static, it adds a nice professional touch.
  },

  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  backBtnNew: { backgroundColor: '#f0f0f0', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20 },
  backBtnText: { fontWeight: 'bold', color: '#555' },

  // Location Cards
  locationContainerNew: { flexDirection: 'row', justifyContent: 'space-between' },
  locCard: { flex: 0.48, backgroundColor: '#fff', padding: 12, borderRadius: 12, borderLeftWidth: 5, elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4 },
  locLabelText: { fontSize: 10, color: '#999', fontWeight: 'bold', marginBottom: 4 },
  locNameText: { fontSize: 12, fontWeight: '600', color: '#333', marginBottom: 10, height: 35 },
  mapActionBtn: { borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 8, alignItems: 'center' },
  mapActionText: { color: '#007bff', fontSize: 11, fontWeight: 'bold' },

  // Clock Section
  clockSectionCard: { backgroundColor: '#fff', padding: 20, borderRadius: 20, alignItems: 'center', marginBottom: 50, borderWidth: 1, borderColor: '#eee' },
  clockTitle: { fontSize: 12, fontWeight: 'bold', color: '#aaa', letterSpacing: 2, marginBottom: 5 },
  clockTimeText: { fontSize: 32, fontWeight: 'bold', color: '#333' },
  clockDateText: { fontSize: 14, color: '#666', marginBottom: 10 },
  analogClockContainer: { marginVertical: 15 },

  // Action Buttons
  btnRowNew: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', marginTop: 10 },
  mainActionBtn: { flex: 0.45, paddingVertical: 15, borderRadius: 12, alignItems: 'center', elevation: 2 },
  mainActionText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // Logs Table
  logContainer: { marginBottom: 50 },
  logTitle: { fontSize: 14, fontWeight: 'bold', color: '#333', marginBottom: 10, paddingLeft: 5 },
  tableHeaderNew: { flexDirection: 'row', backgroundColor: '#333', paddingVertical: 12, borderRadius: 8 },
  thNew: { flex: 1, textAlign: 'center', color: '#fff', fontWeight: 'bold', fontSize: 12 },
  tableRowNew: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  tdNew: { flex: 1, textAlign: 'center', fontSize: 12, color: '#444' },

  successBadge: { marginTop: 15, backgroundColor: '#e6fffa', paddingVertical: 8, paddingHorizontal: 20, borderRadius: 20, marginBottom:20,borderWidth: 1, borderColor: '#38a169' },
  successText: { color: '#2f855a', fontWeight: 'bold', fontSize: 12 },
  separatorNew: { height: 1, backgroundColor: '#eee', marginVertical: 20 },
  smallMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: '#fff',
  },
  smallMapBtnText: {
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 3,
  },

officeBtn: {
    flex: 0.48,
    paddingVertical: 14,
    borderRadius: 4, // Professional sharp corners
    alignItems: 'center',
    justifyContent: 'center',
  },
  officeBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject, // Ginagawa nitong full screen ang loader
    backgroundColor: 'rgba(255, 255, 255, 0.8)', // Semi-transparent white
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999, // Sinisiguro na nasa ibabaw siya ng lahat
  },
  loaderCard: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
    // Soft Shadow para magmukhang lumulutang (Floating)
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#eee',
  },
  loaderText: {
    marginTop: 15,
    fontSize: 15,
    fontWeight: '700',
    color: '#1a3a5f', // Navy Blue para formal
    letterSpacing: 0.5,
  },
  loaderSubText: {
    marginTop: 5,
    fontSize: 12,
    color: '#95a5a6', // Slate gray
    fontWeight: '400',
  },
officeLoaderContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff', // Para malinis tingnan
  },
  loaderContent: {
    alignItems: 'center',
  },
  officeLoaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1a3a5f', // Corporate Navy
    letterSpacing: 2.5,
  },
  loaderLine: {
    height: 1,
    width: 30,
    backgroundColor: '#dee2e6', 
    marginVertical: 12,
  },
  officeLoaderSubtext: {
    fontSize: 12, 
    color: '#6c757d',
    textAlign: 'center',
    fontWeight: '400', 
  },
sliderWrapper: {
    position: 'relative', 
    width: '100%', 
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowBtn: {
    position: 'absolute',
    top: '40%', // Gitna ng card height
    zIndex: 99, // Para lumutang sa ibabaw
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(200, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
  },
  arrowIcon: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },  
});
