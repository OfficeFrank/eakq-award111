'use client';

import { useState } from 'react';
import { Share2 } from 'lucide-react';

export function ShareVote({ category, nominee, initiallyOpen = false }: { category: string; nominee: string; initiallyOpen?: boolean }) {
  const [message, setMessage] = useState('');
  const url = 'https://eakq-award.vercel.app/vote';
  const text = `صوّت لـ ${nominee} في فئة ${category} ضمن Eakq Awards`;
  async function copy() {
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setMessage('تم نسخ نص المشاركة.'); }
    catch { setMessage('تعذر النسخ. يمكنك تحديد النص أعلاه ونسخه.'); }
  }
  async function share() {
    try { await navigator.share({ title: 'صوتي في Eakq Awards', text, url }); }
    catch (error) { if (!(error instanceof Error && error.name === 'AbortError')) setMessage('تعذرت المشاركة. استخدم أحد الخيارات أدناه.'); }
  }
  return <details className="share-vote" open={initiallyOpen}>
    <summary><Share2 size={16} /> مشاركة صوتك</summary>
    <p>{text}</p>
    <div className="share-actions">
      <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">النشر على X</a>
      <a href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener noreferrer">واتساب</a>
      <button type="button" onClick={copy}>نسخ النص</button>
      <button type="button" onClick={share}>مشاركة الجهاز</button>
    </div>
    {message && <small role="status">{message}</small>}
  </details>;
}
