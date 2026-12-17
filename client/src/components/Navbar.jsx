import { Droplet, LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium ${
    isActive ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:bg-slate-50'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100">
              <Droplet className="h-5 w-5 text-teal-600" />
            </div>
            <span className="text-lg font-bold">Sweety</span>
          </div>
          <nav className="flex gap-1">
            <NavLink to="/" end className={linkClass}>Readings</NavLink>
            <NavLink to="/reports" className={linkClass}>Reports</NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-slate-500 sm:inline">Hi, {user?.name}</span>
          <button onClick={logout}
            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </div>
    </header>
  );
}