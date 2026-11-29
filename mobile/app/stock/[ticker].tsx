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
  fetchStockHistory,
  fetchStockInsight,
  fetchStockOverview,
  getErrorMessage,
  HistoryRange,
  StockHistoryResponse,
  StockInsightResponse,
  StockOverviewResponse,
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
  const [insight, setInsight] = useState<StockInsightResponse | null>(null);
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
        const [ovData, histData, insightData, saved] = await Promise.all([
          fetchStockOverview(normalizedTicker),
          fetchStockHistory(normalizedTicker, selectedRange),
          fetchStockInsight(normalizedTicker),
          loadWatchlist(),
        ]);

        setOverview(ovData);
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
        ) : error || !overview ? (
          <View style={styles.errorWrap}>
            <ErrorState
              message={error || 'Stock overview unavailable.'}
              onRetry={() => loadAll(range, false)}
            />
          </View>
        ) : (
          <View style={styles.sections}>
            {/* 1. Stock Header */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.headerTop}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.companyName, { color: colors.text }]}>
                    {overview.name}
                  </Text>
                  <Text style={[styles.tickerSub, { color: colors.textMuted }]}>
                    {overview.ticker} · {overview.exchange} · {overview.sector}
                  </Text>
                  <Text style={[styles.sessionSub, { color: colors.textMuted }]}>
                    {overview.data_label} · Session {overview.latest_session}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={[styles.bigPrice, { color: colors.text }]}>
                    {formatPrice(overview.price.last, currency)}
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
                      {overview.price.change >= 0 ? '+' : ''}
                      {overview.price.change.toFixed(2)} (
                      {formatSignedPercent(overview.price.change_percent)})
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* 2. Prediction Card */}
            {(() => {
              const pred = overview.prediction;
              const predUp = pred.direction === 'UP';
              const predColor = predUp ? colors.up : colors.down;
              const predBg = predUp ? colors.upSoft : colors.downSoft;
              const total = Math.max(1, pred.n_trees);
              const upPct = (pred.votes_up / total) * 100;
              const downPct = (pred.votes_down / total) * 100;

              return (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.predHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                        {pred.model.toUpperCase()} · {pred.predicts_for.toUpperCase()}
                      </Text>
                      <Text style={[styles.confText, { color: colors.text }]}>
                        {pred.confidence.toFixed(1)}% confidence
                      </Text>
                    </View>
                    <View style={[styles.directionBadge, { backgroundColor: predBg }]}>
                      <Text style={[styles.directionText, { color: predColor }]}>
                        {pred.direction} {predUp ? '▲' : '▼'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.voteBarWrap}>
                    <View
                      style={[
                        styles.voteBarTrack,
                        { backgroundColor: colors.surfaceElevated },
                      ]}
                    >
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
                      {pred.votes_up} trees UP · {pred.votes_down} trees DOWN ({pred.n_trees} trees)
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
                  { label: 'Accuracy', value: `${overview.metrics.accuracy.toFixed(1)}%` },
                  { label: 'Precision', value: `${overview.metrics.precision.toFixed(1)}%` },
                  { label: 'Recall', value: `${overview.metrics.recall.toFixed(1)}%` },
                  { label: 'F1', value: `${overview.metrics.f1.toFixed(1)}%` },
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
                Chronological 80/20 split ({overview.metrics.train_samples} train / {overview.metrics.test_samples} test sessions)
              </Text>
            </View>

            {/* 4. Technical Indicators Grid */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.blockTitle, { color: colors.text }]}>
                Technical Indicators ({overview.indicators.feature_count} Features)
              </Text>
              <View style={styles.indicatorsGrid}>
                {[
                  {
                    label: '5-Day SMA',
                    value: formatPrice(overview.indicators.sma_5, currency),
                  },
                  {
                    label: '10-Day SMA',
                    value: formatPrice(overview.indicators.sma_10, currency),
                  },
                  {
                    label: '5-Day EMA',
                    value: formatPrice(overview.indicators.ema_5, currency),
                  },
                  {
                    label: '20-Day EMA',
                    value: formatPrice(overview.indicators.ema_20, currency),
                  },
                  {
                    label: 'Session High',
                    value: formatPrice(overview.indicators.session_high, currency),
                  },
                  {
                    label: 'Session Low',
                    value: formatPrice(overview.indicators.session_low, currency),
                  },
                  {
                    label: 'Volume',
                    value: formatVolume(overview.indicators.volume),
                  },
                  {
                    label: 'Daily Return',
                    value: `${overview.indicators.daily_return >= 0 ? '▲' : '▼'} ${formatSignedPercent(overview.indicators.daily_return)}`,
                    color:
                      overview.indicators.daily_return >= 0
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

            {/* 5. Price & Volume Charts */}
            {history && (
              <PriceVolumeCharts
                points={history.points}
                currency={currency}
                range={range}
                loadingRange={loadingRange}
                onSelectRange={handleRangeChange}
              />
            )}

            {/* 6. AI Market Summary & Trend Reasoning */}
            {insight && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.insightHeader}>
                  <View style={styles.insightTitleRow}>
                    <Ionicons name="sparkles" size={18} color={colors.primary} />
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      AI Market Summary
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.geminiBadge,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Text style={[styles.geminiLabel, { color: colors.primary }]}>
                      {insight.is_fallback
                        ? 'Rule-based Fallback'
                        : `Powered by Gemini (${insight.model_name || 'AI'})`}
                    </Text>
                  </View>
                </View>

                {/* Executive Takeaway */}
                <View
                  style={[
                    styles.takeawayBox,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderLeftColor: colors.primary,
                    },
                  ]}
                >
                  <Text style={[styles.takeawayText, { color: colors.text }]}>
                    {insight.executive_takeaway}
                  </Text>
                </View>

                {/* Explanation Paragraphs */}
                <View style={{ gap: 10 }}>
                  {insight.explanation_paragraphs.map((para, idx) => (
                    <Text
                      key={idx}
                      style={[styles.insightText, { color: colors.textSecondary }]}
                    >
                      {para}
                    </Text>
                  ))}
                </View>

                {/* Technical Drivers */}
                <View style={styles.subSection}>
                  <Text style={[styles.subHeading, { color: colors.text }]}>
                    Key Technical Drivers
                  </Text>
                  {insight.technical_drivers.map((driver) => {
                    const isPos = driver.sentiment === 'positive';
                    const isNeg = driver.sentiment === 'negative';
                    const badgeColor = isPos
                      ? colors.up
                      : isNeg
                        ? colors.down
                        : '#D97706';
                    const badgeBg = isPos
                      ? colors.upSoft
                      : isNeg
                        ? colors.downSoft
                        : colors.surfaceElevated;
                    const icon = isPos ? '▲' : isNeg ? '▼' : '●';

                    return (
                      <View
                        key={driver.title}
                        style={[
                          styles.driverCard,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <View style={styles.driverTop}>
                          <Text style={[styles.driverTitle, { color: colors.text }]}>
                            {driver.title}
                          </Text>
                          <View
                            style={[styles.sentimentPill, { backgroundColor: badgeBg }]}
                          >
                            <Text style={[styles.sentimentText, { color: badgeColor }]}>
                              {icon} {driver.sentiment.toUpperCase()}
                            </Text>
                          </View>
                        </View>
                        <Text
                          style={[styles.driverDesc, { color: colors.textSecondary }]}
                        >
                          {driver.description}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {/* Analyst Rule of Thumb */}
                <View
                  style={[
                    styles.tipBox,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text style={[styles.tipTitle, { color: colors.primary }]}>
                    Analyst Rule of Thumb
                  </Text>
                  <Text style={[styles.tipText, { color: colors.text }]}>
                    {insight.analyst_rule_of_thumb}
                  </Text>
                </View>

                {/* Risk Watchouts */}
                <View style={styles.subSection}>
                  <Text style={[styles.subHeading, { color: colors.text }]}>
                    Risk Watchouts
                  </Text>
                  {insight.risk_watchouts.map((risk, idx) => (
                    <View key={idx} style={styles.riskRow}>
                      <Text style={[styles.riskBullet, { color: colors.down }]}>•</Text>
                      <Text
                        style={[styles.riskText, { color: colors.textSecondary }]}
                      >
                        {risk}
                      </Text>
                    </View>
                  ))}
                </View>

                <Text style={[styles.sessionsNote, { color: colors.textMuted }]}>
                  Analysed {insight.sessions_analyzed} historical sessions · As of {insight.as_of_date}
                </Text>
              </View>
            )}

            {/* 7. Disclaimer */}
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
                Educational tool only. Not financial advice. Predictions are statistical estimates from historical price patterns and may be wrong.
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
    gap: 14,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  companyName: {
    fontSize: 19,
    fontWeight: '800',
  },
  tickerSub: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  sessionSub: {
    fontSize: 12,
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
    fontSize: 12.5,
    fontWeight: '700',
  },
  predHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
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
    gap: 8,
  },
  metricChip: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 3,
  },
  metricValue: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  metricLabel: {
    fontSize: 11.5,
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
    fontSize: 15.5,
    fontWeight: '700',
  },
  insightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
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
  takeawayBox: {
    borderLeftWidth: 4,
    borderRadius: 10,
    padding: 12,
  },
  takeawayText: {
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 21,
  },
  insightText: {
    fontSize: 14.5,
    lineHeight: 22,
  },
  subSection: {
    gap: 8,
    marginTop: 4,
  },
  subHeading: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  driverCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  driverTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  driverTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  sentimentPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  sentimentText: {
    fontSize: 11,
    fontWeight: '700',
  },
  driverDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  tipBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  tipTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  tipText: {
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  riskRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  riskBullet: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  riskText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  sessionsNote: {
    fontSize: 12,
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
