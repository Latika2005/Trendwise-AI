import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '../context/ThemeContext';
import { StockSummary } from '../services/api';
import { formatPrice, formatSignedPercent } from '../utils/format';

interface StockCardProps {
  stock: StockSummary;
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
  const isUp = stock.change >= 0;
  const badgeColor = isUp ? colors.up : colors.down;
  const badgeBg = isUp ? colors.upSoft : colors.downSoft;
  const arrow = isUp ? '▲' : '▼';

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
            {stock.name}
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
        <Text style={[styles.price, { color: colors.text }]}>
          {formatPrice(stock.price, stock.currency)}
        </Text>
        <View style={[styles.changeBadge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.changeText, { color: badgeColor }]}>
            {arrow} {formatSignedPercent(stock.change_percent)}
          </Text>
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
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  left: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  ticker: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  right: {
    alignItems: 'flex-end',
    gap: 5,
  },
  price: {
    fontSize: 17,
    fontWeight: '700',
  },
  changeBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  changeText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
