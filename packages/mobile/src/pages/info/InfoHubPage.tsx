import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ChevronRight, Mail } from 'lucide-react-native';
import { Card } from '../../components/ui/Card';
import { InfoScreenShell } from '../../components/ui/InfoScreenShell';
import { SocialLinksRow } from '../../components/ui/SocialLinks';
import { CONTACT_EMAIL } from '../../lib/links';

const links = [
  {
    key: 'CommunityGuidelines',
    title: 'Community Guidelines',
    description: 'How we keep Sahavaas welcoming and safe',
  },
  {
    key: 'HelpCenter',
    title: 'Help Center',
    description: 'Answers to common questions',
  },
  {
    key: 'Careers',
    title: 'Careers',
    description: 'Open roles and joining our team',
  },
  {
    key: 'Contact',
    title: 'Contact Us',
    description: 'Send us a message for review',
  },
  {
    key: 'Blog',
    title: 'Blog',
    description: 'Stories and updates — coming soon',
  },
] as const;

export const InfoHubPage = () => {
  const navigation = useNavigation<any>();

  return (
    <InfoScreenShell title="Information & Support" subtitle="Sahavaas guides, help and social links">
      <Card className="mb-4 p-0 overflow-hidden">
        {links.map((link, index) => (
          <Pressable
            key={link.key}
            onPress={() => navigation.navigate(link.key)}
            className={`flex-row items-center px-4 py-3.5 ${
              index > 0 ? 'border-t border-slate-100' : ''
            }`}
          >
            <View className="flex-1 pr-3">
              <Text className="text-sm font-bold text-slate-900">{link.title}</Text>
              <Text className="text-xs text-slate-500 mt-0.5">{link.description}</Text>
            </View>
            <ChevronRight size={18} color="#94a3b8" />
          </Pressable>
        ))}
      </Card>

      <Card className="mb-4">
        <SocialLinksRow />
      </Card>

      <Card>
        <View className="flex-row items-center gap-2">
          <Mail size={16} color="#0284c7" />
          <Text className="text-xs font-semibold text-slate-500">DIRECT EMAIL</Text>
        </View>
        <Text className="text-sm text-slate-800 mt-2">{CONTACT_EMAIL}</Text>
      </Card>
    </InfoScreenShell>
  );
};
