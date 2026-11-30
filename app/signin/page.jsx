import Link from "next/link";
import SignalField from "../signal-field";
import { SITE_NAME } from "../site";
import SiteHeader from "../site-header";
import SessionRedirect from "./session-redirect";
import SignInForm from "./signin-form";

export const metadata = {
  title: `${SITE_NAME} — Sign in`,
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export const dynamic = "force-static";

export default function SignInPage() {
  return (
    <>
      <SessionRedirect />
      <div className="page pageSolo">
        <SiteHeader>
          <Link className="loginButton navLink" href="/">
            Home
          </Link>
        </SiteHeader>
        <main className="home signinHome" aria-label="Sign in">
          <div className="signalStage signinStage" aria-hidden="true">
            <SignalField className="signinSignalField" />
            <span className="eagleMark" />
          </div>
          <section className="signinPanel" aria-labelledby="signin-title">
            <h1 className="signinTitle" id="signin-title">
              Sign in
            </h1>
            <SignInForm passkeyEnabled />
          </section>
        </main>
      </div>
    </>
  );
}
