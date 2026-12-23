import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Card } from '../../components/ui/Card';
import { InfoScreenShell } from '../../components/ui/InfoScreenShell';
import { CONTACT_EMAIL } from '../../lib/links';

const faqs = [
  {
    question: 'What is Sahavaas?',
    answer:
      'Sahavaas helps you find local activities, meet people nearby, and build friendships through shared interests. You can join an activity or host one yourself.',
  },
  {
    question: 'How do I create an account?',
    answer:
      'Tap Sign up, enter your details, and verify your email address. You can also continue with Google when it is enabled.',
  },
  {
    question: 'Why do I need to verify my email?',
    answer:
      'Verification confirms that the account belongs to you and helps keep the community free of fake accounts.',
  },
  {
    question: 'How do I find activities near me?',
    answer:
      'Allow location access or choose your city and locality in Settings, then browse Activities or Discover People.',
  },
  {
    question: 'How do I host an activity?',
    answer:
      'Choose Create Activity, add a title, category, date, location, and description, then publish it.',
  },
  {
    question: 'What if I forgot my password?',
    answer: 'Use Forgot password on the sign-in screen to get a secure link to choose a new password.',
  },
  {
    question: 'How do I stay safe at meetups?',
    answer:
      'Meet in public places, tell someone you trust where you are going, and report anything that feels wrong.',
  },
];

export const HelpCenterPage = () => {
  const navigation = useNavigation<any>();

  return (
    <InfoScreenShell title="Help Center" subtitle="Answers to common questions about Sahavaas">
      {faqs.map((faq) => (
        <Card key={faq.question} className="mb-3">
          <Text className="text-sm font-bold text-slate-900 mb-1">{faq.question}</Text>
          <Text className="text-sm text-slate-600 leading-5">{faq.answer}</Text>
        </Card>
      ))}

      <Card className="mb-3">
        <Text className="text-base font-bold text-slate-900 mb-2">Still need help?</Text>
        <Text className="text-sm text-slate-600 leading-5 mb-3">
          Send us your question through the Contact page or email us directly with details
          of what you were doing and any error message you saw.
        </Text>
        <Pressable
          onPress={() => navigation.navigate('Contact')}
          className="items-center rounded-xl bg-sky-500 py-3 mb-3"
        >
          <Text className="text-sm font-semibold text-white">Go to Contact Us</Text>
        </Pressable>
        <View className="flex-row items-center gap-2">
          <Text className="text-xs text-slate-500">Or email:</Text>
          <Text className="text-xs font-semibold text-slate-800">{CONTACT_EMAIL}</Text>
        </View>
      </Card>
    </InfoScreenShell>
  );
};
