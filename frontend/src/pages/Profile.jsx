import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, LockKeyhole, Mail, UserRound } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { Button, Card, Feedback, Input, Select } from '../components/ui';

const isValidUpiId = (value) => typeof value === 'string'
  && /^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,64}$/.test(value.trim());

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(() => ({ name: user?.name || '', college: user?.college || '', department: user?.department || '', year: String(user?.year || '') }));
  const [emailForm, setEmailForm] = useState(() => ({ email: user?.email || '', currentPassword: '' }));
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [feedback, setFeedback] = useState({ profile: '', email: '', password: '' });
  const [errors, setErrors] = useState({ profile: '', email: '', password: '' });
  const [pending, setPending] = useState({ profile: false, email: false, password: false });
  const [paymentSettings, setPaymentSettings] = useState({
    upiId: '',
    paymentPreferences: { upiEnabled: false, cashOnPickupEnabled: true }
  });
  const [paymentMessage, setPaymentMessage] = useState({ error: '', success: '' });
  const [paymentLoading, setPaymentLoading] = useState(true);
  const [paymentLoadError, setPaymentLoadError] = useState('');
  const [paymentLoadAttempt, setPaymentLoadAttempt] = useState(0);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const normalizedUpiId = paymentSettings.upiId.trim();
  const upiIdValid = isValidUpiId(normalizedUpiId);
  const upiIdInvalid = Boolean(normalizedUpiId) && !upiIdValid;
  const upiEnabled = paymentSettings.paymentPreferences.upiEnabled;
  const initials = user?.name?.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'CC';

  useEffect(() => {
    let current = true;
    api.get('/users/payment-preferences')
      .then(({ data }) => {
        if (current) setPaymentSettings(data.data);
      })
      .catch((error) => {
        if (current) setPaymentLoadError(error.message || 'Unable to load payment preferences.');
      })
      .finally(() => {
        if (current) setPaymentLoading(false);
      });
    return () => { current = false; };
  }, [paymentLoadAttempt]);

  const submitProfile = async (event) => {
    event.preventDefault();
    setErrors((state) => ({ ...state, profile: '' }));
    setFeedback((state) => ({ ...state, profile: '' }));
    setPending((state) => ({ ...state, profile: true }));
    try {
      const { data } = await api.patch('/users/profile', { ...form, year: Number(form.year) });
      setUser(data.data.user);
      setFeedback((state) => ({ ...state, profile: 'Profile updated.' }));
    } catch (error) {
      setErrors((state) => ({ ...state, profile: error.message || 'Unable to update your profile.' }));
    } finally {
      setPending((state) => ({ ...state, profile: false }));
    }
  };

  const submitEmail = async (event) => {
    event.preventDefault();
    setErrors((state) => ({ ...state, email: '' }));
    setFeedback((state) => ({ ...state, email: '' }));
    setPending((state) => ({ ...state, email: true }));
    try {
      const { data } = await api.patch('/users/profile', emailForm);
      setUser(data.data.user);
      setEmailForm({ email: data.data.user.email, currentPassword: '' });
      setFeedback((state) => ({ ...state, email: 'Email address updated.' }));
    } catch (error) {
      setErrors((state) => ({ ...state, email: error.message || 'Unable to update your email.' }));
    } finally {
      setPending((state) => ({ ...state, email: false }));
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    setErrors((state) => ({ ...state, password: '' }));
    setFeedback((state) => ({ ...state, password: '' }));
    setPending((state) => ({ ...state, password: true }));
    try {
      await api.patch('/users/profile', passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setFeedback((state) => ({ ...state, password: 'Password updated.' }));
    } catch (error) {
      setErrors((state) => ({ ...state, password: error.message || 'Unable to update your password.' }));
    } finally {
      setPending((state) => ({ ...state, password: false }));
    }
  };

  const submitPaymentSettings = async (event) => {
    event.preventDefault();
    setPaymentSaving(true);
    setPaymentMessage({ error: '', success: '' });
    try {
      const { data } = await api.patch('/users/payment-preferences', {
        ...paymentSettings,
        upiId: normalizedUpiId
      });
      setPaymentSettings(data.data);
      setPaymentMessage({ error: '', success: 'Payment preferences saved.' });
    } catch (error) {
      setPaymentMessage({ error: error.message || 'Unable to save payment preferences.', success: '' });
    } finally {
      setPaymentSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <header className="mb-7 rounded-2xl border border-line bg-white p-5 shadow-sm sm:flex sm:items-center sm:justify-between sm:gap-5 sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-soft text-lg font-bold text-brand">{initials}</span>
          <div className="min-w-0">
            <span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Account settings</span>
            <h1 className="mt-1 truncate text-2xl font-bold text-ink sm:text-3xl">My profile</h1>
            <p className="mt-1 truncate text-sm text-muted">{user?.email}{user?.college ? ` · ${user.college}` : ''}</p>
          </div>
        </div>
        <Link className="mt-4 inline-flex items-center justify-center rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink transition hover:bg-canvas sm:mt-0" to="/dashboard">Back to dashboard</Link>
      </header>

      <nav className="mb-6 flex gap-2 overflow-x-auto pb-1" aria-label="Profile sections">
        <a className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-muted transition hover:bg-canvas hover:text-ink" href="#personal-information">Personal information</a>
        <a className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-muted transition hover:bg-canvas hover:text-ink" href="#payment-methods">Payment methods</a>
        <a className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-muted transition hover:bg-canvas hover:text-ink" href="#account-security">Email &amp; password</a>
      </nav>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card id="personal-information" className="scroll-mt-24 p-5 sm:p-6 lg:col-start-1 lg:row-start-1">
          <div className="mb-5 flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><UserRound size={19}/></span>
            <div><h2 className="text-lg font-semibold">Personal information</h2><p className="mt-1 text-sm text-muted">Keep your campus profile up to date.</p></div>
          </div>
          <form className="grid gap-4" onSubmit={submitProfile}>
            <Input label="Full name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/>
            <Input label="College" required value={form.college} onChange={(event) => setForm({ ...form, college: event.target.value })}/>
            <Input label="Department" required value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}/>
            <Select label="Year" required value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })}>
              {[1, 2, 3, 4, 5].map((year) => <option key={year} value={year}>Year {year}</option>)}
            </Select>
            {errors.profile && <Feedback>{errors.profile}</Feedback>}
            {feedback.profile && <Feedback variant="success">{feedback.profile}</Feedback>}
            <Button type="submit" disabled={pending.profile}>{pending.profile ? 'Saving…' : 'Save profile'}</Button>
          </form>
        </Card>

        <Card id="payment-methods" className="order-3 scroll-mt-24 p-5 sm:p-6 lg:order-none lg:col-start-1 lg:row-start-2">
          <div className="mb-5 flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><CreditCard size={19}/></span>
            <div><h2 className="text-lg font-semibold">Seller payment methods</h2><p className="mt-1 text-sm text-muted">Choose how buyers can pay for your listings.</p></div>
          </div>
          <p className="mb-5 text-sm leading-6 text-muted">UPI payments are manual. Confirm receipt in your account before marking a transaction as paid.</p>
          {paymentLoading ? <p className="text-sm text-muted">Loading payment preferences…</p> : paymentLoadError ? <div className="grid gap-3">
            <Feedback>{paymentLoadError}</Feedback>
            <Button type="button" variant="secondary" onClick={() => { setPaymentLoading(true); setPaymentLoadError(''); setPaymentLoadAttempt((attempt) => attempt + 1); }}>Retry loading preferences</Button>
          </div> : <form className="grid gap-4" onSubmit={submitPaymentSettings}>
            <div className="rounded-2xl border border-line bg-canvas/60 p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-ink">UPI payments</h3>
                  <p className="mt-1 text-xs text-muted">Add your UPI ID, then choose whether buyers can use it.</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${upiIdValid && upiEnabled ? 'bg-green-50 text-success' : upiIdValid ? 'bg-brand-soft text-brand' : 'bg-white text-muted'}`}>
                  {upiIdValid && upiEnabled ? 'Enabled' : upiIdValid ? 'Ready to enable' : 'UPI ID required'}
                </span>
              </div>
              <Input
                id="upi-id"
                label="UPI ID"
                placeholder="name@bank"
                autoComplete="off"
                maxLength="100"
                value={paymentSettings.upiId}
                aria-describedby="upi-id-hint"
                aria-invalid={upiIdInvalid}
                disabled={paymentSaving}
                onChange={(event) => {
                  setPaymentSettings((state) => ({ ...state, upiId: event.target.value }));
                  setPaymentMessage({ error: '', success: '' });
                }}
              />
              <p id="upi-id-hint" className={`mt-2 text-xs ${upiIdInvalid ? 'text-error' : 'text-muted'}`} aria-live="polite">
                {upiIdInvalid
                  ? 'Enter a valid UPI ID, such as name@bank.'
                  : upiEnabled && upiIdValid
                    ? 'UPI is available to buyers. Confirm payment in your UPI app before marking a transaction paid.'
                    : upiIdValid
                      ? 'This ID is ready. Enable UPI below to offer it to buyers.'
                      : 'Add a valid UPI ID before enabling UPI payments.'}
              </p>
              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-4 text-sm transition hover:border-champagne has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70">
                <input
                  id="upi-enabled"
                  type="checkbox"
                  className="mt-1 accent-brand"
                  checked={upiEnabled}
                  disabled={paymentSaving || (!upiIdValid && !upiEnabled)}
                  aria-describedby="upi-id-hint"
                  onChange={(event) => {
                    setPaymentSettings((state) => ({
                      ...state,
                      paymentPreferences: { ...state.paymentPreferences, upiEnabled: event.target.checked }
                    }));
                    setPaymentMessage({ error: '', success: '' });
                  }}
                />
                <span><strong className="block">Accept UPI Payment</strong><span className="text-muted">UPI appears as a payment option only when this is enabled and your ID is valid.</span></span>
              </label>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4 text-sm transition hover:border-champagne has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70">
              <input
                id="cash-on-pickup-enabled"
                type="checkbox"
                className="mt-1 accent-brand"
                checked={paymentSettings.paymentPreferences.cashOnPickupEnabled}
                disabled={paymentSaving}
                onChange={(event) => {
                  setPaymentSettings((state) => ({
                    ...state,
                    paymentPreferences: { ...state.paymentPreferences, cashOnPickupEnabled: event.target.checked }
                  }));
                  setPaymentMessage({ error: '', success: '' });
                }}
              />
              <span><strong className="block">Accept Cash on Pickup</strong><span className="text-muted">The seller confirms payment after receiving cash.</span></span>
            </label>
            {paymentMessage.error && <Feedback>{paymentMessage.error}</Feedback>}
            {paymentMessage.success && <Feedback variant="success">{paymentMessage.success}</Feedback>}
            <Button type="submit" disabled={paymentSaving || upiIdInvalid || (upiEnabled && !upiIdValid)}>{paymentSaving ? 'Saving…' : 'Save payment methods'}</Button>
          </form>}
        </Card>

        <div id="account-security" className="order-2 grid scroll-mt-24 gap-5 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Card className="p-5 sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Mail size={19}/></span>
              <div><h2 className="text-lg font-semibold">Change email</h2><p className="mt-1 text-sm text-muted">Use your current password to verify this change.</p></div>
            </div>
            <form className="grid gap-4" onSubmit={submitEmail}>
              <Input label="Email address" type="email" required autoComplete="email" value={emailForm.email} onChange={(event) => setEmailForm({ ...emailForm, email: event.target.value })}/>
              <Input label="Current password" type="password" required autoComplete="current-password" value={emailForm.currentPassword} onChange={(event) => setEmailForm({ ...emailForm, currentPassword: event.target.value })}/>
              {errors.email && <Feedback>{errors.email}</Feedback>}
              {feedback.email && <Feedback variant="success">{feedback.email}</Feedback>}
              <Button type="submit" variant="secondary" disabled={pending.email}>{pending.email ? 'Updating…' : 'Update email'}</Button>
            </form>
          </Card>
          <Card className="p-5 sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><LockKeyhole size={19}/></span>
              <div><h2 className="text-lg font-semibold">Change password</h2><p className="mt-1 text-sm text-muted">Choose a strong password you haven’t used before.</p></div>
            </div>
            <form className="grid gap-4" onSubmit={submitPassword}>
              <Input label="Current password" type="password" required autoComplete="current-password" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm({ ...passwordForm, currentPassword: event.target.value })}/>
              <Input label="New password" type="password" minLength="8" required autoComplete="new-password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })}/>
              <Input label="Confirm new password" type="password" minLength="8" required autoComplete="new-password" value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm({ ...passwordForm, confirmPassword: event.target.value })}/>
              {errors.password && <Feedback>{errors.password}</Feedback>}
              {feedback.password && <Feedback variant="success">{feedback.password}</Feedback>}
              <Button type="submit" variant="secondary" disabled={pending.password}>{pending.password ? 'Updating…' : 'Update password'}</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
