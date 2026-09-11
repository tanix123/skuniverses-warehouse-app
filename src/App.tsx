import React, {useState} from 'react';
import {ActivityIndicator, View, StyleSheet} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {useAuth} from './hooks/useAuth';
import LoginScreen from './screens/LoginScreen';
import WorkspaceScreen from './screens/WorkspaceScreen';

export default function App() {
  const {isLoggedIn, loading, login, logout} = useAuth();
  const [sessionKey, setSessionKey] = useState(0);

  if (loading) {
    return (
      <SafeAreaProvider>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#ff6b35" />
        </View>
      </SafeAreaProvider>
    );
  }

  if (!isLoggedIn) {
    return (
      <SafeAreaProvider>
        <LoginScreen onLogin={login} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <WorkspaceScreen
        key={sessionKey}
        onLogout={async () => {
          await logout();
          setSessionKey(value => value + 1);
        }}
      />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#eef1f5',
  },
});
