import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet } from 'react-native';
import { useAuthContext } from '../hooks/AuthContext';

const VerifyNoticeScreen = (): JSX.Element => {
  const [token, setToken] = useState('');
  const { verifyEmail, loading, error } = useAuthContext();
  const [message, setMessage] = useState<string | null>(null);

  const handleVerify = async () => {
    await verifyEmail(token);
    setMessage('Email verified. Please login again.');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Email Verification</Text>
      <Text style={styles.text}>Paste the verification token from your email below.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {message ? <Text style={styles.success}>{message}</Text> : null}
      <TextInput placeholder="Verification token" style={styles.input} value={token} onChangeText={setToken} autoCapitalize="none" />
      <Button title={loading ? 'Verifying...' : 'Verify Email'} onPress={handleVerify} disabled={loading} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 28, marginBottom: 16, fontWeight: '700' },
  text: { fontSize: 16, marginBottom: 20 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 20 },
  error: { color: '#d32f2f', marginBottom: 12 },
  success: { color: '#2e7d32', marginBottom: 12 }
});

export default VerifyNoticeScreen;
