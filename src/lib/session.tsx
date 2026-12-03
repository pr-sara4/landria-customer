import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { errorMessage, supabase } from './supabase';

export type CustomerProfile = { id: string; name: string; phone: string; active: boolean };
type SessionContextValue = {
  profile: CustomerProfile | null;
  ready: boolean;
  register: (phone: string, name: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};
const Context = createContext<SessionContextValue | null>(null);

async function loadCustomer(id: string) {
  const { data, error } = await supabase.from('customer_accounts')
    .select('id,name,phone,active').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as CustomerProfile | null;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        if (alive) setReady(true);
        return;
      }
      const customer = data.session ? await loadCustomer(data.session.user.id).catch(() => null) : null;
      if (!alive) return;
      if (customer?.active) setProfile(customer);
      else if (data.session) await supabase.auth.signOut({ scope: 'local' });
      setReady(true);
    })();
    const { data: listener } = supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') setProfile(null);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  async function register(phoneInput: string, nameInput: string) {
    const phone = phoneInput.replace(/[\\s()-]/g, '');
    const name = nameInput.trim();
    if (!/^\\+[1-9]\\d{7,14}$/.test(phone)) return 'اكتب رقم الجوال بالصيغة الدولية، مثل +9665XXXXXXXX.';
    if (!name || name.length > 80) return 'اكتب اسمك (بحد أقصى 80 حرفًا).';

    const { data: authData, error: authError } = await supabase.auth.signInAnonymously();
    if (authError || !authData.user) return errorMessage(authError ?? 'تعذر إنشاء جلسة للحساب.');

    const { data, error } = await supabase.rpc('customer_register', {
      p_name: name,
      p_phone: phone,
    });
    if (error || !data) {
      await supabase.auth.signOut({ scope: 'local' });
      const message = errorMessage(error);
      if (/PHONE_ALREADY_REGISTERED/i.test(message)) return 'هذا الرقم مسجل من قبل. ما نقدر نسترجع الحساب بدون التحقق من ملكية الرقم.';
      if (/ANONYMOUS_SESSION_REQUIRED/i.test(message)) return 'فعّلي تسجيل الدخول المجهول في إعدادات Supabase ثم حاولي مرة ثانية.';
      if (/BAD_CUSTOMER_PHONE/i.test(message)) return 'رقم الجوال غير صحيح.';
      if (/BAD_CUSTOMER_NAME/i.test(message)) return 'الاسم غير صحيح.';
      return message;
    }

    const customer = data as CustomerProfile;
    if (!customer.active) {
      await supabase.auth.signOut({ scope: 'local' });
      return 'الحساب غير نشط. تواصلي مع الدعم.';
    }
    setProfile(customer);
    return null;
  }

  async function signOut() {
    await supabase.auth.signOut({ scope: 'local' });
    setProfile(null);
  }

  return <Context.Provider value={{ profile, ready, register, signOut }}>{children}</Context.Provider>;
}

export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}
