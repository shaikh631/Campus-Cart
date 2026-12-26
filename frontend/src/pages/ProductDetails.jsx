import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Heart, MapPin, MessageCircle, Share2, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [error, setError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { api.get(`/products/${id}`).then(({data})=>setProduct(data.data.product)).catch((err)=>setError(err.message)); }, [id]);
  const contact = async () => { if (!user) return navigate('/login', { state: { from: `/product/${id}` } }); try { const {data}=await api.post('/messages/conversations',{productId:id}); navigate('/messages',{state:{conversationId:data.data.conversation._id}}); } catch (err) { setError(err.message); } };
  const save = async () => { if (!user) return navigate('/login'); try { await api.post(`/wishlist/${id}`); } catch (err) { setError(err.message); } };
  const report = async (event) => { event.preventDefault(); const form=new FormData(event.currentTarget); try { await api.post('/reports',{product:id,reason:form.get('reason'),description:form.get('description')}); setReportOpen(false); } catch (err) { setError(err.message); } };
  if (error) return <div className="page-state"><h2>{error}</h2></div>;
  if (!product) return <div className="page-loader">Loading listing...</div>;
  return <div className="detail-page"><div className="detail-gallery">{product.images?.map((image,index)=><button className={activeImage===index?'active':''} key={image} onClick={()=>setActiveImage(index)}><img src={image} alt={`${product.title} ${index+1}`}/></button>)}<div className="main-detail-image"><img src={product.images?.[activeImage]} alt={product.title}/></div></div>
  <div className="detail-content"><div className="detail-main"><span className="detail-category">{product.category}</span><h1>{product.title}</h1><strong className="detail-price">₹{Number(product.price).toLocaleString('en-IN')}</strong><div className="detail-info"><span>{product.condition}</span><span><MapPin size={16}/>{product.location}</span></div><h3>Description</h3><p className="description">{product.description}</p><button className="report-link" onClick={()=>setReportOpen(true)}>Report this listing</button></div>
  <aside className="seller-card"><h3>Seller details</h3><div className="seller-profile"><span className="seller-avatar">{product.seller?.name?.char?.[0] || product.seller?.name?.[0] || 'S'}</span><div><strong>{product.seller?.name}</strong><small>{product.seller?.college}</small></div></div><div className="trust-line"><ShieldCheck size={17}/>Campus community member</div><button className="primary-button full" onClick={contact}><MessageCircle size={18}/>Contact seller</button><button className="secondary-button full" onClick={save}><Heart size={18}/>Add to wishlist</button><button className="share-button" onClick={()=>navigator.share?.({title:product.title,url:location.href})}><Share2 size={17}/>Share listing</button></aside></div>
  {reportOpen&&<div className="modal-backdrop"><form className="modal" onSubmit={report}><button type="button" className="modal-close" onClick={()=>setReportOpen(false)}>×</button><h2>Report listing</h2><label>Reason<select name="reason" required><option>Spam</option><option>Prohibited item</option><option>Misleading information</option><option>Harassment</option><option>Other</option></select></label><label>Description<textarea name="description" maxLength="1000"/></label><button className="primary-button">Submit report</button></form></div>}
  </div>;
}
