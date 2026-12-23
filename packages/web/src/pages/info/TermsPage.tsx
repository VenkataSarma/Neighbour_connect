import { Link } from 'react-router-dom';
import { InfoPage, InfoSection } from '../../components/layout/InfoPage';

export const TermsPage = () => (
  <InfoPage
    title="Terms of Service"
    description="The basic rules for using Sahavaas respectfully and safely."
    path="/terms"
    eyebrow="Terms"
  >
    <InfoSection title="Using Sahavaas">
      <p>
        By creating an account or browsing Sahavaas, you agree to use the service lawfully
        and respectfully, provide accurate account information, and keep your login
        details secure.
      </p>
    </InfoSection>

    <InfoSection title="Community standards">
      <p>
        You are responsible for what you post, host, and send. Harassment, fake accounts,
        spam, scams, and harmful behaviour are not allowed. Please read our{' '}
        <Link to="/community-guidelines" className="font-medium underline">
          Community Guidelines
        </Link>
        .
      </p>
    </InfoSection>

    <InfoSection title="Meetings and activities">
      <p>
        Activities are organised by community members, not by Sahavaas. Use good judgment
        when meeting people in person, choose public places, and follow the safety tips in
        our Help Center.
      </p>
    </InfoSection>

    <InfoSection title="Moderation">
      <p>
        We may remove content, restrict accounts, or cancel activities that break these
        terms or put the community at risk. If you believe a decision was a mistake,{' '}
        <Link to="/contact" className="font-medium underline">
          contact us
        </Link>
        .
      </p>
    </InfoSection>
  </InfoPage>
);
