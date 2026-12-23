import React from 'react';
import { Text } from 'react-native';
import { Card } from '../../components/ui/Card';
import { InfoScreenShell } from '../../components/ui/InfoScreenShell';

const sections = [
  {
    title: 'Treat everyone with respect',
    body: 'Be kind, patient, and welcoming. Harassment, hate speech, discrimination, threats, or personal attacks are not tolerated — online or at meetups.',
  },
  {
    title: 'Be honest about who you are',
    body: 'Use your real name and accurate profile details. Impersonating someone else or creating fake accounts puts the community at risk.',
  },
  {
    title: 'Keep activities genuine',
    body: 'Post activities you actually plan to host or attend. Do not use events to advertise products, run scams, or collect money from members.',
  },
  {
    title: 'Respect privacy and boundaries',
    body: "Ask before sharing someone else's photo, contact details, or personal story. Never pressure anyone to meet, chat, or share private information.",
  },
  {
    title: 'Meet safely',
    body: 'Choose public places for first meetups and let a friend or family member know your plans. If something feels uncomfortable, leave and report it.',
  },
  {
    title: 'No spam or abusive content',
    body: 'Do not send bulk messages, repeated link drops, explicit content, or anything illegal. Keep conversations relevant to shared interests.',
  },
  {
    title: 'Report concerns',
    body: 'If you see behaviour that breaks these guidelines, use the report option in the app so our team can review it, or reach out through Contact Us.',
  },
];

export const CommunityGuidelinesPage = () => (
  <InfoScreenShell
    title="Community Guidelines"
    subtitle="Helping keep every neighbourhood space welcoming and safe"
  >
    {sections.map((section) => (
      <Card key={section.title} className="mb-3">
        <Text className="text-base font-bold text-slate-900 mb-1">{section.title}</Text>
        <Text className="text-sm text-slate-600 leading-5">{section.body}</Text>
      </Card>
    ))}
  </InfoScreenShell>
);
