import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Linking from 'expo-linking';
import { supabase } from '../../../lib/supabase';

type Status = { connected: boolean; displayName?: string; reconnect?: boolean };

export function SpotifyConnection({ userId, textColor }: { userId: string; textColor: string }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const starting = useRef(false);
  const sequence = useRef(0);
  const invoke = useCallback(async (action: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user.id !== userId) throw new Error('請重新登入 Spholio。');
    const { data, error } = await supabase.functions.invoke('spotify-connect', { body: { action } });
    if (error) throw new Error('無法連線 Spotify 服務，請稍後再試。');
    return data;
  }, [userId]);
  const refresh = useCallback(async () => {
    const request = ++sequence.current;
    try {
      const data = await invoke('status');
      if (alive.current && request === sequence.current) { setStatus(data); setMessage(''); }
    } catch (error) {
      if (alive.current && request === sequence.current) setMessage((error as Error).message);
    }
  }, [invoke]);
  useEffect(() => {
    alive.current = true;
    // refresh only sets state after awaiting a network request (no synchronous update).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    return () => { alive.current = false; listener.remove(); };
  }, [refresh]);
  async function connect() {
    if (starting.current) return;
    starting.current = true;
    setBusy(true);
    setMessage('');
    try {
      const { url } = await invoke('start');
      const target = new URL(url);
      if (target.origin !== 'https://accounts.spotify.com' || target.pathname !== '/authorize') throw new Error('授權網址無效。');
      await Linking.openURL(url);
      if (alive.current) setMessage('授權完成後，請手動返回 Expo Go，再按「更新狀態」。');
    } catch (error) {
      if (alive.current) setMessage((error as Error).message);
    } finally { starting.current = false; if (alive.current) setBusy(false); }
  }
  return <View style={styles.container}>
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={connect} style={[styles.button, busy && { opacity: 0.6 }]}>
      <Text style={styles.label}>{busy ? '正在開啟…' : status?.connected ? '重新連結 Spotify 帳號' : '連結 Spotify 帳號'}</Text>
    </TouchableOpacity>
    <Text accessibilityLiveRegion="polite" style={{ color: textColor, textAlign: 'center' }}>
      {status === null ? '尚未取得連結狀態' : status.reconnect ? '授權已失效，請重新連結' : status.connected ? `已連結：${status.displayName || 'Spotify'}` : '尚未連結 Spotify'}
    </Text>
    {!!message && <Text accessibilityLiveRegion="polite" style={{ color: textColor, textAlign: 'center' }}>{message}</Text>}
    <TouchableOpacity accessibilityRole="button" onPress={refresh} style={styles.refresh}><Text style={{ color: textColor }}>更新狀態</Text></TouchableOpacity>
  </View>;
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 10, marginTop: 16 },
  button: { backgroundColor: '#1ED760', paddingHorizontal: 14, paddingVertical: 12, minHeight: 44, borderRadius: 24 },
  label: { fontSize: 14, fontWeight: '600', color: '#102316' },
  refresh: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
});
