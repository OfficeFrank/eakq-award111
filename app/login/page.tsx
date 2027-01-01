import Link from 'next/link';
import { KickLoginForm } from '@/components/kick-login-form';
import { PageHeading } from '@/components/page-parts';
import { safeReturnTo } from '@/lib/kick-auth';

const errors: Record<string, string> = {
  username: 'أدخل اسم مستخدم Kick صالحًا.',
  expired: 'انتهت محاولة الدخول. حاول مجددًا.',
  denied: 'لم يتم منح الإذن في Kick.',
  mismatch: 'الحساب الذي وافق على الإذن لا يطابق اسم المستخدم المدخل.',
  failed: 'تعذر إكمال الدخول عبر Kick. حاول مجددًا.'
};
export const metadata = { title: 'الدخول عبر Kick' };
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; returnTo?: string }> }) {
  const params = await searchParams;
  return <div className="wrap inner-page">
    <PageHeading title="الدخول عبر Kick" breadcrumb="تسجيل الدخول" description="أكد حسابك للمشاركة في التصويت." />
    <section className="kick-login-page">
      {params.error && errors[params.error] && <p className="notice" role="alert">{errors[params.error]}</p>}
      <KickLoginForm returnTo={safeReturnTo(params.returnTo)} />
      <Link className="text-link" href="/vote">العودة للفئات</Link>
    </section>
  </div>;
}
