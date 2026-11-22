import React, {useEffect, useState} from 'react';
import {ActivityIndicator, BackHandler, Text, View} from 'react-native';
import InventoryScreen from './InventoryScreen';
import WmsHomeScreen, {type WmsPage} from './wms/WmsHomeScreen';
import FindScreen from './wms/FindScreen';
import PutawayScreen from './wms/PutawayScreen';
import PickScreen from './wms/PickScreen';
import CountScreen from './wms/CountScreen';
import RestockScreen from './wms/RestockScreen';
import {wmsApi, errorText, type WmsWarehouse} from '../api/wms';
import {Btn, C} from '../wms/ui';
import type {BoxLabelInfo} from '../types';

interface Props {
  onBoxLoaded?: (box: BoxLabelInfo) => void;
  onLogout: () => void;
}

/** Home is the WMS-NEW work board; the old box-label inventory lookup is one of its tiles. */
export default function WorkspaceScreen({onLogout}: Props) {
  const [page, setPage] = useState<WmsPage | 'home'>('home');
  const [warehouse, setWarehouse] = useState<WmsWarehouse | null>(null);
  const [error, setError] = useState('');

  const loadWarehouse = async () => {
    setError('');
    try {
      const list = await wmsApi.warehouses();
      setWarehouse(list?.[0] || null);
      if (!list?.length) {
        setError('No warehouse is set up in WMS-NEW');
      }
    } catch (e) {
      setError(errorText(e, 'Could not load the warehouse'));
    }
  };
  useEffect(() => {
    loadWarehouse();
  }, []);

  // Android back key: back to the home board instead of closing the app
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page !== 'home') {
        setPage('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [page]);

  const home = () => setPage('home');
  if (page === 'inventory') {
    return <InventoryScreen onLogout={onLogout} onBack={home} />;
  }
  if (!warehouse) {
    return (
      <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: C.bg, gap: 14}}>
        {error ? (
          <>
            <Text style={{fontSize: 16, color: C.red, textAlign: 'center'}}>{error}</Text>
            <Btn title="Try again" onPress={loadWarehouse} />
            <Btn title="Old inventory lookup" kind="plain" onPress={() => setPage('inventory')} />
            <Btn title="Sign Out" kind="plain" onPress={onLogout} />
          </>
        ) : (
          <ActivityIndicator size="large" color={C.accent} />
        )}
      </View>
    );
  }
  const wid = warehouse.id;
  switch (page) {
    case 'find':
      return <FindScreen warehouseId={wid} onBack={home} />;
    case 'putaway':
      return <PutawayScreen warehouseId={wid} onBack={home} />;
    case 'pick':
      return <PickScreen warehouseId={wid} onBack={home} />;
    case 'count':
      return <CountScreen warehouseId={wid} onBack={home} />;
    case 'restock':
      return <RestockScreen warehouseId={wid} onBack={home} />;
    default:
      return (
        <WmsHomeScreen
          warehouseId={wid}
          warehouseName={`${warehouse.warehouseCode} — ${warehouse.warehouseName}`}
          onOpen={setPage}
          onLogout={onLogout}
        />
      );
  }
}
