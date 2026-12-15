import type { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import TceAssistant from './TceAssistant';

const PublicLayout = ({ children }: { children?: ReactNode }) => (
  <div className="flex min-h-screen flex-col bg-light-surface">
    <Navbar />
    <main className="flex-1">{children ?? <Outlet />}</main>
    <Footer />
    <TceAssistant />
  </div>
);

export default PublicLayout;
