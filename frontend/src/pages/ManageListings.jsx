import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function ManageListings(){
  const [products,setProducts]=useState([]);
  const load=()=>api.get('/products/mine').then(({data})=>setProducts(data.data.products)).catch(()=>setProducts([]));
  useEffect(load,[]);
  const updateStatus=async(id,status)=>{await api.patch(`/products/${id}/status`,{status});load()};
  const remove=async(id)=>{if(!window.confirm('Delete this listing?'))return;await api.delete(`/products/${id}`);load()};
  return <div className="account-page"><div className="dashboard-heading"><div><span className="eyebrow">Seller tools</span><h1>My listings</h1></div><Link className="primary-button" to="/sell">New listing</Link></div>{products.length?<div className="manage-list">{products.map((p)=><article className="manage-card" key={p._id}><img src={p.images?.[0]} alt={p.title}/><div><span className={`status-badge ${p.status}`}>{p.status}</span><h3>{p.title}</h3><strong>₹{Number(p.price).toLocaleString('en-IN')}</strong></div><div className="manage-actions"><Link to={`/edit-listing/${p._id}`}>Edit</Link><button onClick={()=>updateStatus(p._id,p.status==='sold'?'active':'sold')}>{p.status==='sold'?'Mark available':'Mark sold'}</button><button className="danger" onClick={()=>remove(p._id)}>Delete</button></div></article>)}</div>:<div className="empty-state"><h3>No listings yet</h3><Link className="primary-button" to="/sell">Create listing</Link></div>}</div>;
}
