import { useEffect, useState } from 'react';
import { Droplet } from 'lucide-react';
import api from './api/client';

export default function App() {
  const [status, setStatus] = useState('Checking server...');

  useEffect(() => {
    api.get('/health')
      .then(() => setStatus('Connected to server'))
      .catch(() => setStatus('Cannot reach server'));
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-lg p-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-teal-100">
          <Droplet className="text-teal-600" />
        </div>
        <h1 className="text-2xl font-bold">Sweety</h1>
        <p className="mt-2 text-slate-500">{status}</p>
      </div>
    </div>
  );
}