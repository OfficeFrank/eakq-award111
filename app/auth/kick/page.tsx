import Link from 'next/link';
import { getKickSession } from '@/lib/auth';
import { KickConnectForm } from '@/components/kick-connect-form';
export const dynamic = 'force-dynamic';
const errors: Record<string, string> = {
  not_configured: 'لم تكتمل إعدادات ربط Kick في السيرفر.', cancelled: 'تم إلغاء تسجيل الدخول.', invalid_state: 'انتهت جلسة التحقق. حاول مرة أخرى.',
  token_exchange: 'تعذر إكمال التفويض من Kick.', profile: 'لم نتمكن من قراءة بيانات حساب Kick.', server: 'حدث خطأ أثناء التحقق.',
  invalid_username: 'اسم المستخدم غير صالح.', username_mismatch: 'الحساب الذي وافقت به لا يطابق اسم المستخدم الذي أدخلته.'
};
export default async function KickAuthPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, session] = await Promise.all([searchParams, getKickSession()]);
  return <div className="wrap inner-page"><section className="notice" style={{ maxWidth: 620, marginInline: 'auto', padding: 28 }}>
    <h1>توثيق حساب Kick</h1>
    {session ? <p>الحساب الموثق حاليًا: <b dir="ltr">@{session.username}</b></p> : <p>اكتب اسم مستخدم Kick. سننقلك إلى صفحة Kick الرسمية لتسجيل الدخول والموافقة، ثم نتحقق أن الحساب الذي وافق هو نفسه الذي أدخلته.</p>}
    {error && <p role="alert">{errors[error] || 'تعذر تسجيل الدخول.'}</p>}
    {!session && <KickConnectForm />}
    <p><Link href="/vote/review">العودة إلى التصويت</Link></p>
  </section></div>;
}
