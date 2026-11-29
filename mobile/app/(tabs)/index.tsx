import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { BrandLogo } from '../../components/BrandLogo';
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

  const openStock = (ticker: string) => {
    router.push({
      pathname: '/stock/[ticker]',
      params: { ticker },
    });
  };

  const handleAnalysePress = () => {
    const firstMatch = filteredStocks[0] ?? stocks[0];
    if (firstMatch) {
      openStock(firstMatch.ticker);
    }
  };

  const handleToggleStar = async (ticker: string) => {
    const updated = await toggleWatchlistTicker(ticker);
    setWatchlist(updated);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          tintColor={colors.brandCyan}
        />
      }
    >
      {/* Hero Section matching website */}
      <View style={styles.heroBox}>
        <BrandLogo large />
        <Text style={[styles.heroTitle, { color: colors.text }]}>
          TrendWise <Text style={{ color: colors.brandGreen }}>AI</Text>
        </Text>
        <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
          Intelligent stock trend prediction with 5-Day & 20-Day EMA, SMA momentum, and Random Forest Machine Learning.
        </Text>

        {/* Search Box + Analyse CTA */}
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
            placeholder="Search company (Reliance, TCS, Nvidia)..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={handleAnalysePress}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          )}
          <Pressable
            onPress={handleAnalysePress}
            style={({ pressed }) => [
              styles.analyseBtn,
              { backgroundColor: colors.brandGreen, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={styles.analyseText}>Analyse →</Text>
          </Pressable>
        </View>

        {/* Quick-select Stock Pills Row */}
        {stocks.length > 0 && (
          <View style={styles.pillsSection}>
            <Text style={[styles.pillsLabel, { color: colors.textMuted }]}>
              Or analyse:
            </Text>
            <View style={styles.pillsWrap}>
              {stocks.map((stock) => (
                <Pressable
                  key={stock.ticker}
                  onPress={() => openStock(stock.ticker)}
                  style={({ pressed }) => [
                    styles.stockPill,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.pillText, { color: colors.text }]}>
                    {stock.short_name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Stock Directory */}
      <View style={styles.directorySection}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Supported Markets ({filteredStocks.length})
        </Text>

        {loading ? (
          <StockListSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={() => loadData(false)} />
        ) : filteredStocks.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No stocks match "{query}".
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {filteredStocks.map((item) => (
              <StockCard
                key={item.ticker}
                stock={item}
                isStarred={watchlist.includes(item.ticker)}
                onPress={() => openStock(item.ticker)}
                onToggleStar={() => handleToggleStar(item.ticker)}
              />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
    gap: 20,
  },
  heroBox: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 6,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  searchBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
    marginTop: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 6,
  },
  analyseBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  analyseText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  pillsSection: {
    width: '100%',
    gap: 8,
    marginTop: 4,
  },
  pillsLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  stockPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  pillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  directorySection: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14.5,
  },
});
