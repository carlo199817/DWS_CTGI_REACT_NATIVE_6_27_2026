import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput, ActivityIndicator, Alert, Platform } from "react-native";
import DateTimePicker from '@react-native-community/datetimepicker';
import Geolocation from 'react-native-geolocation-service';

interface OvertimeData {
  total_hrs: number;
  overtime_hrs: number;
  eligible: boolean;
}

interface Props {
  data: OvertimeData; // Tanggapin ang computation data dito
  onCancel: () => void;
  onSave: (data: any) => void;
}

const FileOvertime = ({ data, onCancel, onSave }: Props) => {
  const [loading, setLoading] = useState(false);
  const [remark, setRemark] = useState("");
  
  // Naka-default ang Start Date sa "Now" minus OT hours para saktong simula ng OT
  const [startDate, setStartDate] = useState(new Date(new Date().getTime() - (data.overtime_hrs * 60 * 60 * 1000)));
  const [endDate, setEndDate] = useState(new Date());

  const dateToday = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });

  const formatDateTime = (date: Date) => {
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const formatAMPM = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const handleProcessSave = () => {
    if (!remark.trim()) {
      Alert.alert("Remark Required", "Please provide a reason for the overtime.");
      return;
    }

    Alert.alert(
      "Confirm Overtime",
      "Are you sure you want to submit?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Yes, Save", 
          onPress: () => {
            setLoading(true);
            Geolocation.getCurrentPosition(
              async (position) => {
                const payload = {
                  start_date: formatDateTime(startDate),
                  end_date: formatDateTime(endDate),
                  remark: remark,
                  total_hrs: data.total_hrs,
                  overtime_hrs: data.overtime_hrs,
                  latitude: position.coords.latitude,
                  longitude: position.coords.longitude
                };
                await onSave(payload);
                setLoading(false);
              },
              (error) => {
                setLoading(false);
                Alert.alert("Location Error", "GPS signal not found.");
              },
              { enableHighAccuracy: true, timeout: 15000 }
            );
          }
        }
      ]
    );
  };

  return (
    <View style={styles.formContainer}>
      <View style={styles.formHeader}>
        <Text style={styles.headerTitle}>FILE OVERTIME</Text>
        <Text style={styles.formDate}>{dateToday}</Text>
      </View>

      {/* NEW: COMPUTATION SUMMARY CARD */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>TOTAL RENDERED</Text>
          <Text style={styles.summaryValue}>{data.total_hrs.toFixed(2)} hrs</Text>
        </View>
        <View style={[styles.summaryItem, { borderLeftWidth: 1, borderLeftColor: '#eee' }]}>
          <Text style={styles.summaryLabel}>EXCESS / OT</Text>
          <Text style={[styles.summaryValue, { color: '#E31E24' }]}>{data.overtime_hrs.toFixed(2)} hrs</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>REMARKS / REASON</Text>
          <TextInput 
            style={[styles.input, { height: 100, textAlignVertical: 'top' }]} 
            multiline
            value={remark}
            onChangeText={setRemark}
            placeholder="Isulat dito ang dahilan..."
            placeholderTextColor="#CCC"
          />
        </View>
        
        {!data.eligible && (
          <Text style={styles.warningText}>⚠️ Note: System detected minimal OT. Still want to file?</Text>
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>CANCEL</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={handleProcessSave} style={styles.saveBtn} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>SUBMIT OT</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  formContainer: { backgroundColor: '#fff', width: '100%', padding: 20 },
  formHeader: { paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', marginBottom: 15 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#333' },
  formDate: { fontSize: 12, color: '#999', marginTop: 2 },
  
  // NEW STYLES
  summaryCard: { 
    flexDirection: 'row', 
    backgroundColor: '#fff', 
    borderRadius: 12, 
    borderWidth: 1, 
    borderColor: '#eee',
    padding: 15,
    marginBottom: 20,
    // Soft Shadow
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5 },
      android: { elevation: 2 }
    })
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryLabel: { fontSize: 10, fontWeight: 'bold', color: '#999', letterSpacing: 0.5, marginBottom: 5 },
  summaryValue: { fontSize: 18, fontWeight: '800', color: '#333' },
  warningText: { color: '#f39c12', fontSize: 11, fontWeight: 'bold', textAlign: 'center', marginTop: 5 },

  body: { marginBottom: 20 },
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 11, fontWeight: 'bold', color: '#555', marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 14, backgroundColor: '#f9f9f9' },
  footer: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, padding: 15, alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: 8 },
  cancelBtnText: { fontWeight: 'bold', color: '#666' },
  saveBtn: { flex: 1, padding: 15, alignItems: 'center', backgroundColor: '#E31E24', borderRadius: 8 },
  saveBtnText: { fontWeight: 'bold', color: '#fff' } 
});

export default FileOvertime;