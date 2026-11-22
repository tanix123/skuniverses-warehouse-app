import React, {useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {inventoryApi} from '../api/inventory';
import type {InventoryLookupResult, WarehouseLocation} from '../types';

interface Props {
  onLogout?: () => void;
  /** back to the WMS-NEW home board */
  onBack?: () => void;
}

interface MetricProps {
  label: string;
  value: string;
  tone: 'ink' | 'green' | 'amber' | 'blue';
}

const WAREHOUSE_NAME = 'HDE';
const STATUS_BAR_HEIGHT = StatusBar.currentHeight || 0;

const numberText = (value?: number | null) =>
  value === null || value === undefined ? '-' : String(value);

const textValue = (value?: string | null) => value || '-';

const valueOrZero = (value?: number | null) =>
  value === null || value === undefined ? 0 : value;

const sumLocations = (
  locations: WarehouseLocation[],
  key: 'totalStock' | 'availableInventory' | 'lockedInventory',
) =>
  locations.reduce((sum, item) => {
    const value = item[key];
    return sum + (typeof value === 'number' ? value : 0);
  }, 0);

function MetricTile({label, value, tone}: MetricProps) {
  return (
    <View style={[styles.metricTile, metricTone[tone]]}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

interface LocationCardProps {
  item: WarehouseLocation;
  maxStock: number;
}

function LocationCard({item, maxStock}: LocationCardProps) {
  const total = valueOrZero(item.totalStock);
  const available =
    item.availableInventory === null || item.availableInventory === undefined
      ? total
      : item.availableInventory;
  const locked = item.lockedInventory;
  const fillPercent = maxStock > 0 ? Math.max((total / maxStock) * 100, 6) : 6;
  const fillWidth = `${fillPercent}%` as `${number}%`;
  const sourceText = item.source === 'picking' ? 'DEFAULT PICK' : 'WMS';

  return (
    <View style={styles.locationCard}>
      <View style={styles.locationTop}>
        <View style={styles.locationIdentity}>
          <Text style={styles.locationCode} numberOfLines={1}>
            {textValue(item.location)}
          </Text>
          <Text style={styles.locationMeta} numberOfLines={1}>
            {WAREHOUSE_NAME} / {textValue(item.area)}
          </Text>
        </View>
        <View style={styles.locationQtyBox}>
          <Text style={styles.locationQty}>{numberText(total)}</Text>
          <Text style={styles.locationQtyLabel}>TOTAL</Text>
        </View>
      </View>

      <View style={styles.stockTrack}>
        <View style={[styles.stockFill, {width: fillWidth}]} />
      </View>

      <View style={styles.locationFooter}>
        <View style={styles.miniStat}>
          <Text style={styles.miniLabel}>AVAILABLE</Text>
          <Text style={styles.miniValue}>{numberText(available)}</Text>
        </View>
        <View style={styles.miniStat}>
          <Text style={styles.miniLabel}>LOCKED</Text>
          <Text style={styles.miniValue}>{numberText(locked)}</Text>
        </View>
        <View style={styles.sourcePill}>
          <Text style={styles.sourceText}>{sourceText}</Text>
        </View>
      </View>
    </View>
  );
}

export default function InventoryScreen({onLogout, onBack}: Props) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<InventoryLookupResult | null>(null);

  const handleSearch = async (nextQuery = query) => {
    const input = nextQuery.trim();
    if (!input || loading) {
      return;
    }

    setLoading(true);
    try {
      const next = await inventoryApi.lookup(input);
      setResult(next);
      setQuery(input);
    } catch (error: any) {
      const msg =
        error.response?.data?.msg ||
        error.message ||
        'Inventory lookup failed';
      Alert.alert('Inventory Lookup', msg);
    } finally {
      setLoading(false);
    }
  };

  const viewModel = useMemo(() => {
    if (!result) {
      return null;
    }

    const rawLocations = [...result.locations].sort(
      (left, right) =>
        valueOrZero(right.totalStock) - valueOrZero(left.totalStock),
    );
    const locationTotal = sumLocations(rawLocations, 'totalStock');
    const fallbackTotal =
      result.detail?.hdeTotalStock ?? result.summary?.hdeTotalStock ?? null;
    const total = locationTotal > 0 ? locationTotal : valueOrZero(fallbackTotal);
    const availableTotal = sumLocations(rawLocations, 'availableInventory');
    const lockedTotal = sumLocations(rawLocations, 'lockedInventory');
    const imageUrl =
      result.detail?.mainImageUrl || result.summary?.mainImageUrl || null;
    const locationProductName = rawLocations.find(item => item.productName)
      ?.productName;
    const productName =
      result.detail?.description ||
      result.summary?.description ||
      result.boxInfo?.productName ||
      locationProductName ||
      'Warehouse item';

    return {
      locations: rawLocations,
      total,
      available:
        availableTotal > 0 || total === 0
          ? availableTotal
          : valueOrZero(fallbackTotal),
      locked: lockedTotal,
      imageUrl,
      productName,
      sku: result.sku,
      upc: result.detail?.upc || result.boxInfo?.barcode || null,
      maxStock: Math.max(
        ...rawLocations.map(item => valueOrZero(item.totalStock)),
        0,
      ),
    };
  }, [result]);

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#101820"
        translucent={false}
      />
      <View pointerEvents="none" style={styles.statusBackdrop} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.brandCopy}>
              {onBack ? (
                <TouchableOpacity onPress={onBack} hitSlop={12}>
                  <Text style={styles.backText}>‹ Back</Text>
                </TouchableOpacity>
              ) : null}
              <Text style={styles.kicker}>SKUNIVERSES WMS</Text>
              <Text style={styles.title}>Warehouse Inventory</Text>
            </View>
            {onLogout ? (
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={onLogout}
                activeOpacity={0.82}>
                <Text style={styles.logoutText}>Sign Out</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.headerStats}>
            <View>
              <Text style={styles.headerLabel}>Current Query</Text>
              <Text style={styles.headerValue} numberOfLines={1}>
                {viewModel?.sku || 'SKU / UPC / Barcode'}
              </Text>
            </View>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          </View>
        </View>

        <View style={styles.searchPanel}>
          <Text style={styles.searchTitle}>Inventory Lookup</Text>
          <View style={styles.searchRow}>
            <TextInput
              style={styles.searchInput}
              placeholder="Enter SKU / UPC / Barcode"
              placeholderTextColor="#8b95a5"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => handleSearch()}
              autoCapitalize="characters"
              returnKeyType="search"
            />
            <TouchableOpacity
              style={[styles.searchButton, loading && styles.disabledButton]}
              disabled={loading}
              onPress={() => handleSearch()}
              activeOpacity={0.84}>
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.searchButtonText}>Find</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {viewModel ? (
          <>
            <View style={styles.productPanel}>
              <View style={styles.imageFrame}>
                {viewModel.imageUrl ? (
                  <Image
                    source={{uri: viewModel.imageUrl}}
                    style={styles.productImage}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={styles.imageFallback}>SKU</Text>
                )}
              </View>

              <View style={styles.productCopy}>
                <View style={styles.skuRow}>
                  <Text style={styles.skuText} numberOfLines={1}>
                    {viewModel.sku}
                  </Text>
                  <View style={styles.warehousePill}>
                    <Text style={styles.warehousePillText}>
                      {WAREHOUSE_NAME}
                    </Text>
                  </View>
                </View>
                <Text style={styles.productName} numberOfLines={3}>
                  {viewModel.productName}
                </Text>
                <Text style={styles.upcText} numberOfLines={1}>
                  UPC {textValue(viewModel.upc)}
                </Text>
              </View>
            </View>

            <View style={styles.totalPanel}>
              <View>
                <Text style={styles.totalLabel}>On-Hand Total</Text>
                <Text style={styles.totalValue}>{numberText(viewModel.total)}</Text>
              </View>
              <View style={styles.totalSide}>
                <Text style={styles.totalSideLabel}>Locations</Text>
                <Text style={styles.totalSideValue}>
                  {numberText(viewModel.locations.length)}
                </Text>
              </View>
            </View>

            <View style={styles.metricGrid}>
              <MetricTile
                label="Available"
                value={numberText(viewModel.available)}
                tone="green"
              />
              <MetricTile
                label="Locked"
                value={numberText(viewModel.locked)}
                tone="amber"
              />
              <MetricTile label="Warehouse" value={WAREHOUSE_NAME} tone="blue" />
              <MetricTile label="SKU" value={viewModel.sku} tone="ink" />
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Storage Locations</Text>
              <Text style={styles.sectionCount}>
                {numberText(viewModel.locations.length)}
              </Text>
            </View>

            {viewModel.locations.length > 0 ? (
              viewModel.locations.map((item, index) => (
                <LocationCard
                  key={`${item.id || item.location || 'location'}-${index}`}
                  item={item}
                  maxStock={viewModel.maxStock}
                />
              ))
            ) : (
              <View style={styles.noLocationPanel}>
                <Text style={styles.noLocationTitle}>No location records</Text>
                <Text style={styles.noLocationValue}>
                  HDE total stock {numberText(viewModel.total)}
                </Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptyPanel}>
            <View style={styles.emptyMark}>
              <Text style={styles.emptyMarkText}>INV</Text>
            </View>
            <Text style={styles.emptyTitle}>Ready to Search</Text>
            <Text style={styles.emptyHint}>SKU / UPC / Barcode</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#eef1f5',
  },
  statusBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: STATUS_BAR_HEIGHT,
    backgroundColor: '#101820',
    zIndex: 10,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 28,
  },
  header: {
    backgroundColor: '#101820',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 42,
  },
  headerRow: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandCopy: {
    flex: 1,
  },
  kicker: {
    color: '#6ee7c8',
    fontSize: 12,
    fontWeight: '900',
  },
  title: {
    color: '#ffffff',
    fontSize: 31,
    fontWeight: '900',
    marginTop: 3,
  },
  backText: {
    color: '#6ee7c8',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  logoutButton: {
    width: 86,
    height: 42,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    color: '#101820',
    fontSize: 13,
    fontWeight: '900',
  },
  headerStats: {
    marginTop: 18,
    minHeight: 62,
    borderRadius: 8,
    backgroundColor: '#1c2633',
    borderWidth: 1,
    borderColor: '#2b394a',
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLabel: {
    color: '#9aa9ba',
    fontSize: 12,
    fontWeight: '800',
  },
  headerValue: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 3,
    maxWidth: 230,
  },
  liveBadge: {
    minWidth: 72,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#233246',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3ee39f',
    marginRight: 7,
  },
  liveText: {
    color: '#dffcf1',
    fontSize: 12,
    fontWeight: '900',
  },
  searchPanel: {
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    padding: 14,
    borderWidth: 1,
    borderColor: '#dfe5ee',
    shadowColor: '#101820',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 7,
  },
  searchTitle: {
    color: '#101820',
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 11,
  },
  searchRow: {
    height: 54,
    flexDirection: 'row',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    height: 54,
    borderWidth: 1,
    borderColor: '#cfd8e4',
    borderRadius: 8,
    paddingHorizontal: 14,
    backgroundColor: '#f7f9fc',
    color: '#101820',
    fontSize: 15,
    fontWeight: '800',
  },
  searchButton: {
    width: 78,
    height: 54,
    borderRadius: 8,
    backgroundColor: '#ff6b35',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.62,
  },
  searchButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },
  productPanel: {
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    padding: 14,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#dfe5ee',
  },
  imageFrame: {
    width: 96,
    height: 112,
    borderRadius: 8,
    backgroundColor: '#e9eef5',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  imageFallback: {
    color: '#64748b',
    fontSize: 18,
    fontWeight: '900',
  },
  productCopy: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  skuRow: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  skuText: {
    flex: 1,
    color: '#101820',
    fontSize: 24,
    fontWeight: '900',
  },
  warehousePill: {
    minWidth: 56,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#e6fbf3',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  warehousePillText: {
    color: '#08785b',
    fontSize: 12,
    fontWeight: '900',
  },
  productName: {
    color: '#334155',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    marginTop: 7,
  },
  upcText: {
    color: '#7b8796',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 8,
  },
  totalPanel: {
    marginHorizontal: 16,
    marginTop: 12,
    minHeight: 118,
    borderRadius: 8,
    backgroundColor: '#172033',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabel: {
    color: '#aebdd0',
    fontSize: 13,
    fontWeight: '900',
  },
  totalValue: {
    color: '#ffffff',
    fontSize: 48,
    fontWeight: '900',
    marginTop: 2,
  },
  totalSide: {
    width: 96,
    height: 84,
    borderRadius: 8,
    backgroundColor: '#ff6b35',
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalSideLabel: {
    color: '#ffe3d6',
    fontSize: 12,
    fontWeight: '900',
  },
  totalSideValue: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '900',
    marginTop: 2,
  },
  metricGrid: {
    marginHorizontal: 16,
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricTile: {
    width: '48.5%',
    minHeight: 84,
    borderRadius: 8,
    padding: 13,
    borderWidth: 1,
  },
  metricLabel: {
    color: '#66758a',
    fontSize: 12,
    fontWeight: '900',
  },
  metricValue: {
    color: '#101820',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 9,
  },
  sectionHeader: {
    marginHorizontal: 16,
    marginTop: 18,
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: '#101820',
    fontSize: 20,
    fontWeight: '900',
  },
  sectionCount: {
    minWidth: 34,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#101820',
    color: '#ffffff',
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 14,
    fontWeight: '900',
    overflow: 'hidden',
  },
  locationCard: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    padding: 14,
    borderWidth: 1,
    borderColor: '#dde5ef',
  },
  locationTop: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  locationIdentity: {
    flex: 1,
  },
  locationCode: {
    color: '#101820',
    fontSize: 24,
    fontWeight: '900',
  },
  locationMeta: {
    color: '#6b7788',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 3,
  },
  locationQtyBox: {
    width: 76,
    height: 54,
    borderRadius: 8,
    backgroundColor: '#eef7ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationQty: {
    color: '#0f5fb8',
    fontSize: 21,
    fontWeight: '900',
  },
  locationQtyLabel: {
    color: '#4f6f92',
    fontSize: 11,
    fontWeight: '900',
  },
  stockTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#edf1f6',
    overflow: 'hidden',
    marginTop: 12,
  },
  stockFill: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#34d399',
  },
  locationFooter: {
    minHeight: 38,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  miniStat: {
    minWidth: 72,
  },
  miniLabel: {
    color: '#7b8796',
    fontSize: 11,
    fontWeight: '900',
  },
  miniValue: {
    color: '#101820',
    fontSize: 16,
    fontWeight: '900',
    marginTop: 1,
  },
  sourcePill: {
    marginLeft: 'auto',
    height: 28,
    borderRadius: 7,
    backgroundColor: '#f4f0ff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
  },
  sourceText: {
    color: '#6d4bd1',
    fontSize: 11,
    fontWeight: '900',
  },
  noLocationPanel: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dde5ef',
    padding: 18,
  },
  noLocationTitle: {
    color: '#101820',
    fontSize: 18,
    fontWeight: '900',
  },
  noLocationValue: {
    color: '#66758a',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 6,
  },
  emptyPanel: {
    marginHorizontal: 16,
    marginTop: 18,
    minHeight: 260,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dde5ef',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyMark: {
    width: 92,
    height: 92,
    borderRadius: 8,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyMarkText: {
    color: '#6ee7c8',
    fontSize: 22,
    fontWeight: '900',
  },
  emptyTitle: {
    color: '#101820',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 18,
  },
  emptyHint: {
    color: '#7b8796',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 6,
  },
});

const metricTone = StyleSheet.create({
  ink: {
    backgroundColor: '#f8fafc',
    borderColor: '#d8e0eb',
  },
  green: {
    backgroundColor: '#e9fbf2',
    borderColor: '#b9e8ce',
  },
  amber: {
    backgroundColor: '#fff6df',
    borderColor: '#f1d892',
  },
  blue: {
    backgroundColor: '#eaf4ff',
    borderColor: '#bdd9ff',
  },
});
