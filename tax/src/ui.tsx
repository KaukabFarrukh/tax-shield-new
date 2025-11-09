import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import type { AlertItem, Zone } from './types';



export const colors = {
  bg: '#0b1c16',
  panel: '#11251e',
  border: '#1e3a31',
  text: '#e5efe9',
  accent: '#9fe6d1',
  subtle: '#9fb6ad',
};

export const Panel: React.FC<React.PropsWithChildren<{ style?: ViewStyle }>> =
  ({ children, style }) => <View style={[styles.panel, style]}>{children}</View>;

export function ZonePill({ z }: { z: Zone }) {
  return (
    <View style={[styles.pill, { borderColor: z.color }]}>
      <View style={[styles.dot, { backgroundColor: z.color }]} />
      <Text style={styles.pillText}>{z.id}</Text>
    </View>
  );
}

export function AlertRow({ a, onAck }: { a: AlertItem; onAck: () => void }) {
  const levelColor = a.level === 'HIGH' ? '#ef4444' : a.level === 'MED' ? '#f59e0b' : '#10b981';
  return (
    <View style={[styles.alertRow, { borderLeftColor: levelColor }]}>
      <Text style={styles.alertTitle}>{a.title}</Text>
      <Text style={styles.alertDetail}>{a.detail}</Text>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 8, alignItems: 'center' }}>
        {!a.acknowledged && (
          <TouchableOpacity onPress={onAck} style={styles.btn}>
            <Text style={{ color: colors.text }}>Acknowledge</Text>
          </TouchableOpacity>
        )}
        <Text style={{ color: colors.subtle }}>{a.time}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 12 },
  pill: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, gap: 6, marginRight: 8, marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { color: colors.text, fontWeight: '600' },
  alertRow: { padding: 12, borderRadius: 12, backgroundColor: '#0f231c', borderWidth: 1, borderColor: colors.border, borderLeftWidth: 4, marginBottom: 10 },
  alertTitle: { color: colors.text, fontWeight: '700' },
  alertDetail: { color: '#cfe3dc', marginTop: 4 },
  btn: { backgroundColor: '#1e3a31', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
});

// ----------------- WaveBackground -----------------
import Svg, { Defs, LinearGradient as SVGLinear, Stop, Path, RadialGradient } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

export function WaveBackground({
  children,
  waveScale = 0.95,
  insetTop = 0,
}: {
  children?: React.ReactNode;
  waveScale?: number;
  insetTop?: number;
}) {
  const g1 = '#031C17';
  const g2 = '#07241E';
  const g3 = '#0D322B';
  const glow = '#19C39A';

  return (
    <View style={{ flex: 1, backgroundColor: 'black' }}>
      {/* Base gradient background */}
      <LinearGradient
        colors={[g1, g2, g3]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Soft radial glow */}
      <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="radialGlow" cx="0" cy="0" r="1">
            <Stop offset="0" stopColor={glow} stopOpacity="0.25" />
            <Stop offset="1" stopColor={glow} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Path d="M0 0 H1000 V1000 H0 Z" fill="url(#radialGlow)" />
      </Svg>

      {/* Wavy layered design */}
      <View
        style={{
          ...StyleSheet.absoluteFillObject,
          transform: [{ scale: waveScale }],
          opacity: 0.9,
        }}
      >
        <Waves />
      </View>

      {/* Foreground content */}
      <View style={{ flex: 1, paddingTop: insetTop }}>{children}</View>
    </View>
  );
}

function Waves() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1440 900" preserveAspectRatio="none">
      <Defs>
        <SVGLinear id="waveG1" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#0E2B25" stopOpacity="0.85" />
          <Stop offset="100%" stopColor="#04110E" stopOpacity="0.1" />
        </SVGLinear>
        <SVGLinear id="waveG2" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#124138" stopOpacity="0.7" />
          <Stop offset="100%" stopColor="#0A1E1A" stopOpacity="0.08" />
        </SVGLinear>
        <SVGLinear id="sheen" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor="#1BE7BF" stopOpacity="0.25" />
          <Stop offset="100%" stopColor="#1BE7BF" stopOpacity="0" />
        </SVGLinear>
      </Defs>

      {/* Layered waves */}
      <Path
        d="M0,620 C260,520 420,720 720,660 C1030,595 1170,720 1440,640 L1440,900 L0,900 Z"
        fill="url(#waveG1)"
      />
      <Path
        d="M0,540 C240,460 480,620 740,560 C1040,490 1200,630 1440,560 L1440,900 L0,900 Z"
        fill="url(#waveG2)"
      />
      <Path
        d="M0,600 C200,520 460,700 760,640 C1010,590 1220,700 1440,640 L1440,900 L0,900 Z"
        fill="url(#waveG1)"
        opacity={0.95}
      />
      <Path
        d="M0,598 C200,518 460,698 760,638 C1010,588 1220,698 1440,638"
        stroke="url(#sheen)"
        strokeWidth={2.5}
        fill="none"
        opacity={0.9}
      />
    </Svg>
  );
}
