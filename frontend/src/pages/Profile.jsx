import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Profile(){
  const {user,setUser}=useAuth();const [form,setForm]=useState({name:'',college:'',department:'',year:''});const [message,setMessage]=useState('');
  useEffect(()=>{if(user)setForm({name:user.name||'',college:user.college||'',department:user.department||'',year:user.year||''})},[user]);
  const submit=async(event)=>{event.preventDefault();try{const {data}=await api.patch('/users/profile',{...form,year:Number(form.year)});setUser(data.data.user);setMessage('Profile updated');}catch(err){setMessage(err.message)}};
  return <div className="account-page profile-page"><div className="account-heading"><span className="eyebrow">Settings</span><h1>My profile</h1></div><form className="profile-form" onSubmit={submit}><label>Full name<input value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})}/></label><label>College<input value={form.college} onChange={(e)=>setForm({...form,college:e.target.value})}/></label><label>Department<input value={form.department} onChange={(e)=>setForm({...form,department:e.target.value})}/></label><label>Year<select value={form.year} onChange={(e)=>setForm({...form,year:e.target.value})}>{[1,2,3,4,5].map((year)=><option key={year} value={year}>Year {year}</option>)}</select></label><label>Email address<input value={user?.email||''} disabled/></label>{message&&<div className="form-success">{message}</div>}<button className="primary-button">Save profile</button></form></div>;
}
