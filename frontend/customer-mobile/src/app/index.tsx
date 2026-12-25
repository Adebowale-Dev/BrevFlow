import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  currentUser,
  signIn,
  restoreSession,
  signOut,
  errorMessage,
} from '@/lib/api';
type User = { name: string; email: string; role: string };
export default function Home() {
  const [ready, setReady] = useState(false),
    [signedIn, setSignedIn] = useState(false),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [name, setName] = useState(''),
    [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const cache = useQueryClient();
  useEffect(() => {
    restoreSession()
      .then(() => setSignedIn(true))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  const user = useQuery<User>({
    queryKey: ['me'],
    queryFn: currentUser,
    enabled: signedIn,
  });
  async function submit() {
    setBusy(true);
    setError('');
    try {
      if (
        !(await signIn(
          register
            ? { name, email, password, role: 'INDIVIDUAL_CUSTOMER' }
            : { email, password },
          register,
        ))
      ) {
        setError('Use a customer account to sign in.');
        return;
      }

      setPassword('');
      setSignedIn(true);
      await cache.invalidateQueries({ queryKey: ['me'] });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await signOut();
    } catch {
      setError(
        'Signed out on this device. Server revocation could not be confirmed.',
      );
    } finally {
      setSignedIn(false);
      cache.removeQueries({ queryKey: ['me'] });
      setBusy(false);
    }
  }
  if (!ready)
    return (
      <View style={s.center}>
        <ActivityIndicator
          color="#13765b"
          accessibilityLabel="Restoring session"
        />
      </View>
    );
  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.brand}>
          <Text style={s.mark}>b.</Text>
          <Text style={s.brandText}>BevFlow</Text>
        </View>
        <Text style={s.eyebrow}>YOUR EVERYDAY REFRESHMENT</Text>
        <Text style={s.title}>
          {signedIn
            ? 'Welcome back.'
            : register
              ? 'Create your account.'
              : 'Good to see you.'}
        </Text>
        <Text style={s.description}>
          Your beverage account, all in one place.
        </Text>
        {error ? (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        ) : null}
        {signedIn ? (
          <View style={s.card}>
            {user.isPending ? (
              <ActivityIndicator />
            ) : user.isError ? (
              <>
                <Text style={s.error}>{errorMessage(user.error)}</Text>
                <Pressable onPress={() => user.refetch()}>
                  <Text style={s.link}>Try again</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={s.cardTitle}>{user.data.name}</Text>
                <Text style={s.description}>{user.data.email}</Text>
                <Text style={s.badge}>
                  {user.data.role.replaceAll('_', ' ')}
                </Text>
                <Text style={s.description}>
                  Your account is ready. Shopping and order tracking will be
                  available in a later release.
                </Text>
              </>
            )}
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={s.secondary}
              onPress={logout}
            >
              <Text style={s.link}>Sign out</Text>
            </Pressable>
          </View>
        ) : (
          <View style={s.card}>
            {register ? (
              <>
                <Text style={s.label}>Full name</Text>
                <TextInput
                  accessibilityLabel="Full name"
                  style={s.input}
                  value={name}
                  onChangeText={setName}
                  autoComplete="name"
                />
              </>
            ) : null}
            <Text style={s.label}>Email address</Text>
            <TextInput
              accessibilityLabel="Email address"
              style={s.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
            <Text style={s.label}>Password</Text>
            <TextInput
              accessibilityLabel="Password"
              style={s.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={register ? 'new-password' : 'current-password'}
            />
            {register ? (
              <Text style={s.description}>Use 12 or more characters.</Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              disabled={busy || !email || !password || (register && !name)}
              style={[s.button, busy ? { opacity: 0.6 } : {}]}
              onPress={submit}
            >
              <Text style={s.buttonText}>
                {busy
                  ? 'Please wait…'
                  : register
                    ? 'Create account'
                    : 'Sign in'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setRegister(!register);
                setError('');
              }}
            >
              <Text style={s.link}>
                {register
                  ? 'Already registered? Sign in'
                  : 'New to BevFlow? Create an account'}
              </Text>
            </Pressable>
          </View>
        )}
        <Text style={s.footer}>BevFlow · Customer workspace</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f4f6f2' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: {
    padding: 28,
    paddingTop: 80,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
    gap: 16,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 32,
  },
  mark: {
    backgroundColor: '#13765b',
    color: 'white',
    fontSize: 30,
    fontWeight: '800',
    borderRadius: 14,
    width: 48,
    height: 48,
    textAlign: 'center',
  },
  brandText: { fontSize: 26, fontWeight: '700', color: '#142e25' },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 2,
    color: '#486659',
    fontWeight: '700',
  },
  title: {
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: -1.5,
    color: '#142e25',
  },
  description: { fontSize: 15, lineHeight: 23, color: '#5d6d63' },
  card: {
    padding: 24,
    backgroundColor: 'white',
    borderRadius: 24,
    gap: 14,
    marginTop: 12,
    borderColor: '#e1e8df',
    borderWidth: 1,
  },
  cardTitle: { fontSize: 24, fontWeight: '700', color: '#142e25' },
  label: { fontSize: 13, fontWeight: '600', color: '#243e30' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd6cc',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: '#142e25',
  },
  button: {
    backgroundColor: '#13765b',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 8,
  },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 16 },
  link: {
    color: '#13765b',
    fontWeight: '600',
    textAlign: 'center',
    padding: 8,
  },
  secondary: { borderWidth: 1, borderColor: '#cbd6cc', borderRadius: 12 },
  error: { color: '#9f2222', lineHeight: 22 },
  badge: {
    color: '#13765b',
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: '700',
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: '#78877b',
    marginTop: 28,
  },
});
