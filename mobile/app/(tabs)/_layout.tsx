import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { BrandLogo } from '../../components/BrandLogo';
import { ProfileModal } from '../../components/ProfileModal';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';

export default function TabLayout() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { user } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  const firstName = user?.name.split(' ')[0] || 'Access';

  return (
    <>
      <Tabs
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerTitle: () => <BrandLogo />,
          headerRight: () => (
            <View style={styles.headerRight}>
              <Pressable
                onPress={() => setProfileOpen(true)}
                style={[
                  styles.profilePill,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.brandCyan,
                  },
                ]}
              >
                <Ionicons name="person-outline" size={14} color={colors.brandCyan} />
                <Text style={[styles.profileText, { color: colors.brandCyan }]} numberOfLines={1}>
                  {firstName}
                </Text>
              </Pressable>
              <Pressable
                onPress={toggleTheme}
                style={[
                  styles.themeBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
                accessibilityLabel="Toggle light or dark mode"
              >
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={17}
                  color={colors.text}
                />
              </Pressable>
            </View>
          ),
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: 62,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarActiveTintColor: colors.brandGreen,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: {
            fontSize: 11.5,
            fontWeight: '700',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            tabBarLabel: 'HOME',
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="home-outline"
                size={size}
                color={typeof color === 'string' ? color : colors.brandGreen}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="screens"
          options={{
            tabBarLabel: 'SCREENS',
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="pulse-outline"
                size={size}
                color={typeof color === 'string' ? color : colors.brandGreen}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="watchlist"
          options={{
            tabBarLabel: 'WATCHLIST',
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="star-outline"
                size={size}
                color={typeof color === 'string' ? color : colors.brandGreen}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="about"
          options={{
            tabBarLabel: 'ABOUT',
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="information-circle-outline"
                size={size}
                color={typeof color === 'string' ? color : colors.brandGreen}
              />
            ),
          }}
        />
      </Tabs>

      <ProfileModal visible={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 14,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: 120,
  },
  profileText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  themeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
