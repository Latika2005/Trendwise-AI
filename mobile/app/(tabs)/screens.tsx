import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { ErrorState } from '../../components/ErrorState';
import { StockListSkeleton } from '../../components/Skeleton';
import { useAppTheme } from '../../context/ThemeContext';
import {
  fetchStockOverview,
  fetchStocks,
  getErrorMessage,
  StockOverviewResponse,
} from '../../services/api';

export default function ScreensTab() {
  const { colors } = useAppTheme();
  const router = useRouter();

  const [overviews, setOverviews] = useState<StockOverviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadScreens = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const stocks = await fetchStocks();
      const results = await Promise.allSettled(
        stocks.map((s) => fetchStockOverview(s.ticker))
      );
      const valid = results
        .filter(
          (r): r is PromiseFulfilledResult<StockOverviewResponse> =>
            r.status === 'fulfilled'
        )
        .map((r) => r.value);

      if (valid.length === 0) {
        throw new Error('Could not load market screen data from the backend.');
      }
      setOverviews(valid);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadScreens(false);
  }, [loadScreens]);

  const bullishStocks = overviews.filter(
    (item) => item.prediction.direction === 'UP'
  );
  const topAccuracy = [...overviews]
    .sort((a, b) => b.metrics.accuracy - a.metrics.accuracy)
    .slice(0, 6);

  const openStock = (ticker: string) => {
    router.push({
      pathname: '/stock/[ticker]',
      params: { ticker },
    });
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadScreens(true)}
          tintColor={colors.brandCyan}
        />
      }
    >
      <View style={styles.headerBlock}>
        <Text style={[styles.title, { color: colors.text }]}>
          Market Screens & Quantitative Scans
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Live algorithmic setups generated across the 50-tree Random Forest models.
        </Text>
      </View>

      {loading ? (
        <StockListSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadScreens(false)} />
      ) : (
        <View style={{ gap: 16 }}>
          {/* Bullish Momentum Screen */}
          <View
            style={[
              styles.screenCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              🚀 Bullish Momentum Screen ({bullishStocks.length})
            </Text>
            <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
              Stocks where the 50-tree Random Forest ensemble leans UP for the next trading session.
            </Text>
            {bullishStocks.length === 0 ? (
              <Text style={[styles.emptyNote, { color: colors.textMuted }]}>
                No stocks currently lean UP on the latest session.
              </Text>
            ) : (
              bullishStocks.map((item) => (
                <Pressable
                  key={item.ticker}
                  onPress={() => openStock(item.ticker)}
                  style={[
                    styles.rowItem,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowName, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.rowTicker, { color: colors.textMuted }]}>
                      {item.ticker}
                    </Text>
                  </View>
                  <View style={[styles.upBadge, { backgroundColor: colors.upSoft }]}>
                    <Text style={[styles.upText, { color: colors.up }]}>
                      ▲ {item.prediction.votes_up}/{item.prediction.n_trees} UP
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
          </View>

          {/* Highest Test Accuracy Screen */}
          <View
            style={[
              styles.screenCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              🎯 Top Test Accuracy Models
            </Text>
            <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
              Ranked by live out-of-sample chronological 20% test-set accuracy.
            </Text>
            {topAccuracy.map((item) => (
              <Pressable
                key={item.ticker}
                onPress={() => openStock(item.ticker)}
                style={[
                  styles.rowItem,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowName, { color: colors.text }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.rowTicker, { color: colors.textMuted }]}>
                    {item.ticker} · {item.prediction.direction} ({item.prediction.confidence.toFixed(1)}%)
                  </Text>
                </View>
                <Text style={[styles.accValue, { color: colors.brandCyan }]}>
                  {item.metrics.accuracy.toFixed(1)}% Acc
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  headerBlock: {
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  screenCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  cardTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 18.5,
  },
  emptyNote: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  rowItem: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowName: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  rowTicker: {
    fontSize: 12,
  },
  upBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  upText: {
    fontSize: 12,
    fontWeight: '800',
  },
  accValue: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
