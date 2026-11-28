import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ErrorState } from '../../components/ErrorState';
import { PriceVolumeCharts } from '../../components/PriceVolumeCharts';
import { StockDetailSkeleton } from '../../components/Skeleton';
import { useAppTheme } from '../../context/ThemeContext';
import {
  fetchInsight,
  fetchPrediction,
  fetchStockHistory,
  fetchStocks,
  getErrorMessage,
  HistoryRange,
  InsightResponse,
  PredictionResponse,
  StockHistoryResponse,
  StockSummary,
} from '../../services/api';
import { loadWatchlist, toggleWatchlistTicker } from '../../services/watchlist';
import {
  formatPrice,
  formatSignedPercent,
  formatVolume,
} from '../../utils/format';

export default function StockDetailScreen() {
  const { ticker } = useLocalSearchParams<{ ticker: string }>();
  const normalizedTicker = decodeURIComponent(String(ticker || '')).toUpperCase();
  const { colors } = useAppTheme();

  const [range, setRange] = useState<HistoryRange>('3M');
  const [summary, setSummary] = useState<StockSummary | null>(null);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [history, setHistory] = useState<StockHistoryResponse | null>(null);
  const [insight, setInsight] = useState<InsightResponse | null>(null);
  const [isStarred, setIsStarred] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingRange, setLoadingRange] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(
    async (selectedRange: HistoryRange, isRefresh = false) => {
      if (!normalizedTicker) {
        setError('Invalid stock ticker.');
        setLoading(false);
        return;
      }
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const [allStocks, predData, histData, insightData, saved] =
          await Promise.all([
            fetchStocks(),
            fetchPrediction(normalizedTicker),
            fetchStockHistory(normalizedTicker, selectedRange),
            fetchInsight(normalizedTicker),
            loadWatchlist(),
          ]);

        setSummary(
          allStocks.find((item) => item.ticker === normalizedTicker) || null
        );
        setPrediction(predData);
        setHistory(histData);
        setInsight(insightData);
        setIsStarred(saved.includes(normalizedTicker));
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [normalizedTicker]
  );

  useEffect(() => {
    loadAll('3M', false);
  }, [loadAll]);

  const handleRangeChange = async (nextRange: HistoryRange) => {
    if (nextRange === range) {
      return;
    }
    setRange(nextRange);
    setLoadingRange(true);
    try {
      const histData = await fetchStockHistory(normalizedTicker, nextRange);
      setHistory(histData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingRange(false);
    }
  };

  const handleToggleWatchlist = async () => {
    const updated = await toggleWatchlistTicker(normalizedTicker);
    setIsStarred(updated.includes(normalizedTicker));
  };

  const currency = prediction?.currency || summary?.currency || '$';
  const stockName = prediction?.name || summary?.name || normalizedTicker;
  const latestPrice =
    summary?.price ?? prediction?.indicators.close ?? 0;
  const dailyReturnPct =
    summary?.change_percent ?? prediction?.indicators.daily_return ?? 0;
  const isPriceUp = dailyReturnPct >= 0;

  return (
    <>
      <Stack.Screen
        options={{
          title: normalizedTicker || 'Stock Detail',
          headerRight: () => (
            <Pressable
              onPress={handleToggleWatchlist}
              hitSlop={10}
              style={{ marginRight: 4 }}
              accessibilityLabel="Toggle watchlist"
            >
              <Ionicons
                name={isStarred ? 'star' : 'star-outline'}
                size={22}
                color={isStarred ? '#F59E0B' : colors.text}
              />
            </Pressable>
          ),
        }}
      />

      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadAll(range, true)}
            tintColor={colors.primary}
          />
        }
      >
        {loading ? (
          <StockDetailSkeleton />
        ) : error || !prediction ? (
          <View style={styles.errorWrap}>
            <ErrorState
              message={error || 'Prediction data unavailable.'}
              onRetry={() => loadAll(range, false)}
            />
          </View>
        ) : (
          <View style={styles.sections}>
            {/* 1. Header */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.headerTop}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.companyName, { color: colors.text }]}>
                    {stockName}
                  </Text>
                  <Text style={[styles.tickerSub, { color: colors.textMuted }]}>
                    {normalizedTicker} · As of {prediction.as_of_date}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={[styles.bigPrice, { color: colors.text }]}>
                    {formatPrice(latestPrice, currency)}
                  </Text>
                  <View
                    style={[
                      styles.pill,
                      {
                        backgroundColor: isPriceUp
                          ? colors.upSoft
                          : colors.downSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        { color: isPriceUp ? colors.up : colors.down },
                      ]}
                    >
                      {isPriceUp ? '▲' : '▼'}{' '}
                      {formatSignedPercent(dailyReturnPct)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* 2. Prediction Card */}
            {(() => {
              const predUp = prediction.direction === 'UP';
              const predColor = predUp ? colors.up : colors.down;
              const predBg = predUp ? colors.upSoft : colors.downSoft;
              const total = Math.max(1, prediction.total_trees);
              const upPct = (prediction.up_votes / total) * 100;
              const downPct = (prediction.down_votes / total) * 100;

              return (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.predHeader}>
                    <View>
                      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                        NEXT TRADING DAY ESTIMATE
                      </Text>
                      <Text style={[styles.confText, { color: colors.text }]}>
                        {prediction.confidence.toFixed(1)}% confidence
                      </Text>
                    </View>
                    <View style={[styles.directionBadge, { backgroundColor: predBg }]}>
                      <Text style={[styles.directionText, { color: predColor }]}>
                        {prediction.direction} {predUp ? '▲' : '▼'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.voteBarWrap}>
                    <View style={[styles.voteBarTrack, { backgroundColor: colors.surfaceElevated }]}>
                      <View
                        style={{
                          width: `${upPct}%`,
                          height: '100%',
                          backgroundColor: colors.up,
                        }}
                      />
                      <View
                        style={{
                          width: `${downPct}%`,
                          height: '100%',
                          backgroundColor: colors.down,
                        }}
                      />
                    </View>
                    <Text style={[styles.voteLabel, { color: colors.textSecondary }]}>
                      {prediction.up_votes} trees UP · {prediction.down_votes} trees DOWN
                    </Text>
                  </View>
                </View>
              );
            })()}

            {/* 3. Model Metrics Row */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.blockTitle, { color: colors.text }]}>
                Test Set Model Metrics
              </Text>
              <View style={styles.metricsRow}>
                {[
                  { label: 'Accuracy', value: `${prediction.metrics.accuracy.toFixed(1)}%` },
                  { label: 'Precision', value: `${prediction.metrics.precision.toFixed(1)}%` },
                  { label: 'F1 Score', value: `${prediction.metrics.f1.toFixed(1)}%` },
                ].map((metric) => (
                  <View
                    key={metric.label}
                    style={[
                      styles.metricChip,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.metricValue, { color: colors.text }]}>
                      {metric.value}
                    </Text>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                      {metric.label}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={[styles.metricNote, { color: colors.textMuted }]}>
                Chronological 80/20 split ({prediction.metrics.train_samples} train / {prediction.metrics.test_samples} test days)
              </Text>
            </View>

            {/* 4. Indicator Chips */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.blockTitle, { color: colors.text }]}>
                Technical Indicators
              </Text>
              <View style={styles.indicatorsGrid}>
                {[
                  {
                    label: '5-Day SMA',
                    value: formatPrice(prediction.indicators.sma_5, currency),
                  },
                  {
                    label: '10-Day SMA',
                    value: formatPrice(prediction.indicators.sma_10, currency),
                  },
                  {
                    label: '5-Day EMA',
                    value: formatPrice(prediction.indicators.ema_5, currency),
                  },
                  {
                    label: '20-Day EMA',
                    value: formatPrice(prediction.indicators.ema_20, currency),
                  },
                  {
                    label: 'Volume',
                    value: formatVolume(prediction.indicators.volume),
                  },
                  {
                    label: 'Daily Return',
                    value: `${prediction.indicators.daily_return >= 0 ? '▲' : '▼'} ${formatSignedPercent(prediction.indicators.daily_return)}`,
                    color:
                      prediction.indicators.daily_return >= 0
                        ? colors.up
                        : colors.down,
                  },
                ].map((chip) => (
                  <View
                    key={chip.label}
                    style={[
                      styles.indicatorChip,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.indicatorLabel, { color: colors.textMuted }]}>
                      {chip.label}
                    </Text>
                    <Text
                      style={[
                        styles.indicatorValue,
                        { color: chip.color || colors.text },
                      ]}
                    >
                      {chip.value}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* 5 & 6. Price Chart + Volume Chart */}
            {history && (
              <PriceVolumeCharts
                points={history.points}
                currency={currency}
                range={range}
                loadingRange={loadingRange}
                onSelectRange={handleRangeChange}
              />
            )}

            {/* 7. AI Insight Card */}
            {insight && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.insightHeader}>
                  <View style={styles.insightTitleRow}>
                    <Ionicons
                      name="sparkles"
                      size={18}
                      color={colors.primary}
                    />
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      AI Insight
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.geminiBadge,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Text style={[styles.geminiLabel, { color: colors.primary }]}>
                      {insight.source === 'gemini'
                        ? 'Powered by Gemini'
                        : 'Rule-based Fallback'}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.insightText, { color: colors.textSecondary }]}>
                  {insight.text}
                </Text>
              </View>
            )}

            {/* 8. Disclaimer */}
            <View
              style={[
                styles.disclaimerBox,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={colors.textMuted}
              />
              <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
                Educational tool only. Not financial advice. Predictions are estimates from historical price patterns and may be wrong.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 36,
  },
  errorWrap: {
    padding: 16,
  },
  sections: {
    padding: 16,
    gap: 16,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  companyName: {
    fontSize: 20,
    fontWeight: '800',
  },
  tickerSub: {
    fontSize: 13,
    fontWeight: '600',
  },
  bigPrice: {
    fontSize: 22,
    fontWeight: '800',
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  predHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  confText: {
    marginTop: 4,
    fontSize: 21,
    fontWeight: '800',
  },
  directionBadge: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  directionText: {
    fontSize: 20,
    fontWeight: '900',
  },
  voteBarWrap: {
    gap: 8,
  },
  voteBarTrack: {
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  voteLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  sectionBlock: {
    gap: 10,
  },
  blockTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricChip: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 3,
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '800',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricNote: {
    fontSize: 12,
  },
  indicatorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  indicatorChip: {
    width: '48%',
    flexGrow: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  indicatorLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  indicatorValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  insightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  insightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 16.5,
    fontWeight: '700',
  },
  geminiBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  geminiLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  insightText: {
    fontSize: 14.5,
    lineHeight: 22,
  },
  disclaimerBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
