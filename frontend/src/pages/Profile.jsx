import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Profile(){
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name:'', college:'', department:'', year:'' });
  const [emailForm, setEmailForm] = useState({ email:'', currentPassword:'' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword:'', newPassword:'', confirmPassword:'' });
  const [profileMessage, setProfileMessage] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    if (user) {
      setForm({ name:user.name||'', college:user.college||'', department:user.department||'', year:user.year||'' });
      setEmailForm((current) => ({ ...current, email:user.email||'' }));
    }
  }, [user]);

  const submitProfile = async (event) => {
    event.preventDefault();
    setProfileMessage('');
    try {
      const { data } = await api.patch('/users/profile', {...form, year:Number(form.year)});
      setUser(data.data.user);
      setProfileMessage('Profile updated');
    } catch (err) {
      setProfileMessage(err.message || 'Unable to update profile');
    }
  };

  const submitEmail = async (event) => {
    event.preventDefault();
    setEmailError('');
    setEmailMessage('');
    try {
      const { data } = await api.patch('/users/profile', emailForm);
      setUser(data.data.user);
      setEmailForm({ email:data.data.user.email, currentPassword:'' });
      setEmailMessage('Email address updated');
    } catch (err) {
      setEmailError(err.message || 'Unable to update email');
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');
    try {
      await api.patch('/users/profile', passwordForm);
      setPasswordForm({ currentPassword:'', newPassword:'', confirmPassword:'' });
      setPasswordMessage('Password updated');
    } catch (err) {
      setPasswordError(err.message || 'Unable to update password');
    }
  };

  return (
    <div className="account-page profile-page">
      <div className="account-heading"><span className="eyebrow">Settings</span><h1>My profile</h1></div>
      <div className="profile-layout">
        <form className="profile-form" onSubmit={submitProfile}>
          <h2>Personal information</h2>
          <label>Full name<input required value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})}/></label>
          <label>College<input required value={form.college} onChange={(e)=>setForm({...form,college:e.target.value})}/></label>
          <label>Department<input required value={form.department} onChange={(e)=>setForm({...form,department:e.target.value})}/></label>
          <label>Year<select required value={form.year} onChange={(e)=>setForm({...form,year:e.target.value})}>{[1,2,3,4,5].map((year)=><option key={year} value={year}>Year {year}</option>)}</select></label>
          {profileMessage&&<div className={profileMessage === 'Profile updated' ? 'form-success' : 'form-error'}>{profileMessage}</div>}
          <button className="primary-button">Save profile</button>
        </form>

        <div className="credential-stack">
          <form className="profile-form" onSubmit={submitEmail}>
            <h2>Change email</h2>
            <label>Email address<input type="email" required value={emailForm.email} onChange={(e)=>setEmailForm({...emailForm,email:e.target.value})}/></label>
            <label>Current password<input type="password" required value={emailForm.currentPassword} onChange={(e)=>setEmailForm({...emailForm,currentPassword:e.target.value})}/></label>
            {emailError&&<div className="form-error">{emailError}</div>}
            {emailMessage&&<div className="form-success">{emailMessage}</div>}
            <button className="secondary-button">Update email</button>
          </form>

          <form className="profile-form" onSubmit={submitPassword}>
            <h2>Change password</h2>
            <label>Current password<input type="password" required value={passwordForm.currentPassword} onChange={(e)=>setPasswordForm({...passwordForm,currentPassword:e.target.value})}/></label>
            <label>New password<input type="password" minLength="8" required value={passwordForm.newPassword} onChange={(e)=>setPasswordForm({...passwordForm,newPassword:e.target.value})}/></label>
            <label>Confirm new password<input type="password" minLength="8" required value={passwordForm.confirmPassword} onChange={(e)=>setPasswordForm({...passwordForm,confirmPassword:e.target.value})}/></label>
            {passwordError&&<div className="form-error">{passwordError}</div>}
            {passwordMessage&&<div className="form-success">{passwordMessage}</div>}
            <button className="secondary-button">Update password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
