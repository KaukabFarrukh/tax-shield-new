import React, { useState } from 'react';
import { ScrollView, View, Text } from 'react-native';
import { AlertRow, colors, WaveBackground } from '../src/ui';
import type { AlertItem } from '../src/types';

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState<AlertItem[]>([
    { id: 'a1', title: 'Quarterly Tax Payment Due', detail: 'Your next estimated tax payment is due on Dec 15.', level: 'HIGH', time: 'Today, 10:00 AM', acknowledged: false },
    { id: 'a2', title: 'Mileage Log Reminder', detail: 'You have not logged any car expenses this month.', level: 'MED', time: 'Yesterday, 6:45 PM', acknowledged: false },
    { id: 'a3', title: 'Possible Deduction Missed', detail: 'Detected a subscription that might be deductible.', level: 'LOW', time: '2 days ago', acknowledged: true },
  ]);

  const handleAck = (id: string) => {
    setAlerts(prev => prev.map(a => (a.id === id ? { ...a, acknowledged: true } : a)));
  };

  return (
    <WaveBackground>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 24 }}>
        <Text style={{ color: colors.accent, fontWeight: '900', fontSize: 22, marginBottom: 10 }}>
          Tax Alerts
        </Text>

        {alerts.map(a => (
          <AlertRow key={a.id} a={a} onAck={() => handleAck(a.id)} />
        ))}

        {alerts.every(a => a.acknowledged) && (
          <View style={{ alignItems: 'center', marginTop: 20 }}>
            <Text style={{ color: colors.subtle }}>✅ All caught up!</Text>
          </View>
        )}
      </ScrollView>
    </WaveBackground>
  );
}
