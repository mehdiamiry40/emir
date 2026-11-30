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
    <div className="page pageSolo">
      <SiteHeader />
      <main className="home notFoundHome" aria-label="Page not found">
        {/* The signal with nothing at its centre: the eagle has flown away. */}
        <section className="hero">
          <div className="signalStage heroEmblem" aria-hidden="true">
            <SignalField />
          </div>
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
