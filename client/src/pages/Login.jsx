import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';

export default function Login() {
  const { saveSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setMessage('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/login', form);
      saveSession(res.data);
      navigate('/');
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      setMessage(err.response?.data?.message || 'Cannot reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to track your glucose readings">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {message && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{message}</div>
        )}
        <FormField label="Email" type="email" name="email" value={form.email}
          onChange={handleChange} error={errors.email} placeholder="you@example.com" />
        <FormField label="Password" type="password" name="password" value={form.password}
          onChange={handleChange} error={errors.password} placeholder="Your password" />
        <button type="submit" disabled={submitting}
          className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        New to Sweety?{' '}
        <Link to="/register" className="font-medium text-teal-600 hover:underline">Create an account</Link>
      </p>
    </AuthLayout>
  );
}