import Link from "next/link";
import Chevron from "./chevron";
import SignalField from "./signal-field";
import SiteHeader from "./site-header";

export const metadata = {
  title: "EMIR — Not found",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className="page">
      <SiteHeader />
      <main className="home" aria-label="Page not found">
        {/* The signal with nothing at its centre: the eagle has flown away. */}
        <div className="signalStage" aria-hidden="true">
          <SignalField />
        </div>
        <section className="hero">
          <h1 className="notFoundCode">404</h1>
          <p className="notFoundText">This page has flown away.</p>
          <Link className="homeLink cta" href="/">
            Return to the eagle
            <Chevron />
          </Link>
        </section>
      </main>
    </div>
  );
}
