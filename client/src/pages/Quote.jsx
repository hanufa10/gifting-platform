import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import QuoteForm from '../components/QuoteForm.jsx';

const VALID = ['HOMEPAGE', 'PRODUCT', 'BUILDER', 'QUOTE_PAGE', 'CONTACT'];

export default function Quote() {
  const [params] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const src = params.get('source');
  useEffect(() => { api.get('/categories').then(setCategories).catch(() => {}); }, []);
  return (
    <div className="container-page section max-w-3xl">
      <h1 className="text-4xl md:text-5xl">Request a corporate quotation</h1>
      <p className="mb-10 mt-4">Tell us what you have in mind. We review every request personally and reply with a tailored quotation. There is no obligation.</p>
      <QuoteForm source={VALID.includes(src) && src !== 'CONTACT' ? src : 'QUOTE_PAGE'} categories={categories} />
    </div>
  );
}
