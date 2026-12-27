import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { Button, Card, Feedback, Input, Select } from '../components/ui';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(() => ({ name: user?.name || '', college: user?.college || '', department: user?.department || '', year: String(user?.year || '') }));
  const [emailForm, setEmailForm] = useState(() => ({ email: user?.email || '', currentPassword: '' }));
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [feedback, setFeedback] = useState({ profile: '', email: '', password: '' });
  const [errors, setErrors] = useState({ profile: '', email: '', password: '' });
  const [pending, setPending] = useState({ profile: false, email: false, password: false });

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

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8"><span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Settings</span><h1 className="mt-2 text-3xl font-bold">My profile</h1></div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold">Personal information</h2>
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

        <div className="grid gap-5">
          <Card className="p-5 sm:p-6">
            <h2 className="mb-5 text-lg font-semibold">Change email</h2>
            <form className="grid gap-4" onSubmit={submitEmail}>
              <Input label="Email address" type="email" required autoComplete="email" value={emailForm.email} onChange={(event) => setEmailForm({ ...emailForm, email: event.target.value })}/>
              <Input label="Current password" type="password" required autoComplete="current-password" value={emailForm.currentPassword} onChange={(event) => setEmailForm({ ...emailForm, currentPassword: event.target.value })}/>
              {errors.email && <Feedback>{errors.email}</Feedback>}
              {feedback.email && <Feedback variant="success">{feedback.email}</Feedback>}
              <Button type="submit" variant="secondary" disabled={pending.email}>{pending.email ? 'Updating…' : 'Update email'}</Button>
            </form>
          </Card>
          <Card className="p-5 sm:p-6">
            <h2 className="mb-5 text-lg font-semibold">Change password</h2>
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
