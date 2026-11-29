import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '../context/ThemeContext';
import { StockItem } from '../services/api';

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
          <View style={[styles.exchangeBadge, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.exchangeText, { color: colors.primary }]}>
              {stock.exchange}
            </Text>
          </View>
        </View>
        <Text style={[styles.fullName, { color: colors.textSecondary }]} numberOfLines={1}>
          {stock.name}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
          {stock.ticker} · {stock.sector}
        </Text>
      </View>

      <View style={styles.right}>
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onToggleStar();
          }}
          hitSlop={10}
          accessibilityLabel={
            isStarred ? `Remove ${stock.short_name} from watchlist` : `Save ${stock.short_name} to watchlist`
          }
        >
          <Ionicons
            name={isStarred ? 'star' : 'star-outline'}
            size={20}
            color={isStarred ? '#F59E0B' : colors.textMuted}
          />
        </Pressable>
        <View style={styles.actionRow}>
          <Text style={[styles.currencyTag, { color: colors.textMuted }]}>
            {stock.currency_symbol}
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </View>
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  currencyTag: {
    fontSize: 13,
    fontWeight: '700',
  },
});
