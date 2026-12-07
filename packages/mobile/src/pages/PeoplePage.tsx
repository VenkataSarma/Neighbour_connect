import React, { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MapPin, Search, SlidersHorizontal } from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { ConnectionActions, PersonCard } from '../components/People';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ChipRow } from '../components/ui/Controls';
import { Screen } from '../components/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { usePeople } from '../hooks/usePeople';
import { useStartDirectConversation } from '../hooks/useMessages';
import {
  useConnectionStatus,
  useRemoveConnection,
  useRespondToConnectionRequest,
  useSendConnectionRequest,
} from '../hooks/useProfile';
import { useUnreadNotificationCount } from '../hooks/useNotifications';
import { getErrorMessage } from '../lib/errors';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import type { PeopleFilters, PeopleProfile } from '../types';

const PAGE_SIZE = 12;
const ALL_INTERESTS = [
  'Running',
  'Hiking',
  'Photography',
  'Travel',
  'Gaming',
  'Music',
  'Food',
  'Cricket',
  'Badminton',
  'Football',
  'Cycling',
  'Yoga',
  'Swimming',
  'Gym',
  'Dance',
  'Cooking',
  'Coding',
  'Design',
  'Writing',
];

const PersonItem = ({
  person,
  onOpen,
  onMessage,
  onError,
}: {
  person: PeopleProfile;
  onOpen: () => void;
  onMessage: () => void;
  onError: (message: string) => void;
}) => {
  const userId = person.user?._id;
  const statusQuery = useConnectionStatus(userId);
  const connectMutation = useSendConnectionRequest();
  const removeMutation = useRemoveConnection();
  const respondMutation = useRespondToConnectionRequest();

  const status = (statusQuery.data?.status ?? 'none') as
    | 'none'
    | 'pending'
    | 'accepted'
    | 'rejected'
    | 'blocked';
  const isRequester = statusQuery.data?.isRequester ?? false;
  const connectionId = statusQuery.data?.connectionId;
  const loading =
    connectMutation.isPending || removeMutation.isPending || respondMutation.isPending;

  return (
    <View>
      <PersonCard
        person={person}
        onOpenProfile={onOpen}
        onMessage={onMessage}
        actions={
          <ConnectionActions
            status={status}
            isRequester={isRequester}
            loading={loading}
            onConnect={() => {
              if (!userId) return;
              connectMutation.mutate(userId, {
                onError: (error) =>
                  onError(getErrorMessage(error, 'Could not send the connection request.')),
              });
            }}
            onRemove={() => {
              if (!connectionId) return;
              removeMutation.mutate(connectionId, {
                onError: (error) =>
                  onError(getErrorMessage(error, 'Could not update the connection.')),
              });
            }}
            onRespond={(action) => {
              if (!connectionId) return;
              respondMutation.mutate(
                { connectionId, action },
                {
                  onError: (error) =>
                    onError(getErrorMessage(error, 'Could not update the connection request.')),
                }
              );
            }}
          />
        }
      />
      {status === 'pending' && isRequester ? (
        <Text className="text-[11px] text-slate-500 -mt-2 mb-3 ml-1">
          Request sent — you can withdraw it.
        </Text>
      ) : null}
      {status === 'pending' && !isRequester ? (
        <Text className="text-[11px] text-slate-500 -mt-2 mb-3 ml-1">
          Wants to connect with you.
        </Text>
      ) : null}
    </View>
  );
};

export const PeoplePage = () => {
  const navigation = useNavigation<any>();
  const unreadQuery = useUnreadNotificationCount();
  const startChat = useStartDirectConversation();

  const [search, setSearch] = useState('');
  const [interest, setInterest] = useState('');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search, 350);

  const filters = useMemo<PeopleFilters>(
    () => ({
      page,
      limit: PAGE_SIZE,
      ...(debouncedSearch.trim() ? { query: debouncedSearch.trim() } : {}),
      ...(interest ? { interests: [interest] } : {}),
    }),
    [page, debouncedSearch, interest]
  );

  const peopleQuery = usePeople(filters);
  const people = peopleQuery.data?.data ?? [];
  const meta = peopleQuery.data?.meta;

  const resetPage = () => setPage(1);

  const handleMessage = (person: PeopleProfile) => {
    const userId = person.user?._id;
    if (!userId) return;
    setError(null);
    startChat.mutate(userId, {
      onSuccess: (conversation) =>
        navigation.navigate('Chat', { conversationId: conversation._id }),
      onError: (mutationError) =>
        setError(getErrorMessage(mutationError, 'Could not open the conversation.')),
    });
  };

  const refresh = () => {
    void peopleQuery.refetch();
    void unreadQuery.refetch();
  };

  return (
    <Screen scroll refreshing={peopleQuery.isRefetching} onRefresh={refresh}>
      <AppHeader
        title="Discover people"
        subtitle="Find and connect with neighbours"
        onNotifications={() => navigation.navigate('Notifications')}
        unreadCount={unreadQuery.data ?? 0}
      />

      <View className="flex-row items-center mb-3">
        <View className="flex-1 flex-row items-center bg-white border border-slate-200 rounded-xl px-3 py-2 mr-2">
          <Search size={17} color="#94a3b8" />
          <TextInput
            value={search}
            onChangeText={(value) => {
              setSearch(value);
              resetPage();
            }}
            placeholder="Search people, interests or cities"
            placeholderTextColor="#94a3b8"
            className="flex-1 ml-2 text-slate-900 py-1"
            autoCapitalize="none"
            returnKeyType="search"
          />
        </View>
        <Button
          title={showFilters ? 'Hide' : 'Filter'}
          variant={showFilters ? 'primary' : 'outline'}
          size="sm"
          onPress={() => setShowFilters((current) => !current)}
          icon={<SlidersHorizontal size={14} color={showFilters ? '#ffffff' : '#0f172a'} />}
        />
      </View>

      {showFilters ? (
        <Card className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-2">Filter by interest</Text>
          <ChipRow
            options={ALL_INTERESTS}
            value={interest}
            onChange={(value) => {
              setInterest(value);
              resetPage();
            }}
            allLabel="All interests"
          />
        </Card>
      ) : null}

      {error ? (
        <View className="rounded-xl px-4 py-3 mb-3 border bg-red-50 border-red-200">
          <Text className="text-sm text-red-700">{error}</Text>
        </View>
      ) : null}

      {peopleQuery.isLoading ? (
        <LoadingState label="Finding people near you…" />
      ) : peopleQuery.isError ? (
        <ErrorState onRetry={() => void peopleQuery.refetch()} />
      ) : people.length === 0 ? (
        <EmptyState
          title="No people found"
          message={
            interest
              ? `No discoverable people with the interest "${interest}". Try another filter.`
              : 'No discoverable neighbours yet. Check back soon or invite a friend.'
          }
          actionLabel={interest ? 'Clear filter' : undefined}
          onAction={
            interest
              ? () => {
                  setInterest('');
                  resetPage();
                }
              : undefined
          }
        />
      ) : (
        <>
          {people.map((person) => (
            <PersonItem
              key={person._id}
              person={person}
              onOpen={() => {
                const userId = person.user?._id;
                if (userId) navigation.navigate('UserProfile', { userId });
              }}
              onMessage={() => handleMessage(person)}
              onError={setError}
            />
          ))}

          {meta && meta.pages > 1 ? (
            <View className="flex-row items-center justify-between mt-2 mb-6">
              <Button
                title="Previous"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onPress={() => {
                  setPage((current) => Math.max(1, current - 1));
                }}
              />
              <Text className="text-xs text-slate-500">
                Page {meta.page} of {meta.pages}
              </Text>
              <Button
                title="Next"
                variant="outline"
                size="sm"
                disabled={!meta.hasNext}
                onPress={() => setPage((current) => current + 1)}
              />
            </View>
          ) : (
            <View className="flex-row items-center justify-center mt-2 mb-6">
              <MapPin size={13} color="#94a3b8" />
              <Text className="text-xs text-slate-500 ml-1">
                {people.length} {people.length === 1 ? 'person' : 'people'} found
              </Text>
            </View>
          )}
        </>
      )}
    </Screen>
  );
};
