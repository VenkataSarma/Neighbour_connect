import { Link } from 'react-router-dom';
import { InfoPage, InfoSection } from '../../components/layout/InfoPage';
import { CONTACT_EMAIL } from '../../lib/links';

const faqs = [
  {
    question: 'What is Sahavaas?',
    answer:
      'Sahavaas helps you find local activities, meet people nearby, and build friendships through shared interests. You can join an activity in your neighbourhood or host one yourself.',
  },
  {
    question: 'How do I create an account?',
    answer:
      'Tap Sign up on the website or in the Android app, enter your details, and verify your email address. You can also continue with Google when it is enabled.',
  },
  {
    question: 'Why do I need to verify my email?',
    answer:
      'Verification confirms that the account belongs to you and helps keep the community free of fake accounts. Check your inbox for the verification link; if it does not arrive, look in spam or request a new link from the sign-in screen.',
  },
  {
    question: 'How do I find activities near me?',
    answer:
      'Allow location access (or choose your city and locality in Settings), then browse Activities or Discover People. Filters help you narrow results by category and distance.',
  },
  {
    question: 'How do I host an activity?',
    answer:
      'Choose Create Activity, add a title, category, date, location, and a short description, then publish it. You can manage participants and cancel if your plans change.',
  },
  {
    question: 'What if I forgot my password?',
    answer:
      'Use Forgot password on the sign-in screen. We will email you a secure link to choose a new password.',
  },
  {
    question: 'How do I stay safe at meetups?',
    answer:
      'Meet in public places, tell someone you trust where you are going, and take your time getting to know people. Read our Community Guidelines and report anything that feels wrong.',
  },
  {
    question: 'How do I delete or update my account?',
    answer:
      'You can update your profile and preferences in Settings. For account deletion or data requests, contact us and we will help you.',
  },
];

export const HelpCenterPage = () => (
  <InfoPage
    title="Help Center"
    description="Answers to common questions about using Sahavaas. Can't find what you need? Reach out and we'll help."
    path="/help"
    eyebrow="Support"
  >
    {faqs.map((faq) => (
      <InfoSection key={faq.question} title={faq.question}>
        <p>{faq.answer}</p>
      </InfoSection>
    ))}

    <InfoSection title="Still need help?">
      <p>
        Use our{' '}
        <Link to="/contact" className="font-medium underline">
          Contact page
        </Link>{' '}
        to send us your question, or email{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium underline">
          {CONTACT_EMAIL}
        </a>{' '}
        directly. Tell us what you were doing and include any error message you saw.
      </p>
    </InfoSection>
  </InfoPage>
);
