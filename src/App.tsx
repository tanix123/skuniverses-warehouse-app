import React, {useState} from 'react';
import {ActivityIndicator, View, StyleSheet} from 'react-native';
import {useAuth} from './hooks/useAuth';
import LoginScreen from './screens/LoginScreen';
import ScannerScreen from './screens/ScannerScreen';
import BoxDetailScreen from './screens/BoxDetailScreen';
import type {BoxLabelInfo} from './types';

type Screen = 'scanner' | 'detail';

export default function App() {
  const {isLoggedIn, loading, login, logout} = useAuth();
  const [currentScreen, setCurrentScreen] = useState<Screen>('scanner');
  const [currentBox, setCurrentBox] = useState<BoxLabelInfo | null>(null);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#1890ff" />
      </View>
    );
  }

  if (!isLoggedIn) {
    return <LoginScreen onLogin={login} />;
  }

  if (currentScreen === 'detail' && currentBox) {
    return (
      <BoxDetailScreen
        box={currentBox}
        onBack={() => {
          setCurrentScreen('scanner');
          setCurrentBox(null);
        }}
        onBoxUpdated={updated => setCurrentBox(updated)}
      />
    );
  }

  return (
    <ScannerScreen
      onBoxLoaded={box => {
        setCurrentBox(box);
        setCurrentScreen('detail');
      }}
      onLogout={logout}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f2f5',
  },
});
