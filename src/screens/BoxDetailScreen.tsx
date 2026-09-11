import React, {useCallback, useState} from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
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

const formatValue = (value?: string | number | null, suffix = '') => {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  return `${value}${suffix}`;
};

const getStatusBadgeStyle = (status: string) => {
  switch (status) {
    case 'OPEN':
      return styles.statusOpen;
    case 'CLOSED':
      return styles.statusClosed;
    default:
      return styles.statusDraft;
  }
};

const getStatusTextStyle = (status: string) => {
  switch (status) {
    case 'OPEN':
      return styles.statusOpenText;
    case 'CLOSED':
      return styles.statusClosedText;
    default:
      return styles.statusDraftText;
  }
};

const getActionBadgeStyle = (action: string) => {
  switch (action) {
    case 'ADD':
      return styles.actionAdd;
    case 'REMOVE':
      return styles.actionRemove;
    default:
      return styles.actionDefault;
  }
};

const getActionTextStyle = (action: string) => {
  switch (action) {
    case 'ADD':
      return styles.actionAddText;
    case 'REMOVE':
      return styles.actionRemoveText;
    default:
      return styles.actionDefaultText;
  }
};

const getQtyChangeStyle = (qtyChange: number) =>
  qtyChange > 0 ? styles.logQtyPositive : styles.logQtyNegative;

function SpecRow({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.specRow}>
      <Text style={styles.specLabel}>{label}</Text>
      <Text style={styles.specValue}>{value}</Text>
    </View>
  );
}

export default function BoxDetailScreen({box, onBack, onBoxUpdated}: Props) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const updated = await boxLabelApi.smartLoad(box.boxNumber);
      onBoxUpdated(updated);
    } catch {
      // Keep the current box visible when refresh fails.
    }
    setRefreshing(false);
  }, [box.boxNumber, onBoxUpdated]);

  const handleUpdateQuantity = async (newQty: number) => {
    const updated = await boxLabelApi.updateQuantity(box.boxNumber, newQty);
    onBoxUpdated(updated);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          activeOpacity={0.82}>
          <Text style={styles.backArrow}>{'<'}</Text>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Box Detail</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }>
        <View style={styles.boxBanner}>
          <View style={styles.boxIdentity}>
            <Text style={styles.boxLabel}>Box Number</Text>
            <Text style={styles.boxNumber}>{box.boxNumber}</Text>
          </View>
          <View style={styles.badgeGroup}>
            <View style={styles.areaBadge}>
              <Text style={styles.areaText}>{box.area || 'HDE'}</Text>
            </View>
            <View style={[styles.statusBadge, getStatusBadgeStyle(box.status)]}>
              <Text style={[styles.statusText, getStatusTextStyle(box.status)]}>
                {box.status}
              </Text>
            </View>
          </View>
        </View>

        <SkuCard
          sku={box.sku}
          productName={box.productName}
          upc={box.upc}
          pickingLocation={box.pickingLocation}
          mainImageUrl={box.mainImageUrl}
        />

        <QuantityEditor
          currentQty={box.quantity}
          casePack={box.casePack}
          onUpdate={handleUpdateQuantity}
        />

        <View style={styles.specPanel}>
          <Text style={styles.sectionTitle}>Specifications</Text>
          <SpecRow label="Dimension" value={formatValue(box.boxDimension)} />
          <SpecRow
            label="Weight"
            value={formatValue(box.caseWeightLbs, ' lbs')}
          />
          <SpecRow label="Created" value={formatValue(box.createTime)} />
        </View>

        {box.logs && box.logs.length > 0 ? (
          <View style={styles.historySection}>
            <Text style={styles.sectionTitle}>Change History</Text>
            {box.logs.map((log: BoxLabelLog, idx: number) => (
              <View key={log.id || idx} style={styles.logItem}>
                <View style={styles.logHeader}>
                  <View
                    style={[styles.actionBadge, getActionBadgeStyle(log.action)]}>
                    <Text
                      style={[
                        styles.actionText,
                        getActionTextStyle(log.action),
                      ]}>
                      {log.action}
                    </Text>
                  </View>
                  <Text style={styles.logTime}>{log.createTime}</Text>
                </View>
                <Text style={styles.logQty}>
                  {log.qtyBefore} {'->'} {log.qtyAfter}{' '}
                  <Text style={getQtyChangeStyle(log.qtyChange)}>
                    ({log.qtyChange > 0 ? '+' : ''}
                    {log.qtyChange})
                  </Text>
                </Text>
                {log.remark ? (
                  <Text style={styles.logRemark}>{log.remark}</Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
  },
  header: {
    height: 74,
    paddingHorizontal: 16,
    paddingTop: 14,
    backgroundColor: '#101820',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 86,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backArrow: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
    marginRight: 6,
  },
  backText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },
  headerSpacer: {
    width: 86,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  boxBanner: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e1e7ef',
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  boxIdentity: {
    flex: 1,
  },
  boxLabel: {
    color: '#7c8798',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  boxNumber: {
    color: '#101820',
    fontSize: 25,
    fontWeight: '900',
    marginTop: 4,
  },
  badgeGroup: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
  },
  areaBadge: {
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    backgroundColor: '#eaf2ff',
  },
  areaText: {
    color: '#1463ff',
    fontSize: 12,
    fontWeight: '900',
  },
  statusBadge: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '900',
  },
  statusOpen: {
    backgroundColor: '#e8f8ef',
    borderColor: '#bde8cf',
  },
  statusOpenText: {
    color: '#0f7a4f',
  },
  statusClosed: {
    backgroundColor: '#fff0f0',
    borderColor: '#ffc9c9',
  },
  statusClosedText: {
    color: '#c24141',
  },
  statusDraft: {
    backgroundColor: '#fff7df',
    borderColor: '#f4dd98',
  },
  statusDraftText: {
    color: '#9a6500',
  },
  specPanel: {
    marginTop: 12,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e1e7ef',
  },
  sectionTitle: {
    color: '#101820',
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 10,
  },
  specRow: {
    minHeight: 42,
    borderTopWidth: 1,
    borderTopColor: '#eef2f7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  specLabel: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '800',
  },
  specValue: {
    color: '#101820',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
    flex: 1,
  },
  historySection: {
    marginTop: 14,
  },
  logItem: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e1e7ef',
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  actionBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  actionText: {
    fontSize: 11,
    fontWeight: '900',
  },
  actionAdd: {
    backgroundColor: '#e8f8ef',
  },
  actionAddText: {
    color: '#0f7a4f',
  },
  actionRemove: {
    backgroundColor: '#fff0f0',
  },
  actionRemoveText: {
    color: '#c24141',
  },
  actionDefault: {
    backgroundColor: '#eaf2ff',
  },
  actionDefaultText: {
    color: '#1463ff',
  },
  logTime: {
    color: '#7c8798',
    fontSize: 12,
    fontWeight: '700',
  },
  logQty: {
    color: '#101820',
    fontSize: 15,
    fontWeight: '900',
  },
  logQtyPositive: {
    color: '#0f7a4f',
  },
  logQtyNegative: {
    color: '#c24141',
  },
  logRemark: {
    color: '#64748b',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    fontWeight: '700',
  },
});
