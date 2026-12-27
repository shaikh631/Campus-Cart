import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { AuthShell } from './AuthShell';
import { AuthForm } from './AuthForm';
import { useAuthForm } from './useAuthForm';

const YEARS = [1, 2, 3, 4, 5].map((year) => ({ value: year, label: `Year ${year}` }));
const password = { type: 'password', minLength: 8, autoComplete: 'new-password' };

const ROWS = [
  [
    { name: 'name', label: 'Full name', autoComplete: 'name' },
    { name: 'email', label: 'College email', type: 'email', autoComplete: 'email' },
  ],
  [{ name: 'college', label: 'College name' }],
  [
    { name: 'department', label: 'Department' },
    { name: 'year', label: 'Year of study', options: YEARS },
  ],
  [
    { name: 'password', label: 'Password', ...password },
    { name: 'confirmPassword', label: 'Confirm password', ...password },
  ],
];

const EMPTY = { name: '', email: '', password: '', confirmPassword: '', college: '', department: '', year: '' };

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const form = useAuthForm(EMPTY, async (values) => {
    if (values.password !== values.confirmPassword) throw new Error('Passwords do not match');
    await register({ ...values, year: Number(values.year) });
    navigate('/dashboard');
  });

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join your campus marketplace"
      question="Already have an account?"
      linkText="Log in"
      linkTo="/login"
    >
      <AuthForm rows={ROWS} form={form} buttonText="Create account" />
    </AuthShell>
  );
}
