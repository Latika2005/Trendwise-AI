import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ErrorState } from '../../components/ErrorState';
import { StockListSkeleton } from '../../components/Skeleton';
import { StockCard } from '../../components/StockCard';
import { useAppTheme } from '../../context/ThemeContext';
import { fetchStocks, getErrorMessage, StockSummary } from '../../services/api';
import { loadWatchlist, toggleWatchlistTicker } from '../../services/watchlist';

export default function WatchlistScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();

  const [stocks, setStocks] = useState<StockSummary[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([]);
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

  const savedStocks = useMemo(
    () => stocks.filter((s) => watchlist.includes(s.ticker)),
    [stocks, watchlist]
  );

  const handleToggleStar = async (ticker: string) => {
    const updated = await toggleWatchlistTicker(ticker);
    setWatchlist(updated);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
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
          data={savedStocks}
          keyExtractor={(item) => item.ticker}
          contentContainerStyle={[
            styles.listContent,
            savedStocks.length === 0 ? { flexGrow: 1, justifyContent: 'center' } : undefined,
          ]}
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
              isStarred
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
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="star-outline" size={34} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Your watchlist is empty
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Tap the star icon on any stock in Home or Stock Detail to save it on your device.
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
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
