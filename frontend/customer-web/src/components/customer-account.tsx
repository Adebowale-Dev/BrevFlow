'use client';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Leaf,
  ShieldCheck,
  UserRound,
  LogOut,
} from 'lucide-react';
import { api, apiError } from '@/lib/api';
import type { SessionUser } from '@bevflow/shared-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function CustomerAccount() {
  const [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const cache = useQueryClient();
  const user = useQuery<SessionUser>({
    queryKey: ['customer-me'],
    queryFn: api.currentUser,
  });
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await (register ? api.register(data) : api.login(data));
      await user.refetch();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await api.logout();
      cache.setQueryData(['customer-me'], null);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="brand">
          <span className="brand-mark">b.</span>BevFlow
        </div>
        <div>
          <p className="eyebrow">
            A LITTLE REFRESHMENT. A LOT TO LOOK FORWARD TO.
          </p>
          <h1>
            Good things.
            <br />
            Better together.
          </h1>
          <p className="story-copy">
            For your home, your business, and every moment in between. Your next
            beverage experience starts here.
          </p>
          <div className="story-line">
            <Leaf size={20} />
            <span>Your everyday refreshment, connected.</span>
          </div>
        </div>
        <p className="auth-foot">BevFlow · Customer accounts</p>
      </section>
      <section className="auth-form-area">
        <div className="auth-form">
          <div className="small-icon">
            {user.data ? <UserRound size={24} /> : <ShieldCheck size={24} />}
          </div>
          {user.isPending ? (
            <>
              <h2>Just a moment.</h2>
              <p className="muted">Checking your session…</p>
            </>
          ) : user.data ? (
            <>
              <p className="eyebrow">YOUR BEVFLOW ACCOUNT</p>
              <h2>Hello, {user.data.name.split(' ')[0]}.</h2>
              <p className="muted">{user.data.email}</p>
              <div className="account-note">
                <strong>Your account is ready.</strong>
                <p>
                  Shopping and order tracking will be available in a later
                  release.
                </p>
                {user.data.role === 'BUSINESS_CUSTOMER' && (
                  <p>
                    Wholesale pricing and credit require separate approvals.
                    Registering a business account does not grant either.
                  </p>
                )}
              </div>
              <Button onClick={logout} disabled={busy} variant="outline">
                <LogOut size={16} />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <p className="eyebrow">MAKE YOURSELF AT HOME</p>
              <h2>{register ? 'Join BevFlow.' : 'Welcome back.'}</h2>
              <p className="muted">
                {register
                  ? 'Create an account for yourself or your business.'
                  : 'Sign in to your beverage account.'}
              </p>
              <form className="form-stack" onSubmit={submit}>
                {register && (
                  <label htmlFor="name">
                    Full name
                    <Input
                      name="name"
                      id="name"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={100}
                    />
                  </label>
                )}
                <label htmlFor="email">
                  Email address
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </label>
                <label htmlFor="password">
                  Password
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete={
                      register ? 'new-password' : 'current-password'
                    }
                    required
                    minLength={register ? 12 : 1}
                    maxLength={72}
                  />
                </label>
                {register && (
                  <>
                    <p className="muted text-xs">Use at least 12 characters.</p>
                    <label htmlFor="role">
                      Account type
                      <select
                        id="role"
                        name="role"
                        defaultValue="INDIVIDUAL_CUSTOMER"
                      >
                        <option value="INDIVIDUAL_CUSTOMER">
                          Individual — for personal purchases
                        </option>
                        <option value="BUSINESS_CUSTOMER">
                          Business — for your organization
                        </option>
                      </select>
                    </label>
                  </>
                )}
                <Button
                  type="submit"
                  disabled={busy}
                  className="primary-action"
                >
                  {busy
                    ? 'Please wait…'
                    : register
                      ? 'Create account'
                      : 'Sign in'}
                  <ArrowUpRight size={18} />
                </Button>
              </form>
              <button
                className="account-toggle"
                onClick={() => {
                  setRegister(!register);
                  setError('');
                }}
              >
                {register
                  ? 'Already have an account? Sign in'
                  : 'New to BevFlow? Create an account'}
              </button>
            </>
          )}
          {error && (
            <p role="alert" className="error-box mt-4">
              {error}
            </p>
          )}
        </div>
        <p className="form-foot">BevFlow · Your account, securely connected</p>
      </section>
    </main>
  );
}
