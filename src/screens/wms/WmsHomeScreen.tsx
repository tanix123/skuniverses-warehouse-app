import React, {useCallback, useEffect, useState} from 'react';
import {RefreshControl, ScrollView, Text, TouchableOpacity, View, StyleSheet} from 'react-native';
import {wmsApi, errorText, type WmsSummary} from '../../api/wms';
import {Banner, C, Screen, s} from '../../wms/ui';

export type WmsPage = 'find' | 'putaway' | 'pick' | 'count' | 'restock' | 'inventory';

interface Props {
  warehouseName: string;
  warehouseId: string;
  onOpen: (page: WmsPage) => void;
  onLogout: () => void;
}

const step = (sum: WmsSummary | null, group: 'outbound' | 'inbound' | 'care', key: string) =>
  sum?.[group]?.find(x => x.key === key)?.count ?? 0;

export default function WmsHomeScreen({warehouseName, warehouseId, onOpen, onLogout}: Props) {
  const [sum, setSum] = useState<WmsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!warehouseId) {
      return;
    }
    setLoading(true);
    try {
      setSum(await wmsApi.summary(warehouseId));
      setError('');
    } catch (e) {
      setError(errorText(e, 'Could not load the work board'));
    } finally {
      setLoading(false);
    }
  }, [warehouseId]);
  useEffect(() => {
    load();
  }, [load]);

  const tiles: {page: WmsPage; title: string; hint: string; count?: number}[] = [
    {page: 'find', title: 'Find', hint: 'Scan anything: order, SKU, bin, carton'},
    {page: 'putaway', title: 'Put away', hint: 'Dock → shelf', count: step(sum, 'inbound', 'putaway')},
    {page: 'pick', title: 'Pick', hint: 'Waves, bin by bin', count: (sum?.risk?.wavesPicking ?? 0) as number},
    {page: 'restock', title: 'Restock', hint: 'Storage → pick shelf', count: step(sum, 'care', 'restock')},
    {page: 'count', title: 'Count', hint: 'Open cycle counts', count: step(sum, 'care', 'count')},
    {page: 'inventory', title: 'Box labels', hint: 'Old inventory lookup'},
  ];

  return (
    <Screen
      title="WMS-NEW"
      subtitle={warehouseName}
      right={
        <TouchableOpacity onPress={onLogout} style={st.signOut}>
          <Text style={st.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      }>
      <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />} keyboardShouldPersistTaps="handled">
        {error ? <Banner kind="bad" text={error} /> : null}
        <View style={st.grid}>
          {tiles.map(t => (
            <TouchableOpacity key={t.page} style={st.tile} onPress={() => onOpen(t.page)} activeOpacity={0.85}>
              <Text style={st.tileTitle}>{t.title}</Text>
              <Text style={st.tileHint}>{t.hint}</Text>
              {t.count !== undefined ? <Text style={[st.tileCount, !t.count && {color: C.muted}]}>{t.count}</Text> : null}
            </TouchableOpacity>
          ))}
        </View>
        {sum ? (
          <View style={s.card}>
            <Text style={st.section}>Today</Text>
            <View style={st.todayRow}>
              <Today label="received" value={sum.today?.receivedUnits} />
              <Today label="put away" value={sum.today?.putawayUnits} />
              <Today label="packed" value={sum.today?.packedOrders} />
              <Today label="shipped" value={sum.today?.shippedOrders} />
            </View>
          </View>
        ) : null}
        {sum && sum.attention?.length ? (
          <View style={s.card}>
            <Text style={st.section}>Needs attention</Text>
            {sum.attention.slice(0, 6).map((a, i) => (
              <View key={i} style={st.att}>
                <View style={[st.dot, {backgroundColor: a.level === 'red' ? C.red : a.level === 'orange' ? '#ff9500' : '#ffcc00'}]} />
                <View style={{flex: 1}}>
                  <Text style={st.attTitle} numberOfLines={1}>
                    {a.title}
                  </Text>
                  <Text style={s.muted} numberOfLines={2}>
                    {a.detail}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function Today({label, value}: {label: string; value?: number}) {
  return (
    <View style={{flex: 1}}>
      <Text style={st.todayNum}>{value ?? 0}</Text>
      <Text style={s.muted}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  signOut: {height: 38, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#ffffff', justifyContent: 'center'},
  signOutText: {color: C.ink, fontWeight: '900'},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  tile: {width: '48%', flexGrow: 1, backgroundColor: C.card, borderRadius: 14, padding: 14, minHeight: 112},
  tileTitle: {fontSize: 20, fontWeight: '900', color: C.label},
  tileHint: {fontSize: 12, color: C.muted, marginTop: 2},
  tileCount: {fontSize: 30, fontWeight: '900', color: C.accent, marginTop: 'auto'},
  section: {fontSize: 16, fontWeight: '900', color: C.label, marginBottom: 8},
  todayRow: {flexDirection: 'row'},
  todayNum: {fontSize: 24, fontWeight: '900', color: C.label},
  att: {flexDirection: 'row', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line},
  dot: {width: 9, height: 9, borderRadius: 5, marginTop: 6},
  attTitle: {fontWeight: '800', color: C.label},
});
