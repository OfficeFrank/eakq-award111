'use client';

import { useState } from 'react';
export function KickConnectForm() {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = username.trim().replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9_-]{1,25}$/.test(clean)) { setError('اكتب اسم مستخدم Kick صحيحًا بدون مسافات.'); return; }
    window.location.href = `/api/auth/kick?username=${encodeURIComponent(clean)}`;
  }
  return <form onSubmit={submit} style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
    <label htmlFor="kick-username">اسم مستخدم Kick</label>
    <input id="kick-username" value={username} onChange={e => setUsername(e.target.value)} placeholder="مثال: eakq" autoComplete="off" required dir="ltr" />
    {error && <p role="alert">{error}</p>}
    <button className="button" type="submit">المتابعة إلى Kick وتوثيق الحساب</button>
  </form>;
}
