import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../../../services/api';

const EMPTY = { title: '', description: '', price: '', category: '', condition: '', location: '', contactPreference: 'Chat', images: [] };

// Loads, holds and saves the listing
export function useListingForm(edit) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [aiTask, setAiTask] = useState('');
  const aiTaskRef = useRef(false);
  const [priceSuggestion, setPriceSuggestion] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loadState, setLoadState] = useState({ key: null, error: '' });
  const requestKey = `${id || ''}:${retry}`;

  useEffect(() => {
    if (!edit || !id) return;
    let current = true;
    api.get(`/products/${id}`)
      .then(({ data }) => {
        const p = data.data.product;
        if (!current) return;
        setForm({ title: p.title, description: p.description, price: p.price, category: p.category, condition: p.condition, location: p.location, contactPreference: p.contactPreference, images: p.images || [] });
        setLoadState({ key: requestKey, error: '' });
      })
      .catch((requestError) => {
        if (current) setLoadState({ key: requestKey, error: requestError.message || 'Unable to load this listing.' });
      });
    return () => { current = false; };
  }, [edit, id, requestKey]);

  const change = (event) => {
    setPriceSuggestion(null);
    setForm({ ...form, [event.target.name]: event.target.value });
  };
  const selectFiles = (selected) => setFiles(selected);

  const generateDescription = async () => {
    if (aiTaskRef.current) return;
    aiTaskRef.current = true;
    setAiTask('description');
    setError('');
    try {
      const { data } = await api.post('/ai/listing/description', {
        title: form.title,
        category: form.category,
        condition: form.condition,
        price: form.price,
        location: form.location
      });
      setForm((current) => ({ ...current, description: data.data.description }));
    } catch (requestError) {
      setError(requestError.message || 'Unable to generate a description.');
    } finally {
      aiTaskRef.current = false;
      setAiTask('');
    }
  };

  const suggestPrice = async () => {
    if (aiTaskRef.current) return;
    aiTaskRef.current = true;
    setAiTask('price');
    setError('');
    try {
      const { data } = await api.post('/ai/listing/price-suggestion', {
        title: form.title,
        category: form.category,
        condition: form.condition
      });
      setPriceSuggestion(data.data);
      if (Number.isFinite(data.data.suggestedPrice)) {
        setForm((current) => ({ ...current, price: String(data.data.suggestedPrice) }));
      }
    } catch (requestError) {
      setError(requestError.message || 'Unable to suggest a price.');
    } finally {
      aiTaskRef.current = false;
      setAiTask('');
    }
  };

  const uploadImages = async () => {
    const body = new FormData();
    files.forEach((file) => body.append('images', file));
    const { data } = await api.post('/uploads', body, { headers: { 'Content-Type': 'multipart/form-data' } });
    return data.data.images.map((item) => item.url);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!edit && !files.length && !form.images.length) {
      setError('Add at least one photo to publish your listing.');
      return;
    }
    try {
      let images = [...form.images];
      if (files.length) {
        setUploading(true);
        images = await uploadImages();
      }
      const payload = { ...form, price: Number(form.price), images };
      const { data } = edit ? await api.patch(`/products/${id}`, payload) : await api.post('/products', payload);
      navigate(`/product/${data.data.product._id}`);
    } catch (err) {
      setError(err.message || 'Could not save listing');
    } finally {
      setUploading(false);
    }
  };

  const retryLoad = () => {
    setLoadState({ key: null, error: '' });
    setRetry((value) => value + 1);
  };

  return {
    form,
    files,
    error,
    loading: edit && Boolean(id) && loadState.key !== requestKey,
    loadError: loadState.key === requestKey ? loadState.error : '',
    uploading,
    aiTask,
    priceSuggestion,
    change,
    selectFiles,
    generateDescription,
    suggestPrice,
    submit,
    retryLoad
  };
}
