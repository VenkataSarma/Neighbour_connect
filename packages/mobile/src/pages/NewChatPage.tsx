import React, { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { Search, Send } from 'lucide-react-native';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { useStartDirectConversation } from '../hooks/useMessages';
import { usePeople } from '../hooks/usePeople';
import { getErrorMessage } from '../lib/errors';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import type { RootStackParamList } from '../navigation/types';
import type { PeopleFilters } from '../types';

type Props = StackScreenProps<RootStackParamList, 'NewChat'>;

export const NewChatPage = ({ navigation }: Props) => {
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);

  const filters = useMemo<PeopleFilters>(
    () => ({
      page: 1,
      limit: 15,
      ...(debouncedSearch.trim() ? { query: debouncedSearch.trim() } : {}),
    }),
    [debouncedSearch]
  );

  const peopleQuery = usePeople(filters);
  const startChat = useStartDirectConversation();

  const people = peopleQuery.data?.data ?? [];

  const handleStart = (userId?: string) => {
    if (!userId) return;
    setError(null);
    startChat.mutate(userId, {
      onSuccess: (conversation) =>
        navigation.replace('Chat', { conversationId: conversation._id }),
      onError: (mutationError) =>
        setError(getErrorMessage(mutationError, 'Could not open the conversation.')),
    });
  };

  return (
    <Screen scroll keyboardShouldPersistTaps="handled">
      <ScreenHeader title="New conversation" subtitle="Message anyone in your neighbourhood" />

      <Card className="mb-4">
        <Text className="text-sm text-slate-600">
          Send a message to anyone. If you are not connected, it arrives as a message request they
          can accept, ignore, or decline.
        </Text>
        <View className="flex-row items-center bg-white border border-slate-200 rounded-xl px-3 py-2 mt-3">
          <Search size={17} color="#94a3b8" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search people by name or username"
            placeholderTextColor="#94a3b8"
            className="flex-1 ml-2 text-slate-900 py-1"
            autoCapitalize="none"
            returnKeyType="search"
            autoFocus
          />
        </View>
      </Card>

      {error ? (
        <View className="rounded-xl px-4 py-3 mb-3 border bg-red-50 border-red-200">
          <Text className="text-sm text-red-700">{error}</Text>
        </View>
      ) : null}

      {peopleQuery.isLoading ? (
        <LoadingState label="Searching people…" />
      ) : peopleQuery.isError ? (
        <ErrorState onRetry={() => void peopleQuery.refetch()} />
      ) : people.length === 0 ? (
        <EmptyState
          title="No people found"
          message={
            search.trim()
              ? 'Try a different name or username.'
              : 'No discoverable neighbours yet. Check back soon.'
          }
        />
      ) : (
        people.map((person) => {
          const userId = person.user?._id;
          const name = person.user?.fullName ?? 'User';
          return (
            <Card key={person._id} className="flex-row items-center mb-2">
              <Avatar src={person.profilePhoto} name={name} size="md" />
              <View className="flex-1 ml-3">
                <Text className="text-sm font-semibold text-slate-900" numberOfLines={1}>
                  {name}
                </Text>
                <Text className="text-xs text-slate-500" numberOfLines={1}>
                  @{person.user?.username ?? 'user'}
                  {person.locality ? ` · ${person.locality}` : ''}
                </Text>
              </View>
              <Button
                title="Message"
                variant="outline"
                size="sm"
                loading={startChat.isPending}
                onPress={() => handleStart(userId)}
                icon={<Send size={13} color="#0f172a" />}
              />
            </Card>
          );
        })
      )}
    </Screen>
  );
};
