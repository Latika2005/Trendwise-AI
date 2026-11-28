import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ErrorState } from '../../components/ErrorState';
import { StockListSkeleton } from '../../components/Skeleton';
import { StockCard } from '../../components/StockCard';
import { useAppTheme } from '../../context/ThemeContext';
import { fetchStocks, getErrorMessage, StockItem } from '../../services/api';
import { loadWatchlist, toggleWatchlistTicker } from '../../services/watchlist';

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();

  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const [stockRows, savedTickers] = await Promise.all([
        fetchStocks(),
        loadWatchlist(),
      ]);
      setStocks(stockRows);
      setWatchlist(savedTickers);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadWatchlist().then(setWatchlist);
      if (stocks.length === 0) {
        loadData(false);
      }
    }, [loadData, stocks.length])
  );

  const filteredStocks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return stocks;
    }
    return stocks.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.short_name.toLowerCase().includes(q) ||
        item.ticker.toLowerCase().includes(q)
    );
  }, [stocks, query]);

  const handleToggleStar = async (ticker: string) => {
    const updated = await toggleWatchlistTicker(ticker);
    setWatchlist(updated);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.headerBlock}>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Tap any stock to inspect Random Forest predictions, charts & AI insights
        </Text>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by company or ticker (e.g. Reliance, AAPL)..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Ionicons
              name="close-circle"
              size={18}
              color={colors.textMuted}
              onPress={() => setQuery('')}
            />
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.listContent}>
          <StockListSkeleton />
        </View>
      ) : error ? (
        <View style={styles.listContent}>
          <ErrorState message={error} onRetry={() => loadData(false)} />
        </View>
      ) : (
        <FlatList
          data={filteredStocks}
          keyExtractor={(item) => item.ticker}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <StockCard
              stock={item}
              isStarred={watchlist.includes(item.ticker)}
              onPress={() =>
                router.push({
                  pathname: '/stock/[ticker]',
                  params: { ticker: item.ticker },
                })
              }
              onToggleStar={() => handleToggleStar(item.ticker)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No stocks match "{query}".
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBlock: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
  },
});
