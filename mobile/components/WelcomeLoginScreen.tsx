import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ExperienceLevel, useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';
import { BrandLogo } from './BrandLogo';

const EXPERIENCE_OPTIONS: { value: ExperienceLevel; label: string }[] = [
  { value: 'Beginner', label: 'Beginner (Learning indicators & trends)' },
  { value: 'Intermediate', label: 'Intermediate (Swing trader & technical analysis)' },
  { value: 'Advanced', label: 'Advanced (Quantitative & algorithmic trading)' },
];

export function WelcomeLoginScreen() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { saveProfile } = useAuth();

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [exp, setExp] = useState<ExperienceLevel>('Intermediate');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !contact.trim()) {
      setError('Please enter your full name and email or phone number.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await saveProfile(name, contact, exp);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Navbar matching website */}
      <View
        style={[
          styles.navbar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <BrandLogo />
        <View style={styles.navActions}>
          <View
            style={[
              styles.accessPill,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.brandCyan,
              },
            ]}
          >
            <Ionicons name="person-outline" size={14} color={colors.brandCyan} />
            <Text style={[styles.accessText, { color: colors.brandCyan }]}>
              Access
            </Text>
          </View>
          <Pressable
            onPress={toggleTheme}
            style={[
              styles.themeBtn,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={16}
              color={colors.text}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.logoWrap}>
            <BrandLogo large />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            Welcome to TrendWise{' '}
            <Text style={{ color: colors.brandGreen }}>AI</Text>
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Create your trader profile to access intelligent stock trend predictions, 50-tree Random Forest analytics, and Gemini AI market explainers.
          </Text>

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Full Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Alex Morgan"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.text }]}>
                Email or Phone Number
              </Text>
              <TextInput
                value={contact}
                onChangeText={setContact}
                placeholder="alex@example.com / +91 9876543210"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.text }]}>
                Trading Experience Level
              </Text>
              <View style={styles.expList}>
                {EXPERIENCE_OPTIONS.map((opt) => {
                  const selected = opt.value === exp;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setExp(opt.value)}
                      style={[
                        styles.expOption,
                        {
                          backgroundColor: selected
                            ? colors.primarySoft
                            : colors.surfaceElevated,
                          borderColor: selected ? colors.brandCyan : colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={selected ? 'radio-button-on' : 'radio-button-off'}
                        size={18}
                        color={selected ? colors.brandCyan : colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.expLabel,
                          { color: selected ? colors.text : colors.textSecondary },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {error && (
              <Text style={[styles.errorText, { color: colors.down }]}>{error}</Text>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: colors.brandGreen,
                  opacity: pressed || submitting ? 0.85 : 1,
                },
              ]}
            >
              <Text style={styles.submitText}>
                Create Profile & Enter Homepage →
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  navbar: {
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accessPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  accessText: {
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
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    gap: 14,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  form: {
    gap: 14,
    marginTop: 6,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  expList: {
    gap: 8,
  },
  expOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  expLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    marginTop: 4,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
