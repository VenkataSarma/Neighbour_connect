import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Share2, X } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

/**
 * The public web app is where shared activity links resolve. Override it with
 * EXPO_PUBLIC_WEB_URL when the web app is deployed somewhere other than the
 * local dev server.
 */
const WEB_APP_URL = (process.env.EXPO_PUBLIC_WEB_URL || 'http://localhost:5173').replace(
  /\/+$/,
  ''
);

export const buildActivityShareUrl = (activityId: string): string =>
  `${WEB_APP_URL}/activities/${activityId}`;

const buildShareText = (title: string): string =>
  `Check out this activity on Sahavaas: ${title}`;

const WhatsAppIcon = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="#25D366">
    <Path d="M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.4 0 .02 5.37.02 12c0 2.12.55 4.18 1.6 6L0 24l6.16-1.6A11.95 11.95 0 0 0 12.02 24h.01C18.64 24 24 18.63 24 12c0-3.2-1.24-6.21-3.48-8.52ZM12.03 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.66.95.98-3.57-.24-.37A9.86 9.86 0 0 1 2.2 12c0-5.43 4.42-9.85 9.84-9.85 2.63 0 5.1 1.03 6.96 2.9A9.78 9.78 0 0 1 21.82 12c0 5.43-4.4 9.8-9.79 9.8Zm5.39-7.35c-.29-.15-1.73-.86-2-.96-.27-.1-.47-.15-.66.15-.2.3-.76.96-.93 1.15-.17.2-.34.22-.64.08-.29-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.03-.17-.3-.02-.46.13-.61.13-.13.3-.34.44-.52.15-.17.2-.3.3-.49.1-.2.05-.37-.03-.52-.07-.15-.66-1.59-.9-2.18-.24-.58-.48-.5-.66-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.73-.71 1.98-1.39.24-.69.24-1.28.17-1.4-.08-.12-.27-.2-.57-.35Z" />
  </Svg>
);

const XIcon = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="#0f172a">
    <Path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </Svg>
);

const FacebookIcon = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="#1877F2">
    <Path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
  </Svg>
);

const InstagramIcon = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="#E4405F">
    <Path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5a4.25 4.25 0 0 0 4.25-4.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5Zm4.25 4a5.25 5.25 0 1 1 0 10.5 5.25 5.25 0 0 1 0-10.5Zm0 1.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5Zm5.2-3.55a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z" />
  </Svg>
);

export const ShareActivityButton = ({
  activityId,
  title,
  compact = false,
  className = '',
}: {
  activityId: string;
  title: string;
  /** Icon-only button for cards and headers. */
  compact?: boolean;
  className?: string;
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState('');

  const url = buildActivityShareUrl(activityId);
  const text = buildShareText(title);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(''), 3000);
    return () => clearTimeout(timer);
  }, [note]);

  const copyLink = async (): Promise<boolean> => {
    try {
      await Clipboard.setStringAsync(url);
      setCopied(true);
      return true;
    } catch {
      setNote('Could not copy the link. Please copy it manually.');
      return false;
    }
  };

  const openUrl = async (target: string, fallback?: string) => {
    try {
      await Linking.openURL(target);
    } catch {
      setNote(fallback ?? 'Could not open that app on this device.');
    }
  };

  const handleCopy = () => {
    void copyLink();
  };

  const handleWhatsApp = () => {
    void openUrl(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`);
  };

  const handleX = () => {
    void openUrl(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
    );
  };

  const handleFacebook = () => {
    void openUrl(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`);
  };

  const handleInstagram = async () => {
    // Instagram does not accept an arbitrary shared link. Copy it first so the
    // user can paste it into a DM or story, then open Instagram.
    const didCopy = await copyLink();
    if (didCopy) setNote('Link copied. Paste it on Instagram.');
    void openUrl('https://www.instagram.com/', 'Could not open Instagram.');
  };

  const options = [
    {
      key: 'copy',
      label: copied ? 'Copied!' : 'Copy link',
      icon: copied ? <Check size={20} color="#0284c7" /> : <Copy size={20} color="#0f172a" />,
      backgroundColor: '#e0f2fe',
      onPress: handleCopy,
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      icon: <WhatsAppIcon />,
      backgroundColor: 'rgba(37, 211, 102, 0.12)',
      onPress: handleWhatsApp,
    },
    {
      key: 'x',
      label: 'X',
      icon: <XIcon />,
      backgroundColor: '#f1f5f9',
      onPress: handleX,
    },
    {
      key: 'facebook',
      label: 'Facebook',
      icon: <FacebookIcon />,
      backgroundColor: 'rgba(24, 119, 242, 0.12)',
      onPress: handleFacebook,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      icon: <InstagramIcon />,
      backgroundColor: 'rgba(228, 64, 95, 0.12)',
      onPress: () => void handleInstagram(),
    },
  ];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Share ${title}`}
        onPress={() => {
          setNote('');
          setCopied(false);
          setOpen(true);
        }}
        hitSlop={6}
        className={
          compact
            ? `w-9 h-9 rounded-lg border border-slate-200 bg-white items-center justify-center ${className}`
            : `flex-row items-center rounded-lg border border-slate-200 bg-white px-4 py-2 ${className}`
        }
      >
        <Share2 size={compact ? 18 : 16} color="#475569" />
        {!compact ? (
          <Text className="text-sm font-medium text-slate-900 ml-2">Share</Text>
        ) : null}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/40"
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Close share menu"
        >
          <Pressable
            className="bg-white rounded-t-3xl px-5 pt-5 pb-8"
            onPress={(event) => event.stopPropagation()}
          >
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-base font-bold text-slate-900">Share this activity</Text>
              <Pressable
                onPress={() => setOpen(false)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close share menu"
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
              >
                <X size={18} color="#475569" />
              </Pressable>
            </View>
            <Text className="text-xs text-slate-500 mb-4" numberOfLines={2}>
              {title}
            </Text>

            <View className="flex-row justify-between">
              {options.map((option) => (
                <Pressable
                  key={option.key}
                  onPress={option.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={option.label}
                  className="flex-1 items-center"
                >
                  <View
                    style={{ backgroundColor: option.backgroundColor }}
                    className="w-12 h-12 rounded-full items-center justify-center"
                  >
                    {option.icon}
                  </View>
                  <Text
                    className="text-[10px] text-slate-600 mt-1.5 text-center"
                    numberOfLines={1}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {note ? <Text className="text-xs text-slate-500 mt-4">{note}</Text> : null}

            <Pressable
              onPress={() => setOpen(false)}
              accessibilityRole="button"
              className="mt-5 rounded-xl bg-slate-100 py-3 items-center"
            >
              <Text className="text-sm font-semibold text-slate-700">Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};
