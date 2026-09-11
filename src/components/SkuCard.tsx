import React from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';

interface Props {
  sku: string;
  productName: string;
  upc: string;
  pickingLocation: string;
  mainImageUrl?: string;
}

const formatValue = (value?: string | null) => value || '-';

export default function SkuCard({
  sku,
  productName,
  upc,
  pickingLocation,
  mainImageUrl,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.imageFrame}>
        {mainImageUrl ? (
          <Image
            source={{uri: mainImageUrl}}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <Text style={styles.imageText}>No Image</Text>
        )}
      </View>

      <View style={styles.content}>
        <Text style={styles.sku}>{sku}</Text>
        <Text style={styles.productName}>{productName}</Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>UPC</Text>
            <Text style={styles.metaValue}>{formatValue(upc)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Location</Text>
            <Text style={styles.metaValue}>{formatValue(pickingLocation)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#e1e7ef',
    shadowColor: '#243044',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
  imageFrame: {
    width: 112,
    height: 112,
    borderRadius: 8,
    backgroundColor: '#edf2f7',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '800',
  },
  content: {
    flex: 1,
    marginLeft: 14,
  },
  sku: {
    color: '#101820',
    fontSize: 22,
    fontWeight: '900',
  },
  productName: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    marginTop: 6,
  },
  metaGrid: {
    marginTop: 12,
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  metaLabel: {
    color: '#7c8798',
    fontSize: 12,
    fontWeight: '900',
  },
  metaValue: {
    flex: 1,
    color: '#101820',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
  },
});
