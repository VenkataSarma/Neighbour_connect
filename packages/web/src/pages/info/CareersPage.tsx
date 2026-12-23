import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';
import { InfoPage, InfoSection } from '../../components/layout/InfoPage';

export const CareersPage = () => (
  <InfoPage
    title="Careers"
    description="Work with us to help people build real connections in their neighbourhoods."
    path="/careers"
    eyebrow="Join the journey"
  >
    <InfoSection title="Currently we are not hiring">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent)]">
          <Briefcase size={22} />
        </div>
        <div className="space-y-3">
          <p className="font-medium text-[var(--text)]">
            Currently we are not hiring. Please check back later for open roles.
          </p>
          <p>
            We are a small team building Sahavaas step by step. When new opportunities
            open up, we will share them right here.
          </p>
        </div>
      </div>
    </InfoSection>

    <InfoSection title="Want to say hello anyway?">
      <p>
        If you have an idea, feedback, or simply want to follow along, feel free to use our{' '}
        <Link to="/contact" className="font-medium underline">
          Contact page
        </Link>
        . We read every message.
      </p>
    </InfoSection>
  </InfoPage>
);
