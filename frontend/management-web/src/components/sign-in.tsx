'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signInSchema, type SignInInput } from '@bevflow/validation';
import { useState } from 'react';
import { ArrowUpRight, ShieldCheck, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, apiError } from '@/lib/api';
export function SignIn({ onSuccess }: { onSuccess: () => void }) {
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });
  const submit = handleSubmit(async (values) => {
    setError('');
    try {
      await api.login(values);
      onSuccess();
    } catch (e) {
      setError(apiError(e));
    }
  });
  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="brand">
          <span className="brand-mark">b.</span>BevFlow
          <span className="brand-tag">WORKSPACE</span>
        </div>
        <div>
          <p className="eyebrow">FROM THE FIRST BOTTLE. TO THE LAST MILE.</p>
          <h1>
            Keep your
            <br />
            business flowing.
          </h1>
          <p className="story-copy">
            One connected workspace for your people, branches, and the
            operations that bring them together.
          </p>
          <div className="story-line">
            <Building2 size={20} />
            <span>Built for a growing distribution network</span>
          </div>
        </div>
        <p className="auth-foot">
          Beverage operations, thoughtfully connected.
        </p>
      </section>
      <section className="auth-form-area">
        <div className="auth-form">
          <div className="small-icon">
            <ShieldCheck size={24} />
          </div>
          <p className="eyebrow">YOUR OPERATIONS START HERE</p>
          <h2>Welcome back.</h2>
          <p className="muted">Sign in to your BevFlow workspace.</p>
          <form onSubmit={submit} className="form-stack">
            <label htmlFor="email">
              Work email
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                {...register('email')}
              />
            </label>
            {errors.email && (
              <p role="alert" className="field-error">
                {errors.email.message}
              </p>
            )}
            <label htmlFor="password">
              Password
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
              />
            </label>
            {errors.password && (
              <p role="alert" className="field-error">
                {errors.password.message}
              </p>
            )}
            {error && (
              <p role="alert" className="error-box">
                {error}
              </p>
            )}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="primary-action"
            >
              {isSubmitting ? 'Signing in…' : 'Sign in to workspace'}
              <ArrowUpRight size={18} />
            </Button>
          </form>
          <p className="signin-help">
            Need access? Contact your organization administrator.
          </p>
        </div>
        <p className="form-foot">Secure access · Your assigned branches only</p>
      </section>
    </main>
  );
}
