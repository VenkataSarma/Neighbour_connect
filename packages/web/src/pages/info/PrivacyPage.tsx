import { Link } from 'react-router-dom';
import { InfoPage, InfoSection } from '../../components/layout/InfoPage';
import { CONTACT_EMAIL } from '../../lib/links';

export const PrivacyPage = () => (
  <InfoPage
    title="Privacy Policy"
    description="A plain-language overview of how Sahavaas handles your information."
    path="/privacy"
    eyebrow="Your privacy"
  >
    <InfoSection title="What we collect">
      <p>
        When you create an account, we collect the details you provide such as your name,
        email address, username, and profile information. To show nearby activities and
        people, we also use the city, locality, or location you choose to share.
      </p>
      <p>
        We store the activities you join or host, your conversations, and basic technical
        data needed to keep the service working securely.
      </p>
    </InfoSection>

    <InfoSection title="How we use it">
      <p>
        Your information is used to run Sahavaas: connecting you with nearby activities
        and people, delivering messages and notifications, verifying your email, and
        preventing abuse. We do not sell your personal information.
      </p>
    </InfoSection>

    <InfoSection title="Your choices">
      <p>
        You can update your profile and location preferences in Settings at any time.
        Location features are optional — you can choose your area manually instead of
        sharing precise device location.
      </p>
    </InfoSection>

    <InfoSection title="Questions or data requests">
      <p>
        To ask about your data or request account deletion, use our{' '}
        <Link to="/contact" className="font-medium underline">
          Contact page
        </Link>{' '}
        or email{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium underline">
          {CONTACT_EMAIL}
        </a>
        .
      </p>
    </InfoSection>
  </InfoPage>
);
