// Temporary platform proof: replaced by the calendar once storage is shown to work everywhere.
import { randomUUID } from 'expo-crypto';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { createEventRepository, type EventRepository } from '@/database/repositories/eventRepository';

async function open(onWaiting: () => void): Promise<EventRepository> {
  const { acquireDatabaseLock } = await import('@/database/databaseLock');
  await acquireDatabaseLock(onWaiting);
  const { openExpoDriver } = await import('@/database/expoDriver');
  const { migrate } = await import('@/database/migrations');
  const driver = await openExpoDriver();
  await migrate(driver);
  return createEventRepository(driver, randomUUID);
}

export default function Proof() {
  const [status, setStatus] = useState('loading');
  const [events, setEvents] = useState<EventRepository | null>(null);
  const refresh = async (repo: EventRepository) => setStatus(`saved events: ${(await repo.listAll()).length}`);

  useEffect(() => {
    open(() => setStatus('open in another tab'))
      .then(async (repo) => {
        setEvents(repo);
        await refresh(repo);
      })
      .catch((error: unknown) => setStatus(`ERROR ${String(error)}`));
  }, []);

  const add = async () => {
    if (!events) return;
    const startAt = Date.now();
    await events.create({ title: 'Proof', description: '', categoryId: 'starter-work', timeZone: 'UTC', isAllDay: false, startAt, endAt: startAt + 3_600_000 });
    await refresh(events);
  };

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 }}>
      <Animated.View entering={FadeIn}>
        <Text testID="status">{status}</Text>
      </Animated.View>
      <Pressable testID="add" accessibilityRole="button" onPress={add}>
        <Text>Add event</Text>
      </Pressable>
    </View>
  );
}
