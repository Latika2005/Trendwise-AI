import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ExperienceLevel, useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';

interface ProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

const LEVELS: ExperienceLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export function ProfileModal({ visible, onClose }: ProfileModalProps) {
  const { colors } = useAppTheme();
  const { user, saveProfile, logout } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [contact, setContact] = useState(user?.contact || '');
  const [exp, setExp] = useState<ExperienceLevel>(user?.exp || 'Intermediate');

  useEffect(() => {
    if (visible && user) {
      setName(user.name);
      setContact(user.contact);
      setExp(user.exp);
    }
  }, [visible, user]);

  const handleSave = async () => {
    if (!name.trim()) {
      return;
    }
    await saveProfile(name, contact || 'Not provided', exp);
    onClose();
  };

  const handleLogout = async () => {
    onClose();
    await logout();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: colors.text }]}>
              Trader Profile
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Configure your trading preferences to personalize your TrendWise AI workspace.
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Full Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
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
              Experience Level
            </Text>
            <View style={styles.levelRow}>
              {LEVELS.map((lvl) => {
                const active = lvl === exp;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => setExp(lvl)}
                    style={[
                      styles.levelChip,
                      {
                        backgroundColor: active
                          ? colors.primarySoft
                          : colors.surfaceElevated,
                        borderColor: active ? colors.brandCyan : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.levelText,
                        { color: active ? colors.brandCyan : colors.textSecondary },
                      ]}
                    >
                      {lvl}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable
            onPress={handleSave}
            style={[styles.saveBtn, { backgroundColor: colors.brandGreen }]}
          >
            <Text style={styles.saveText}>Save Profile</Text>
          </Pressable>

          <Pressable
            onPress={handleLogout}
            style={[
              styles.logoutBtn,
              { borderColor: colors.down, backgroundColor: colors.downSoft },
            ]}
          >
            <Text style={[styles.logoutText, { color: colors.down }]}>
              Log Out / Switch Profile
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  fieldGroup: {
    gap: 5,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14.5,
  },
  levelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  levelChip: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  levelText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  saveBtn: {
    marginTop: 4,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  logoutBtn: {
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 11,
    alignItems: 'center',
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
