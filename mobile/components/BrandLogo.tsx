import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '../context/ThemeContext';

export function BrandLogo({ large = false }: { large?: boolean }) {
  const { colors } = useAppTheme();
  const boxSize = large ? 64 : 34;
  const iconSize = large ? 32 : 18;

  return (
    <View style={[styles.row, large && styles.largeColumn]}>
      <View
        style={[
          styles.badge,
          {
            width: boxSize,
            height: boxSize,
            borderRadius: large ? 18 : 10,
            backgroundColor: colors.brandCyan,
            borderColor: colors.brandGreen,
          },
        ]}
      >
        <Ionicons name="trending-up" size={iconSize} color="#FFFFFF" />
      </View>
      {!large && (
        <Text style={[styles.brandText, { color: colors.text }]}>
          TrendWise <Text style={{ color: colors.brandGreen }}>AI</Text>
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  largeColumn: {
    justifyContent: 'center',
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
  },
  brandText: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
});
