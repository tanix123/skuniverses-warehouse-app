import React, {useState, useCallback, useRef, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Vibration,
  StatusBar,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCodeScanner,
  useCameraPermission,
} from 'react-native-vision-camera';
import {boxLabelApi} from '../api/boxLabel';
import type {BoxLabelInfo} from '../types';

interface Props {
  onBoxLoaded: (box: BoxLabelInfo) => void;
  onLogout: () => void;
}

export default function ScannerScreen({onBoxLoaded, onLogout}: Props) {
  const [manualInput, setManualInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastScanned, setLastScanned] = useState('');
  const cooldownRef = useRef(false);
  const {hasPermission, requestPermission} = useCameraPermission();
  const device = useCameraDevice('back');

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission, requestPermission]);

  const loadBox = useCallback(
    async (input: string) => {
      if (!input.trim() || loading) {
        return;
      }
      setLoading(true);
      try {
        const box = await boxLabelApi.smartLoad(input.trim());
        onBoxLoaded(box);
      } catch (error: any) {
        const msg =
          error.response?.data?.msg || error.message || 'Load failed';
        Alert.alert('Error', msg);
      } finally {
        setLoading(false);
      }
    },
    [loading, onBoxLoaded],
  );

  const codeScanner = useCodeScanner({
    codeTypes: ['code-128', 'ean-13', 'qr'],
    onCodeScanned: codes => {
      if (cooldownRef.current || loading) {
        return;
      }
      const code = codes[0];
      if (code?.value && code.value !== lastScanned) {
        cooldownRef.current = true;
        setLastScanned(code.value);
        Vibration.vibrate(100);
        loadBox(code.value);
        setTimeout(() => {
          cooldownRef.current = false;
        }, 1500);
      }
    },
  });

  const handleManualSearch = () => {
    if (manualInput.trim()) {
      loadBox(manualInput.trim());
      setManualInput('');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1890ff" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Scan Box Label</Text>
          <Text style={styles.headerSubtitle}>Align barcode to scan</Text>
        </View>
        <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Camera */}
      <View style={styles.cameraContainer}>
        {device && hasPermission ? (
          <Camera
            style={StyleSheet.absoluteFill}
            device={device}
            isActive={true}
            codeScanner={codeScanner}
          />
        ) : (
          <View style={styles.noCameraView}>
            <Text style={styles.noCameraIcon}>📷</Text>
            <Text style={styles.noCameraText}>
              {!hasPermission
                ? 'Camera permission required'
                : 'No camera available'}
            </Text>
            {!hasPermission && (
              <TouchableOpacity
                style={styles.permissionBtn}
                onPress={requestPermission}>
                <Text style={styles.permissionBtnText}>Grant Permission</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Scan overlay */}
        <View style={styles.scanOverlay}>
          <View style={styles.scanFrameOuter}>
            <View style={styles.cornerTL} />
            <View style={styles.cornerTR} />
            <View style={styles.cornerBL} />
            <View style={styles.cornerBR} />
          </View>
          {!loading && (
            <Text style={styles.scanHint}>
              Position barcode within the frame
            </Text>
          )}
        </View>

        {loading && (
          <View style={styles.loadingOverlay}>
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#1890ff" />
              <Text style={styles.loadingText}>Loading box info...</Text>
            </View>
          </View>
        )}
      </View>

      {/* Manual input */}
      <View style={styles.bottomSection}>
        <View style={styles.manualSection}>
          <TextInput
            style={styles.manualInput}
            placeholder="Enter Box# / SKU / UPC manually"
            placeholderTextColor="#bfbfbf"
            value={manualInput}
            onChangeText={setManualInput}
            onSubmitEditing={handleManualSearch}
            returnKeyType="search"
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={styles.searchBtn}
            onPress={handleManualSearch}
            activeOpacity={0.8}>
            <Text style={styles.searchBtnText}>Search</Text>
          </TouchableOpacity>
        </View>

        {lastScanned ? (
          <View style={styles.lastScannedRow}>
            <Text style={styles.lastScannedLabel}>Last scanned:</Text>
            <Text style={styles.lastScannedValue}>{lastScanned}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const CORNER_SIZE = 24;
const CORNER_WIDTH = 3;
const FRAME_W = 280;
const FRAME_H = 160;

const cornerBase = {
  position: 'absolute' as const,
  width: CORNER_SIZE,
  height: CORNER_SIZE,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: '#1890ff',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  logoutBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  logoutText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  noCameraView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
  },
  noCameraIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  noCameraText: {
    color: '#aaa',
    fontSize: 16,
    marginBottom: 16,
  },
  permissionBtn: {
    backgroundColor: '#1890ff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  permissionBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrameOuter: {
    width: FRAME_W,
    height: FRAME_H,
    position: 'relative',
  },
  cornerTL: {
    ...cornerBase,
    top: 0,
    left: 0,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderColor: '#1890ff',
  },
  cornerTR: {
    ...cornerBase,
    top: 0,
    right: 0,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderColor: '#1890ff',
  },
  cornerBL: {
    ...cornerBase,
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderColor: '#1890ff',
  },
  cornerBR: {
    ...cornerBase,
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderColor: '#1890ff',
  },
  scanHint: {
    color: '#fff',
    fontSize: 14,
    marginTop: 20,
    textShadowColor: '#000',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 4,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  loadingBox: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  loadingText: {
    color: '#333',
    marginTop: 12,
    fontSize: 15,
    fontWeight: '500',
  },
  bottomSection: {
    backgroundColor: '#fff',
    paddingBottom: 8,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    marginTop: -12,
  },
  manualSection: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 8,
  },
  manualInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    marginRight: 10,
    backgroundColor: '#fafafa',
    color: '#333',
  },
  searchBtn: {
    backgroundColor: '#1890ff',
    borderRadius: 10,
    paddingHorizontal: 20,
    justifyContent: 'center',
    shadowColor: '#1890ff',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  searchBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  lastScannedRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  lastScannedLabel: {
    color: '#999',
    fontSize: 12,
    marginRight: 4,
  },
  lastScannedValue: {
    color: '#1890ff',
    fontSize: 12,
    fontWeight: '500',
  },
});
