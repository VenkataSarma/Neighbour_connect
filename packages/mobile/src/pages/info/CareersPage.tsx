import React from 'react';
import { Text, View } from 'react-native';
import { Briefcase } from 'lucide-react-native';
import { Card } from '../../components/ui/Card';
import { InfoScreenShell } from '../../components/ui/InfoScreenShell';

export const CareersPage = () => (
  <InfoScreenShell title="Careers" subtitle="Work with us to help people connect nearby">
    <Card className="mb-4">
      <View className="flex-row items-center mb-3">
        <View className="w-10 h-10 rounded-xl bg-sky-50 items-center justify-center mr-3">
          <Briefcase size={20} color="#0284c7" />
        </View>
        <Text className="text-base font-bold text-slate-900 flex-1">
          Currently we are not hiring
        </Text>
      </View>
      <Text className="text-sm text-slate-600 leading-5">
        Currently we are not hiring. Please check back later for open roles. We are a
        small team building Sahavaas step by step, and we will share new opportunities
        right here.
      </Text>
    </Card>

    <Card>
      <Text className="text-sm font-bold text-slate-900 mb-1">Want to say hello anyway?</Text>
      <Text className="text-sm text-slate-600 leading-5">
        If you have an idea or feedback, feel free to use the Contact page. We read
        every message.
      </Text>
    </Card>
  </InfoScreenShell>
);
