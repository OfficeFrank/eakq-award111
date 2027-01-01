import Link from 'next/link';
import { ArrowLeft, ChevronLeft, Trophy, UsersRound } from 'lucide-react';
import { statusLabels } from '@/lib/data';
import type { Category, Nominee } from '@/lib/types';

export function PageHeading({ title, description, breadcrumb }: { title: string; description: string; breadcrumb: string }) {
  return <div className="page-heading">
    <div className="breadcrumb"><Link href="/">الرئيسية</Link><ChevronLeft size={14} /><span>{breadcrumb}</span></div>
    <h1>{title}</h1><p>{description}</p>
  </div>;
}

export function StatusBadge({ category }: { category: Category }) {
  return <span className="status"><i className={category.status === 'open' ? 'open' : ''} />{statusLabels[category.status]}</span>;
}

export function EmptyState({ title, description, kind = 'trophy', href, action }: {
  title: string; description: string; kind?: 'trophy' | 'users'; href?: string; action?: string;
}) {
  const Icon = kind === 'users' ? UsersRound : Trophy;
  return <div className="empty-state">
    <span className="empty-icon"><Icon size={26} strokeWidth={1.5} /></span>
    <h2>{title}</h2><p>{description}</p>
    {href && action && <Link href={href} className="button button-secondary">{action} <ArrowLeft size={16} /></Link>}
  </div>;
}

export function NomineeCard({ nominee }: { nominee: Nominee }) {
  return <article className="nominee-card">
    {nominee.avatar ? <img className="avatar" src={nominee.avatar} alt="" /> :
      <span className="avatar avatar-placeholder" aria-hidden="true"><UsersRound size={25} /></span>}
    <div className="nominee-identity">
      <h3>{nominee.displayName}</h3><p dir="ltr">@{nominee.username}</p>
      {nominee.discord && <p className="nominee-discord" dir="ltr">Discord · {nominee.discord}</p>}
      {nominee.description && <p className="nominee-description">{nominee.description}</p>}
      {nominee.votes !== null && <span className="meta-pill">{nominee.votes.toLocaleString('ar')} صوت</span>}
    </div>
    <div className="nominee-actions">
      {nominee.kickVerified !== false && <a className="button button-secondary" href={nominee.profileUrl} target="_blank" rel="noreferrer">عرض الحساب على Kick <ArrowLeft size={15} /></a>}
      {nominee.discordId && <a className="button button-secondary" href={`https://discord.com/users/${nominee.discordId}`} target="_blank" rel="noreferrer">حساب Discord <ArrowLeft size={15} /></a>}
      <Link className="button button-secondary" href={`/vote/${nominee.categorySlug}`}>فتح فئة التصويت <ArrowLeft size={15} /></Link>
    </div>
  </article>;
}
