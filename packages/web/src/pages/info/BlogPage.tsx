import { Link } from 'react-router-dom';
import { PenLine } from 'lucide-react';
import { InfoPage, InfoSection } from '../../components/layout/InfoPage';

export const BlogPage = () => (
  <InfoPage
    title="Blog"
    description="Stories, local life, and tips for making meaningful connections."
    path="/blog"
    eyebrow="Coming soon"
  >
    <InfoSection title="Soon we will get blogs">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent)]">
          <PenLine size={22} />
        </div>
        <div className="space-y-3">
          <p className="font-medium text-[var(--text)]">
            Soon we will get blogs. Our first posts are on the way.
          </p>
          <p>
            We plan to share neighbourhood stories, hosting ideas, and practical ways to
            turn shared interests into lasting friendships. Check back soon!
          </p>
        </div>
      </div>
    </InfoSection>

    <InfoSection title="In the meantime">
      <p>
        Get the app to explore what is happening nearby on our{' '}
        <Link to="/download" className="font-medium underline">
          Download page
        </Link>{' '}
        or read our{' '}
        <Link to="/community-guidelines" className="font-medium underline">
          Community Guidelines
        </Link>
        .
      </p>
    </InfoSection>
  </InfoPage>
);
