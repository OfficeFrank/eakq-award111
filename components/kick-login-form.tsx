'use client';

import { ArrowLeft } from 'lucide-react';
import { useKickSession } from './kick-session-provider';

export function KickLoginForm({ returnTo = '/vote' }: { returnTo?: string }) {
  const { configured, loading } = useKickSession();
  return <form className="kick-login-form" action="/auth/kick/start" method="get">
    <p>اكتب اسم حسابك، ثم وافق على طلب الإذن في Kick لتأكيد ملكيتك له.</p>
    <label htmlFor="kick-username">اسم مستخدم Kick</label>
    <input id="kick-username" name="username" placeholder="@username" dir="ltr" required
      pattern={"@?[A-Za-z0-9_\\-]{1,25}"} maxLength={26} autoComplete="username" />
    <input type="hidden" name="returnTo" value={returnTo} />
    {!loading && !configured && <p role="status">تسجيل الدخول غير مهيأ على الخادم بعد.</p>}
    <button className="button button-primary" disabled={loading || !configured} type="submit">
      المتابعة إلى Kick <ArrowLeft size={17} />
    </button>
  </form>;
}
