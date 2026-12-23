import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { CheckCircle2, Mail, Send } from 'lucide-react-native';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { InfoScreenShell } from '../../components/ui/InfoScreenShell';
import { Input } from '../../components/ui/Input';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { CONTACT_EMAIL } from '../../lib/links';

export const ContactPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedDescription = description.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (trimmedDescription.length < 10) {
      setError('Please write at least 10 characters about why you want to contact us.');
      return;
    }

    setSending(true);
    setError('');
    try {
      await api.post('/contact', {
        name: trimmedName,
        email: trimmedEmail,
        description: trimmedDescription,
      });
      setSent(true);
      setName('');
      setEmail('');
      setDescription('');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to send your message. Please try again.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <InfoScreenShell
      title="Contact Us"
      subtitle="Send us a message and our team will review it"
    >
      <Card className="mb-4">
        {sent ? (
          <View>
            <View className="flex-row items-center mb-2">
              <CheckCircle2 size={22} color="#16a34a" />
              <Text className="text-base font-bold text-slate-900 ml-2">
                Message sent!
              </Text>
            </View>
            <Text className="text-sm text-slate-600 leading-5 mb-4">
              Thank you for reaching out. Your details have been received for review
              and emailed to our team. We will get back to you soon.
            </Text>
            <Button
              title="Send another message"
              variant="outline"
              size="sm"
              onPress={() => setSent(false)}
              fullWidth
            />
          </View>
        ) : (
          <View>
            <Text className="text-base font-bold text-slate-900 mb-3">
              Send us a message
            </Text>
            <Input
              label="Name"
              placeholder="Your full name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoComplete="name"
            />
            <Input
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
            />
            <Input
              label="Why do you want to contact us?"
              placeholder="Tell us what is on your mind..."
              value={description}
              onChangeText={setDescription}
              multiline
              style={{ minHeight: 120 }}
              containerClassName="mb-2"
            />
            <Text className="text-[11px] text-slate-500 mb-3">
              Please write at least 10 characters so we can understand how to help.
            </Text>

            {error ? (
              <Text
                accessibilityRole="alert"
                className="text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2 mb-3"
              >
                {error}
              </Text>
            ) : null}

            <Button
              title="Send"
              onPress={() => void handleSend()}
              loading={sending}
              icon={<Send size={16} color="#ffffff" />}
              fullWidth
            />
          </View>
        )}
      </Card>

      <Card>
        <View className="flex-row items-center gap-2 mb-1">
          <Mail size={16} color="#0284c7" />
          <Text className="text-xs font-semibold text-slate-500">OR EMAIL US DIRECTLY</Text>
        </View>
        <Text className="text-sm text-slate-800">{CONTACT_EMAIL}</Text>
      </Card>
    </InfoScreenShell>
  );
};
