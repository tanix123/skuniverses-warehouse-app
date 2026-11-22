import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, FlatList, Text, TouchableOpacity, View, StyleSheet} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {wmsApi, errorText, type PickStop, type WaveRow} from '../../api/wms';
import {Banner, Big, Btn, C, ScanField, Screen, s} from '../../wms/ui';

const key = (r: PickStop) => `${r.locationCode}|${r.sku}|${r.lpnNo || ''}`;

/** Wave picking bin by bin: scan the bin, scan the product, next. Confirm the pick when every stop is ticked. */
export default function PickScreen({warehouseId, onBack}: {warehouseId: string; onBack: () => void}) {
  const [waves, setWaves] = useState<WaveRow[]>([]);
  const [wave, setWave] = useState<WaveRow | null>(null);
  const [stops, setStops] = useState<PickStop[]>([]);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [skip, setSkip] = useState(0);
  const [binOk, setBinOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{kind: 'ok' | 'bad'; text: string} | null>(null);
  const store = wave ? `wh-pickwalk-${wave.id}` : '';

  const loadWaves = useCallback(async () => {
    try {
      setWaves(((await wmsApi.waves(warehouseId)).records || []).filter(w => w.status === 'OPEN'));
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
    }
  }, [warehouseId]);
  useEffect(() => {
    loadWaves();
  }, [loadWaves]);

  const open = async (w: WaveRow) => {
    setBusy(true);
    try {
      const d = await wmsApi.waveDetail(w.id);
      const saved = JSON.parse((await AsyncStorage.getItem(`wh-pickwalk-${w.id}`)) || '[]') as string[];
      setDone(Object.fromEntries(saved.map(k => [k, true])));
      setStops(d.pickList || []);
      setWave(w);
      setSkip(0);
      setBinOk(false);
      setMsg(null);
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
    } finally {
      setBusy(false);
    }
  };
  const todo = useMemo(() => stops.filter(r => !done[key(r)]), [stops, done]);
  const cur = todo.length ? todo[skip % todo.length] : null;

  const tick = (r: PickStop) => {
    const next = {...done, [key(r)]: true};
    setDone(next);
    AsyncStorage.setItem(store, JSON.stringify(Object.keys(next).filter(k => next[k])));
    setBinOk(false);
    setMsg({kind: 'ok', text: `${r.locationCode}: ${r.sku} × ${r.qty} picked`});
  };
  const scan = async (code: string) => {
    if (!cur) {
      return;
    }
    const c = code.toUpperCase();
    if (!binOk) {
      if (c === cur.locationCode.toUpperCase() || (cur.lpnNo && c === cur.lpnNo.toUpperCase())) {
        setBinOk(true);
        setMsg(null);
      } else {
        setMsg({kind: 'bad', text: `${code} is not bin ${cur.locationCode}`});
      }
      return;
    }
    if (c === cur.sku.toUpperCase()) {
      return tick(cur);
    }
    setBusy(true);
    try {
      const sku = await wmsApi.resolveSku(code);
      if (sku.sku.toUpperCase() === cur.sku.toUpperCase()) {
        tick(cur);
      } else {
        setMsg({kind: 'bad', text: `${code} is ${sku.sku}, not ${cur.sku} — check the bin`});
      }
    } catch {
      setMsg({kind: 'bad', text: `${code} is not ${cur.sku}`});
    } finally {
      setBusy(false);
    }
  };
  const confirm = () => {
    if (!wave) {
      return;
    }
    const go = async () => {
      setBusy(true);
      try {
        const r = await wmsApi.confirmWavePick(wave.id);
        await AsyncStorage.removeItem(store);
        setMsg({kind: 'ok', text: `${wave.waveNo}: ${r.picked} order(s) picked — take the cart to packing`});
        setWave(null);
        loadWaves();
      } catch (e) {
        setMsg({kind: 'bad', text: errorText(e)});
      } finally {
        setBusy(false);
      }
    };
    if (todo.length) {
      Alert.alert('Not every stop is ticked', 'Confirm the whole pick anyway?', [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Confirm', onPress: go},
      ]);
    } else {
      go();
    }
  };

  if (!wave) {
    return (
      <Screen title="Pick" subtitle="Choose a wave to pick" onBack={onBack}>
        {msg ? <Banner kind={msg.kind} text={msg.text} /> : null}
        <FlatList
          data={waves}
          keyExtractor={w => w.id}
          onRefresh={loadWaves}
          refreshing={false}
          renderItem={({item}) => (
            <TouchableOpacity style={st.wave} onPress={() => open(item)} disabled={busy}>
              <Text style={st.waveNo}>{item.waveNo}</Text>
              <Text style={s.muted}>
                {item.orderType} · {item.orderCount} orders · {item.unitCount} units
              </Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={[s.muted, {marginTop: 12}]}>No waves waiting to be picked. Make one on the Waves page.</Text>}
        />
      </Screen>
    );
  }

  return (
    <Screen title={wave.waveNo} subtitle={`${stops.length - todo.length} of ${stops.length} stops picked`} onBack={() => setWave(null)}>
      {cur ? (
        <>
          <View style={[s.card, {backgroundColor: binOk ? C.greenBg : '#fff8db'}]}>
            <View style={s.row}>
              <Big label="Bin" value={cur.locationCode} sub={cur.lpnNo ? `carton ${cur.lpnNo}` : undefined} />
              <Big label="Take" value={cur.qty} sub={cur.sku} />
            </View>
            <Text style={[s.muted, {marginTop: 6}]} numberOfLines={2}>
              {cur.productName} · for {cur.orders.length} order(s)
            </Text>
          </View>
          <View style={{marginTop: 10}}>
            <ScanField placeholder={binOk ? `Scan ${cur.sku}` : `Scan bin ${cur.locationCode}`} onScan={scan} disabled={busy} focusKey={`${key(cur)}${binOk}`} />
          </View>
          <View style={[s.row, {marginTop: 10}]}>
            <Btn title="Picked, no scan" kind="plain" onPress={() => tick(cur)} />
            <Btn title="Skip" kind="plain" onPress={() => setSkip(x => x + 1)} />
          </View>
        </>
      ) : (
        <Banner kind="ok" text="Every stop is picked. Confirm the pick." />
      )}
      {msg ? <Banner kind={msg.kind} text={msg.text} /> : null}
      <View style={{marginTop: 12}}>
        <Btn title="Confirm pick" kind={todo.length ? 'plain' : 'primary'} onPress={confirm} loading={busy} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  wave: {backgroundColor: C.card, borderRadius: 12, padding: 14, marginTop: 8},
  waveNo: {fontSize: 20, fontWeight: '900', color: C.label},
});
