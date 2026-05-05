import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AppNavigator from './navigation/AppNavigator';
import { AuthProvider, useAuthContext } from './hooks/AuthContext';
import { useNetworkSync } from './hooks/useNetworkSync';
import { View, Text } from 'react-native';

const queryClient = new QueryClient();

const SyncOverlay = (): JSX.Element => {
  const { logout } = useAuthContext();
  const { isOnline, syncing } = useNetworkSync(logout);

  if (!isOnline) {
    return <View style={{ padding: 8, backgroundColor: '#f8d7da' }}><Text style={{ color: '#842029' }}>Offline mode enabled. Actions will sync when connected.</Text></View>;
  }

  if (syncing) {
    return <View style={{ padding: 8, backgroundColor: '#cff4fc' }}><Text style={{ color: '#055160' }}>Syncing queued actions...</Text></View>;
  }

  return <></>;
};

const AppContent = (): JSX.Element => (
  <SafeAreaProvider>
    <SyncOverlay />
    <AppNavigator />
  </SafeAreaProvider>
);

const App = (): JSX.Element => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
