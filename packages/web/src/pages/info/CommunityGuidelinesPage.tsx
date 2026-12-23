import { Link } from 'react-router-dom';
import { InfoPage, InfoSection } from '../../components/layout/InfoPage';

export const CommunityGuidelinesPage = () => (
  <InfoPage
    title="Community Guidelines"
    description="Sahavaas is built around real people sharing real interests. These guidelines help keep every neighbourhood space welcoming and safe."
    path="/community-guidelines"
    eyebrow="Our community"
  >
    <InfoSection title="Treat everyone with respect">
      <p>
        Be kind, patient, and welcoming. Harassment, hate speech, discrimination, threats,
        or personal attacks are not tolerated — online or at meetups.
      </p>
    </InfoSection>

    <InfoSection title="Be honest about who you are">
      <p>
        Use your real name and accurate profile details. Impersonating someone else,
        creating fake accounts, or misleading others about your identity or intentions
        puts the community at risk.
      </p>
    </InfoSection>

    <InfoSection title="Keep activities genuine">
      <p>
        Post activities you actually plan to host or attend. Do not use events to advertise
        products, recruit for schemes, or collect money from members. Cancel or update your
        activity in the app if plans change.
      </p>
    </InfoSection>

    <InfoSection title="Respect privacy and boundaries">
      <p>
        Ask before sharing someone else's photo, contact details, or personal story. Never
        pressure anyone to meet, chat, or share private information. Not every message
        needs an immediate reply.
      </p>
    </InfoSection>

    <InfoSection title="Meet safely">
      <p>
        Choose public places for first meetups and let a friend or family member know your
        plans. Trust your instincts — if something feels uncomfortable, leave and report it.
      </p>
    </InfoSection>

    <InfoSection title="No spam or abusive content">
      <p>
        Do not send bulk messages, repeated link drops, scams, explicit content, or
        anything illegal. Keep conversations relevant to shared interests and local life.
      </p>
    </InfoSection>

    <InfoSection title="Report concerns">
      <p>
        If you see behaviour that breaks these guidelines, use the report option in the
        app so our team can review it. For anything else,{' '}
        <Link to="/contact" className="font-medium underline">
          get in touch through our Contact page
        </Link>
        .
      </p>
    </InfoSection>
  </InfoPage>
);
