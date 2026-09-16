import React from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';

type State = { failed: boolean };

export class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    if (__DEV__) console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>WASHNOW</Text>
          <Text accessibilityRole="header" style={styles.title}>Une erreur inattendue est survenue</Text>
          <Text style={styles.body}>Vos données sont conservées. Relancez l’écran pour reprendre votre session.</Text>
          <Pressable accessibilityRole="button" onPress={() => this.setState({ failed: false })} style={styles.button}>
            <Text style={styles.buttonLabel}>Réessayer</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#F5F8FA' },
  card: { width: '100%', maxWidth: 520, padding: 28, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE7EE' },
  eyebrow: { color: '#00AFC1', fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  title: { marginTop: 9, color: '#071D35', fontSize: 25, lineHeight: 31, fontWeight: '900' },
  body: { marginTop: 10, color: '#64788C', fontSize: 15, lineHeight: 22 },
  button: { alignSelf: 'flex-start', marginTop: 20, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, backgroundColor: '#071D35' },
  buttonLabel: { color: '#FFFFFF', fontWeight: '900' },
});
