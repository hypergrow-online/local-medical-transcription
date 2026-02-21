import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { Suspense } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { initializeDatabase } from '@/db/database';
import { LlamaProvider } from '@/features/llm/LlamaProvider';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

function LoadingFallback() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color="#2563eb" />
    </View>
  );
}

export default function RootLayout() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SQLiteProvider databaseName="historia_medica.db" onInit={initializeDatabase}>
        <LlamaProvider>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: '#f8fafc' },
              headerTintColor: '#1e293b',
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="new-recording"
              options={{
                title: 'Nueva Grabacion',
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="record/[id]"
              options={{ title: 'Historia Medica' }}
            />
          </Stack>
        </LlamaProvider>
      </SQLiteProvider>
    </Suspense>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
});
