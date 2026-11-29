import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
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
  HistoryPoint,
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

type MatrixFilter = 'ALL' | 'UP' | 'DOWN';

function computeRsi14(points: HistoryPoint[]): number | null {
  const recent = points.slice(-15);
  if (recent.length < 2) {
    return null;
  }
  let gains = 0;
  let losses = 0;
  for (let i = 1; i < recent.length; i += 1) {
    const diff = recent[i].close - recent[i - 1].close;
    if (diff > 0) {
      gains += diff;
    } else {
      losses -= diff;
    }
  }
  const periods = recent.length - 1;
  const avgGain = gains / periods;
  const avgLoss = losses / periods;
  if (avgLoss === 0) {
    return avgGain === 0 ? 50 : 100;
  }
  return 100 - 100 / (1 + avgGain / avgLoss);
}

export default function StockDetailScreen() {
  const { ticker } = useLocalSearchParams<{ ticker: string }>();
  const normalizedTicker = decodeURIComponent(String(ticker || '')).toUpperCase();
  const { colors } = useAppTheme();
  const router = useRouter();

  const [range, setRange] = useState<HistoryRange>('2M');
  const [matrixFilter, setMatrixFilter] = useState<MatrixFilter>('ALL');
  const [overview, setOverview] = useState<StockOverviewResponse | null>(null);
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
    loadAll('2M', false);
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

  const rsi14 = useMemo(
    () => (history ? computeRsi14(history.points) : null),
    [history]
  );

  const matrixRows = useMemo(() => {
    if (!history || history.points.length < 2) {
      return [];
    }
    const pts = history.points;
    const rows = pts
      .slice(1)
      .map((pt, i) => {
        const prev = pts[i];
        const ret = prev.close > 0 ? ((pt.close - prev.close) / prev.close) * 100 : 0;
        const spread = pt.high - pt.low;
        const target = pt.close > prev.close ? 'UP' : 'DOWN';
        return { ...pt, ret, spread, target };
      })
      .reverse();

    const filtered =
      matrixFilter === 'ALL' ? rows : rows.filter((r) => r.target === matrixFilter);
    return filtered.slice(0, 15);
  }, [history, matrixFilter]);

  const currency = overview?.currency_symbol || '$';
  const isPriceUp = (overview?.price.change_percent ?? 0) >= 0;
  const avatarText = normalizedTicker.slice(0, 2);

  return (
    <>
      <Stack.Screen
        options={{
          title: normalizedTicker || 'Stock Dashboard',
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
            tintColor={colors.brandCyan}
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
            {/* Back to Search (Home) */}
            <Pressable
              onPress={() => router.back()}
              style={[
                styles.backBar,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="arrow-back" size={16} color={colors.text} />
              <Text style={[styles.backText, { color: colors.text }]}>
                Back to Search (Home)
              </Text>
            </Pressable>

            {/* 1. Stock Header Banner Card */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.headerTop}>
                <View style={styles.titleLeft}>
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: colors.brandCyan },
                    ]}
                  >
                    <Text style={styles.avatarText}>{avatarText}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.companyName, { color: colors.text }]}>
                      {overview.name}
                    </Text>
                    <Text style={[styles.tickerSub, { color: colors.textMuted }]}>
                      {overview.ticker} • {overview.exchange} • {overview.sector}
                    </Text>
                    <Text style={[styles.sessionSub, { color: colors.textMuted }]}>
                      {overview.data_label} · {overview.latest_session}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.priceRow}>
                <Text style={[styles.bigPrice, { color: colors.text }]}>
                  {formatPrice(overview.price.last, currency)}
                </Text>
                <View
                  style={[
                    styles.pill,
                    {
                      backgroundColor: isPriceUp ? colors.upSoft : colors.downSoft,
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

            {/* 2. Technical Indicators Metric Grid (matching website's 10 cards) */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.blockTitle, { color: colors.text }]}>
                Technical Indicators ({overview.indicators.feature_count} Features)
              </Text>
              <View style={styles.indicatorsGrid}>
                {[
                  {
                    label: 'Latest Close',
                    value: formatPrice(overview.price.last, currency),
                    sub: 'Last Session',
                  },
                  {
                    label: 'Daily Return',
                    value: `${overview.indicators.daily_return >= 0 ? '▲' : '▼'} ${formatSignedPercent(overview.indicators.daily_return)}`,
                    sub: 'Session Change',
                    color:
                      overview.indicators.daily_return >= 0
                        ? colors.up
                        : colors.down,
                  },
                  {
                    label: '5-Day SMA',
                    value: formatPrice(overview.indicators.sma_5, currency),
                    sub: 'Short-term Baseline',
                  },
                  {
                    label: '10-Day SMA',
                    value: formatPrice(overview.indicators.sma_10, currency),
                    sub: 'Intermediate Trend',
                  },
                  {
                    label: '5-Day EMA',
                    value: formatPrice(overview.indicators.ema_5, currency),
                    sub: 'Fast Momentum',
                  },
                  {
                    label: '20-Day EMA',
                    value: formatPrice(overview.indicators.ema_20, currency),
                    sub: 'Trend Baseline',
                  },
                  {
                    label: 'SMA Gap (5 - 10)',
                    value: `${overview.indicators.sma_5 >= overview.indicators.sma_10 ? '+' : ''}${(overview.indicators.sma_5 - overview.indicators.sma_10).toFixed(2)}`,
                    sub: 'SMA 5 − SMA 10',
                  },
                  {
                    label: 'Intraday Spread',
                    value: formatPrice(
                      overview.indicators.session_high -
                        overview.indicators.session_low,
                      currency
                    ),
                    sub: 'High − Low',
                  },
                  {
                    label: 'Volume',
                    value: formatVolume(overview.indicators.volume),
                    sub: 'Shares Traded',
                  },
                  {
                    label: 'RSI (14-Day)',
                    value: rsi14 !== null ? rsi14.toFixed(1) : '—',
                    sub: 'Momentum Gauge',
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
                    <Text style={[styles.indicatorSub, { color: colors.textMuted }]}>
                      {chip.sub}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* 3. Interactive Price & Volume Charts */}
            {history && (
              <PriceVolumeCharts
                points={history.points}
                currency={currency}
                range={range}
                loadingRange={loadingRange}
                onSelectRange={handleRangeChange}
              />
            )}

            {/* 4. Ensemble ML Predictor Card */}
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
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      Ensemble ML Predictor
                    </Text>
                    <View
                      style={[
                        styles.treesBadge,
                        { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <Text style={[styles.treesBadgeText, { color: colors.brandCyan }]}>
                        {pred.n_trees} Decision Trees
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.directionBanner,
                      { backgroundColor: predBg, borderColor: predColor },
                    ]}
                  >
                    <Text style={[styles.directionLabel, { color: colors.textSecondary }]}>
                      Next-Session Predicted Trend
                    </Text>
                    <Text style={[styles.directionMain, { color: predColor }]}>
                      {pred.direction} {predUp ? '↗' : '↘'} ({pred.confidence.toFixed(1)}%)
                    </Text>
                  </View>

                  <View style={styles.voteBarWrap}>
                    <View style={styles.voteLabelsRow}>
                      <Text style={[styles.voteSideLabel, { color: colors.up }]}>
                        {pred.votes_up} UP Trees
                      </Text>
                      <Text style={[styles.voteSideLabel, { color: colors.down }]}>
                        {pred.votes_down} DOWN Trees
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.voteBarTrack,
                        { backgroundColor: colors.down },
                      ]}
                    >
                      <View
                        style={{
                          width: `${upPct}%`,
                          height: '100%',
                          backgroundColor: colors.up,
                        }}
                      />
                    </View>
                    <Text style={[styles.voteSub, { color: colors.textMuted }]}>
                      {upPct.toFixed(0)}% UP vs {downPct.toFixed(0)}% DOWN · {pred.model}
                    </Text>
                  </View>

                  <View style={styles.metricsRow}>
                    {[
                      { label: 'Accuracy', value: `${overview.metrics.accuracy.toFixed(1)}%` },
                      { label: 'Precision', value: `${overview.metrics.precision.toFixed(1)}%` },
                      { label: 'Recall', value: `${overview.metrics.recall.toFixed(1)}%` },
                      { label: 'F1 Score', value: `${overview.metrics.f1.toFixed(1)}%` },
                    ].map((metric) => (
                      <View
                        key={metric.label}
                        style={[
                          styles.metricChip,
                          {
                            backgroundColor: colors.surfaceElevated,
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
              );
            })()}

            {/* 5. Explainable AI Market Summary Card */}
            {insight && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.insightHeader}>
                  <View style={styles.insightTitleRow}>
                    <Ionicons name="sparkles" size={18} color={colors.brandCyan} />
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      AI Market Explainer
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.geminiBadge,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Text style={[styles.geminiLabel, { color: colors.brandCyan }]}>
                      {insight.is_fallback
                        ? 'Rule-based fallback'
                        : `Gemini (${insight.model_name || 'AI'})`}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.takeawayBox,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderLeftColor: colors.brandCyan,
                    },
                  ]}
                >
                  <Text style={[styles.takeawayLabel, { color: colors.brandCyan }]}>
                    EXECUTIVE TAKEAWAY
                  </Text>
                  <Text style={[styles.takeawayText, { color: colors.text }]}>
                    {insight.executive_takeaway}
                  </Text>
                </View>

                <View style={styles.subSection}>
                  <Text style={[styles.subHeading, { color: colors.text }]}>
                    💡 Investor Translation
                  </Text>
                  {insight.explanation_paragraphs.map((para, idx) => (
                    <Text
                      key={idx}
                      style={[styles.insightText, { color: colors.textSecondary }]}
                    >
                      {para}
                    </Text>
                  ))}
                </View>

                <View
                  style={[
                    styles.tipBox,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.brandCyan,
                    },
                  ]}
                >
                  <Text style={[styles.tipTitle, { color: colors.brandCyan }]}>
                    📐 Analyst Rule of Thumb
                  </Text>
                  <Text style={[styles.tipText, { color: colors.text }]}>
                    {insight.analyst_rule_of_thumb}
                  </Text>
                </View>

                <View style={styles.subSection}>
                  <Text style={[styles.subHeading, { color: colors.text }]}>
                    Primary Technical Drivers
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

                <View style={styles.subSection}>
                  <Text style={[styles.subHeading, { color: colors.text }]}>
                    ⚠️ Risk Watchouts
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

            {/* 6. Historical Feature Matrix Table */}
            {matrixRows.length > 0 && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.matrixHeader}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    Historical Feature Matrix
                  </Text>
                  <View style={styles.filterGroup}>
                    {(['ALL', 'UP', 'DOWN'] as MatrixFilter[]).map((flt) => {
                      const active = flt === matrixFilter;
                      return (
                        <Pressable
                          key={flt}
                          onPress={() => setMatrixFilter(flt)}
                          style={[
                            styles.filterChip,
                            {
                              backgroundColor: active
                                ? colors.brandCyan
                                : colors.surfaceElevated,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.filterText,
                              { color: active ? '#FFFFFF' : colors.textSecondary },
                            ]}
                          >
                            {flt}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator>
                  <View>
                    <View
                      style={[
                        styles.tableRow,
                        styles.tableHead,
                        { borderBottomColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.colDate, styles.headCell, { color: colors.textMuted }]}>Date</Text>
                      <Text style={[styles.colNum, styles.headCell, { color: colors.textMuted }]}>Close</Text>
                      <Text style={[styles.colNum, styles.headCell, { color: colors.textMuted }]}>Ret %</Text>
                      <Text style={[styles.colNum, styles.headCell, { color: colors.textMuted }]}>SMA 5</Text>
                      <Text style={[styles.colNum, styles.headCell, { color: colors.textMuted }]}>SMA 10</Text>
                      <Text style={[styles.colNum, styles.headCell, { color: colors.textMuted }]}>EMA 5</Text>
                      <Text style={[styles.colNum, styles.headCell, { color: colors.textMuted }]}>EMA 20</Text>
                      <Text style={[styles.colDir, styles.headCell, { color: colors.textMuted }]}>Session</Text>
                    </View>
                    {matrixRows.map((row) => (
                      <View
                        key={row.date}
                        style={[
                          styles.tableRow,
                          { borderBottomColor: colors.border },
                        ]}
                      >
                        <Text style={[styles.colDate, styles.bodyCell, { color: colors.text }]}>
                          {row.date}
                        </Text>
                        <Text style={[styles.colNum, styles.bodyCell, { color: colors.text }]}>
                          {row.close.toFixed(1)}
                        </Text>
                        <Text
                          style={[
                            styles.colNum,
                            styles.bodyCell,
                            { color: row.ret >= 0 ? colors.up : colors.down },
                          ]}
                        >
                          {formatSignedPercent(row.ret)}
                        </Text>
                        <Text style={[styles.colNum, styles.bodyCell, { color: colors.textSecondary }]}>
                          {row.sma_5 !== null ? row.sma_5.toFixed(1) : '—'}
                        </Text>
                        <Text style={[styles.colNum, styles.bodyCell, { color: colors.textSecondary }]}>
                          {row.sma_10 !== null ? row.sma_10.toFixed(1) : '—'}
                        </Text>
                        <Text style={[styles.colNum, styles.bodyCell, { color: colors.textSecondary }]}>
                          {row.ema_5 !== null ? row.ema_5.toFixed(1) : '—'}
                        </Text>
                        <Text style={[styles.colNum, styles.bodyCell, { color: colors.textSecondary }]}>
                          {row.ema_20 !== null ? row.ema_20.toFixed(1) : '—'}
                        </Text>
                        <Text
                          style={[
                            styles.colDir,
                            styles.bodyCell,
                            {
                              color: row.target === 'UP' ? colors.up : colors.down,
                              fontWeight: '800',
                            },
                          ]}
                        >
                          {row.target}
                        </Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            )}

            {/* 7. Mandatory Disclaimer */}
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
                Educational tool only. Not financial advice. Predictions are probabilistic ML estimates from historical price patterns and may be wrong.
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
  backBar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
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
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  companyName: {
    fontSize: 18,
    fontWeight: '800',
  },
  tickerSub: {
    fontSize: 12,
    fontWeight: '600',
  },
  sessionSub: {
    fontSize: 11.5,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  bigPrice: {
    fontSize: 26,
    fontWeight: '900',
  },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  predHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  treesBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  treesBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  directionBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  directionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  directionMain: {
    fontSize: 22,
    fontWeight: '900',
  },
  voteBarWrap: {
    gap: 6,
  },
  voteLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  voteSideLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  voteBarTrack: {
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  voteSub: {
    fontSize: 12,
  },
  sectionBlock: {
    gap: 10,
  },
  blockTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricChip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  metricLabel: {
    fontSize: 11,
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
    gap: 3,
  },
  indicatorLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  indicatorValue: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  indicatorSub: {
    fontSize: 11,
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
    fontWeight: '800',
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
    gap: 4,
  },
  takeawayLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  takeawayText: {
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 21,
  },
  insightText: {
    fontSize: 14,
    lineHeight: 21,
  },
  subSection: {
    gap: 8,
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
  matrixHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  filterText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  tableHead: {
    paddingBottom: 6,
  },
  headCell: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  bodyCell: {
    fontSize: 12,
  },
  colDate: {
    width: 90,
  },
  colNum: {
    width: 68,
    textAlign: 'right',
    paddingRight: 8,
  },
  colDir: {
    width: 58,
    textAlign: 'center',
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
