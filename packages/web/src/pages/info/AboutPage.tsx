import { Link } from 'react-router-dom';
import { InfoPage, InfoSection } from '../../components/layout/InfoPage';

export const AboutPage = () => (
  <InfoPage
    title="About Sahavaas"
    description="Building real connections in your neighbourhood, one shared activity at a time."
    path="/about"
    eyebrow="Our story"
  >
    <InfoSection title="Why Sahavaas exists">
      <p>
        Meeting people nearby can feel surprisingly hard. Sahavaas makes it easier to find
        local activities, discover people who share your interests, and turn a simple
        hello into a real friendship.
      </p>
      <p>
        Whether you want to join a morning walk, a book discussion, a game night, or host
        something of your own, Sahavaas gives your neighbourhood a friendly place to come
        together.
      </p>
    </InfoSection>

    <InfoSection title="What you can do">
      <ul className="list-disc space-y-2 pl-5">
        <li>Browse activities happening around you and join the ones that interest you.</li>
        <li>Host your own activities and set the details, place, and group size.</li>
        <li>Discover people nearby and chat about shared interests.</li>
        <li>Keep your experience welcoming by following our Community Guidelines.</li>
      </ul>
    </InfoSection>

    <InfoSection title="Get involved">
      <p>
        Have feedback or an idea? Visit our{' '}
        <Link to="/contact" className="font-medium underline">
          Contact page
        </Link>
        . We would love to hear from you.
      </p>
    </InfoSection>
  </InfoPage>
);
