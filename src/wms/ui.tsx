import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useCodeScanner,
} from 'react-native-vision-camera';

// Shared building blocks of the WMS-NEW screens. Built for a PDA: a hardware scanner types the code and presses
// Enter, so every scan field is a TextInput that submits on Enter and keeps focus; the camera is the fallback.

export const C = {
  ink: '#101820',
  bg: '#eef1f5',
  card: '#ffffff',
  label: '#101820',
  muted: '#5f6b7a',
  line: '#dde3ea',
  accent: '#0071e3',
  mint: '#6ee7c8',
  green: '#1f9d55',
  greenBg: '#e3f6ea',
  red: '#d70015',
  redBg: '#fde8e8',
  amber: '#a05a00',
  amberBg: '#fff1dc',
};

const STATUS_BAR_HEIGHT = StatusBar.currentHeight || 0;

export function Screen({
  title,
  subtitle,
  onBack,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.ink} />
      <View style={[s.header, {paddingTop: STATUS_BAR_HEIGHT + 12}]}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={s.back} hitSlop={12}>
            <Text style={s.backText}>‹ Back</Text>
          </TouchableOpacity>
        ) : null}
        <View style={s.headerRow}>
          <View style={{flex: 1}}>
            <Text style={s.title}>{title}</Text>
            {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
          </View>
          {right}
        </View>
      </View>
      <View style={s.body}>{children}</View>
    </View>
  );
}

export function Banner({kind, text}: {kind: 'ok' | 'bad' | 'warn'; text: string}) {
  const bg = kind === 'ok' ? C.greenBg : kind === 'bad' ? C.redBg : C.amberBg;
  const fg = kind === 'ok' ? C.green : kind === 'bad' ? C.red : C.amber;
  return (
    <View style={[s.banner, {backgroundColor: bg}]}>
      <Text style={[s.bannerText, {color: fg}]}>{text}</Text>
    </View>
  );
}

export function Btn({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'plain' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}) {
  const bg = kind === 'primary' ? C.accent : kind === 'danger' ? C.redBg : '#ffffff';
  const fg = kind === 'primary' ? '#ffffff' : kind === 'danger' ? C.red : C.label;
  return (
    <TouchableOpacity
      style={[s.btn, {backgroundColor: bg, opacity: disabled ? 0.45 : 1}, kind === 'plain' && s.btnPlain]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, {color: fg}]}>{title}</Text>}
    </TouchableOpacity>
  );
}

/** Big label/value block, e.g. "Bin  M07-024C". */
export function Big({label, value, sub}: {label: string; value: string | number; sub?: string}) {
  return (
    <View style={s.big}>
      <Text style={s.bigLabel}>{label}</Text>
      <Text style={s.bigValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {sub ? (
        <Text style={s.bigSub} numberOfLines={2}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Scan field: hardware-scanner friendly (submits on Enter and clears itself), with a camera button.
 * `focusKey` changes → the field takes the focus again (e.g. after a step finished).
 */
export function ScanField({
  placeholder,
  onScan,
  disabled,
  focusKey,
  keyboardType,
}: {
  placeholder: string;
  onScan: (code: string) => void;
  disabled?: boolean;
  focusKey?: unknown;
  keyboardType?: 'default' | 'number-pad';
}) {
  const [value, setValue] = useState('');
  const [camera, setCamera] = useState(false);
  const ref = useRef<TextInput>(null);
  useEffect(() => {
    if (!disabled) {
      const t = setTimeout(() => ref.current?.focus(), 150);
      return () => clearTimeout(t);
    }
  }, [focusKey, disabled]);
  const submit = (code: string) => {
    const c = code.trim();
    setValue('');
    if (c) {
      onScan(c);
    }
  };
  return (
    <View style={s.scanRow}>
      <TextInput
        ref={ref}
        style={[s.scanInput, disabled && {opacity: 0.5}]}
        value={value}
        onChangeText={setValue}
        placeholder={placeholder}
        placeholderTextColor="#8b97a6"
        autoCapitalize="characters"
        autoCorrect={false}
        editable={!disabled}
        keyboardType={keyboardType}
        blurOnSubmit={false}
        returnKeyType="done"
        onSubmitEditing={e => submit(e.nativeEvent.text)}
      />
      {keyboardType === 'number-pad' ? null : (
        <TouchableOpacity style={s.camBtn} onPress={() => setCamera(true)} disabled={disabled}>
          <Text style={s.camText}>Camera</Text>
        </TouchableOpacity>
      )}
      <CameraScan
        open={camera}
        onClose={() => setCamera(false)}
        onCode={code => {
          setCamera(false);
          submit(code);
        }}
      />
    </View>
  );
}

function CameraScan({open, onClose, onCode}: {open: boolean; onClose: () => void; onCode: (c: string) => void}) {
  const {hasPermission, requestPermission} = useCameraPermission();
  const device = useCameraDevice('back');
  const done = useRef(false);
  useEffect(() => {
    if (open) {
      done.current = false;
      if (!hasPermission) {
        requestPermission();
      }
    }
  }, [open, hasPermission, requestPermission]);
  const codeScanner = useCodeScanner({
    codeTypes: ['code-128', 'ean-13', 'upc-a', 'qr'],
    onCodeScanned: codes => {
      const v = codes[0]?.value;
      if (v && !done.current) {
        done.current = true;
        Vibration.vibrate(80);
        onCode(v);
      }
    },
  });
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <View style={s.camRoot}>
        {open && device && hasPermission ? (
          <Camera style={StyleSheet.absoluteFill} device={device} isActive={open} codeScanner={codeScanner} />
        ) : (
          <Text style={s.camHint}>{hasPermission ? 'No camera found' : 'Camera permission required'}</Text>
        )}
        <View style={s.camFrame} pointerEvents="none" />
        <TouchableOpacity style={s.camClose} onPress={onClose}>
          <Text style={s.camCloseText}>Close</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

export const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: C.bg},
  header: {backgroundColor: C.ink, paddingHorizontal: 16, paddingBottom: 16},
  headerRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  back: {marginBottom: 6, alignSelf: 'flex-start'},
  backText: {color: C.mint, fontSize: 16, fontWeight: '800'},
  title: {color: '#ffffff', fontSize: 26, fontWeight: '900'},
  subtitle: {color: '#9aa9ba', fontSize: 13, marginTop: 2},
  body: {flex: 1, padding: 14},
  banner: {borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginTop: 10},
  bannerText: {fontSize: 15, fontWeight: '700'},
  btn: {height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, flexGrow: 1},
  btnPlain: {borderWidth: 1, borderColor: C.line},
  btnText: {fontSize: 16, fontWeight: '800'},
  big: {flex: 1, minWidth: 90},
  bigLabel: {color: C.muted, fontSize: 12, fontWeight: '800'},
  bigValue: {color: C.label, fontSize: 30, fontWeight: '900'},
  bigSub: {color: C.muted, fontSize: 13},
  card: {backgroundColor: C.card, borderRadius: 12, padding: 14, marginTop: 10},
  row: {flexDirection: 'row', gap: 10, alignItems: 'center'},
  muted: {color: C.muted, fontSize: 13},
  scanRow: {flexDirection: 'row', gap: 8},
  scanInput: {
    flex: 1,
    height: 54,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: C.accent,
    paddingHorizontal: 14,
    fontSize: 18,
    fontWeight: '700',
    color: C.label,
  },
  camBtn: {width: 84, height: 54, borderRadius: 10, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center'},
  camText: {color: '#ffffff', fontWeight: '800'},
  camRoot: {flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center'},
  camHint: {color: '#fff', fontSize: 16},
  camFrame: {position: 'absolute', width: '80%', height: 160, borderWidth: 3, borderColor: C.mint, borderRadius: 14},
  camClose: {position: 'absolute', bottom: 48, backgroundColor: '#ffffff', paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999},
  camCloseText: {fontSize: 16, fontWeight: '800', color: C.label},
});
