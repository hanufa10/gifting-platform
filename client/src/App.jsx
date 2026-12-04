import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicLayout } from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import Collections from './pages/Collections.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Builder from './pages/Builder.jsx';
import Quote from './pages/Quote.jsx';
import Contact from './pages/Contact.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import Login from './pages/admin/Login.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Inquiries from './pages/admin/Inquiries.jsx';
import InquiryDetail from './pages/admin/InquiryDetail.jsx';
import Products from './pages/admin/Products.jsx';
import Quotations from './pages/admin/Quotations.jsx';
import Customers from './pages/admin/Customers.jsx';
import Analytics from './pages/admin/Analytics.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="collections" element={<Collections />} />
        <Route path="collections/:slug" element={<ProductDetail />} />
        <Route path="gift-builder" element={<Builder />} />
        <Route path="quote" element={<Quote />} />
        <Route path="contact" element={<Contact />} />
      </Route>
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="inquiries" element={<Inquiries />} />
        <Route path="inquiries/:id" element={<InquiryDetail />} />
        <Route path="products" element={<Products />} />
        <Route path="quotations" element={<Quotations />} />
        <Route path="customers" element={<Customers />} />
        <Route path="analytics" element={<Analytics />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
