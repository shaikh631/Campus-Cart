import { Link } from 'react-router-dom';
import api from '../../services/api';
import { AuthShell } from './AuthShell';
import { AuthForm } from './AuthForm';
import { useAuthForm } from './useAuthForm';
import { Feedback } from '../../components/ui';

const ROWS = [
  [{ name: 'email', label: 'College email', type: 'email', autoComplete: 'email' }]
];

export default function ForgotPassword() {
  const form = useAuthForm({ email: '' }, async ({ email }) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data.message;
  });

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your college email and we’ll send a reset link if an account exists."
      question="Remember your password?"
      linkText="Log in"
      linkTo="/login"
    >
      <AuthForm rows={ROWS} form={form} buttonText="Send reset link" />
      {form.success && <Feedback variant="success">{form.success}</Feedback>}
      <p className="text-sm text-muted"><Link className="font-semibold text-brand hover:underline" to="/register">Create an account</Link></p>
    </AuthShell>
  );
}
