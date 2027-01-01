'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, LogIn, X, Vote, Menu, House, Trophy, Info } from 'lucide-react';
import { Brand } from './brand';
import { useVoteDrafts } from './vote-drafts-provider';
import { shieldArt } from '@/lib/presentation';
import { MAX_VOTE_CHOICES } from '@/lib/vote-drafts.mjs';
import type { Category } from '@/lib/types';
import { KickLoginForm } from './kick-login-form';
import { useKickSession } from './kick-session-provider';

export function Header({ logoUrl, categories }: { logoUrl: string | null; categories: Category[] }) {
  const { drafts } = useVoteDrafts();
  const { user } = useKickSession();
  const [view, setView] = useState<'votes' | 'login' | 'guide' | null>(null);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const count = categories.filter(c => drafts[c.slug] || user?.voted.includes(c.slug)).length;
  useEffect(() => {
    if (view && !dialog.current?.open) dialog.current?.showModal();
    if (!view && dialog.current?.open) dialog.current.close();
    if (view) title.current?.focus();
  }, [view]);
  useEffect(() => {
    if (!menu) return;
    const outside = (event: PointerEvent) => { if (!menuRef.current?.contains(event.target as Node)) setMenu(false); };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenu(false); menuToggle.current?.focus(); }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [menu]);
  const open = (next: 'votes' | 'login' | 'guide') => {
    setMenu(false);
    setView(next);
  };
  return <>
    <header className="site-header">
      <div className="header-inner wrap">
        <Link href="/" className="brand-link" aria-label="eakq Awards — الرئيسية"><Brand logoUrl={logoUrl} /></Link>
        <div className="header-controls" ref={menuRef}>
          <button className="header-login" onClick={() => open('login')}><LogIn size={17} /> {user ? user.username : 'تسجيل الدخول'}</button>
          <button ref={menuToggle} className="header-menu-toggle" aria-label={menu ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={menu} aria-controls="quick-links" onClick={() => setMenu(!menu)}>
            {menu ? <X size={19} /> : <Menu size={19} />}
          </button>
          {menu && <nav id="quick-links" className="quick-links" aria-label="روابط الموقع">
            <Link className={pathname === '/' ? 'current' : ''} href="/" onClick={() => setMenu(false)}><House size={17} /> الرئيسية</Link>
            <Link className={pathname.startsWith('/awards') ? 'current' : ''} href="/awards" onClick={() => setMenu(false)}><Trophy size={17} /> فئات الجوائز</Link>
            <button onClick={() => open('votes')}><Vote size={17} /> تصويتاتي <small dir="ltr">{count}/{MAX_VOTE_CHOICES}</small></button>
            <button onClick={() => open('guide')}><Info size={17} /> طريقة التصويت</button>
          </nav>}
        </div>
      </div>
    </header>
    <dialog ref={dialog} className="votes-dialog" aria-labelledby="votes-dialog-title"
      onClose={() => setView(null)} onClick={e => { if (e.target === e.currentTarget) setView(null); }}>
      <div className="votes-dialog-content">
        <button className="votes-close" onClick={() => setView(null)} aria-label="إغلاق"><X size={19} /></button>
        {view === 'login' ? <>
          <div className="votes-login-icon"><LogIn size={24} /></div>
          <h2 ref={title} tabIndex={-1} id="votes-dialog-title">{user ? 'حساب Kick' : 'الدخول عبر Kick'}</h2>
          {user ? <>
            <p className="votes-dialog-note" dir="ltr">@{user.username}</p>
            <Link href="/vote/review" className="button button-primary votes-dialog-action" onClick={() => setView(null)}>مراجعة التصويت</Link>
            <form action="/auth/logout" method="post"><button className="button button-secondary votes-dialog-action" type="submit">تسجيل الخروج</button></form>
          </> : <KickLoginForm />}
        </> : view === 'guide' ? <>
          <h2 ref={title} tabIndex={-1} id="votes-dialog-title">طريقة التصويت</h2>
          <ol className="voting-guide">
            <li>افتح فئات الجوائز واختر الفئة التي تريد المشاركة فيها.</li>
            <li>اختر مرشحًا واحدًا لكل فئة تريد التصويت فيها عند فتحها.</li>
            <li>يمكنك التصويت في ثماني فئات كحد أقصى.</li>
            <li>سجّل الدخول عبر Kick وراجع اختياراتك ثم أرسلها من صفحة المراجعة.</li>
          </ol>
          <Link href="/vote" className="button button-primary votes-dialog-action" onClick={() => setView(null)}>استعرض الفئات</Link>
        </> : <>
          <h2 ref={title} tabIndex={-1} id="votes-dialog-title">تصويتاتي</h2>
          <div className="votes-progress" role="progressbar" aria-label="الاختيارات المحفوظة"
            aria-valuemin={0} aria-valuemax={MAX_VOTE_CHOICES} aria-valuenow={count}>
            {Array.from({ length: MAX_VOTE_CHOICES }, (_, i) => <i key={i} className={i < count ? 'filled' : ''} />)}
          </div>
          <p className="votes-progress-label">الاختيارات المحفوظة <b dir="ltr">{count} / {MAX_VOTE_CHOICES}</b></p>
          <div className="votes-category-grid">
            {categories.map(category => <Link key={category.slug} href={`/vote/${category.slug}`}
              className="votes-category" onClick={() => setView(null)}>
              <img src={shieldArt(category)} alt="" />
              <span><strong>{category.name}</strong><small>{user?.voted.includes(category.slug) ? 'تم التصويت' : drafts[category.slug] ? 'اختيار محفوظ' : 'لم تختر بعد'}</small></span>
              <ArrowLeft size={16} className="votes-category-arrow" />
            </Link>)}
          </div>
          <p className="votes-draft-note">تُحفظ الاختيارات مؤقتًا حتى إرسالها.</p>
          <Link href="/vote/review" className="button button-primary votes-dialog-action" onClick={() => setView(null)}>مراجعة التصويت</Link>
        </>}
      </div>
    </dialog>
  </>;
}
