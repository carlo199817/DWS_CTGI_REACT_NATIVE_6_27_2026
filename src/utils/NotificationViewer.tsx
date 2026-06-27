import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  Dimensions,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal as RNModal,
} from 'react-native';

import { 
  Camera, 
  useCameraDevice, 
  useCameraPermission,
  useCameraFormat
} from 'react-native-vision-camera';

const { width, height } = Dimensions.get('window');

interface Attachment {
  id: number;
  picture: string;
}

interface NotificationDetail {
  id: number;
  bplus_broadcast_log_id: number;
  title: string;
  photo: string;
  message: string;
  start_date: string;
  end_date: string;
  remark: string | null;
  log_attachment: Attachment[] | null;
}

interface ViewerProps {
  data: NotificationDetail[];
  onAddReport: () => void;
  onSaveRemark: (params: { bplus_broadcast_log_id: number; remark: string }) => void;
  onUploadImage: (bplus_broadcast_log_id: number, photoPath: string, photoName: string) => Promise<void>;
  onRemoveImage: (bplus_broadcast_log_id: number, log_attachment_id: number) => void;
}

const ReportImageItem = ({ uri, onPress }: { uri: string; onPress: () => void }) => {
  const [error, setError] = useState(false);

  if (!uri || error) {
    return (
      <TouchableOpacity 
        style={[styles.reportCard, styles.placeholderBox]} 
        onPress={onPress} 
        activeOpacity={0.7}
      >
        <Text style={styles.placeholderText}>No Image</Text>
        <Text style={styles.placeholderSub}>Available</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity 
      activeOpacity={0.9} 
      style={styles.reportCard} 
      onPress={onPress}
    >
      <Image 
        source={{ uri }} 
        style={styles.reportImage} 
        resizeMode="cover" 
        onError={() => setError(true)} 
      />
    </TouchableOpacity>
  );
};

const NotificatonViewer: React.FC<ViewerProps> = ({ data, onAddReport, onSaveRemark, onUploadImage, onRemoveImage }) => {
  const item = data[0];
  const [remarkValue, setRemarkValue] = useState(item?.remark || "");
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);

  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const camera = useRef<Camera>(null);

  const format = useCameraFormat(device, [
    { videoResolution: { width: 1280, height: 720 } },
    { fps: 30 }
  ]);

  if (!item) return null;

  const attachments = item.log_attachment || [];
  const isZeroData = item.log_attachment === null;

  const handleOpenInlineCamera = async () => {
    if (!hasPermission) {
      const status = await requestPermission();
      if (!status) {
        Alert.alert("Permission Denied", "Camera access is required.");
        return;
      }
    }
    setCapturedPhoto(null);
    setIsCameraOpen(true);
  };

  const onCapture = async () => {
    if (camera.current == null || !device) return;
    setIsCapturing(true);
    try {
      const photo = await camera.current.takePhoto({ flash: 'off' });
      setCapturedPhoto(`file://${photo.path}`);
    } catch (e) {
      Alert.alert("Error", "Failed to capture photo.");
    } finally {
      setIsCapturing(false);
    }
  };

  const handleConfirmPhoto = () => {
    if (!capturedPhoto || !item) return;

    Alert.alert(
      "Confirm Photo",
      "Are you sure you want to upload this photo?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Yes, Upload", 
          onPress: async () => {
            setIsCapturing(true); 
            try {
              const date = new Date();
              const dateStr = `${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2,"0")}${date.getDate().toString().padStart(2,"0")}`;
              const ms = date.getTime();
              const randomStr = Math.random().toString(36).substring(2, 8);
              const customFileName = `attachment_${dateStr}_${ms}_${randomStr}.jpg`;

              await onUploadImage(item.bplus_broadcast_log_id, capturedPhoto, customFileName);

              setIsCameraOpen(false);
              setCapturedPhoto(null);
            } catch (error) {
              console.error("Upload Error:", error);
              Alert.alert("Error", "Failed to process photo.");
            } finally {
              setIsCapturing(false);
            }
          } 
        }
      ]
    );
  };

  const handleSaveRemarkPrompt = () => {
    if (!remarkValue.trim() && !item.remark) {
      Alert.alert("Notice", "Please enter a remark before saving.");
      return;
    }

    Alert.alert(
      "Save Remark",
      "Are you sure you want to save this remark?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Yes, Save", 
          onPress: () => onSaveRemark({ 
            bplus_broadcast_log_id: item.bplus_broadcast_log_id, 
            remark: remarkValue 
          }) 
        }
      ]
    );
  };

  const handleRemovePrompt = (log_id: number, attach_id: number) => {
    Alert.alert(
      "Remove Photo", 
      "Are you sure you want to delete this photo report?", 
      [
        { text: "Cancel", style: "cancel" }, 
        { 
          text: "Remove", 
          style: "destructive",
          onPress: () => onRemoveImage(log_id, attach_id) 
        }
      ]
    );
  };

  const openPreview = (uri: string) => {
    setPreviewError(false);
    setSelectedPreviewImage(uri);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.titleSection}>
          <Text style={styles.mainTitle}>{item.title}</Text>
          <Text style={styles.subDate}>{`Period: ${item.start_date} — ${item.end_date}`}</Text>
        </View>

        <View style={styles.bannerContainer}>
          <Image source={{ uri: item.photo }} style={styles.mainImage} resizeMode="cover" />
        </View>

        <View style={styles.body}>
          {isZeroData ? (
            <View style={styles.zeroDataContainer}>
              <View style={styles.emptyIconBox}>
                <Text style={{ fontSize: 40 }}>📁</Text>
              </View>
              <Text style={styles.emptyTitle}>No Photo Report Found</Text>
              <Text style={styles.emptySub}>You haven't submitted any photo reports for this period yet.</Text>
              
              <TouchableOpacity 
                style={styles.mainAddReportBtn} 
                onPress={() => {
                  Alert.alert(
                    "Initialize Report",
                    "Do you want to start adding photo reports for this promo?",
                    [
                      { text: "Cancel", style: "cancel" },
                      { text: "Yes, Start", onPress: () => onAddReport() }
                    ]
                  );
                }}
              >
                <Text style={styles.mainAddReportBtnText}>+ Add Photo Report</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>{`PHOTO REPORTS (${attachments.length})`}</Text>
                
                {isCameraOpen ? (
                  <View style={styles.fullWidthCameraContainer}>
                    {capturedPhoto ? (
                      <View style={StyleSheet.absoluteFill}>
                        <Image source={{ uri: capturedPhoto }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                        <View style={styles.cameraOverlay}>
                          {/* --- RETAKE BUTTON WITH DISABLED/GRAYSCALE STATE --- */}
                          <TouchableOpacity 
                             style={[styles.retakeBtn, isCapturing && styles.disabledBtn]} 
                             onPress={() => setCapturedPhoto(null)}
                             disabled={isCapturing}
                          >
                            <Text style={[styles.cancelText, isCapturing && { color: '#AAA' }]}>↺ Retake</Text>
                          </TouchableOpacity>

                          <TouchableOpacity 
                             style={styles.confirmBtn} 
                             onPress={handleConfirmPhoto}
                             disabled={isCapturing}
                          >
                            {isCapturing ? (
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <ActivityIndicator size="small" color="#2E7D32" />
                                    <Text style={[styles.confirmText, { marginLeft: 8 }]}>Uploading...</Text>
                                </View>
                            ) : (
                                <Text style={styles.confirmText}>✓ Upload</Text>
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <>
                        {device != null ? (
                          <Camera ref={camera} style={StyleSheet.absoluteFill} device={device} isActive={isCameraOpen} photo={true} format={format} />
                        ) : (
                          <ActivityIndicator size="large" color="#2E7D32" style={{ marginTop: 120 }} />
                        )}
                        <View style={styles.cameraOverlay}>
                          <TouchableOpacity style={styles.cancelCameraBtn} onPress={() => setIsCameraOpen(false)}>
                            <Text style={styles.cancelText}>✕ Cancel</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.captureCircle} onPress={onCapture} disabled={isCapturing}>
                            {isCapturing ? <ActivityIndicator color="#FFF" /> : <View style={styles.captureInner} />}
                          </TouchableOpacity>
                          <View style={{ width: 60 }} />
                        </View>
                      </>
                    )}
                  </View>
                ) : (
                  <View style={styles.reportGrid}>
                    {attachments.map((attachment) => (
                      <View key={attachment.id.toString()} style={{ position: 'relative' }}> 
                        <ReportImageItem 
                          uri={attachment.picture} 
                          onPress={() => openPreview(attachment.picture)} 
                        />
                        <TouchableOpacity 
                          style={styles.removeBadge} 
                          onPress={() => handleRemovePrompt(item.bplus_broadcast_log_id, attachment.id)}
                        >
                          <Text style={styles.removeText}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                    <TouchableOpacity style={styles.addGridBtn} onPress={handleOpenInlineCamera}>
                      <Text style={{ fontSize: 22 }}>📸</Text>
                      <Text style={styles.addGridText}>Add Photo</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionLabel}>REMARKS</Text>
                <TextInput
                  style={styles.remarkInput}
                  placeholder="Type your remarks..."
                  multiline
                  value={remarkValue}
                  onChangeText={setRemarkValue}
                />
                <TouchableOpacity style={styles.saveBtn} onPress={() => handleSaveRemarkPrompt()}>
                  <Text style={styles.saveBtnText}>Save Remark</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={[styles.section, { marginTop: isZeroData ? 30 : 0 }]}>
            <Text style={styles.sectionLabel}>DESCRIPTION</Text>
            <Text style={styles.messageBody}>{item.message}</Text>
          </View>
        </View>
        <View style={{ height: 50 }} />
      </ScrollView>

      <RNModal
        visible={!!selectedPreviewImage}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedPreviewImage(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.modalBackgroundClose} 
            activeOpacity={1}
            onPress={() => setSelectedPreviewImage(null)} 
          />
          
          <View style={styles.popupCard}>
            <View style={styles.popupHeader}>
              <Text style={styles.popupTitle}>Image Preview</Text>
              <TouchableOpacity 
                onPress={() => setSelectedPreviewImage(null)}
                style={styles.closeXButton}
              >
                <Text style={styles.closeXText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.popupImageContainer}>
              {!selectedPreviewImage || previewError ? (
                <View style={styles.previewPlaceholderBox}>
                  <Text style={styles.previewPlaceholderIcon}>🖼️</Text>
                  <Text style={styles.previewPlaceholderText}>No Image Available</Text>
                  <Text style={styles.previewPlaceholderSub}>The requested picture could not be loaded.</Text>
                </View>
              ) : (
                <Image 
                  source={{ uri: selectedPreviewImage }} 
                  style={styles.fullImage} 
                  resizeMode="cover" 
                  onError={() => setPreviewError(true)}
                />
              )}
            </View>
          </View>
        </View>
      </RNModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  titleSection: { padding: 20 },
  mainTitle: { fontSize: 17, fontWeight: '800', color: '#1A1A1A' },
  subDate: { fontSize: 12, color: '#7F8C8D', marginTop: 4 },
  bannerContainer: { width: '100%', height: 160, backgroundColor: '#F2F2F2' },
  mainImage: { width: '100%', height: '100%' },
  body: { padding: 20 },
  section: { marginBottom: 25 },
  sectionLabel: { fontSize: 11, fontWeight: '900', color: '#95A5A6', letterSpacing: 1.2, marginBottom: 12 },
  
  zeroDataContainer: { alignItems: 'center', paddingVertical: 30, backgroundColor: '#FBFBFB', borderRadius: 15, borderWidth: 1, borderColor: '#F0F0F0' },
  emptyIconBox: { marginBottom: 15, opacity: 0.5 },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: '#555', marginBottom: 5 },
  emptySub: { fontSize: 12, color: '#999', textAlign: 'center', paddingHorizontal: 30, lineHeight: 18, marginBottom: 20 },
  mainAddReportBtn: { backgroundColor: '#2E7D32', paddingHorizontal: 25, paddingVertical: 12, borderRadius: 10, elevation: 2 },
  mainAddReportBtnText: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },

  fullWidthCameraContainer: { width: '100%', height: 300, backgroundColor: '#000', borderRadius: 15, overflow: 'hidden' },
  cameraOverlay: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', padding: 20 },
  cancelCameraBtn: { backgroundColor: 'rgba(0,0,0,0.6)', padding: 10, borderRadius: 8 },
  cancelText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  
  // RETAKE STYLES
  retakeBtn: { backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 8 },
  disabledBtn: { backgroundColor: 'rgba(50, 50, 50, 0.5)', opacity: 0.7 },
  
  confirmBtn: { backgroundColor: '#E8F5E9', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#2E7D32', minWidth: 125, justifyContent: 'center', alignItems: 'center' },
  confirmText: { color: '#2E7D32', fontSize: 12, fontWeight: 'bold' },
  captureCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#FFF' },
  captureInner: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: '#FFF' },
  
  reportGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  reportCard: { width: (width - 70) / 3, height: 100, margin: 5, borderRadius: 8, overflow: 'hidden', backgroundColor: '#F8F9FA' },
  reportImage: { width: '100%', height: '100%' },

  removeBadge: { 
    position: 'absolute', top: 2, right: 2, 
    backgroundColor: 'rgba(211, 47, 47, 0.95)', 
    width: 24, height: 24, borderRadius: 12, 
    justifyContent: 'center', alignItems: 'center', 
    zIndex: 10, elevation: 3
  },
  removeText: { color: '#FFF', fontSize: 12, fontWeight: '900' },
  
  placeholderBox: { justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#EEE', borderStyle: 'dashed' },
  placeholderText: { fontSize: 9, color: '#BDC3C7', fontWeight: 'bold' },
  placeholderSub: { fontSize: 8, color: '#BDC3C7' },
  
  addGridBtn: { width: (width - 70) / 3, height: 100, margin: 5, backgroundColor: '#F1F3F5', borderRadius: 8, borderWidth: 1.5, borderColor: '#D1D8DD', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  addGridText: { fontSize: 9, color: '#7F8C8D', fontWeight: 'bold', marginTop: 4 },
  
  remarkInput: { backgroundColor: '#F9F9F9', borderRadius: 10, padding: 12, fontSize: 14, borderWidth: 1, borderColor: '#E1E4E8', minHeight: 120, textAlignVertical: 'top' },
  saveBtn: { backgroundColor: '#E8F5E9', paddingVertical: 10, borderRadius: 8, alignItems: 'center', marginTop: 8, borderWidth: 1, borderColor: '#C8E6C9' },
  saveBtnText: { color: '#2E7D32', fontSize: 13, fontWeight: '700' },
  messageBody: { fontSize: 14, lineHeight: 22, color: '#444' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modalBackgroundClose: { position: 'absolute', width: '100%', height: '100%' },
  popupCard: { width: width * 0.9, height: height * 0.7, backgroundColor: '#FFF', borderRadius: 15, padding: 15, elevation: 10 },
  popupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  popupTitle: { fontSize: 16, fontWeight: '800', color: '#333' },
  
  closeXButton: { padding: 10, marginRight: -5 },
  closeXText: { fontSize: 24, color: '#333', fontWeight: 'bold' },  

  popupImageContainer: { flex: 1, backgroundColor: '#000', borderRadius: 8, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  fullImage: { width: '100%', height: '100%' },
  previewPlaceholderBox: { alignItems: 'center', padding: 20 },
  previewPlaceholderIcon: { fontSize: 40, marginBottom: 10, opacity: 0.3 },
  previewPlaceholderText: { fontSize: 16, fontWeight: 'bold', color: '#BDC3C7' },
  previewPlaceholderSub: { fontSize: 12, color: '#BDC3C7', textAlign: 'center', marginTop: 4 }, 
});

export default NotificatonViewer;