import React, {useState} from 'react';
import {ScrollView, Text, View, StyleSheet} from 'react-native';
import {wmsApi, errorText, type WmsHit} from '../../api/wms';
import {Banner, C, ScanField, Screen, s} from '../../wms/ui';

const TYPE: Record<string, string> = {outbound: 'Order', inbound: 'Inbound', lpn: 'Carton (LPN)', location: 'Bin', wave: 'Wave', return: 'Return', sku: 'SKU'};

/** Scan anything and see what it is: order status, carton, bin contents, SKU stock. */
export default function FindScreen({warehouseId, onBack}: {warehouseId: string; onBack: () => void}) {
  const [code, setCode] = useState('');
  const [hits, setHits] = useState<WmsHit[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const find = async (c: string) => {
    setBusy(true);
    setCode(c);
    try {
      setHits(await wmsApi.find(warehouseId, c));
      setError('');
    } catch (e) {
      setHits(null);
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Find" subtitle="Order, tracking, SKU / UPC / FNSKU, bin, carton, wave" onBack={onBack}>
      <ScanField placeholder="Scan or type" onScan={find} disabled={busy} focusKey={hits} />
      {error ? <Banner kind="bad" text={error} /> : null}
      {hits && !hits.length ? <Banner kind="warn" text={`Nothing found for ${code}`} /> : null}
      <ScrollView keyboardShouldPersistTaps="handled">
        {(hits || []).map((h, i) => (
          <View key={i} style={s.card}>
            <Text style={st.type}>{TYPE[h.type] || h.type}</Text>
            <Text style={st.title}>{h.title}</Text>
            <Text style={st.detail}>{h.detail}</Text>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  type: {color: C.accent, fontSize: 12, fontWeight: '900'},
  title: {color: C.label, fontSize: 20, fontWeight: '900', marginTop: 2},
  detail: {color: C.muted, fontSize: 14, marginTop: 4},
});
