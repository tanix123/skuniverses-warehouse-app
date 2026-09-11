import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface Props {
  currentQty: number;
  casePack: number;
  onUpdate: (newQty: number) => Promise<void>;
}

export default function QuantityEditor({currentQty, casePack, onUpdate}: Props) {
  const [qty, setQty] = useState(String(currentQty));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQty(String(currentQty));
  }, [currentQty]);

  const handleUpdate = async (newQty: number) => {
    if (newQty < 0) {
      Alert.alert('Quantity', 'Quantity cannot be negative');
      return;
    }
    if (newQty === currentQty || loading) {
      return;
    }

    setLoading(true);
    try {
      await onUpdate(newQty);
      setQty(String(newQty));
    } catch (error: any) {
      const msg = error.response?.data?.msg || error.message || 'Update failed';
      Alert.alert('Quantity', msg);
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
        <View>
          <Text style={styles.label}>Quantity</Text>
          <Text style={styles.subLabel}>Case Pack {casePack || '-'}</Text>
        </View>
        {loading ? <ActivityIndicator color="#1463ff" /> : null}
      </View>

      <View style={styles.editorRow}>
        <TouchableOpacity
          style={[styles.stepButton, styles.minusButton]}
          onPress={decrement}
          disabled={loading || currentQty <= 0}
          activeOpacity={0.82}>
          <Text style={styles.stepText}>-</Text>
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
          style={[styles.stepButton, styles.plusButton]}
          onPress={increment}
          disabled={loading}
          activeOpacity={0.82}>
          <Text style={styles.stepText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e1e7ef',
    shadowColor: '#243044',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  label: {
    color: '#101820',
    fontSize: 17,
    fontWeight: '900',
  },
  subLabel: {
    color: '#7c8798',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 3,
  },
  editorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButton: {
    width: 58,
    height: 58,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minusButton: {
    backgroundColor: '#ffefef',
    borderWidth: 1,
    borderColor: '#ffc9c9',
  },
  plusButton: {
    backgroundColor: '#e7f8ef',
    borderWidth: 1,
    borderColor: '#bde8cf',
  },
  stepText: {
    color: '#101820',
    fontSize: 28,
    fontWeight: '900',
  },
  qtyInput: {
    width: 126,
    height: 58,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1463ff',
    backgroundColor: '#f8fbff',
    color: '#1463ff',
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '900',
    marginHorizontal: 14,
  },
});
