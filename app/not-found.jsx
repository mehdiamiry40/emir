import Link from "next/link";
import Chevron from "./chevron";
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
        <section className="hero">
          <h1 className="notFoundCode">404</h1>
          <p className="notFoundText">This page has flown away.</p>
          <Link className="homeLink cta" href="/">
            Back to the homepage
            <Chevron />
          </Link>
        </section>
      </main>
    </div>
  );
}
