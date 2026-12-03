import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSession } from '../lib/session';

const blue = '#1162B4';
const inputStyle = { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14, color: '#14263D', textAlign: 'right' as const };

export default function LoginScreen() {
  const { profile, ready, register } = useSession();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+966');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!ready) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color={blue} /></View>;
  if (profile) return <Redirect href="/" />;

  async function submit() {
    setBusy(true);
    setError('');
    const message = await register(phone, name);
    setError(message || '');
    setBusy(false);
  }

  return <View style={{ flex: 1, backgroundColor: '#F5F7FA', justifyContent: 'center', padding: 24, gap: 20 }}>
    <View style={{ gap: 8, alignItems: 'flex-end' }}>
      <Text style={{ color: blue, fontSize: 15, fontWeight: '700', letterSpacing: 2 }}>LUNDRIA</Text>
      <Text style={{ color: '#14263D', fontSize: 29, fontWeight: '700' }}>غسيلك من بيتك</Text>
      <Text style={{ color: '#64748B', textAlign: 'right', lineHeight: 24 }}>
        أنشئ حسابك واطلب استلام ملابسك من باب البيت.
      </Text>
    </View>
    <View style={{ backgroundColor: 'white', borderRadius: 20, padding: 18, gap: 14 }}>
      <Text style={{ color: '#334155', textAlign: 'right' }}>الاسم</Text>
      <TextInput value={name} onChangeText={setName} placeholder="اسمك" style={inputStyle} textAlign="right" autoCapitalize="words" maxLength={80} />
      <Text style={{ color: '#334155', textAlign: 'right' }}>رقم الجوال</Text>
      <TextInput value={phone} onChangeText={setPhone} placeholder="+9665XXXXXXXX" keyboardType="phone-pad" style={inputStyle} textAlign="left" maxLength={16} />
      {!!error && <Text style={{ color: '#B42318', textAlign: 'right' }}>{error}</Text>}
      <Pressable disabled={busy} onPress={submit} style={{ backgroundColor: blue, borderRadius: 12, padding: 16, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>
        {busy ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontWeight: '700' }}>إنشاء حساب ومتابعة</Text>}
      </Pressable>
    </View>
    <Text style={{ color: '#94A3B8', textAlign: 'center', fontSize: 12, lineHeight: 20 }}>
      سيتم حفظ دخولك على هذا الجهاز. لا يمكن استرجاع الحساب على جهاز آخر بدون التحقق من رقم الجوال.
    </Text>
  </View>;
}
