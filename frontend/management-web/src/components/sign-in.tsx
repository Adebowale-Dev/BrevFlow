'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signInSchema, type SignInInput } from '@bevflow/validation';
import { useState } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  LoaderCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, apiError } from '@/lib/api';
export function SignIn() {
  const [visible, setVisible] = useState(false);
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
      window.location.replace('/dashboard');
    } catch (e) {
      setError(apiError(e));
    }
  });
  return (
    <main className="access">
      <section className="scene">
        <a href="/" className="brand" aria-label="BevFlow home">
          <span className="brand-mark">b.</span>BevFlow
        </a>
        <div className="caption">
          <h1>
            From warehouse
            <br />
            to <em>storefront.</em>
          </h1>
          <p>
            Manage stock, sales and deliveries across every branch in one
            workspace.
          </p>
        </div>
      </section>
      <section className="credentials">
        <div className="login-panel">
          <p className="portal">
            <ShieldCheck size={17} /> Management portal
          </p>
          <h2>Welcome back.</h2>
          <p className="intro">Sign in to your BevFlow workspace.</p>
          <form onSubmit={submit} className="form-stack">
            <div>
              <label htmlFor="email">Work email</label>
              <div className="entry">
                <Mail size={18} />
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="you@company.com"
                  aria-invalid={!!errors.email}
                  {...register('email')}
                />
              </div>
            </div>
            {errors.email && (
              <p role="alert" className="field-error">
                {errors.email.message}
              </p>
            )}
            <div>
              <label htmlFor="password">Password</label>
              <div className="entry">
                <LockKeyhole size={18} />
                <Input
                  id="password"
                  type={visible ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                />
                <button
                  type="button"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>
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
            <Button type="submit" disabled={isSubmitting} className="enter">
              {isSubmitting ? 'Signing in…' : 'Sign in to workspace'}
              {isSubmitting ? (
                <LoaderCircle className="animate-spin" size={18} />
              ) : (
                <ArrowRight size={18} />
              )}
            </Button>
          </form>
          <p className="access-help">
            <strong>Need access?</strong> Contact your administrator.
          </p>
        </div>
      </section>
    </main>
  );
}
