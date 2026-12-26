import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Package, Plus, ShoppingBag, CheckCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard(){
  const {user}=useAuth();const [mine,setMine]=useState([]);const [wishlist,setWishlist]=useState([]);
  useEffect(()=>{api.get('/products/mine').then(({data})=>setMine(data.data.products)).catch(()=>setMine([]));api.get('/wishlist').then(({data})=>setWishlist(data.data.products)).catch(()=>setWishlist([]));},[]);
  const active=mine.filter((p)=>p.status==='active').length;
  const sold=mine.filter((p)=>p.status==='sold').length;
  return <div className="account-page"><div className="dashboard-heading"><div><span className="eyebrow">Overview</span><h1>Good to see you, {user?.name?.split(' ')[0]}</h1></div><Link className="primary-button" to="/sell"><Plus size={18}/>New listing</Link></div><div className="stat-grid"><Stat icon={Package} label="Total listings" value={mine.length}/><Stat icon={ShoppingBag} label="Active listings" value={active}/><Stat icon={CheckCircle} label="Sold products" value={sold}/><Stat icon={Heart} label="Wishlist" value={wishlist.length}/></div><div className="dashboard-grid"><section className="dashboard-panel"><div className="panel-heading"><h2>My listings</h2><Link to="/my-listings">View all</Link></div>{mine.length?<div className="listing-table">{mine.slice(0,5).map((product)=><div className="listing-row" key={product._id}><img src={product.images?.[0]} alt=""/><div><strong>{product.title}</strong><small>{product.status}</small></div><b>₹{Number(product.price).toLocaleString('en-IN')}</b><Link to={`/edit-listing/${product._id}`}>Edit</Link></div>)}</div>:<div className="panel-empty">You have no listings yet.</div>}</section><aside className="account-card"><h2>Account</h2><strong>{user?.name}</strong><p>{user?.email}</p><p>{user?.college}</p><Link to="/profile">Manage profile</Link></aside></div></div>;
}
function Stat({icon:Icon,label,value}){return <div className="stat-card"><span><Icon size={20}/></span><div><strong>{value}</strong><small>{label}</small></div></div>}
