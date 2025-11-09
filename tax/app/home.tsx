import React, { useRef, useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform,
  Modal, TextInput, FlatList, KeyboardAvoidingView, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Panel, colors, WaveBackground } from '../src/ui';

// ---- Route constants (match your actual files) ----
const LOG_EXPENSE_PATH = '/expenses'; // app/expenses.tsx
const QUICK_ADD_PATH = '/scan-receipt';
const DEADLINES_PATH   = '/alerts';   // app/alerts.tsx
const STATS_PATH       = '/stats';

type CategoryTotal = { name: string; amount: number };

export default function Home() {
  const r = useRouter();

  // mock data (replace with real state)
  const savingsThisMonth = 17;
  const savingsTarget = 12000;
  const categoryTotals: CategoryTotal[] = [{ name: 'Meals', amount: 69 }];

  // progress animation
  const progress = Math.min(savingsThisMonth / Math.max(1, savingsTarget), 1);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: progress, duration: 800, useNativeDriver: false }).start();
  }, [progress]);

  // AI Coach
  const [coachOpen, setCoachOpen] = useState(false);

  // Navigation helpers
  const goLog = () => r.push(LOG_EXPENSE_PATH);
  const goQuick = () => r.push(QUICK_ADD_PATH);
  const goDeadlines = () => r.push(DEADLINES_PATH);
  const goStats = () => r.push(STATS_PATH);

  return (
    <WaveBackground insetTop={0}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tax Shield</Text>
        <TouchableOpacity style={styles.headerIcon}>
          <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Savings card */}
        <LinearGradient
          colors={['rgba(30, 233, 182, 0.08)', 'rgba(30, 233, 182, 0.02)']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.cardBorder}
        >
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Estimated savings this month</Text>
            <Text style={styles.bigNumber}>
              {Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 }).format(savingsThisMonth)} SEK
            </Text>

            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFill,
                  { width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
                ]}
              >
                <LinearGradient
                  colors={['#18C8A3', '#10937C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
            </View>

            <Text style={styles.caption}>
              Target {savingsTarget.toLocaleString('sv-SE')} SEK · {Math.round(progress * 100)}%
            </Text>
          </View>
        </LinearGradient>

        {/* Quick actions */}
        <Panel style={styles.panel}>
          <Text style={styles.sectionTitle}>Quick actions</Text>

          <View style={styles.quickGrid}>
            <ActionChip icon="receipt-outline" label="Log expense" onPress={goLog} />
            <ActionChip icon="add-circle-outline" label="Quick add" onPress={goQuick} />
            <ActionChip icon="chatbubble-ellipses-outline" label="AI coach" onPress={() => setCoachOpen(true)} />
            <ActionChip icon="calendar-outline" label="Deadlines" onPress={goDeadlines} />
            <ActionChip icon="stats-chart-outline" label="Stats" onPress={goStats} />
          </View>
        </Panel>

        {/* Category list */}
        <LinearGradient
          colors={['rgba(255,255,255,0.03)', 'rgba(255,255,255,0.02)']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.cardBorder}
        >
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>This month by category</Text>
            {categoryTotals.map((c) => (
              <View key={c.name} style={styles.row}>
                <Text style={styles.rowText}>{c.name}</Text>
                <Text style={styles.rowTextMuted}>{c.amount} SEK</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        <Text style={styles.demoToggle}>Demo mode: OFF (tap to toggle)</Text>
      </ScrollView>

      {/* AI Coach modal */}
      <AICoachModal
        visible={coachOpen}
        onClose={() => setCoachOpen(false)}
        context={{ savingsThisMonth, savingsTarget, categoryTotals }}
      />
    </WaveBackground>
  );
}

/* ---------- Components ---------- */

function ActionChip({
  icon, label, onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.chipShadow}>
      <LinearGradient colors={['#142F2A', '#0F2521']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
        <Ionicons name={icon} size={18} color={colors.text} />
        <Text style={styles.chipText}>{label}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

type CoachContext = {
  savingsThisMonth: number;
  savingsTarget: number;
  categoryTotals: CategoryTotal[];
};

type Msg = { id: string; role: 'user' | 'assistant' | 'system'; content: string };

function AICoachModal({ visible, onClose, context }: { visible: boolean; onClose: () => void; context: CoachContext }) {
  const [messages, setMessages] = useState<Msg[]>([
    { id: 'sys1', role: 'assistant', content: "I'm your Tax Shield coach. Ask me about deductions, what you can write off, or how to hit your monthly savings target." },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    const userMsg: Msg = { id: String(Date.now()), role: 'user', content: trimmed };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setSending(true);

    try {
      const answer = await askCoach(trimmed, context);
      const aiMsg: Msg = { id: String(Date.now() + 1), role: 'assistant', content: answer };
      setMessages((m) => [...m, aiMsg]);
    } catch {
      setMessages((m) => [
        ...m,
        { id: String(Date.now() + 1), role: 'assistant', content: "Hmm, I couldn't reach the AI right now. Try again shortly." },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal visible={visible} onRequestClose={onClose} animationType="slide" presentationStyle="pageSheet">
      <WaveBackground insetTop={0}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose} style={styles.headerIcon}>
            <Ionicons name="chevron-down" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>AI coach</Text>
          <View style={{ width: 32 }} />
        </View>

        <FlatList
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View style={[styles.msg, item.role === 'user' ? styles.msgUser : styles.msgAI]}>
              <Text style={styles.msgText}>{item.content}</Text>
            </View>
          )}
        />

        <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: undefined })} keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}>
          <View style={styles.inputRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask about deductions, targets, receipts..."
              placeholderTextColor="rgba(255,255,255,0.5)"
              style={styles.input}
              multiline
            />
            <TouchableOpacity onPress={send} activeOpacity={0.9} disabled={sending}>
              <LinearGradient colors={['#17C6A1', '#10957E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.sendBtn, sending && { opacity: 0.6 }]}>
                <Ionicons name="arrow-up" size={18} color="#E9FFFA" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </WaveBackground>
    </Modal>
  );
}

/* ---------- AI call (with safe fallback) ---------- */

async function askCoach(userMessage: string, ctx: CoachContext): Promise<string> {
  const system = [
    `You are Tax Shield, a friendly tax-deduction coach for Sweden. Be concise, practical, and specific.`,
    `User dashboard: savingsThisMonth=${ctx.savingsThisMonth} SEK, savingsTarget=${ctx.savingsTarget} SEK.`,
    `Categories this month: ${ctx.categoryTotals.map((c) => `${c.name}:${c.amount} SEK`).join(', ') || 'none'}.`,
    `Never give legal advice; provide general guidance and steps to verify with Skatteverket.`,
  ].join('\n');

  const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
  if (!apiKey) {
    return `Demo reply: If you have work-related meals, only the business-related portion is typically deductible. 
Try categorizing them under "Meals" and keep receipts. Your current month shows ${ctx.categoryTotals[0]?.amount ?? 0} SEK in Meals.`;
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'system', content: system }, { role: 'user', content: userMessage }], temperature: 0.3 }),
  });

  if (!res.ok) throw new Error(`AI error: ${res.status} ${await res.text().catch(() => '')}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || 'No response received.';
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({
  header: {
    paddingTop: Platform.OS === 'ios' ? 58 : 18, paddingHorizontal: 16, paddingBottom: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  headerIcon: { position: 'absolute', right: 16, top: Platform.OS === 'ios' ? 58 : 18 },

  cardBorder: { padding: 1.2, borderRadius: 18, marginBottom: 14 },
  card: { borderRadius: 16, backgroundColor: 'rgba(8, 23, 21, 0.72)', padding: 16, borderColor: 'rgba(255,255,255,0.06)', borderWidth: 1 },
  cardHeading: { color: colors.text, fontWeight: '800', marginBottom: 8 },
  bigNumber: { color: colors.accent, fontSize: 42, fontWeight: '900', letterSpacing: 0.5 },
  progressTrack: { height: 8, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 999, marginTop: 12, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  caption: { color: colors.subtle, marginTop: 8 },

  panel: { marginBottom: 14, backgroundColor: 'rgba(8, 23, 21, 0.72)' },
  sectionTitle: { color: colors.text, fontWeight: '800', marginBottom: 10 },

  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chipShadow: {
    borderRadius: 12,
    ...Platform.select({ ios: { shadowColor: '#0fffd4', shadowOpacity: 0.15, shadowRadius: 9, shadowOffset: { width: 0, height: 6 } }, android: { elevation: 3 } }),
  },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  chipText: { color: colors.text, fontWeight: '700' },

  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  rowText: { color: colors.text },
  rowTextMuted: { color: colors.subtle },

  demoToggle: { color: colors.subtle, textAlign: 'center', marginTop: 6 },

  // Modal
  modalHeader: { paddingTop: Platform.OS === 'ios' ? 54 : 18, paddingHorizontal: 16, paddingBottom: 8, alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  modalTitle: { color: colors.text, fontWeight: '800', fontSize: 18 },
  msg: { marginBottom: 10, padding: 12, borderRadius: 12, maxWidth: '92%' },
  msgUser: { alignSelf: 'flex-end', backgroundColor: '#14332D' },
  msgAI: { alignSelf: 'flex-start', backgroundColor: '#0E2520' },
  msgText: { color: colors.text, lineHeight: 20 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 12 },
  input: { flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', color: colors.text, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, maxHeight: 120 },
  sendBtn: { width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
