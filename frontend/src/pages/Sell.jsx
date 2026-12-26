import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, Upload } from 'lucide-react';
import api from '../services/api';

const categories=['Books and Study Materials','Electronics','Bicycles','Furniture','Hostel Essentials','Clothing','Sports Equipment','Others'];
const conditions=['Brand New','Like New','Good','Fair'];

export default function Sell({ edit=false }) {
  const { id }=useParams();
  const navigate=useNavigate();
  const [form,setForm]=useState({title:'',description:'',price:'',category:'',condition:'',location:'',contactPreference:'Chat',images:[]});
  const [files,setFiles]=useState([]);
  const [error,setError]=useState('');
  const [uploading,setUploading]=useState(false);
  useEffect(()=>{if(edit&&id)api.get(`/products/${id}`).then(({data})=>{const p=data.data.product;setForm({title:p.title,description:p.description,price:p.price,category:p.category,condition:p.condition,location:p.location,contactPreference:p.contactPreference,images:p.images||[]})}).catch((err)=>setError(err.message));},[edit,id]);
  const selectFiles=(event)=>{const selected=Array.from(event.target.files||[]).slice(0,5);setFiles(selected)};
  const submit=async(event)=>{
    event.preventDefault();setError('');
    try {
      let images=[...form.images];
      if(files.length){setUploading(true);const fd=new FormData();files.forEach((file)=>fd.append('images',file));const {data}=await api.post('/uploads',fd,{headers:{'Content-Type':'multipart/form-data'}});images=data.data.images.map((item)=>item.url);}
      const payload={...form,price:Number(form.price),images};const {data}=edit?await api.patch(`/products/${id}`,payload):await api.post('/products',payload);navigate(`/product/${data.data.product._id}`);
    } catch(err){setError(err.message||'Could not save listing');} finally{setUploading(false);}
  };
  return <div className="form-page"><div className="form-heading"><span className="eyebrow">{edit?'Update listing':'Create a listing'}</span><h1>{edit?'Edit your item':'Sell an item'}</h1><p>Share clear details to help the right buyer find you.</p></div><form className="listing-form" onSubmit={submit}>
    <section><h2>Item details</h2><label>Product title<input required maxLength="120" value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})} placeholder="e.g. Engineering mathematics textbook"/></label><label>Description<textarea required maxLength="2000" value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} placeholder="Include condition, usage and any useful details"/></label><div className="form-row"><label>Price (₹)<input required type="number" min="0" value={form.price} onChange={(e)=>setForm({...form,price:e.target.value})}/></label><label>Category<select required value={form.category} onChange={(e)=>setForm({...form,category:e.target.value})}><option value="">Select category</option>{categories.map((item)=><option key={item}>{item}</option>)}</select></label></div><div className="form-row"><label>Condition<select required value={form.condition} onChange={(e)=>setForm({...form,condition:e.target.value})}><option value="">Select condition</option>{conditions.map((item)=><option key={item}>{item}</option>)}</select></label><label>Campus location<input required value={form.location} onChange={(e)=>setForm({...form,location:e.target.value})} placeholder="Library, hostel block..."/></label></div></section>
    <section><h2>Photos</h2><p>Add up to five clear images.</p><label className="upload-zone"><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={selectFiles}/>{uploading?<Upload size={28}/>:<ImagePlus size={28}/>}<strong>{files.length?`${files.length} image${files.length>1?'s':''} selected`:'Choose photos'}</strong><small>JPEG, PNG or WebP · 5 MB max</small></label>{form.images?.length>0&&<div className="image-preview">{form.images.map((image)=><img key={image} src={image} alt="Existing listing"/>)}</div>}</section>
    <section><h2>Contact preference</h2><label><select value={form.contactPreference} onChange={(e)=>setForm({...form,contactPreference:e.target.value})}><option>Chat</option><option>Phone</option><option>Email</option></select></label></section>{error&&<div className="form-error">{error}</div>}<button className="primary-button" disabled={uploading}>{uploading?'Uploading...':edit?'Save changes':'Publish listing'}</button>
  </form></div>;
}
