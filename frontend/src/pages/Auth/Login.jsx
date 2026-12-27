import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { AuthShell } from './AuthShell';
import { AuthForm } from './AuthForm';
import { useAuthForm } from './useAuthForm';

const ROWS = [
  [{ name: 'email', label: 'College email', type: 'email', placeholder: 'Enter your college email', autoComplete: 'email' }],
  [{ name: 'password', label: 'Password', type: 'password', placeholder: 'Enter your password', autoComplete: 'current-password' }],
];

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const form = useAuthForm({ email: '', password: '', remember: false }, async (values) => {
    await login(values);
    navigate(location.state?.from || '/dashboard', { replace: true });
  });

  return (
    <AuthShell
      title="Login to your account"
      subtitle="Enter your details to log in"
      question="Don’t have an account?"
      linkText="Register"
      linkTo="/register"
    >
      <AuthForm rows={ROWS} form={form} buttonText="Log in">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="flex items-center gap-2 text-ink">
            <input className="size-4 accent-brand" type="checkbox" name="remember" checked={form.values.remember} onChange={form.handleChange} />
            Remember me for 30 days
          </label>
          <Link className="font-semibold text-brand hover:underline" to="/forgot-password">Forgot password</Link>
        </div>
      </AuthForm>
    </AuthShell>
  );
}
