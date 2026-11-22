import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, Image, Text, TextInput, TouchableOpacity, View, StyleSheet} from 'react-native';
import {wmsApi, errorText, type BinOption, type DockRow} from '../../api/wms';
import {Banner, Big, Btn, C, ScanField, Screen, s} from '../../wms/ui';

/** Put-away station: scan an LPN or a product → suggested bin → scan the bin. Same rules as the web station. */
export default function PutawayScreen({warehouseId, onBack}: {warehouseId: string; onBack: () => void}) {
  const [rows, setRows] = useState<DockRow[]>([]);
  const [cur, setCur] = useState<DockRow | null>(null);
  const [bins, setBins] = useState<BinOption[]>([]);
  const [qty, setQty] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{kind: 'ok' | 'bad'; text: string} | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    try {
      setRows((await wmsApi.dockQueue(warehouseId)).rows || []);
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
    }
  }, [warehouseId]);
  useEffect(() => {
    load();
  }, [load]);

  const choose = (row: DockRow, list: BinOption[]) => {
    setCur(row);
    setBins(list);
    setQty(String(row.qty));
    setTick(t => t + 1);
  };
  const scanItem = async (code: string) => {
    setBusy(true);
    try {
      const r = await wmsApi.putawayScan(warehouseId, code);
      setMsg(r.otherRows ? {kind: 'ok', text: `${r.otherRows} more row(s) of ${r.row.sku} on the dock`} : null);
      choose(r.row, r.bins);
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
    } finally {
      setBusy(false);
    }
  };
  const pick = async (row: DockRow) => {
    try {
      choose(row, (await wmsApi.putawayBins(warehouseId, row.skuId)).bins || []);
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
    }
  };
  const putaway = async (bin: string) => {
    if (!cur) {
      return;
    }
    const n = parseInt(qty, 10);
    setBusy(true);
    try {
      const res = await wmsApi.putaway(
        cur.lpnNo ? {lpnNo: cur.lpnNo, toLocationCode: bin} : {inventoryId: cur.inventoryId, toLocationCode: bin, qty: n > 0 ? n : cur.qty},
      );
      setMsg({kind: 'ok', text: `${cur.sku} × ${res.qty} → ${res.location}${res.sellable === 'Y' ? ' (sellable)' : ''}`});
      setCur(null);
      setTick(t => t + 1);
      load();
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
      setTick(t => t + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Put away" subtitle={`${rows.length} rows waiting on the dock`} onBack={onBack}>
      {!cur ? (
        <ScanField placeholder="Scan LPN or product" onScan={scanItem} disabled={busy} focusKey={tick} />
      ) : (
        <View>
          <View style={s.card}>
            <View style={s.row}>
              {cur.imageUrl ? <Image source={{uri: cur.imageUrl}} style={st.img} /> : null}
              <Big label="SKU" value={cur.sku} sub={cur.productName} />
              <Big label="Units" value={cur.qty} />
            </View>
            <Text style={[s.muted, {marginTop: 6}]}>
              From {cur.locationCode}
              {cur.lpnNo ? ` · LPN ${cur.lpnNo} (whole carton)` : ' · loose units'}
              {cur.flags?.length ? ` · ${cur.flags.join(', ')}` : ''}
            </Text>
            {!cur.lpnNo ? (
              <View style={[s.row, {marginTop: 8}]}>
                <Text style={s.muted}>Units to move</Text>
                <TextInput style={st.qty} value={qty} onChangeText={setQty} keyboardType="number-pad" />
              </View>
            ) : null}
            <View style={st.bins}>
              {bins.map(b => (
                <TouchableOpacity key={b.locationCode} style={st.bin} onPress={() => putaway(b.locationCode)} disabled={busy}>
                  <Text style={st.binCode}>{b.locationCode}</Text>
                  <Text style={s.muted}>{b.pickFace === 'Y' ? 'pick face' : `${b.qtyThere} here`}</Text>
                </TouchableOpacity>
              ))}
              {!bins.length ? <Text style={s.muted}>No bin holds this SKU yet — scan any pick or storage bin.</Text> : null}
            </View>
          </View>
          <View style={{marginTop: 10}}>
            <ScanField placeholder={`Scan the bin${cur.suggest ? ' (suggested ' + cur.suggest + ')' : ''}`} onScan={putaway} disabled={busy} focusKey={tick} />
          </View>
          <View style={{marginTop: 10}}>
            <Btn title="Cancel" kind="plain" onPress={() => setCur(null)} />
          </View>
        </View>
      )}
      {msg ? <Banner kind={msg.kind} text={msg.text} /> : null}
      {!cur ? (
        <FlatList
          style={{marginTop: 10}}
          data={rows}
          keyExtractor={r => r.inventoryId}
          keyboardShouldPersistTaps="handled"
          renderItem={({item}) => (
            <TouchableOpacity style={st.item} onPress={() => pick(item)}>
              <View style={{flex: 1}}>
                <Text style={st.itemSku}>
                  {item.sku} × {item.qty}
                </Text>
                <Text style={s.muted} numberOfLines={1}>
                  {item.locationCode}
                  {item.lpnNo ? ` · ${item.lpnNo}` : ''} → {item.suggest || 'any bin'}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={[s.muted, {marginTop: 12}]}>Nothing is waiting on the dock.</Text>}
        />
      ) : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  img: {width: 64, height: 64, borderRadius: 10},
  qty: {width: 90, height: 44, borderWidth: 1, borderColor: C.line, borderRadius: 8, fontSize: 18, paddingHorizontal: 10, color: C.label},
  bins: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10},
  bin: {paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 2, borderColor: C.accent, backgroundColor: '#f3f8ff'},
  binCode: {fontSize: 18, fontWeight: '900', color: C.label},
  item: {backgroundColor: C.card, borderRadius: 10, padding: 12, marginBottom: 6},
  itemSku: {fontSize: 16, fontWeight: '800', color: C.label},
});
