import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, FlatList } from "react-native";
import DateTimePicker from '@react-native-community/datetimepicker';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface LogEntry {
  type: 'stock' | 'overtime';
  id: number;
  date_created: string;
  whole_chicken?: number;
  cut_up?: number;
  marinated?: number;
  start_date?: string;
  end_date?: string;
  remark?: string;
  excess?: string;
}

interface Props {
  data: LogEntry[];
  onDateTrigger: (output: { start_date: string; end_date: string }) => void;
}

const AllEntries = ({ data, onDateTrigger }: Props) => {
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [showStart, setShowStart] = useState(false);
  const [showEnd, setShowEnd] = useState(false);

  const formatToStandardTime = (dateString?: string) => {
    if (!dateString) return '';
    const timePart = dateString.split(' ')[1]; 
    if (!timePart) return '';
    let [hours, minutes] = timePart.split(':');
    let h = parseInt(hours);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${minutes} ${ampm}`;
  };

  const formatDateString = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    onDateTrigger({
      start_date: formatDateString(startDate),
      end_date: formatDateString(endDate)
    });
  }, []);

  const handleProcessChange = (type: 'start' | 'end', selectedDate?: Date) => {
    if (type === 'start') {
      setShowStart(false);
      if (selectedDate) {
        setStartDate(selectedDate);
        onDateTrigger({ start_date: formatDateString(selectedDate), end_date: formatDateString(endDate) });
      }
    } else {
      setShowEnd(false);
      if (selectedDate) {
        setEndDate(selectedDate);
        onDateTrigger({ start_date: formatDateString(startDate), end_date: formatDateString(selectedDate) });
      }
    }
  };

  return (
    <View style={styles.mainContainer}>
      {/* FIXED HEADER - BANAT VERSION */}
      <View style={styles.fixedHeader}>
        <View style={styles.contentWrapper}>
          <View style={styles.formHeader}>
            <Text style={styles.headerTitle}>ALL ENTRIES</Text>
            <Text style={styles.formDate}>Filter records by date range</Text>
          </View>

          <View style={styles.rangeCard}>
            <View style={styles.rowContainer}>
              <TouchableOpacity style={styles.dateBox} onPress={() => setShowStart(true)}>
                <Text style={styles.dateLabel}>START DATE</Text>
                <Text style={styles.dateValue}>📅 {formatDateString(startDate)}</Text>
              </TouchableOpacity>
              <View style={styles.divider} />
              <TouchableOpacity style={styles.dateBox} onPress={() => setShowEnd(true)}>
                <Text style={styles.dateLabel}>END DATE</Text>
                <Text style={styles.dateValue}>📅 {formatDateString(endDate)}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.sectionTitle}>ACTIVITY LOGS</Text>
        </View>
      </View>

      {/* SCROLLABLE LOGS */}
      <FlatList
        data={data}
        keyExtractor={(item, index) => item.type + item.id.toString() + index}
        renderItem={({ item }) => (
          <View style={styles.contentWrapper}>
            <View style={styles.logCard}>
              <View style={styles.logHeader}>
                <View style={[styles.typeBadge, { backgroundColor: item.type === 'stock' ? '#E31E24' : '#8e44ad' }]}>
                  <Text style={styles.typeText}>{item.type.toUpperCase()}</Text>
                </View>
                <Text style={styles.logTime}>{item.date_created}</Text>
              </View>

              {item.type === 'stock' ? (
                <View style={styles.stockContent}>
                  <View style={styles.stockColumn}><Text style={styles.stockLabel}>Whole</Text><Text style={styles.stockValue}>{item.whole_chicken}</Text></View>
                  <View style={styles.stockColumn}><Text style={styles.stockLabel}>Cut-up</Text><Text style={styles.stockValue}>{item.cut_up}</Text></View>
                  <View style={styles.stockColumn}><Text style={styles.stockLabel}>Marinated</Text><Text style={styles.stockValue}>{item.marinated}</Text></View>
                </View>
              ) : (
                <View style={styles.otContent}>
                  <View style={styles.otTimeRow}>
                     <Text style={styles.otTimeRange}>🕒 {item.excess} {Number(item.excess) === 1 ? 'HR' : 'HRS'}</Text>
                  </View>
                  <Text style={styles.otRemarks}>Note: {item.remark || 'No remarks'}</Text>
                </View>
              )}
            </View>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      />

      {showStart && <DateTimePicker value={startDate} mode="date" display="default" onChange={(e, d) => handleProcessChange('start', d)} />}
      {showEnd && <DateTimePicker value={endDate} mode="date" display="default" onChange={(e, d) => handleProcessChange('end', d)} />}
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1, 
    backgroundColor: '#fff',
  },
  // Wrapper para masiguro ang 16-16 margin sa gilid
  contentWrapper: {
    width: SCREEN_WIDTH - 32,
    alignSelf: 'center',
  },
  fixedHeader: {
    paddingTop: 20,
    backgroundColor: '#fff',
    zIndex: 10,
    borderBottomWidth: 0, // Inalis para malinis
  },
  formHeader: {
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    marginBottom: 15,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#333' },
  formDate: { fontSize: 12, color: '#999' },
  rangeCard: {
    padding: 18,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  rowContainer: { flexDirection: 'row', alignItems: 'center' },
  dateBox: { flex: 1 },
  dateLabel: { fontSize: 9, fontWeight: 'bold', color: '#E31E24', marginBottom: 4 },
  dateValue: { fontSize: 14, fontWeight: '700', color: '#444' },
  divider: { width: 1, height: 35, backgroundColor: "#f0f0f0", marginHorizontal: 15 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#aaa',
    marginTop: 20,
    marginBottom: 5,
    letterSpacing: 1.5,
  },
  logCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#eee',
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
  },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  typeText: { color: '#fff', fontSize: 9, fontWeight: 'bold' },
  logTime: { fontSize: 10, color: '#999' },
  stockContent: { flexDirection: 'row', justifyContent: 'space-between' },
  stockColumn: { alignItems: 'center', flex: 1 },
  stockLabel: { fontSize: 10, color: '#888' },
  stockValue: { fontSize: 16, fontWeight: '800', color: '#333' },
  otContent: { paddingVertical: 2 },
  otTimeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  otTimeRange: { fontSize: 14, fontWeight: 'bold', color: '#333' },
  otRemarks: { fontSize: 11, color: '#777', fontStyle: 'italic' }
});

export default AllEntries;