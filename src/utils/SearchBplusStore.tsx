import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput,
  TouchableOpacity,
  Platform,
  Modal,
  Keyboard,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

// --- UPDATED INTERFACE TO INCLUDE OUTLET CODE ---
interface Store {
  id: number;
  outlet_name: string;
  outlet_code: string; // Ito ang pumalit sa bos_code
}

interface ScheduleData {
  store: Store;
  date: string;
  start: string;
  end: string;
}

interface SearchBplusStoreProps {
  data: Store[];
  onSearchTrigger?: (query: string) => void;
  onCreateConfirm?: (schedule: ScheduleData) => void;
}

const SearchBplusStore: React.FC<SearchBplusStoreProps> = ({ data, onSearchTrigger, onCreateConfirm }) => {
  const [inputText, setInputText] = useState('');
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);

  const [date, setDate] = useState(new Date());
  const [startTime, setStartTime] = useState(() => {
    const d = new Date();
    d.setHours(8, 0, 0, 0);
    return d;
  });

  const [endTime, setEndTime] = useState(() => {
    const d = new Date();
    d.setHours(17, 0, 0, 0);
    return d;
  });

  const [showPicker, setShowPicker] = useState<'date' | 'start' | 'end' | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const formatDate = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  const formatTime = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });

  useEffect(() => {
    if (onSearchTrigger) onSearchTrigger(inputText);
  }, []);

  const onValueChange = (event: any, selectedValue?: Date) => {
    const currentPicker = showPicker;
    setShowPicker(null);

    if (event.type === 'set' && selectedValue) {
      if (currentPicker === 'date') setDate(selectedValue);
      if (currentPicker === 'start') setStartTime(selectedValue);
      if (currentPicker === 'end') setEndTime(selectedValue);
    }
  };

  const handleSearch = () => {
    Keyboard.dismiss();
    onSearchTrigger?.(inputText);
  };

  const handleCreate = () => {
    if (!selectedStore) return;
    setConfirmVisible(true);
  };

  const handleConfirmYes = () => {
    if (!selectedStore) return;
    onCreateConfirm?.({
      store: selectedStore,
      date: formatDate(date),
      start: formatTime(startTime),
      end: formatTime(endTime),
    });
    setConfirmVisible(false);
  };

  const handleClearSearch = () => {
    setInputText('');
  };

  return (
    <View style={styles.container}>
      {/* HEADER PICKERS */}
      <View style={styles.infoSection}>
        <TouchableOpacity style={styles.infoBoxFull} onPress={() => setShowPicker('date')}>
          <Text style={styles.infoLabel}>SCHEDULE DATE</Text>
          <Text style={styles.editableValueText}>{formatDate(date)}</Text>
        </TouchableOpacity>

        <View style={styles.infoRow}>
          <TouchableOpacity 
            style={{ width: "100%", height: 10 }} // Placeholder as per your original layout
            onPress={() => setShowPicker('start')}
          />
        </View>
      </View>

      {showPicker && (
        <DateTimePicker
          value={showPicker === 'date' ? date : showPicker === 'start' ? startTime : endTime}
          mode={showPicker === 'date' ? 'date' : 'time'}
          is24Hour={false}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onValueChange}
          minimumDate={showPicker === 'date' ? new Date() : undefined}
          accentColor="#E31E24" 
        />
      )}

      {/* SEARCH WITH CLEAR BUTTON */}
      <View style={styles.searchContainer}>
        <View style={styles.searchRow}>
          <View style={styles.inputWrapper}>
            <View style={styles.inputInternalContainer}>
              <TextInput
                style={styles.extraLongInput}
                placeholder="Search store or outlet code..."
                value={inputText}
                onChangeText={setInputText}
                autoCapitalize="characters"
              />
              {inputText.length > 0 && (
                <TouchableOpacity onPress={handleClearSearch} style={styles.clearButtonContainer}>
                  <View style={styles.clearCircle}>
                    <Text style={styles.clearText}>✕</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </View>
          <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
            <Text style={styles.buttonText}>SEARCH</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* STORE LIST WITH OUTLET CODE */}
      <FlatList
        data={data}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const isSelected = selectedStore?.id === item.id;
          return (
            <TouchableOpacity 
              style={[styles.listItem, isSelected && styles.selectedItem]} 
              onPress={() => setSelectedStore(item)}
            >
              <View style={styles.textColumn}>
                <Text style={[styles.storeName, isSelected && styles.selectedText]}>
                  {item.outlet_name}
                </Text>
                {/* DISPLAYING OUTLET CODE HERE */}
                <Text style={styles.outletCodeText}>Code: {item.outlet_code}</Text>
              </View>
              {isSelected && <Text style={styles.checkIcon}>✓</Text>}
            </TouchableOpacity>
          );
        }}
      />

      {/* CREATE BUTTON */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.createButton, !selectedStore && styles.disabledButton]} 
          onPress={handleCreate}
        >
          <Text style={styles.createButtonText}>CREATE</Text>
        </TouchableOpacity>
      </View>

      {/* CUSTOM CONFIRMATION MODAL */}
      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Schedule</Text>
            <Text style={styles.modalText}>Are you sure you want to create schedule for</Text>
            <Text style={styles.modalStore}>{selectedStore?.outlet_name}</Text>
            <Text style={styles.modalOutletCode}>Code: {selectedStore?.outlet_code}</Text>
            <Text style={styles.modalText}>on {formatDate(date)}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalButtonCancel} onPress={() => setConfirmVisible(false)}>
                <Text style={styles.modalButtonTextCancel}>CANCEL</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalButtonYes} onPress={handleConfirmYes}>
                <Text style={styles.modalButtonTextYes}>YES</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  infoSection: { padding: 15, backgroundColor: '#F9F9F9', borderBottomWidth: 1, borderBottomColor: '#EEE' },
  infoBoxFull: { backgroundColor: '#FFF', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#DDD', alignItems: 'center' },
  infoRow: { flexDirection: 'row' },
  infoLabel: { fontSize: 10, color: '#888', fontWeight: 'bold', marginBottom: 2 },
  editableValueText: { fontSize: 15, color: '#333', fontWeight: 'bold', textAlign: 'center' },
  searchContainer: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  searchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inputWrapper: { flex: 0.75 },
  inputInternalContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F6F7', borderRadius: 8, borderWidth: 1, borderColor: '#E8E8E8' },
  extraLongInput: { flex: 1, height: 45, paddingHorizontal: 15, fontSize: 14, color: '#333' },
  clearButtonContainer: { paddingRight: 10 },
  clearCircle: { backgroundColor: '#CCC', borderRadius: 10, width: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
  clearText: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },
  searchButton: { flex: 0.22, backgroundColor: '#E31E24', height: 45, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  listItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#F9F9F9' },
  textColumn: { flex: 1 },
  selectedItem: { backgroundColor: '#FFF5F5' },
  storeName: { fontSize: 14, color: '#444', fontWeight: '700', textTransform: 'uppercase' },
  outletCodeText: { fontSize: 12, color: '#777', marginTop: 2 }, 
  selectedText: { color: '#E31E24' }, 
  checkIcon: { color: '#E31E24', fontWeight: 'bold', fontSize: 18 },
  footer: { padding: 15, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  createButton: { backgroundColor: '#E31E24', height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  disabledButton: { backgroundColor: '#CCC' },
  createButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#fff', borderRadius: 12, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, textAlign: 'center', color: '#E31E24' },
  modalText: { fontSize: 14, textAlign: 'center', marginBottom: 5, color: '#333' },
  modalStore: { fontSize: 16, fontWeight: 'bold', textAlign: 'center', color: '#000' },
  modalOutletCode: { fontSize: 13, textAlign: 'center', marginBottom: 10, color: '#666', fontStyle: 'italic' },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }, 
  modalButtonCancel: { flex: 1, marginRight: 5, backgroundColor: '#CCC', padding: 12, borderRadius: 8, alignItems: 'center' },
  modalButtonYes: { flex: 1, marginLeft: 5, backgroundColor: '#E31E24', padding: 12, borderRadius: 8, alignItems: 'center' },
  modalButtonTextCancel: { color: '#333', fontWeight: 'bold', fontSize: 14 },
  modalButtonTextYes: { color: '#fff', fontWeight: 'bold', fontSize: 14 }, 
});

export default SearchBplusStore;