import React from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { SOCIAL_LINKS } from '../../lib/links';

const openProfile = async (url: string, label: string) => {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Cannot open link', `Unable to open ${label}. Please try again.`);
  }
};

const XIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24">
    <Path
      fill="#0f172a"
      d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
    />
  </Svg>
);

const LinkedInIcon = () => (
  <Svg width={17} height={17} viewBox="0 0 24 24">
    <Path
      fill="#0f172a"
      d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 11-4.124 0 2.062 2.062 0 014.124 0zm-3.55 13.019V9h3.414v11.452H1.787zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
    />
  </Svg>
);

const InstagramIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Rect
      x="2"
      y="2"
      width="20"
      height="20"
      rx="5"
      stroke="#0f172a"
      strokeWidth="2"
    />
    <Circle cx="12" cy="12" r="4" stroke="#0f172a" strokeWidth="2" />
    <Circle cx="17.5" cy="6.5" r="1.1" fill="#0f172a" />
  </Svg>
);

const profiles = [
  { key: 'x', label: 'X', url: SOCIAL_LINKS.x, Icon: XIcon },
  { key: 'linkedin', label: 'LinkedIn', url: SOCIAL_LINKS.linkedin, Icon: LinkedInIcon },
  { key: 'instagram', label: 'Instagram', url: SOCIAL_LINKS.instagram, Icon: InstagramIcon },
] as const;

export const SocialLinksRow = () => (
  <View>
    <Text className="text-xs font-semibold text-slate-500 mb-3">FOLLOW US</Text>
    <View className="flex-row gap-3">
      {profiles.map(({ key, label, url, Icon }) => (
        <Pressable
          key={key}
          onPress={() => void openProfile(url, label)}
          accessibilityRole="link"
          accessibilityLabel={`Sahavaas on ${label}`}
          className="flex-row items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
        >
          <Icon />
          <Text className="text-xs font-semibold text-slate-800">{label}</Text>
        </Pressable>
      ))}
    </View>
  </View>
);
