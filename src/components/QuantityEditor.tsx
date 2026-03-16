import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';

interface Props {
  currentQty: number;
  casePack: number;
  onUpdate: (newQty: number) => Promise<void>;
}

export default function QuantityEditor({currentQty, casePack, onUpdate}: Props) {
  const [qty, setQty] = useState(String(currentQty));
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (newQty: number) => {
    if (newQty < 0) {
      Alert.alert('Error', 'Quantity cannot be negative');
      return;
    }
    if (newQty === currentQty) {
      return;
    }
    setLoading(true);
    try {
      await onUpdate(newQty);
      setQty(String(newQty));
    } catch (error: any) {
      const msg = error.response?.data?.msg || error.message || 'Update failed';
      Alert.alert('Error', msg);
      setQty(String(currentQty));
    } finally {
      setLoading(false);
    }
  };

  const increment = () => handleUpdate(currentQty + 1);
  const decrement = () => handleUpdate(Math.max(0, currentQty - 1));

  const handleManualSubmit = () => {
    const val = parseInt(qty, 10);
    if (isNaN(val)) {
      setQty(String(currentQty));
      return;
    }
    handleUpdate(val);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>Quantity</Text>
        {casePack > 0 && (
          <Text style={styles.casePack}>Case Pack: {casePack}</Text>
        )}
      </View>

      <View style={styles.editorRow}>
        <TouchableOpacity
          style={[styles.btn, styles.btnMinus]}
          onPress={decrement}
          disabled={loading || currentQty <= 0}>
          <Text style={styles.btnText}>-</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.qtyInput}
          value={qty}
          onChangeText={setQty}
          onBlur={handleManualSubmit}
          onSubmitEditing={handleManualSubmit}
          keyboardType="number-pad"
          selectTextOnFocus
        />

        <TouchableOpacity
          style={[styles.btn, styles.btnPlus]}
          onPress={increment}
          disabled={loading}>
          <Text style={styles.btnText}>+</Text>
        </TouchableOpacity>
      </View>

      {loading && (
        <ActivityIndicator
          style={styles.loading}
          size="small"
          color="#1890ff"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f0f7ff',
    borderRadius: 10,
    padding: 16,
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  casePack: {
    fontSize: 13,
    color: '#888',
  },
  editorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnMinus: {
    backgroundColor: '#ff4d4f',
  },
  btnPlus: {
    backgroundColor: '#52c41a',
  },
  btnText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  qtyInput: {
    width: 100,
    height: 48,
    borderWidth: 2,
    borderColor: '#1890ff',
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    color: '#1890ff',
    marginHorizontal: 16,
    backgroundColor: '#fff',
  },
  loading: {
    marginTop: 8,
  },
});
