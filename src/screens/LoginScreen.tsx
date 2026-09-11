import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {tokenStorage} from '../storage/tokenStorage';

interface Props {
  onLogin: (
    account: string,
    password: string,
    remember: boolean,
  ) => Promise<void>;
}

export default function LoginScreen({onLogin}: Props) {
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSavedCredentials();
  }, []);

  const loadSavedCredentials = async () => {
    const creds = await tokenStorage.getCredentials();
    if (creds) {
      setAccount(creds.account);
      setPassword(creds.password);
    }
  };

  const handleLogin = async () => {
    if (!account.trim() || !password.trim()) {
      Alert.alert('Login', 'Please enter account and password');
      return;
    }

    setLoading(true);
    try {
      await onLogin(account.trim(), password.trim(), remember);
    } catch (error: any) {
      const msg = error.response?.data?.msg || error.message || 'Login failed';
      Alert.alert('Login failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor="#101820" />

      <View style={styles.hero}>
        <View style={styles.brandRow}>
          <View style={styles.logoFrame}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          <View style={styles.brandText}>
            <Text style={styles.kicker}>SKUNIVERSES WMS</Text>
            <Text style={styles.title}>Warehouse Inventory</Text>
          </View>
        </View>

        <View style={styles.heroStat}>
          <Text style={styles.heroStatLabel}>HDE</Text>
          <Text style={styles.heroStatValue}>Inventory</Text>
        </View>
      </View>

      <View style={styles.formPanel}>
        <Text style={styles.panelTitle}>Operator Login</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Account</Text>
          <TextInput
            style={styles.input}
            placeholder="Account"
            placeholderTextColor="#8b95a5"
            value={account}
            onChangeText={setAccount}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#8b95a5"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={handleLogin}
          />
        </View>

        <TouchableOpacity
          style={styles.rememberRow}
          onPress={() => setRemember(!remember)}
          activeOpacity={0.82}>
          <View style={[styles.checkbox, remember && styles.checkboxActive]}>
            {remember ? <View style={styles.checkboxDot} /> : null}
          </View>
          <Text style={styles.rememberText}>Remember account</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.loginButton, loading && styles.loginButtonDisabled]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.86}>
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.loginText}>Open Inventory</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef1f5',
  },
  hero: {
    minHeight: 300,
    backgroundColor: '#101820',
    paddingHorizontal: 20,
    paddingTop: 36,
    paddingBottom: 58,
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logoFrame: {
    width: 66,
    height: 66,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 46,
    height: 46,
  },
  brandText: {
    flex: 1,
  },
  kicker: {
    color: '#6ee7c8',
    fontSize: 12,
    fontWeight: '900',
  },
  title: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '900',
    marginTop: 4,
  },
  heroStat: {
    width: 156,
    height: 86,
    borderRadius: 8,
    backgroundColor: '#1c2633',
    borderWidth: 1,
    borderColor: '#2b394a',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  heroStatLabel: {
    color: '#ffb28f',
    fontSize: 12,
    fontWeight: '900',
  },
  heroStatValue: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 4,
  },
  formPanel: {
    marginHorizontal: 16,
    marginTop: -38,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    padding: 18,
    borderWidth: 1,
    borderColor: '#dfe5ee',
    shadowColor: '#101820',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 7,
  },
  panelTitle: {
    color: '#101820',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    color: '#445066',
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 7,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: '#cfd8e4',
    borderRadius: 8,
    paddingHorizontal: 14,
    backgroundColor: '#f7f9fc',
    color: '#101820',
    fontSize: 16,
    fontWeight: '800',
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
    marginBottom: 14,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#c8d2df',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkboxActive: {
    backgroundColor: '#ff6b35',
    borderColor: '#ff6b35',
  },
  checkboxDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffffff',
  },
  rememberText: {
    color: '#445066',
    fontSize: 14,
    fontWeight: '800',
  },
  loginButton: {
    height: 56,
    borderRadius: 8,
    backgroundColor: '#ff6b35',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonDisabled: {
    opacity: 0.65,
  },
  loginText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
});
