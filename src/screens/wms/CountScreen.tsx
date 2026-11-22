import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, FlatList, Text, TouchableOpacity, View, StyleSheet} from 'react-native';
import {wmsApi, errorText, type CountLine, type CountOrder} from '../../api/wms';
import {Banner, Big, Btn, C, ScanField, Screen, s} from '../../wms/ui';

/**
 * Cycle count line by line, in bin order, recounts first. Count → Enter → count again → Enter.
 * The system quantity stays hidden until the first count (blind count).
 */
export default function CountScreen({warehouseId, onBack}: {warehouseId: string; onBack: () => void}) {
  const [orders, setOrders] = useState<CountOrder[]>([]);
  const [order, setOrder] = useState<CountOrder | null>(null);
  const [lines, setLines] = useState<CountLine[]>([]);
  const [skip, setSkip] = useState(0);
  const [first, setFirst] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{kind: 'ok' | 'bad' | 'warn'; text: string} | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setOrders((await wmsApi.counts(warehouseId)).records || []);
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
    }
  }, [warehouseId]);
  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const reload = async (id: string) => {
    const d = await wmsApi.countDetail(id);
    setOrder(d.order);
    setLines(d.lines || []);
  };
  const open = async (o: CountOrder) => {
    setBusy(true);
    try {
      await reload(o.id);
      setSkip(0);
      setFirst(null);
      setMsg(null);
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
    } finally {
      setBusy(false);
    }
  };
  const todo = useMemo(
    () =>
      lines
        .filter(l => l.status !== 'POSTED')
        .sort(
          (a, b) =>
            Number(b.status === 'RECOUNT') - Number(a.status === 'RECOUNT') ||
            a.locationCode.localeCompare(b.locationCode) ||
            a.sku.localeCompare(b.sku),
        ),
    [lines],
  );
  const cur = todo.length ? todo[skip % todo.length] : null;

  const post = async (qty: number, again: number, force = false) => {
    if (!cur || !order) {
      return;
    }
    setBusy(true);
    try {
      const r = await wmsApi.countLine(cur.id, qty, again, force);
      const v = r.variance ? `${r.variance > 0 ? '+' : ''}${r.variance}` : '';
      setMsg(
        r.status === 'POSTED'
          ? {kind: 'ok', text: `${cur.locationCode} · ${cur.sku}: ${v ? 'posted, variance ' + v : 'matches, posted'}`}
          : {kind: 'warn', text: `${cur.locationCode} · ${cur.sku}: variance ${v} — it comes back as a recount`},
      );
      if (r.status !== 'POSTED') {
        setSkip(x => x + 1);
      }
      setFirst(null);
      await reload(order.id);
    } catch (e) {
      setMsg({kind: 'bad', text: errorText(e)});
      setFirst(null);
    } finally {
      setBusy(false);
    }
  };
  const enter = (text: string) => {
    const n = parseInt(text, 10);
    if (!Number.isInteger(n) || n < 0) {
      setMsg({kind: 'bad', text: 'Type the number of units'});
      return;
    }
    if (first === null) {
      setFirst(n);
      setMsg(null);
      return;
    }
    if (n !== first) {
      setFirst(null);
      setMsg({kind: 'bad', text: 'The two counts differ — count the bin again'});
      return;
    }
    post(first, n);
  };
  const force = () => {
    if (first === null) {
      setMsg({kind: 'bad', text: 'Enter the count first'});
      return;
    }
    Alert.alert('Post this count anyway?', 'The stock is set to your count even though it is outside the recount rules.', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Post', style: 'destructive', onPress: () => post(first, first, true)},
    ]);
  };

  if (!order) {
    return (
      <Screen title="Count" subtitle="Open cycle counts" onBack={onBack}>
        {msg ? <Banner kind={msg.kind} text={msg.text} /> : null}
        <FlatList
          data={orders}
          keyExtractor={o => o.id}
          onRefresh={loadOrders}
          refreshing={false}
          renderItem={({item}) => (
            <TouchableOpacity style={st.order} onPress={() => open(item)} disabled={busy}>
              <Text style={st.orderNo}>{item.countNo}</Text>
              <Text style={s.muted} numberOfLines={1}>
                {item.postedLines} / {item.totalLines} posted · {item.scopeText}
              </Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={[s.muted, {marginTop: 12}]}>No open counts. Create one on the Cycle Count page.</Text>}
        />
      </Screen>
    );
  }

  return (
    <Screen title={order.countNo} subtitle={`${lines.length - todo.length} of ${lines.length} lines posted`} onBack={() => (setOrder(null), loadOrders())}>
      {cur ? (
        <>
          <View style={[s.card, cur.status === 'RECOUNT' && {backgroundColor: C.amberBg}]}>
            <View style={s.row}>
              <Big label="Bin" value={cur.locationCode} sub={cur.lpnNo ? `carton ${cur.lpnNo}` : undefined} />
              <Big label="SKU" value={cur.sku} sub={cur.productName} />
            </View>
            {cur.status === 'RECOUNT' ? (
              <Text style={st.recount}>
                Recount · last variance {cur.variance && cur.variance > 0 ? '+' : ''}
                {cur.variance}
                {cur.attempts ? ` · system ${cur.systemQty}` : ''}
              </Text>
            ) : null}
          </View>
          <View style={{marginTop: 10}}>
            <ScanField
              placeholder={first === null ? 'Count' : `Count again (first: ${first})`}
              keyboardType="number-pad"
              onScan={enter}
              disabled={busy}
              focusKey={`${cur.id}${first}`}
            />
          </View>
          <View style={[s.row, {marginTop: 10}]}>
            <Btn title="Skip" kind="plain" onPress={() => (setSkip(x => x + 1), setFirst(null))} />
            {cur.status === 'RECOUNT' ? <Btn title="Post anyway" kind="danger" onPress={force} /> : null}
          </View>
        </>
      ) : (
        <Banner kind="ok" text="All lines of this count are posted." />
      )}
      {msg ? <Banner kind={msg.kind} text={msg.text} /> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  order: {backgroundColor: C.card, borderRadius: 12, padding: 14, marginTop: 8},
  orderNo: {fontSize: 20, fontWeight: '900', color: C.label},
  recount: {marginTop: 8, color: C.amber, fontWeight: '800'},
});
