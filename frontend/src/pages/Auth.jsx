import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const submit = async (event) => { event.preventDefault(); setError(''); try { await login(form); navigate(location.state?.from || '/dashboard', { replace: true }); } catch (err) { setError(err.message || 'Login failed'); } };
  return <AuthShell title="Welcome back" subtitle="Log in to continue to Campus Cart"><form className="auth-form" onSubmit={submit}><label>Email address<input type="email" required value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})}/></label><label>Password<input type="password" required value={form.password} onChange={(e)=>setForm({...form,password:e.target.value})}/></label>{error&&<div className="form-error">{error}</div>}<button className="primary-button full">Log in</button></form><p className="auth-switch">New to Campus Cart? <Link to="/register">Create an account</Link></p></AuthShell>;
}

export function Register() {
  const [form, setForm] = useState({ name:'', email:'', password:'', confirmPassword:'', college:'', department:'', year:'' });
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();
  const submit = async (event) => { event.preventDefault(); setError(''); try { await register({...form, year:Number(form.year)}); navigate('/dashboard'); } catch (err) { setError(err.message || 'Registration failed'); } };
  return <AuthShell title="Join your campus" subtitle="Create a trusted student marketplace account"><form className="auth-form" onSubmit={submit}><div className="form-row"><label>Full name<input required value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})}/></label><label>College email<input type="email" required value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})}/></label></div><label>College name<input required value={form.college} onChange={(e)=>setForm({...form,college:e.target.value})}/></label><div className="form-row"><label>Department<input required value={form.department} onChange={(e)=>setForm({...form,department:e.target.value})}/></label><label>Year of study<select required value={form.year} onChange={(e)=>setForm({...form,year:e.target.value})}><option value="">Select year</option>{[1,2,3,4,5].map((year)=><option key={year} value={year}>Year {year}</option>)}</select></label></div><div className="form-row"><label>Password<input type="password" minLength="8" required value={form.password} onChange={(e)=>setForm({...form,password:e.target.value})}/></label><label>Confirm password<input type="password" minLength="8" required value={form.confirmPassword} onChange={(e)=>setForm({...form,confirmPassword:e.target.value})}/></label></div>{error&&<div className="form-error">{error}</div>}<button className="primary-button full">Create account</button></form><p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p></AuthShell>;
}

function AuthShell({ title, subtitle, children }) {
  return <div className="auth-page"><div className="auth-panel"><Link to="/" className="brand"><span className="brand-mark">C</span><span>Campus<span>Cart</span></span></Link><h1>{title}</h1><p>{subtitle}</p>{children}</div><div className="auth-art"><div><span>Campus Cart</span><h2>Good finds.<br/>Better community.</h2></div></div></div>;
}
