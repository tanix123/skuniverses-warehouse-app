import React from 'react';
import {View, Text, Image, StyleSheet} from 'react-native';

interface Props {
  sku: string;
  productName: string;
  upc: string;
  pickingLocation: string;
  mainImageUrl?: string;
}

export default function SkuCard({
  sku,
  productName,
  upc,
  pickingLocation,
  mainImageUrl,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.imageContainer}>
        {mainImageUrl ? (
          <Image
            source={{uri: mainImageUrl}}
            style={styles.image}
            resizeMode="contain"
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>No Image</Text>
          </View>
        )}
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.sku} numberOfLines={1}>
          {sku}
        </Text>
        <Text style={styles.productName} numberOfLines={2}>
          {productName || 'N/A'}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>UPC:</Text>
          <Text style={styles.metaValue}>{upc || 'N/A'}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Location:</Text>
          <Text style={styles.metaValue}>{pickingLocation || 'N/A'}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  imageContainer: {
    width: 100,
    height: 100,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#f5f5f5',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  placeholderText: {
    color: '#bbb',
    fontSize: 12,
  },
  infoContainer: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  sku: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1890ff',
    marginBottom: 4,
  },
  productName: {
    fontSize: 13,
    color: '#555',
    marginBottom: 8,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  metaLabel: {
    fontSize: 12,
    color: '#999',
    width: 65,
  },
  metaValue: {
    fontSize: 12,
    color: '#333',
    flex: 1,
  },
});
