import { useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../services/api';
import { User } from '../types';
import { TceLogo } from '../components/TceLogo';

interface AuthPageProps {
  onAuthSuccess: (user: User, token: string) => void;
}

const DEPARTMENTS = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI&DS', 'CSBS', 'ARCH', 'MCA'];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG'];

export function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [forgotStep, setForgotStep] = useState<'email' | 'code' | 'password'>('email');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [department, setDepartment] = useState('CSE');
  const [academicYear, setAcademicYear] = useState('3rd Year');
  const [verificationCode, setVerificationCode] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    const normalizedForgotEmail = forgotEmail.trim().toLowerCase();

    if (mode === 'forgot') {
      if (forgotStep === 'email' && !/^[a-zA-Z0-9._%+-]+@(?:student\.)?tce\.edu$/.test(normalizedForgotEmail)) {
        setError('Use your official @student.tce.edu or @tce.edu email address.');
        return;
      }
      if (forgotStep === 'code' && !/^\d{6}$/.test(resetCode.trim())) {
        setError('Enter the 6-digit code sent to your email.');
        return;
      }
      if (forgotStep === 'password') {
        if (newPassword.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        if (newPassword !== confirmNewPassword) {
          setError('Passwords do not match.');
          return;
        }
      }
    } else {
      const normalizedEmail = email.trim().toLowerCase();
      if (!/^[a-zA-Z0-9._%+-]+@(?:student\.)?tce\.edu$/.test(normalizedEmail)) {
        setError('Use your official @student.tce.edu or @tce.edu email address.');
        return;
      }

      if (mode === 'register' && password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'forgot' && forgotStep === 'email') {
        const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: normalizedForgotEmail }),
        });
        setForgotEmail(normalizedForgotEmail);
        setForgotStep('code');
        setSuccess(res.message);
      } else if (mode === 'forgot' && forgotStep === 'code') {
        const res = await apiFetch<{ resetToken: string }>('/auth/verify-reset-otp', {
          method: 'POST',
          body: JSON.stringify({ email: normalizedForgotEmail, otp: resetCode.trim() }),
        });
        setResetToken(res.resetToken);
        setForgotStep('password');
        setSuccess('Code verified. Choose a new password.');
      } else if (mode === 'forgot') {
        const res = await apiFetch<{ message: string }>('/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            email: normalizedForgotEmail,
            resetToken,
            newPassword,
            confirmPassword: confirmNewPassword,
          }),
        });
        setEmail(normalizedForgotEmail);
        setPassword('');
        setResetCode('');
        setResetToken('');
        setNewPassword('');
        setConfirmNewPassword('');
        setForgotStep('email');
        setMode('login');
        setSuccess(res.message);
      } else if (mode === 'login') {
        const normalizedEmail = email.trim().toLowerCase();
        const res = await apiFetch<{ token: string; user: User }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: normalizedEmail, password }),
        });
        onAuthSuccess(res.user, res.token);
      } else {
        const normalizedEmail = email.trim().toLowerCase();
        const res = await apiFetch<{ token: string; user: User }>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name,
            email: normalizedEmail,
            password,
            confirmPassword,
            registerNumber,
            department,
            academicYear,
            verificationCode,
          }),
        });
        onAuthSuccess(res.user, res.token);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: 'linear-gradient(135deg, #142C4E 0%, #0B1320 100%)',
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 440, padding: 28 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 22 }}>
          <TceLogo size={64} />
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--navy)', marginTop: 12 }}>
            TCE CONNECT
          </h1>
          <p style={{ fontSize: 13, color: 'var(--gold)', fontWeight: 600 }}>
            Your Campus. Your Community.
          </p>
        </div>

        {mode !== 'forgot' && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
            <button
              type="button"
              className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-outline'}`}
              style={{ flex: 1 }}
              onClick={() => { setMode('login'); setError(''); setSuccess(''); }}
            >
              Login
            </button>
            <button
              type="button"
              className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-outline'}`}
              style={{ flex: 1 }}
              onClick={() => { setMode('register'); setError(''); setSuccess(''); }}
            >
              Register
            </button>
          </div>
        )}

        {error && (
          <div
            style={{
              background: 'rgba(220, 38, 38, 0.1)',
              color: 'var(--danger)',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 13,
              marginBottom: 14,
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            style={{
              background: 'rgba(22, 163, 74, 0.1)',
              color: '#15803D',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 13,
              marginBottom: 14,
            }}
          >
            {success}
          </div>
        )}

        {mode === 'forgot' ? (
          <>
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Reset your password</h2>
            {forgotStep === 'email' ? (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                  className="input"
                  type="email"
                  placeholder="TCE Email (you@student.tce.edu)"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Please wait...' : 'Send reset code'}
                </button>
              </form>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                Reset instructions for <strong>{forgotEmail}</strong>
              </div>
            )}

            {forgotStep === 'code' && (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                  className="input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-digit email code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Please wait...' : 'Verify code'}
                </button>
              </form>
            )}

            {forgotStep === 'password' && (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                  className="input"
                  type="password"
                  placeholder="New password (at least 6 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
                <input
                  className="input"
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Please wait...' : 'Change password'}
                </button>
              </form>
            )}

            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%', marginTop: 10 }}
              onClick={() => { setMode('login'); setError(''); setSuccess(''); }}
            >
              Back to Login
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {mode === 'register' && (
              <>
                <input
                  className="input"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <input
                  className="input"
                  placeholder="Register Number (e.g., 21CS045)"
                  value={registerNumber}
                  onChange={(e) => setRegisterNumber(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <select className="select" value={department} onChange={(e) => setDepartment(e.target.value)}>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <select className="select" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)}>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

              <input
                className="input"
                type="email"
                placeholder="TCE Email (you@student.tce.edu)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                  }}
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {mode === 'register' && (
                <>
                  <input
                    className="input"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ShieldCheck size={18} color="#C5A45D" />
                    <input
                      className="input"
                      placeholder="College Verification Code (optional, or wait for Admin)"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                    />
                  </div>
                </>
              )}

              <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: 4 }}>
                {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Student Account'}
              </button>
          </form>
        )}

        {mode === 'login' && (
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: '100%', marginTop: 10 }}
            onClick={() => {
              setForgotEmail(email);
              setForgotStep('email');
              setResetCode('');
              setResetToken('');
              setMode('forgot');
              setError('');
              setSuccess('');
            }}
          >
            Forgot password?
          </button>
        )}

        <div style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
          Campus Network • Exclusively for TCE students
        </div>
      </div>
    </div>
  );
}
