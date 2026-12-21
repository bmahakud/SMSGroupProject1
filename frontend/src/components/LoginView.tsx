import React, { useState } from 'react';
import Link from 'next/link';
import { SmsGroupLogo } from './SmsGroupLogo';
import { AuthUser, loginUser } from '../lib/api';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  UserRound,
} from 'lucide-react';
import styles from './LoginView.module.css';

interface LoginViewProps {
  onLoginSuccess: (
    user: AuthUser,
    access: string,
    refresh: string
  ) => void;
}

type LoginRole = 'administrator' | 'user';

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
}) => {
  const [loginRole, setLoginRole] =
    useState<LoginRole>('administrator');

  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');

  const [showPassword, setShowPassword] =
    useState<boolean>(false);

  const [loading, setLoading] =
    useState<boolean>(false);

  const [error, setError] =
    useState<string | null>(null);

  const handleRoleChange = (role: LoginRole) => {
    setLoginRole(role);
    setError(null);
  };

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    setLoading(true);
    setError(null);

    try {
      const data = await loginUser(
        username,
        password,
        loginRole
      );

      onLoginSuccess(
        data.user,
        data.access,
        data.refresh
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Authentication failed. Please check your credentials.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.loginPageWrapper}>
      {/* Left Half: Full-Bleed Industrial Facility Picture */}
      <section className={styles.picturePanel} aria-label="SMS Group Plant Overview">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-industrial-plant.jpg"
          alt="SMS Group industrial manufacturing and precision machining facility"
          className={styles.pictureImg}
        />
        <div className={styles.pictureOverlay} />

        <div className={styles.pictureTop}>
          <div className={styles.portalBadge}>
            <span className={styles.portalBadgeDot} />
            <span>ENTERPRISE PLANT PORTAL</span>
          </div>
        </div>

        <div className={styles.pictureBottom}>
          <h2 className={styles.pictureHeading}>
            Plan Smarter.{' '}
            <span className={styles.pictureHeadingAccent}>
              Produce Better.
            </span>
          </h2>
          <p className={styles.pictureSubtitle}>
            Unified production capacity planning, workforce allocation,
            project scheduling, and operational performance visibility.
          </p>
        </div>
      </section>

      {/* Right Half: Full-Height Authentication Form */}
      <section className={styles.formPanel} aria-label="Sign In Form">
        <Link href="/" className={styles.backHomeLink}>
          <ArrowLeft size={15} />
          <span>Back to Home</span>
        </Link>

        <div className={styles.formInner}>
          <div className={styles.formHeader}>
            <div className={styles.logoRow}>
              <SmsGroupLogo height={40} textColor="#0F2942" />
            </div>
            <h1 className={styles.formTitle}>Capacity Planning System</h1>
            <p className={styles.formSubtitle}>
              Secure authentication for plant managers &amp; production planners
            </p>
          </div>

          <form onSubmit={handleSubmit} className={styles.loginForm}>
            {error && (
              <div className={styles.errorBanner} role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {/* Role Selector */}
            <div className={styles.roleSelectorWrapper}>
              <button
                type="button"
                className={`${styles.roleOption} ${
                  loginRole === 'administrator' ? styles.roleOptionActive : ''
                }`}
                onClick={() => handleRoleChange('administrator')}
                disabled={loading}
                aria-pressed={loginRole === 'administrator'}
              >
                <ShieldCheck size={17} />
                <span>ADMINISTRATOR</span>
              </button>

              <button
                type="button"
                className={`${styles.roleOption} ${
                  loginRole === 'user' ? styles.roleOptionActive : ''
                }`}
                onClick={() => handleRoleChange('user')}
                disabled={loading}
                aria-pressed={loginRole === 'user'}
              >
                <UserRound size={17} />
                <span>USER</span>
              </button>
            </div>

            {/* Username */}
            <div className={styles.formGroup}>
              <label htmlFor="username" className={styles.fieldLabel}>
                Username / Corporate Email
              </label>
              <div className={styles.inputWrapper}>
                <User size={18} className={styles.inputIcon} />
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={styles.loginInput}
                  placeholder={
                    loginRole === 'administrator'
                      ? 'Administrator username'
                      : 'User username'
                  }
                  disabled={loading}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className={styles.formGroup}>
              <label htmlFor="password" className={styles.fieldLabel}>
                Password
              </label>
              <div className={styles.inputWrapper}>
                <Lock size={18} className={styles.inputIcon} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={styles.loginInput}
                  placeholder="Enter your password"
                  disabled={loading}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className={styles.togglePasswordBtn}
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  tabIndex={-1}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-sm" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>
                    Sign In as{' '}
                    {loginRole === 'administrator' ? 'Administrator' : 'User'}
                  </span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className={styles.formFooter}>
            <div className={styles.securityTag}>
              <ShieldCheck size={16} />
              <span>SMS Group Enterprise</span>
            </div>
            <span className={styles.footerNote}>Protected JWT Session</span>
          </div>
        </div>
      </section>
    </div>
  );
};
