import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-navy-900 text-slate-300 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Logo lightText={true} size="md" />
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              INTERN DESK is a unified multi-service platform combining a Student Career Hub,
              Employer Recruitment Suite, and Institutional Governance &amp; Payment Desk on one shared Spring Boot backend.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Three Websites
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/career-hub" className="text-slate-400 hover:text-white transition-colors">
                  1. Student Career Hub
                </Link>
              </li>
              <li>
                <Link to="/employer-suite" className="text-slate-400 hover:text-white transition-colors">
                  2. Employer Recruitment Suite
                </Link>
              </li>
              <li>
                <Link to="/governance-desk" className="text-slate-400 hover:text-white transition-colors">
                  3. Governance &amp; Payment Desk
                </Link>
              </li>
              <li>
                <Link to="/" className="text-blue-400 hover:text-blue-300 transition-colors">
                  Common Platform Home
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Quick Access
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/career-hub/internships" className="text-slate-400 hover:text-white transition-colors">
                  Internship Directory
                </Link>
              </li>
              <li>
                <Link to="/employer-suite/companies" className="text-slate-400 hover:text-white transition-colors">
                  Verified Companies
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-slate-400 hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-slate-400 hover:text-white transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} INTERN DESK. Unified Multi-Service Internship Ecosystem.</p>
          <p className="text-slate-500">Spring Boot 3.2 · React 18 · TypeScript</p>
        </div>
      </div>
    </footer>
  );
};
