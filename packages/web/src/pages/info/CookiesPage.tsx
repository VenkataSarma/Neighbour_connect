import { Link } from 'react-router-dom';
import { InfoPage, InfoSection } from '../../components/layout/InfoPage';

export const CookiesPage = () => (
  <InfoPage
    title="Cookie Policy"
    description="How Sahavaas uses browser storage to keep you signed in and remember your preferences."
    path="/cookies"
    eyebrow="Cookies"
  >
    <InfoSection title="What we store in your browser">
      <p>
        Sahavaas uses browser storage to keep your sign-in session active, remember your
        display theme, and support core app features. We do not use advertising trackers.
      </p>
    </InfoSection>

    <InfoSection title="Managing storage">
      <p>
        You can clear cookies and site data in your browser settings at any time. Doing so
        will sign you out, but you can sign back in with your email or Google account.
      </p>
    </InfoSection>

    <InfoSection title="Questions">
      <p>
        If you have questions about browser storage or privacy, please visit our{' '}
        <Link to="/contact" className="font-medium underline">
          Contact page
        </Link>{' '}
        or read the{' '}
        <Link to="/privacy" className="font-medium underline">
          Privacy Policy
        </Link>
        .
      </p>
    </InfoSection>
  </InfoPage>
);
