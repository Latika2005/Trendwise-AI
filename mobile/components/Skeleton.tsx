import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, View, ViewStyle } from 'react-native';

import { useAppTheme } from '../context/ThemeContext';

interface SkeletonBoxProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBox({
  width = '100%',
  height,
  borderRadius = 10,
  style,
}: SkeletonBoxProps) {
  const { colors } = useAppTheme();
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.skeleton,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function StockListSkeleton() {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 12 }}>
      {[0, 1, 2, 3, 4].map((idx) => (
        <View
          key={idx}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <View style={{ gap: 8, flex: 1 }}>
            <SkeletonBox width="58%" height={18} />
            <SkeletonBox width="32%" height={14} />
          </View>
          <View style={{ gap: 8, alignItems: 'flex-end' }}>
            <SkeletonBox width={84} height={18} />
            <SkeletonBox width={68} height={22} borderRadius={8} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function StockDetailSkeleton() {
  return (
    <View style={{ gap: 16, padding: 16 }}>
      <SkeletonBox height={86} borderRadius={16} />
      <SkeletonBox height={148} borderRadius={16} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <SkeletonBox width="31%" height={64} borderRadius={12} />
        <SkeletonBox width="31%" height={64} borderRadius={12} />
        <SkeletonBox width="31%" height={64} borderRadius={12} />
      </View>
      <SkeletonBox height={230} borderRadius={16} />
      <SkeletonBox height={160} borderRadius={16} />
      <SkeletonBox height={130} borderRadius={16} />
    </View>
  );
}
