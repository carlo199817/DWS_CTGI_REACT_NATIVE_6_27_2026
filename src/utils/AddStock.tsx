import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput, ActivityIndicator, Alert } from "react-native";

interface Props {
  onCancel: () => void;
  onSave: (data: any) => void;
}

const AddStock = ({ onCancel, onSave }: Props) => {
  const [loading, setLoading] = useState(false);
  
  // WALANG NAGBAGO: Same original state keys pa rin
  const [stocks, setStocks] = useState({ whole: '0', cutup: '0', marinated: '0' });

  const dateToday = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });

  const handleProcessSave = () => {
    Alert.alert(
      "Confirm Save",
      "Are you sure you want to save these stock entries?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        { 
          text: "Yes, Save", 
          onPress: async () => {
            setLoading(true);
            
            // WALANG NAGBAGO: Eksaktong katulad ng orihinal mong payload
            const payload = {
              whole_chicken: parseInt(stocks.whole) || 0,
              cut_up: parseInt(stocks.cutup) || 0,
              marinated: parseInt(stocks.marinated) || 0
            };
            
            await onSave(payload);
            setLoading(false);
          },
          style: "default"
        }
      ]
    );
  };

  return (
    <View style={styles.formContainer}>
      <View style={styles.formHeader}>
        <Text style={styles.headerTitle}>STOCK ENTRY</Text>
        <Text style={styles.formDate}>{dateToday}</Text>
      </View>

      <View style={styles.body}>
        {/* ITEM 1: LABEL LANG ANG NAGBAGO (Dating WHOLE CHICKEN) */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>10200014 - MARINATED CHX PEPPER ROAST SUPERSIZE</Text>
          <TextInput 
            style={styles.input} 
            keyboardType="numeric" 
            value={stocks.whole}
            onChangeText={(val) => setStocks({...stocks, whole: val})}
            placeholder="0"
            selectTextOnFocus={true}
          />
        </View>

        {/* ITEM 2: LABEL LANG ANG NAGBAGO (Dating CUT-UPS) */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>10200019 - MARINATED CHX SWEET ROAST SUPERSIZE</Text>
          <TextInput 
            style={styles.input} 
            keyboardType="numeric" 
            value={stocks.cutup}
            onChangeText={(val) => setStocks({...stocks, cutup: val})}
            placeholder="0"
            selectTextOnFocus={true}
          />
        </View>

        {/* ITEM 3: LABEL LANG ANG NAGBAGO (Dating MARINATED) */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>10200020 - MARINATED CHX SAVORY SUPERSIZE</Text>
          <TextInput 
            style={styles.input} 
            keyboardType="numeric" 
            value={stocks.marinated}
            onChangeText={(val) => setStocks({...stocks, marinated: val})}
            placeholder="0"
            selectTextOnFocus={true}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>CANCEL</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          onPress={handleProcessSave} 
          style={styles.saveBtn}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>SAVE STOCK</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  formContainer: { backgroundColor: '#fff', width: '100%' },
  formHeader: { paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', marginBottom: 20 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#333' },
  formDate: { fontSize: 12, color: '#999', marginTop: 2 },
  body: { marginBottom: 20 },
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 11, fontWeight: 'bold', color: '#555', marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#f9f9f9' },
  footer: { flexDirection: 'row', gap: 10, marginTop: 10 },
  cancelBtn: { flex: 1, padding: 15, alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: 8 },
  cancelBtnText: { fontWeight: 'bold', color: '#666' },
  saveBtn: { 
    flex: 1, 
    padding: 15, 
    alignItems: 'center', 
    backgroundColor: '#E31E24', 
    borderRadius: 8 
  },
  saveBtnText: { fontWeight: 'bold', color: '#fff' }
});

export default AddStock;