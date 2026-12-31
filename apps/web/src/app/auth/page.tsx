'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  checkApiHealth,
  createMeeting,
  getMeetingJoinToken,
  loginUser,
  registerUser,
} from '@/lib/apiClient';

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [meetingTitle, setMeetingTitle] = useState('Local Test Call');
  const [e2eeEnabled, setE2eeEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    void checkApiHealth().then(setApiOnline);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const session =
        mode === 'register'
          ? await registerUser({ email, password, displayName })
          : await loginUser({ email, password });

      const meeting = await createMeeting(
        { title: meetingTitle.trim() || 'Local Test Call', e2eeEnabled },
        session.accessToken,
      );
      const join = await getMeetingJoinToken(meeting.id, session.accessToken);
      router.push(`/room/${meeting.id}#token=${encodeURIComponent(join.token)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate with local API');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f4f2ed] text-[#141413]">
      <header className="border-b border-[#d9d5cc]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-base font-semibold tracking-tight">
            Voxora
          </Link>
          <span className="font-mono-data inline-flex items-center gap-2 text-xs text-[#59564e]">
            <span
              className={`h-2 w-2 rounded-full ${
                apiOnline === true
                  ? 'bg-[#1b6b50]'
                  : apiOnline === false
                    ? 'bg-[#c9410e]'
                    : 'bg-[#b9b4a8]'
              }`}
              aria-hidden="true"
            />
            {apiOnline === true ? 'API online (:3001)' : apiOnline === false ? 'API offline' : 'Checking API'}
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-md px-6 py-16">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">
          {mode === 'register' ? 'Create local account & Meeting' : 'Sign in & start Meeting'}
        </h1>
        <p className="mt-2 text-sm text-[#59564e]">
          Authenticates against <code className="font-mono-data text-xs">services/api</code>, creates a
          Meeting, and opens the Room with a signed <code className="font-mono-data text-xs">voxora.v1</code> token.
        </p>

        {apiOnline === false && (
          <div className="mt-6 border-l border-[#c9410e] bg-[#eceae3] p-4 text-xs leading-relaxed text-[#141413]">
            Local backend is not running yet. Start Docker Desktop, then run{' '}
            <code className="font-mono-data">docker compose --env-file .env -f infra/docker-compose.yml up -d</code>{' '}
            and start <code className="font-mono-data">@voxora/api</code> + <code className="font-mono-data">@voxora/media</code>.
          </div>
        )}

        <div className="mt-6 flex gap-2 border-b border-[#d9d5cc]">
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`pb-2.5 text-sm font-medium ${
              mode === 'register'
                ? 'border-b-2 border-[#141413] text-[#141413]'
                : 'text-[#59564e]'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`ml-4 pb-2.5 text-sm font-medium ${
              mode === 'login'
                ? 'border-b-2 border-[#141413] text-[#141413]'
                : 'text-[#59564e]'
            }`}
          >
            Sign in
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="displayName" className="block text-xs font-medium text-[#59564e]">
                Display name
              </label>
              <input
                id="displayName"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d9d5cc] bg-white px-3.5 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#59564e]">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d9d5cc] bg-white px-3.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#59564e]">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d9d5cc] bg-white px-3.5 text-sm"
            />
          </div>

          <div className="border-t border-[#d9d5cc] pt-4">
            <label htmlFor="meetingTitle" className="block text-xs font-medium text-[#59564e]">
              Meeting title
            </label>
            <input
              id="meetingTitle"
              type="text"
              required
              value={meetingTitle}
              onChange={(e) => setMeetingTitle(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d9d5cc] bg-white px-3.5 text-sm"
            />
            <label className="mt-3 flex items-center gap-2 text-xs text-[#59564e]">
              <input
                type="checkbox"
                checked={e2eeEnabled}
                onChange={(e) => setE2eeEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#c9410e]"
              />
              Enable E2EE (disables server Recording & Broadcast)
            </label>
          </div>

          {error && (
            <p role="alert" className="border-l border-[#c9410e] pl-3 text-xs text-[#c9410e]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="hw-btn min-h-11 w-full rounded-xl bg-[#c9410e] text-sm font-semibold text-[#f4f2ed] hover:bg-[#a9350a] disabled:opacity-50"
          >
            {loading ? 'Connecting…' : 'Continue to Room'}
          </button>
        </form>
      </section>
    </main>
  );
}
