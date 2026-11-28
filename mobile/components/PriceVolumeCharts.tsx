import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import type { DataSet } from 'gifted-charts-core';

import { useAppTheme } from '../context/ThemeContext';
import { HistoryPoint, HistoryRange } from '../services/api';
import { formatShortDate, formatVolume } from '../utils/format';

interface PriceVolumeChartsProps {
  points: HistoryPoint[];
  currency: string;
  range: HistoryRange;
  loadingRange: boolean;
  onSelectRange: (range: HistoryRange) => void;
}

type OverlayKey = 'sma_5' | 'sma_10' | 'ema_5' | 'ema_20';

const RANGES: HistoryRange[] = ['1M', '2M', 'ALL'];

export function PriceVolumeCharts({
  points,
  currency,
  range,
  loadingRange,
  onSelectRange,
}: PriceVolumeChartsProps) {
  const { colors } = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();

  const [overlays, setOverlays] = useState<Record<OverlayKey, boolean>>({
    sma_5: true,
    sma_10: false,
    ema_5: false,
    ema_20: true,
  });

  const toggleOverlay = (key: OverlayKey) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const chartWidth = Math.max(220, screenWidth - 110);

  // Downsample long ALL history (~1200 points) to ~90 evenly spaced points so SVG rendering stays fast on mobile.
  const sampledPoints = useMemo(() => {
    if (points.length <= 90) {
      return points;
    }
    const step = Math.ceil(points.length / 90);
    return points.filter(
      (_, idx) => idx % step === 0 || idx === points.length - 1
    );
  }, [points]);

  const labelIndices = useMemo(() => {
    const n = sampledPoints.length;
    if (n === 0) {
      return new Set<number>();
    }
    return new Set<number>([0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1]);
  }, [sampledPoints.length]);

  const { dataSet, yAxisOffset, maxValue } = useMemo(() => {
    if (sampledPoints.length === 0) {
      return { dataSet: [] as DataSet[], yAxisOffset: 0, maxValue: 100 };
    }

    const activeKeys: OverlayKey[] = (['sma_5', 'sma_10', 'ema_5', 'ema_20'] as OverlayKey[]).filter(
      (k) => overlays[k]
    );

    let minVal = Infinity;
    let maxVal = -Infinity;
    sampledPoints.forEach((p) => {
      minVal = Math.min(minVal, p.close);
      maxVal = Math.max(maxVal, p.close);
      activeKeys.forEach((k) => {
        const val = p[k];
        if (val !== null && Number.isFinite(val)) {
          minVal = Math.min(minVal, val);
          maxVal = Math.max(maxVal, val);
        }
      });
    });

    const offset = Math.max(0, Math.floor(minVal * 0.99));
    const span = Math.max(1, maxVal - offset);
    const computedMax = Math.ceil(span * 1.08);

    const sets: DataSet[] = [
      {
        data: sampledPoints.map((p, idx) => ({
          value: p.close,
          label: labelIndices.has(idx) ? formatShortDate(p.date) : '',
        })),
        color: colors.primary,
        thickness: 2.5,
        hideDataPoints: true,
        zIndex: 5,
      },
    ];

    const overlayColorMap: Record<OverlayKey, string> = {
      sma_5: colors.sma5,
      sma_10: colors.sma10,
      ema_5: colors.ema5,
      ema_20: colors.ema20,
    };

    activeKeys.forEach((key, idx) => {
      const firstValidIdx = sampledPoints.findIndex((p) => p[key] !== null);
      if (firstValidIdx === -1) {
        return;
      }
      sets.push({
        data: sampledPoints
          .slice(firstValidIdx)
          .map((p) => ({ value: p[key] ?? p.close })),
        startIndex: firstValidIdx,
        color: overlayColorMap[key],
        thickness: 1.6,
        hideDataPoints: true,
        zIndex: 4 - idx,
      });
    });

    return {
      dataSet: sets,
      yAxisOffset: offset,
      maxValue: computedMax,
    };
  }, [sampledPoints, overlays, colors, labelIndices]);

  const volumeBars = useMemo(() => {
    if (sampledPoints.length === 0) {
      return [];
    }
    const step = Math.max(1, Math.ceil(sampledPoints.length / 42));
    const bars = sampledPoints.filter(
      (_, idx) => idx % step === 0 || idx === sampledPoints.length - 1
    );
    const lastIdx = bars.length - 1;
    const midIdx = Math.floor(lastIdx / 2);

    return bars.map((p, idx) => ({
      value: p.volume,
      frontColor: p.close >= p.open ? colors.up : colors.down,
      label:
        idx === 0 || idx === midIdx || idx === lastIdx
          ? formatShortDate(p.date)
          : '',
    }));
  }, [sampledPoints, colors.up, colors.down]);

  const barMetrics = useMemo(() => {
    const count = Math.max(1, volumeBars.length);
    const totalSlot = chartWidth / count;
    const barWidth = Math.max(3, Math.min(12, Math.floor(totalSlot * 0.65)));
    const spacing = Math.max(2, Math.floor(totalSlot - barWidth));
    return { barWidth, spacing };
  }, [volumeBars.length, chartWidth]);

  const overlayChips: { key: OverlayKey; label: string; color: string }[] = [
    { key: 'sma_5', label: 'SMA 5', color: colors.sma5 },
    { key: 'sma_10', label: 'SMA 10', color: colors.sma10 },
    { key: 'ema_5', label: 'EMA 5', color: colors.ema5 },
    { key: 'ema_20', label: 'EMA 20', color: colors.ema20 },
  ];

  return (
    <View style={{ gap: 16 }}>
      {/* Price Chart Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Price Chart</Text>
          <View style={styles.rangeGroup}>
            {RANGES.map((item) => {
              const active = item === range;
              return (
                <Pressable
                  key={item}
                  onPress={() => onSelectRange(item)}
                  style={[
                    styles.rangeBtn,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceElevated,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.rangeText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.toggleRow}>
          <View
            style={[
              styles.legendChip,
              { borderColor: colors.primary, backgroundColor: colors.primarySoft },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.legendText, { color: colors.text }]}>Close</Text>
          </View>
          {overlayChips.map((chip) => {
            const active = overlays[chip.key];
            return (
              <Pressable
                key={chip.key}
                onPress={() => toggleOverlay(chip.key)}
                style={[
                  styles.legendChip,
                  {
                    borderColor: active ? chip.color : colors.border,
                    backgroundColor: active ? colors.surfaceElevated : 'transparent',
                    opacity: active ? 1 : 0.65,
                  },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: chip.color }]} />
                <Text style={[styles.legendText, { color: colors.text }]}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {loadingRange ? (
          <View style={styles.chartLoader}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loaderText, { color: colors.textMuted }]}>
              Updating {range} chart...
            </Text>
          </View>
        ) : sampledPoints.length > 1 ? (
          <View style={styles.chartWrap}>
            <LineChart
              dataSet={dataSet}
              width={chartWidth}
              height={190}
              adjustToWidth
              initialSpacing={8}
              endSpacing={8}
              yAxisOffset={yAxisOffset}
              maxValue={maxValue}
              noOfSections={4}
              rulesColor={colors.border}
              rulesType="dashed"
              xAxisColor={colors.border}
              yAxisColor={colors.border}
              yAxisLabelWidth={56}
              yAxisTextStyle={{ color: colors.textMuted, fontSize: 10.5 }}
              xAxisLabelTextStyle={{
                color: colors.textMuted,
                fontSize: 10,
                width: 48,
              }}
              formatYLabel={(label) => `${currency}${Number(label).toFixed(0)}`}
            />
          </View>
        ) : (
          <Text style={[styles.loaderText, { color: colors.textMuted }]}>
            Not enough data points to render chart.
          </Text>
        )}
      </View>

      {/* Volume Chart Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Volume</Text>
          <Text style={[styles.subHint, { color: colors.textMuted }]}>
            Green = up close · Red = down close
          </Text>
        </View>

        {volumeBars.length > 0 ? (
          <View style={styles.chartWrap}>
            <BarChart
              data={volumeBars}
              width={chartWidth}
              height={130}
              barWidth={barMetrics.barWidth}
              spacing={barMetrics.spacing}
              initialSpacing={6}
              endSpacing={6}
              noOfSections={3}
              roundedTop
              hideRules={false}
              rulesColor={colors.border}
              rulesType="dashed"
              xAxisColor={colors.border}
              yAxisColor={colors.border}
              yAxisLabelWidth={50}
              yAxisTextStyle={{ color: colors.textMuted, fontSize: 10 }}
              xAxisLabelTextStyle={{
                color: colors.textMuted,
                fontSize: 10,
                width: 52,
              }}
              formatYLabel={(label) => formatVolume(Number(label))}
            />
          </View>
        ) : (
          <Text style={[styles.loaderText, { color: colors.textMuted }]}>
            No volume data available.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16.5,
    fontWeight: '700',
  },
  subHint: {
    fontSize: 11.5,
  },
  rangeGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  rangeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  rangeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chartWrap: {
    overflow: 'hidden',
    paddingTop: 4,
  },
  chartLoader: {
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loaderText: {
    fontSize: 13,
  },
});
