import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import BackToTop from "./BackToTop";
import SmoothScroll from "./SmoothScroll";
import ScrollReveal from "./ScrollReveal";
import VerifyEmailBanner from "./VerifyEmailBanner";

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <SmoothScroll />
      <ScrollReveal />
      <Navbar />
      <VerifyEmailBanner />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
