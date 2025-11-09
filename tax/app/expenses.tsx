import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { Panel, colors, WaveBackground } from '../src/ui';
import { useStore } from '../src/store';
import type { Category } from '../src/types';

const CATS: Category[] = ['Transport','Education','Home Office','Health','Meals','Other'];

export default function ExpensesScreen() {
  const add = useStore(s => s.addExpense);
  const remove = useStore(s => s.removeExpense);
  const expenses = useStore(s => s.expenses);
  const profile = useStore(s => s.profile);

  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>('Transport');
  const [note, setNote] = useState('');

  const onSave = () => {
    const val = parseFloat(amount);
    if (!isFinite(val) || val <= 0) return;
    add({ amount: val, category, note, date: new Date().toISOString() });
    setAmount(''); setNote('');
  };

  return (
    <WaveBackground>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 24 }}>
        <Panel>
          <Text style={{ color: colors.text, fontWeight: '800', marginBottom: 10 }}>Add Expense</Text>

          <Text style={{ color: colors.subtle, marginBottom: 6 }}>Amount ({profile.currency})</Text>
          <TextInput
            keyboardType="numeric"
            placeholder="e.g., 49.90"
            placeholderTextColor={colors.subtle}
            value={amount}
            onChangeText={setAmount}
            style={{ color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12, backgroundColor: '#0f231c' }}
          />

          <Text style={{ color: colors.subtle, marginBottom: 6 }}>Category</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {CATS.map(c => (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c)}
                style={{ borderWidth: 1, borderColor: c === category ? colors.accent : colors.border, backgroundColor: c === category ? '#123c31' : '#0f231c', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 }}
              >
                <Text style={{ color: colors.text, fontWeight: '700' }}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={{ color: colors.subtle, marginBottom: 6 }}>Note (optional)</Text>
          <TextInput
            placeholder="Describe it briefly"
            placeholderTextColor={colors.subtle}
            value={note}
            onChangeText={setNote}
            style={{ color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12, backgroundColor: '#0f231c' }}
          />

          <TouchableOpacity onPress={onSave} style={{ alignSelf: 'flex-start', backgroundColor: '#123c31', borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>Save</Text>
          </TouchableOpacity>
        </Panel>

        <Panel>
          <Text style={{ color: colors.text, fontWeight: '800', marginBottom: 10 }}>Recent</Text>
          {expenses.length === 0 ? (
            <Text style={{ color: colors.subtle }}>No expenses yet.</Text>
          ) : (
            expenses.map(e => (
              <View key={e.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#0f231c' }}>
                <View style={{ flexShrink: 1, paddingRight: 10 }}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>{e.category}</Text>
                  <Text style={{ color: colors.subtle }}>{new Date(e.date).toLocaleDateString()} {e.note ? `• ${e.note}` : ''}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Text style={{ color: colors.text, fontWeight: '800' }}>{Math.round(e.amount)} {profile.currency}</Text>
                  <TouchableOpacity onPress={() => remove(e.id)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                    <Text style={{ color: '#ef4444', fontWeight: '900' }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </Panel>
      </ScrollView>
    </WaveBackground>
  );
}
