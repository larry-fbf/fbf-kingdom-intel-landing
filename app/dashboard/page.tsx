import ClarityPageViewEvent from "../components/ClarityPageViewEvent";
import TrackedClarityLink from "../components/TrackedClarityLink";
import BonusContent from './BonusContent';
import EventTime from '../components/EventTime';
import AddToCalendar from './AddToCalendar';
import ShareMasterclassButton from './ShareMasterclassButton';
import ConfirmedRegistrationAnalytics from '../components/ConfirmedRegistrationAnalytics';
import RegistrationWelcome from './RegistrationWelcome';
import {cookies} from 'next/headers';
import {getRegistrationConfirmationSecret, REGISTRATION_CONFIRMATION_COOKIE, verifyRegistrationConfirmation} from '../lib/registration-confirmation';
import './dashboard.css';

export const dynamic='force-dynamic';
export const metadata={title:'Dashboard | Kingdom Intelligence Workshop',description:'Plan for the Legacy Framework workshop, save the session and find your resources.',alternates:{canonical:'/dashboard'}};
export default async function DashboardPage() {
  let confirmedRegistration = false;
  try {
    const token = (await cookies()).get(REGISTRATION_CONFIRMATION_COOKIE)?.value;
    confirmedRegistration = !!token && verifyRegistrationConfirmation(token, getRegistrationConfirmationSecret());
  } catch {
    // Confirmation is optional: storage/cookie failures must not block the dashboard.
  }
  return (
    <main className="jan dashboard-shell">
      {confirmedRegistration && <ConfirmedRegistrationAnalytics trackThankYouView={false} />}
      <ClarityPageViewEvent eventName="kim_dashboard_visit" />
  <header className="dashboard-wrap"><TrackedClarityLink eventName="kim_dashboard_registration_image_click" href="/"><img width="54" src="/images/fbf-logo-white.png" alt="Fueled By Fire"/>Workshop home</TrackedClarityLink><ShareMasterclassButton/></header>
  <section className="dashboard-wrap intro"><div>
   <p className="kicker">Workshop dashboard</p><h1>Kingdom Intelligence Workshop</h1>
   <p className="slot"><EventTime/></p>
   <p>Clarify Your Vision. Multiply Your Profits. Build Your Legacy.</p>
   <p>One free three-hour session on Zoom with Larry and Staci Wallace.</p>
   {!confirmedRegistration && <p className="notice">Need a seat? <a href="/">Register for free</a></p>}
   <RegistrationWelcome confirmedRegistration={confirmedRegistration} />
  </div><img src="/images/staci-larry-split.webp" alt="Larry and Staci Wallace"/></section>
  <div className="dashboard-wrap agenda">
   <AddToCalendar/>
   <section>
    <p className="kicker">Live session</p>
    <h2>Joining on Zoom</h2>
    <p>Your personal Zoom link comes in a separate email. If you’re missing it or see an earlier date, contact us below. You don’t need to register again.</p>
    <TrackedClarityLink href="mailto:support@fbfmastery.com" eventName="kim_dashboard_support_click">Contact support</TrackedClarityLink>
   </section>
   <section>
    <p className="kicker">Workshop materials</p>
    <h2>Your workbook</h2>
    <p>The January workbook is in preparation. In the meantime, use the Clarity Roadmap below to identify a decision you want to work through.</p>
    <TrackedClarityLink href="#bonus-heading" eventName="kim_dashboard_roadmap_click">View the roadmap ↓</TrackedClarityLink>
   </section>
  </div>
  <aside className="dashboard-wrap prep">
   <div>
    <p className="kicker">The Legacy Framework</p>
    <h2>Before the workshop</h2>
    <p>What decision would give you more time for the work that matters most? Bring that question and meet other entrepreneurs who can relate.</p>
    <TrackedClarityLink eventName="kim_dashboard_facebook_click" href="https://www.facebook.com/groups/fueledbyfirecommunity/" target="_blank" rel="noopener noreferrer">Join the Fueled By Fire community ↗</TrackedClarityLink>
   </div>
   <div data-replay="workshop">
    <p className="kicker">After the workshop</p>
    <h2>Session replay</h2>
    <p>Replay access and timing haven’t been confirmed. Plan to join the live session.</p>
   </div>
  </aside>
  <BonusContent />
  <footer className="dashboard-wrap">Fueled By Fire, LLC <a href="https://www.fbfchallenge.com/privacy">Privacy Policy</a><a href="https://www.fbfchallenge.com/terms">Terms of Service</a><a href="https://www.fbfchallenge.com/disclaimer">Disclaimer</a></footer>
 </main>);
}
