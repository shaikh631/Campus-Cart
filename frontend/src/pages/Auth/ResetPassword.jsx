import { Link, useParams } from 'react-router-dom';
import api from '../../services/api';
import { AuthShell } from './AuthShell';
import { AuthForm } from './AuthForm';
import { useAuthForm } from './useAuthForm';
import { Feedback } from '../../components/ui';

const ROWS = [
  [{ name: 'password', label: 'New password', type: 'password', minLength: 8, autoComplete: 'new-password' }],
  [{ name: 'confirmPassword', label: 'Confirm new password', type: 'password', minLength: 8, autoComplete: 'new-password' }]
];

export default function ResetPassword() {
  const { token } = useParams();
  const form = useAuthForm({ password: '', confirmPassword: '' }, async (values) => {
    if (values.password !== values.confirmPassword) throw new Error('Passwords do not match');
    const { data } = await api.post('/auth/reset-password', { ...values, token });
    return data.message;
  });

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Your new password must be at least 8 characters."
      question="Need another link?"
      linkText="Request reset"
      linkTo="/forgot-password"
    >
      <AuthForm rows={ROWS} form={form} buttonText="Update password" />
      {form.success && <Feedback variant="success">{form.success} <Link className="font-semibold underline" to="/login">Log in</Link></Feedback>}
    </AuthShell>
  );
}
