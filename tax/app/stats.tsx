import React, { useMemo } from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { Panel, colors, WaveBackground } from '../src/ui';
import { useStore } from '../src/store';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Rect } from 'react-native-svg';

export default function StatsScreen() {
  const getMonthStats = useStore(s => s.getMonthStats);
  const { monthTotal, savingsEstimate, byCategory, progress } = getMonthStats();
  const profile = useStore(s => s.profile);

  // convert byCategory to array once
  const catEntries = useMemo(
    () => Object.entries(byCategory) as [string, number][],
    [byCategory]
  );
  const maxCat = useMemo(
    () => Math.max(1, ...catEntries.map(([, v]) => v)),
    [catEntries]
  );

  return (
    <WaveBackground>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 28 }}>
        {/* Monthly Summary with donut */}
        <LinearGradient
          colors={['rgba(30, 233, 182, 0.10)', 'rgba(30, 233, 182, 0.03)']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.cardBorder}
        >
          <Panel style={styles.card}>
            <Text style={styles.h1}>Monthly Summary</Text>

            <View style={styles.rowSplit}>
              <DonutProgress
                progress={progress}
                valueLabel={`${Math.round(savingsEstimate)} ${profile.currency}`}
                caption="Savings so far"
              />

              <View style={{ flex: 1, paddingLeft: 14 }}>
                <Text style={styles.kpiLabel}>Total Spent</Text>
                <Text style={styles.kpiValue}>
                  {Math.round(monthTotal)} {profile.currency}
                </Text>

                <View style={{ height: 12 }} />
                <Text style={styles.kpiLabel}>Progress</Text>
                <Text style={styles.kpiValueSmall}>{Math.round(progress * 100)}%</Text>
                <View style={{ height: 8 }} />
                <ProgressBar progress={progress} />
              </View>
            </View>
          </Panel>
        </LinearGradient>

        {/* Category bar chart */}
        <LinearGradient
          colors={['rgba(255,255,255,0.04)', 'rgba(255,255,255,0.02)']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.cardBorder}
        >
          <Panel style={styles.card}>
            <Text style={styles.h2}>Breakdown by Category</Text>

            {catEntries.length === 0 ? (
              <Text style={{ color: colors.subtle }}>No data yet. Log some expenses.</Text>
            ) : (
              <View style={{ marginTop: 10 }}>
                <CategoryBars
                  data={catEntries}
                  max={maxCat}
                  currency={profile.currency}
                />
              </View>
            )}
          </Panel>
        </LinearGradient>
      </ScrollView>
    </WaveBackground>
  );
}

/* ---------------- Visuals ---------------- */

function DonutProgress({
  progress,
  valueLabel,
  caption,
}: {
  progress: number;
  valueLabel: string;
  caption: string;
}) {
  const size = 140;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, progress));
  const dash = c * pct;
  const gap = c - dash;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.accent}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash},${gap}`}
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
          fill="none"
        />
      </Svg>
      <View style={StyleSheet.absoluteFillObject} />
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={{ color: colors.accent, fontWeight: '900', fontSize: 18 }}>
          {valueLabel}
        </Text>
        <Text style={{ color: colors.subtle, marginTop: 4 }}>{caption}</Text>
      </View>
    </View>
  );
}

function CategoryBars({
  data,
  max,
  currency,
}: {
  data: [string, number][];
  max: number;
  currency: string;
}) {
  // basic palette in your green theme
  const palette = ['#1cc9a6', '#13b495', '#10a087', '#0f8c79', '#0b786a', '#086559'];

  return (
    <View style={{ gap: 10 }}>
      {data.map(([label, value], i) => {
        const pct = Math.max(0.03, value / max); // keep a visible minimum
        const fill = palette[i % palette.length];
        return (
          <View key={label}>
            <View style={styles.catRow}>
              <Text style={{ color: colors.text, flex: 1 }}>{label}</Text>
              <Text style={{ color: colors.subtle }}>
                {Math.round(value)} {currency}
              </Text>
            </View>
            <View style={styles.catBarTrack}>
              <Svg width="100%" height="12">
                <Rect x="0" y="0" width="100%" height="12" rx="6" fill="rgba(255,255,255,0.08)" />
                <Rect x="0" y="0" width={`${pct * 100}%`} height="12" rx="6" fill={fill} />
              </Svg>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function ProgressBar({ progress }: { progress: number }) {
  return (
    <View style={{ height: 10, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 999, overflow: 'hidden' }}>
      <LinearGradient
        colors={['#18C8A3', '#10957E']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%`, height: '100%' }}
      />
    </View>
  );
}

/* ---------------- Styles ---------------- */

const styles = StyleSheet.create({
  cardBorder: { padding: 1.2, borderRadius: 18, marginBottom: 14 },
  card: {
    borderRadius: 16,
    backgroundColor: 'rgba(8, 23, 21, 0.72)',
    padding: 14,
    borderColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
  },
  h1: { color: colors.text, fontWeight: '900', fontSize: 18 },
  h2: { color: colors.text, fontWeight: '800', marginBottom: 8 },
  rowSplit: { flexDirection: 'row', alignItems: 'center' },
  kpiLabel: { color: colors.subtle },
  kpiValue: { color: colors.text, fontSize: 24, fontWeight: '900', marginTop: 4 },
  kpiValueSmall: { color: colors.text, fontSize: 18, fontWeight: '900' },
  catRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  catBarTrack: { width: '100%', height: 12, borderRadius: 6, overflow: 'hidden' },
});
