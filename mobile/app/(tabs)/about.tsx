import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '../../context/ThemeContext';
import { API_BASE_URL, checkHealth } from '../../services/api';

const PIPELINE_STEPS = [
  {
    icon: 'download-outline' as const,
    title: '1. Market Data',
    description:
      'Fetches 5 years of daily open, high, low, close, and volume data from Yahoo Finance and cleans missing trading days.',
  },
  {
    icon: 'analytics-outline' as const,
    title: '2. 9 Technical Indicators',
    description:
      'Computes SMA 5, SMA 10, EMA 5, EMA 20, daily return, high-low spread, SMA difference, volume, and 20-day volume ratio using past/current data only.',
  },
  {
    icon: 'git-branch-outline' as const,
    title: '3. Random Forest (50 Trees)',
    description:
      'Trains per ticker on the first 80% of days and evaluates honestly on the most recent 20% without shuffling time order. All 50 trees vote UP or DOWN.',
  },
  {
    icon: 'sparkles-outline' as const,
    title: '4. Gemini AI Explanation',
    description:
      'Summarizes the model vote and key indicators into beginner-friendly English via Google Gemini (with a built-in rule-based fallback if offline).',
  },
  {
    icon: 'checkmark-circle-outline' as const,
    title: '5. Transparent Result',
    description:
      'Displays predicted direction, tree votes, honest test-set accuracy, charts, and plain-English reasoning.',
  },
];

export default function AboutScreen() {
  const { colors } = useAppTheme();
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  useEffect(() => {
    checkHealth().then(setBackendOnline);
  }, []);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View
        style={[
          styles.heroCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.heroTitle, { color: colors.text }]}>
          How TrendWise AI Works
        </Text>
        <Text style={[styles.heroBody, { color: colors.textSecondary }]}>
          Data → Indicators → Random Forest → Gemini → Result. Built to help beginners understand how technical signals combine into a next-day direction estimate.
        </Text>
      </View>

      {PIPELINE_STEPS.map((step) => (
        <View
          key={step.title}
          style={[
            styles.stepCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.stepIcon, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name={step.icon} size={22} color={colors.primary} />
          </View>
          <View style={styles.stepText}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>
              {step.title}
            </Text>
            <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
              {step.description}
            </Text>
          </View>
        </View>
      ))}

      <View
        style={[
          styles.infoCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
          Backend API Endpoint
        </Text>
        <Text style={[styles.infoValue, { color: colors.text }]}>
          {API_BASE_URL}
        </Text>
        <Text
          style={[
            styles.statusText,
            {
              color:
                backendOnline === null
                  ? colors.textMuted
                  : backendOnline
                  ? colors.up
                  : colors.down,
            },
          ]}
        >
          {backendOnline === null
            ? 'Checking backend connection...'
            : backendOnline
            ? '● Connected to backend (/health ok)'
            : '● Backend unreachable — update EXPO_PUBLIC_API_URL in mobile/.env'}
        </Text>
      </View>

      <View
        style={[
          styles.disclaimerCard,
          { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.disclaimerTitle, { color: colors.text }]}>
          Educational Disclaimer
        </Text>
        <Text style={[styles.disclaimerBody, { color: colors.textSecondary }]}>
          TrendWise AI is an educational tool only and does not provide financial or investment advice. Real stock movements are noisy; historical patterns and machine learning estimates can be wrong.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  heroCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 8,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  heroBody: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  stepCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  stepIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    gap: 4,
  },
  stepTitle: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  stepDesc: {
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  infoCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 4,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  statusText: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
  },
  disclaimerCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  disclaimerTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  disclaimerBody: {
    fontSize: 13,
    lineHeight: 19,
  },
});
