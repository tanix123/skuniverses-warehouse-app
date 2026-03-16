import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import SkuCard from '../components/SkuCard';
import QuantityEditor from '../components/QuantityEditor';
import {boxLabelApi} from '../api/boxLabel';
import type {BoxLabelInfo, BoxLabelLog} from '../types';

interface Props {
  box: BoxLabelInfo;
  onBack: () => void;
  onBoxUpdated: (box: BoxLabelInfo) => void;
}

export default function BoxDetailScreen({box, onBack, onBoxUpdated}: Props) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const updated = await boxLabelApi.smartLoad(box.boxNumber);
      onBoxUpdated(updated);
    } catch (_) {
      // ignore
    }
    setRefreshing(false);
  }, [box.boxNumber, onBoxUpdated]);

  const handleUpdateQuantity = async (newQty: number) => {
    const updated = await boxLabelApi.updateQuantity(box.boxNumber, newQty);
    onBoxUpdated(updated);
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'OPEN':
        return {bg: '#f6ffed', color: '#52c41a', border: '#b7eb8f'};
      case 'CLOSED':
        return {bg: '#fff2f0', color: '#ff4d4f', border: '#ffa39e'};
      default:
        return {bg: '#fffbe6', color: '#faad14', border: '#ffe58f'};
    }
  };

  const statusStyle = getStatusStyle(box.status);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backIcon}>{'←'}</Text>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Box Detail</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }>
        {/* Box number + status */}
        <View style={styles.boxHeader}>
          <View style={styles.boxHeaderLeft}>
            <Text style={styles.boxNumber}>{box.boxNumber}</Text>
            <View style={styles.areaTag}>
              <Text style={styles.areaTagText}>{box.area || 'HDE'}</Text>
            </View>
          </View>
          <View
            style={[
              styles.statusBadge,
              {backgroundColor: statusStyle.bg, borderColor: statusStyle.border},
            ]}>
            <Text style={[styles.statusText, {color: statusStyle.color}]}>
              {box.status}
            </Text>
          </View>
        </View>

        {/* Product info */}
        <SkuCard
          sku={box.sku}
          productName={box.productName}
          upc={box.upc}
          pickingLocation={box.pickingLocation}
          mainImageUrl={box.mainImageUrl}
        />

        {/* Quantity editor */}
        <QuantityEditor
          currentQty={box.quantity}
          casePack={box.casePack}
          onUpdate={handleUpdateQuantity}
        />

        {/* Box specs */}
        {(box.boxDimension || box.caseWeightLbs) && (
          <View style={styles.specsCard}>
            <Text style={styles.sectionTitle}>Specifications</Text>
            {box.boxDimension && (
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>Dimension</Text>
                <Text style={styles.specValue}>{box.boxDimension}</Text>
              </View>
            )}
            {box.caseWeightLbs && (
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>Weight</Text>
                <Text style={styles.specValue}>{box.caseWeightLbs} lbs</Text>
              </View>
            )}
          </View>
        )}

        {/* Change logs */}
        {box.logs && box.logs.length > 0 && (
          <View style={styles.logsSection}>
            <Text style={styles.sectionTitle}>Change History</Text>
            {box.logs.map((log: BoxLabelLog, idx: number) => {
              const actionColor =
                log.action === 'ADD'
                  ? '#52c41a'
                  : log.action === 'REMOVE'
                    ? '#ff4d4f'
                    : '#1890ff';
              const actionBg =
                log.action === 'ADD'
                  ? '#f6ffed'
                  : log.action === 'REMOVE'
                    ? '#fff2f0'
                    : '#e6f7ff';
              return (
                <View key={log.id || idx} style={styles.logItem}>
                  <View style={styles.logHeader}>
                    <View
                      style={[
                        styles.logActionBadge,
                        {backgroundColor: actionBg},
                      ]}>
                      <Text
                        style={[styles.logActionText, {color: actionColor}]}>
                        {log.action}
                      </Text>
                    </View>
                    <Text style={styles.logTime}>{log.createTime}</Text>
                  </View>
                  <Text style={styles.logQty}>
                    {log.qtyBefore} → {log.qtyAfter}{' '}
                    <Text
                      style={{
                        color: log.qtyChange > 0 ? '#52c41a' : '#ff4d4f',
                      }}>
                      ({log.qtyChange > 0 ? '+' : ''}
                      {log.qtyChange})
                    </Text>
                  </Text>
                  {log.remark && (
                    <Text style={styles.logRemark}>{log.remark}</Text>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f2f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: '#1890ff',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingRight: 8,
  },
  backIcon: {
    color: '#fff',
    fontSize: 20,
    marginRight: 4,
  },
  backText: {
    color: '#fff',
    fontSize: 16,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  headerPlaceholder: {
    width: 60,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  boxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  boxHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  boxNumber: {
    fontSize: 22,
    fontWeight: '700',
    color: '#333',
  },
  areaTag: {
    backgroundColor: '#e6f7ff',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 10,
    borderWidth: 1,
    borderColor: '#91d5ff',
  },
  areaTagText: {
    fontSize: 12,
    color: '#1890ff',
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  specsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  specLabel: {
    fontSize: 14,
    color: '#8c8c8c',
  },
  specValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  logsSection: {
    marginTop: 12,
  },
  logItem: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  logActionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  logActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  logTime: {
    fontSize: 12,
    color: '#999',
  },
  logQty: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  logRemark: {
    fontSize: 12,
    color: '#8c8c8c',
    marginTop: 4,
    fontStyle: 'italic',
  },
});
