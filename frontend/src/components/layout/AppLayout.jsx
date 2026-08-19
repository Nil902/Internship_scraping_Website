import { Outlet } from 'react-router-dom';
import TopNavBar from './TopNavBar';
import Footer from './Footer';

export default function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-surface-2 font-body w-full">
      <TopNavBar />
      <main className="flex-grow pt-[68px] w-full">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}