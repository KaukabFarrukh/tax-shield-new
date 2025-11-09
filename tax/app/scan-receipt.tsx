import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Device from 'expo-device';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { WaveBackground, Panel, colors } from '../src/ui';
import { useStore } from '../src/store';
import type { Category } from '../src/types';

/* =========================================================
   Helpers: Swedish-aware parsing + merchant categorization
   ========================================================= */

function normalizeNumber(s: string) {
  // handle "1 234,56" / "1,234.56" / "129,00" / "129.00"
  let t = s.replace(/\s/g, '');
  const comma = t.includes(',');
  const dot = t.includes('.');
  if (comma && dot) {
    // assume dot = thousands, comma = decimal (1.234,56)
    t = t.replace(/\./g, '').replace(',', '.');
  } else if (comma && !dot) {
    t = t.replace(',', '.');
  }
  const n = parseFloat(t);
  return isFinite(n) ? n : null;
}

function capitalizeWords(s: string) {
  return s.replace(/\b\w+/g, w => w.charAt(0).toUpperCase() + w.slice(1));
}

// Heuristic parsing of OCR text for Swedish receipts
function parseFromText(ocr: string) {
  const text = ocr.replace(/\u00A0/g, ' ').toLowerCase();
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  // --- amount ---
  const totalKeys = ['total', 'totalt', 'summa', 'att betala', 'belopp att betala', 'att betala totalt'];
  let amount: number | null = null;

  for (const key of totalKeys) {
    const line = lines.find(l => l.includes(key));
    if (line) {
      const m = line.match(/(\d{1,3}(?:[\s.,]\d{3})*(?:[.,]\d{2})|\d+[.,]\d{2}|\d+)/);
      if (m) {
        amount = normalizeNumber(m[1]);
        break;
      }
    }
  }
  if (amount == null) {
    const all = [...text.matchAll(/(\d{1,3}(?:[\s.,]\d{3})*(?:[.,]\d{2})|\d+[.,]\d{2}|\d+)/g)];
    if (all.length) amount = normalizeNumber(all[all.length - 1][1]);
  }

  // --- date ---
  let dateISO: string | null = null;
  const dateMatch =
    text.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ t](\d{1,2}):(\d{2}))?/) || // yyyy-mm-dd
    text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:[ t](\d{1,2}):(\d{2}))?/);   // dd-mm-yyyy
  if (dateMatch) {
    const parts = dateMatch.slice(1).map(x => (x ? parseInt(x, 10) : undefined));
    let y: number, m: number, d: number, hh = parts[3] ?? 12, mm = parts[4] ?? 0;
    if (dateMatch[0].match(/^\d{4}/)) { y = parts[0]!, m = parts[1]!, d = parts[2]!; }
    else { d = parts[0]!, m = parts[1]!, y = (parts[2]! < 100 ? 2000 + parts[2]! : parts[2]!); }
    const dt = new Date(Date.UTC(y!, (m! - 1), d!, hh, mm));
    if (!isNaN(dt.getTime())) dateISO = dt.toISOString();
  }

  // --- merchant ---
  const skipWords = ['org', 'tel', 'kvitt', 'kvitto', 'konto', 'moms', 'vat', 'summa', 'total', 'totalt'];
  let merchant = lines.find(l => /[a-z]/i.test(l) && !skipWords.some(w => l.includes(w))) || '';
  merchant = capitalizeWords(merchant.trim().replace(/\s{2,}/g, ' '));

  return { amount: amount ?? undefined, date: dateISO ?? undefined, merchant };
}

// Merchant → category guess
function guessCategory(merchantRaw: string): Category {
  const m = merchantRaw.toLowerCase();
  if (/(dollarstore|clas\s?ohlson|biltema|jula)/.test(m)) return 'Home Office';
  if (/(ica|maxi|coop|hemköp|willys|lidl|7\-?eleven|pressbyrån|mc ?donald|burger king|kfc|pizza|sushi)/.test(m)) return 'Meals';
  if (/(shell|circle k|okq8|preem|taxi|uber|bolt|sl|sj|flygbuss)/.test(m)) return 'Transport';
  if (/(apotek|pharma|medicin|vård|clinic|hospital)/.test(m)) return 'Health';
  return 'Other';
}

function safeJson(s: string) {
  const m = s.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

/* ========================================================= */

const CATS: Category[] = ['Transport', 'Education', 'Home Office', 'Health', 'Meals', 'Other'];

export default function ScanReceipt() {
  const add = useStore(s => s.addExpense);
  const profile = useStore(s => s.profile);

  const [image, setImage] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);

  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [merchant, setMerchant] = useState<string>('');
  const [category, setCategory] = useState<Category>('Meals');
  const [note, setNote] = useState<string>('');

  // Permissions
  const ensurePermissions = async () => {
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return cam.status === 'granted' && lib.status === 'granted';
  };

  const choose = async () => {
    const ok = (await ImagePicker.requestMediaLibraryPermissionsAsync()).status === 'granted';
    if (!ok) {
      Alert.alert('Permission needed', 'Photos permission is required.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      base64: true,
      quality: 0.7,
      allowsEditing: true,
    });
    if (!res.canceled) {
      const a = res.assets[0];
      const b64 = a.base64;
      const uri = a.uri;
      if (b64) setImage(`data:${a.mimeType ?? 'image/jpeg'};base64,${b64}`);
      else if (uri) setImage(uri);
    }
  };

  const pick = async () => {
    if (!Device.isDevice || Platform.OS === 'web') {
      // Simulator fallback
      return choose();
    }
    const ok = await ensurePermissions();
    if (!ok) {
      Alert.alert('Permission needed', 'Camera and Photos permissions are required.');
      return;
    }
    try {
      const res = await ImagePicker.launchCameraAsync({
        base64: true,
        quality: 0.7,
        allowsEditing: true,
      });
      if (!res.canceled) {
        const a = res.assets[0];
        const b64 = a.base64;
        const uri = a.uri;
        if (b64) setImage(`data:${a.mimeType ?? 'image/jpeg'};base64,${b64}`);
        else if (uri) setImage(uri);
      }
    } catch {
      // Any runtime error → fallback
      return choose();
    }
  };

  const extract = async () => {
    if (!image) return;
    setExtracting(true);
    try {
      const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
      if (!apiKey) {
        // Demo values if no key
        setAmount('129.00');
        setDate(new Date().toISOString());
        setMerchant('Demo Bistro');
        setCategory('Meals');
        setNote('Lunch');
        setExtracting(false);
        return;
      }

      // ----- PASS 1: strict JSON via gpt-4o -----
      const sys = `
You read photos of receipts (Sweden-friendly).
Rules:
- Prefer the grand total near keywords: "TOTAL", "TOTALT", "SUMMA", "ATT BETALA", "BELOPP ATT BETALA".
- amount: number (dot decimal), date: ISO string if possible (or omit), merchant: short name, 
- category: one of [Transport, Education, Home Office, Health, Meals, Other], note: short summary.
Return ONLY JSON with keys: amount, date, merchant, category, note.
`;

      let fields: any = null;

      const res1 = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: sys },
            {
              role: 'user',
              content: [
                { type: 'text', text: 'Extract structured data from this receipt image.' },
                { type: 'image_url', image_url: { url: image } },
              ],
            },
          ],
          temperature: 0,
        }),
      });

      if (res1.ok) {
        const d1 = await res1.json();
        const text1 = d1?.choices?.[0]?.message?.content ?? '{}';
        try { fields = JSON.parse(text1); } catch { fields = safeJson(text1); }
      }

      const missingAmount = !fields || typeof fields.amount !== 'number' || !isFinite(fields.amount);

      // ----- PASS 2: raw OCR + local heuristics -----
      if (missingAmount) {
        const res2 = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: 'Return ONLY the raw text you read from the image, preserve line breaks.' },
              {
                role: 'user',
                content: [
                  { type: 'text', text: 'OCR this image.' },
                  { type: 'image_url', image_url: { url: image } },
                ],
              },
            ],
            temperature: 0,
          }),
        });

        if (res2.ok) {
          const d2 = await res2.json();
          const raw = d2?.choices?.[0]?.message?.content ?? '';
          const h = parseFromText(raw);
          fields = {
            amount: h.amount,
            date: h.date,
            merchant: h.merchant,
            category: h.merchant ? guessCategory(h.merchant) : 'Other',
            note: h.merchant ? h.merchant : 'Receipt',
          };
        }
      }

      // Apply to UI
      if (fields) {
        if (fields.amount != null) setAmount(String(fields.amount));
        if (fields.date) setDate(new Date(fields.date).toISOString());
        if (fields.merchant) setMerchant(fields.merchant);
        if (fields.category) setCategory(fields.category);
        if (fields.note) setNote(fields.note);
      } else {
        Alert.alert('Could not read', 'Try cropping the receipt or picking a sharper photo.');
      }
    } catch (e: any) {
      Alert.alert('Extraction failed', e?.message ?? 'Please try again.');
    } finally {
      setExtracting(false);
    }
  };

  const save = () => {
    const val = parseFloat(amount);
    if (!isFinite(val) || val <= 0) {
      Alert.alert('Invalid amount', 'Enter a valid amount.');
      return;
    }
    useStore.getState().addExpense({
      amount: val,
      category,
      note: note || merchant,
      date: date || new Date().toISOString(),
    });
    setAmount(''); setDate(''); setMerchant(''); setNote(''); setImage(null);
    Alert.alert('Saved', 'Expense added from receipt.');
  };

  return (
    <WaveBackground>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 24 }}>
        <Text style={{ color: colors.accent, fontWeight: '900', fontSize: 22, marginBottom: 10 }}>
          Scan receipt
        </Text>

        <Panel style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <GradientBtn icon="camera" label="Camera" onPress={pick} />
            <GradientBtn icon="images" label="Gallery" onPress={choose} />
            <GradientBtn icon="document-text" label="Extract" onPress={extract} disabled={!image || extracting} />
          </View>

          {image && (
            <View style={{ marginTop: 12, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
              <Image source={{ uri: image }} style={{ width: '100%', height: 260 }} resizeMode="cover" />
            </View>
          )}

          {extracting && (
            <View style={{ marginTop: 12, alignItems: 'center' }}>
              <ActivityIndicator color={colors.accent} />
              <Text style={{ color: colors.subtle, marginTop: 6 }}>Reading receipt…</Text>
            </View>
          )}
        </Panel>

        <Panel>
          <Text style={{ color: colors.text, fontWeight: '800', marginBottom: 10 }}>Review & save</Text>

          <Field label={`Amount (${profile.currency})`} value={amount} setValue={setAmount} kb="numeric" />
          <Field label="Date (ISO)" value={date} setValue={setDate} placeholder={new Date().toISOString()} />
          <Field label="Merchant" value={merchant} setValue={setMerchant} />

          <Text style={{ color: colors.subtle, marginBottom: 6 }}>Category</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {CATS.map(c => (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c)}
                style={{
                  borderWidth: 1,
                  borderColor: c === category ? colors.accent : colors.border,
                  backgroundColor: c === category ? '#123c31' : '#0f231c',
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              >
                <Text style={{ color: colors.text, fontWeight: '700' }}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field label="Note" value={note} setValue={setNote} placeholder="(optional)" />

          <TouchableOpacity onPress={save} style={{ alignSelf: 'flex-start', marginTop: 4 }}>
            <LinearGradient colors={['#17C6A1', '#10957E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
              <Text style={{ color: '#E9FFFA', fontWeight: '900' }}>Save expense</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Panel>
      </ScrollView>
    </WaveBackground>
  );
}

function Field({
  label, value, setValue, kb, placeholder,
}: {
  label: string;
  value: string;
  setValue: (v: string) => void;
  kb?: 'default' | 'numeric';
  placeholder?: string;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ color: colors.subtle, marginBottom: 6 }}>{label}</Text>
      <View style={{ borderColor: colors.border, borderWidth: 1, borderRadius: 10, backgroundColor: '#0f231c' }}>
        <TextInput
          keyboardType={kb ?? 'default'}
          placeholder={placeholder}
          placeholderTextColor={colors.subtle}
          value={value}
          onChangeText={setValue}
          style={{ color: colors.text, paddingHorizontal: 12, paddingVertical: Platform.OS === 'ios' ? 12 : 10 }}
        />
      </View>
    </View>
  );
}

function GradientBtn({
  icon, label, onPress, disabled,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled} activeOpacity={0.9} style={{ opacity: disabled ? 0.6 : 1 }}>
      <LinearGradient
        colors={['#142F2A', '#0F2521']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.06)',
        }}
      >
        <Ionicons name={icon} size={18} color={colors.text} />
        <Text style={{ color: colors.text, fontWeight: '700' }}>{label}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}
