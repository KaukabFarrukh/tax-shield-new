import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { Panel, colors, WaveBackground } from '../src/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient'; // used for CTA fill

export default function Welcome() {
  const r = useRouter();

  return (
    <WaveBackground insetTop={0}>
      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.title}>Tax Shield</Text>

        <Text style={styles.subtitle}>Maximize your tax deductions</Text>

        <Text style={styles.body}>
          Log deductible expenses, see estimated savings, track deadlines, and ask the AI coach.
        </Text>

        {/* Gradient framed panel */}
        <LinearGradient
          colors={['rgba(29, 233, 182, 0.35)', 'rgba(29, 233, 182, 0.05)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.panelBorder}
        >
          <Panel style={styles.panelInner}>
            <Text style={styles.panelHeading}>You’ll get</Text>

            <View style={styles.row}>
              <Ionicons name="checkmark-circle" size={18} color={colors.accent} style={styles.rowIcon} />
              <Text style={styles.rowText}>Quick expense logging</Text>
            </View>
            <View style={styles.row}>
              <Ionicons name="checkmark-circle" size={18} color={colors.accent} style={styles.rowIcon} />
              <Text style={styles.rowText}>Live savings estimate</Text>
            </View>
            <View style={styles.row}>
              <Ionicons name="checkmark-circle" size={18} color={colors.accent} style={styles.rowIcon} />
              <Text style={styles.rowText}>Alerts for deadlines</Text>
            </View>
            <View style={styles.row}>
              <Ionicons name="chatbubble-ellipses" size={18} color={colors.accent} style={styles.rowIcon} />
              <Text style={styles.rowText}>AI answers to “Can I deduct this?”</Text>
            </View>
          </Panel>
        </LinearGradient>

        {/* CTA */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={async () => {
            // optional: await AsyncStorage.setItem('seenWelcome', '1');
            r.replace('/home');
          }}
          style={styles.ctaShadow}
        >
          <LinearGradient
            colors={['#17C6A1', '#10957E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cta}
          >
            <Text style={styles.ctaText}>Get started</Text>
            <Ionicons name="arrow-forward" size={18} color="#e9fffa" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </WaveBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
  },

  title: {
    color: colors.accent,
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  subtitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 10,
  },
  body: {
    color: colors.subtle,
    marginTop: 12,
    lineHeight: 22,
  },

  // Panel w/ gradient outline
  panelBorder: {
    marginTop: 20,
    padding: 1.2,
    borderRadius: 16,
  },
  panelInner: {
    borderRadius: 15,
    backgroundColor: 'rgba(8, 23, 21, 0.75)',
  },
  panelHeading: {
    color: colors.text,
    fontWeight: '800',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
  },
  rowIcon: { marginRight: 8, opacity: 0.95 },
  rowText: { color: colors.subtle },

  // CTA
  ctaShadow: {
    alignSelf: 'flex-start',
    marginTop: 22,
    borderRadius: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#0fffd4',
        shadowOpacity: 0.25,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 6 },
    }),
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  ctaText: {
    color: '#E9FFFA',
    fontWeight: '900',
    fontSize: 16,
  },
});
