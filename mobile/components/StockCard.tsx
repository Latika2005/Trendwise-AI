import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '../context/ThemeContext';
import { StockSummary } from '../services/api';

interface StockCardProps {
  stock: StockItem;
  isStarred: boolean;
  onPress: () => void;
  onToggleStar: () => void;
}

export function StockCard({
  stock,
  isStarred,
  onPress,
  onToggleStar,
}: StockCardProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <View style={styles.left}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {stock.short_name}
          </Text>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleStar();
            }}
            hitSlop={10}
            accessibilityLabel={
              isStarred ? `Remove ${stock.name} from watchlist` : `Save ${stock.name} to watchlist`
            }
          >
            <Ionicons
              name={isStarred ? 'star' : 'star-outline'}
              size={18}
              color={isStarred ? '#F59E0B' : colors.textMuted}
            />
          </Pressable>
        </View>
        <Text style={[styles.ticker, { color: colors.textMuted }]}>{stock.ticker}</Text>
      </View>

      <View style={styles.right}>
        <Text style={[styles.exchange, { color: colors.textSecondary }]}>
          {stock.exchange}
        </Text>
        <Text style={[styles.currency, { color: colors.textMuted }]}>
          {stock.currency} · Analyze
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  left: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 16.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  exchangeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  exchangeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  fullName: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  meta: {
    fontSize: 12,
    fontWeight: '500',
  },
  right: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  exchange: {
    fontSize: 14,
    fontWeight: '700',
  },
  currency: {
    fontSize: 12,
    fontWeight: '600',
  },
});
