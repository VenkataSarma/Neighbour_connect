import React from 'react';
import { Text, View } from 'react-native';
import { NotebookPen } from 'lucide-react-native';
import { Card } from '../../components/ui/Card';
import { InfoScreenShell } from '../../components/ui/InfoScreenShell';

export const BlogPage = () => (
  <InfoScreenShell title="Blog" subtitle="Stories, local life, and tips for connecting">
    <Card className="mb-4">
      <View className="flex-row items-center mb-3">
        <View className="w-10 h-10 rounded-xl bg-sky-50 items-center justify-center mr-3">
          <NotebookPen size={20} color="#0284c7" />
        </View>
        <Text className="text-base font-bold text-slate-900 flex-1">
          Soon we will get blogs
        </Text>
      </View>
      <Text className="text-sm text-slate-600 leading-5">
        Soon we will get blogs. Our first posts are on the way — neighbourhood stories,
        hosting ideas, and practical ways to turn shared interests into lasting
        friendships. Check back soon!
      </Text>
    </Card>
  </InfoScreenShell>
);
