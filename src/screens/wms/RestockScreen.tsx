import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, Image, TextInput, Text, View, StyleSheet} from 'react-native';
import {wmsApi, errorText, type RestockTask} from '../../api/wms';
import {Banner, Big, Btn, C, ScanField, Screen, s} from '../../wms/ui';

/** Restock one task at a time in storage-bin order: take the carton, put the units on the shelf, scan the shelf. */
export default function RestockScreen({warehouseId, onBack}: {warehouseId: string; onBack: () => void}) {
  const [tasks, setTasks] = useState<RestockTask[]>([]);
  const [skip, setSkip] = useState(0);
  const [qty, setQty] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{kind: 'ok' | 'bad' | 'warn'; text: string} | null>(null);

  const load = useCallback(async () => {
    try {
      setTasks(await wmsApi.restockTasks(warehouseId));
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
    }
  }, [warehouseId]);
  useEffect(() => {
    load();
  }, [load]);

  const list = useMemo(
    () => tasks.filter(t => t.status === 'OPEN').sort((a, b) => (a.fromLocation || '').localeCompare(b.fromLocation || '')),
    [tasks],
  );
  const cur = list.length ? list[skip % list.length] : null;
  useEffect(() => {
    setQty(cur ? String(cur.qty) : '');
  }, [cur]);

  const done = async (shelf: string) => {
    if (!cur) {
      return;
    }
    if (shelf.toUpperCase() !== cur.toLocation.toUpperCase()) {
      setMsg({kind: 'bad', text: `${shelf} is not the shelf for this task — put the units on ${cur.toLocation}`});
      return;
    }
    const n = parseInt(qty, 10);
    setBusy(true);
    try {
      const r = await wmsApi.restockDone(cur.id, n > 0 ? n : cur.qty);
      setMsg({kind: 'ok', text: `${cur.sku} × ${r.moved} on ${cur.toLocation}${r.status === 'SHORT' ? ' (short — the rest stays open)' : ''}`});
      await load();
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
    } finally {
      setBusy(false);
    }
  };
  const notThere = () => {
    if (!cur) {
      return;
    }
    Alert.alert(`Carton not at ${cur.fromLocation}?`, 'Its units are moved to UNKNOWN and a task from the next carton is made.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Not there',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            const r = await wmsApi.restockNotFound(cur.id);
            setMsg({kind: 'warn', text: `${r.moved}; ${r.nextTasks} new task(s) from the next carton`});
            await load();
          } catch (e) {
            setMsg({kind: 'bad', text: errorText(e)});
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <Screen title="Restock" subtitle={`${list.length} open task(s)`} onBack={onBack}>
      {cur ? (
        <>
          <View style={[s.card, {backgroundColor: '#e6f6f9'}]}>
            <View style={s.row}>
              {cur.imageUrl ? <Image source={{uri: cur.imageUrl}} style={st.img} /> : null}
              <Big label="Take from" value={cur.fromLocation || '—'} sub={cur.fromLpn ? `carton ${cur.fromLpn}` : undefined} />
            </View>
            <View style={[s.row, {marginTop: 8}]}>
              <Big label="Units" value={cur.qty} sub={cur.sku} />
              <Big label="Put on shelf" value={cur.toLocation} />
            </View>
            <View style={[s.row, {marginTop: 8}]}>
              <Text style={s.muted}>Units moved</Text>
              <TextInput style={st.qty} value={qty} onChangeText={setQty} keyboardType="number-pad" />
            </View>
          </View>
          <View style={{marginTop: 10}}>
            <ScanField placeholder={`Scan shelf ${cur.toLocation}`} onScan={done} disabled={busy} focusKey={cur.id} />
          </View>
          <View style={[s.row, {marginTop: 10}]}>
            <Btn title="Skip" kind="plain" onPress={() => setSkip(x => x + 1)} />
            <Btn title="Carton not there" kind="danger" onPress={notThere} />
          </View>
        </>
      ) : (
        <Banner kind="ok" text="No open restock tasks." />
      )}
      {msg ? <Banner kind={msg.kind} text={msg.text} /> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  img: {width: 60, height: 60, borderRadius: 10},
  qty: {width: 90, height: 44, borderWidth: 1, borderColor: C.line, borderRadius: 8, fontSize: 18, paddingHorizontal: 10, color: C.label, backgroundColor: '#fff'},
});
