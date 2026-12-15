import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import {
  CalendarDays,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Pencil,
  Trash2,
  UserMinus,
  Users,
  X,
} from 'lucide-react-native';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../components/ui/States';
import { ShareActivityButton } from '../components/share/ShareActivityButton';
import { activityCategoryName } from '../components/ActivityCard';
import {
  useActivity,
  useActivityParticipants,
  useCancelActivity,
  useCancelActivityRequest,
  useDeleteActivity,
  useJoinActivity,
  useLeaveActivity,
  usePendingActivityRequests,
  useRemoveActivityParticipant,
  useRespondToActivityRequest,
} from '../hooks/useActivities';
import { useActivityConversation, useStartDirectConversation } from '../hooks/useMessages';
import { resolveAssetUrl } from '../lib/api';
import { confirmAction, notify } from '../lib/dialog';
import { getErrorMessage } from '../lib/errors';
import { formatDate, formatTime, titleCase } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../store/authStore';
import type { Participant } from '../types';

type Props = StackScreenProps<RootStackParamList, 'ActivityDetail'>;

type Feedback = { type: 'success' | 'error'; text: string } | null;

const ParticipantRow = ({
  participant,
  canRemove,
  onOpen,
  onRemove,
  removing,
}: {
  participant: Participant;
  canRemove: boolean;
  onOpen: () => void;
  onRemove: () => void;
  removing: boolean;
}) => {
  const name = participant.user?.fullName || participant.user?.username || 'Neighbour';
  return (
    <View className="flex-row items-center py-3 border-b border-slate-100 last:border-0">
      <Pressable onPress={onOpen} hitSlop={6}>
        <Avatar src={participant.profilePhoto} name={name} size="md" />
      </Pressable>
      <Pressable onPress={onOpen} className="flex-1 ml-3" hitSlop={6}>
        <Text className="text-sm font-semibold text-slate-900" numberOfLines={1}>
          {name}
        </Text>
        <Text className="text-xs text-slate-500" numberOfLines={1}>
          @{participant.user?.username || 'user'}
        </Text>
      </Pressable>
      {participant.isOrganizer ? (
        <Badge variant="success">Organizer</Badge>
      ) : (
        <Badge variant={participant.status === 'accepted' ? 'info' : 'warning'}>
          {titleCase(participant.status)}
        </Badge>
      )}
      {canRemove && !participant.isOrganizer ? (
        <Pressable onPress={onRemove} hitSlop={8} className="ml-2 p-1.5" disabled={removing}>
          <UserMinus size={17} color="#ef4444" />
        </Pressable>
      ) : null}
    </View>
  );
};

export const ActivityDetailPage = ({ route, navigation }: Props) => {
  const { id } = route.params;
  const { user } = useAuth();
  const activityQuery = useActivity(id);
  const participantsQuery = useActivityParticipants(id);
  const activity = activityQuery.data?.data;

  const organizerId =
    activity && typeof activity.organizer === 'object' ? activity.organizer._id : undefined;
  const isOrganizer = !!organizerId && organizerId === user?._id;

  const participationStatus = activity?.userParticipationStatus ?? null;
  const hasJoined = ['accepted', 'pending', 'completed'].includes(participationStatus ?? '');

  const pendingQuery = usePendingActivityRequests(id, isOrganizer);
  const conversationQuery = useActivityConversation(id, isOrganizer || hasJoined);

  const joinMutation = useJoinActivity();
  const leaveMutation = useLeaveActivity();
  const cancelRequestMutation = useCancelActivityRequest();
  const cancelActivityMutation = useCancelActivity();
  const deleteMutation = useDeleteActivity();
  const respondMutation = useRespondToActivityRequest();
  const removeMutation = useRemoveActivityParticipant();
  const startChat = useStartDirectConversation();

  const [feedback, setFeedback] = useState<Feedback>(null);

  const participants = participantsQuery.data ?? [];
  const pendingRequests = pendingQuery.data ?? [];

  const refresh = () => {
    void activityQuery.refetch();
    void participantsQuery.refetch();
    if (isOrganizer) void pendingQuery.refetch();
  };

  const reportError = (error: unknown, fallback: string) =>
    setFeedback({ type: 'error', text: getErrorMessage(error, fallback) });

  const handleJoin = () => {
    if (!activity) return;
    setFeedback(null);
    joinMutation.mutate(activity._id, {
      onSuccess: (response: any) =>
        setFeedback({ type: 'success', text: response?.message ?? 'Join request sent.' }),
      onError: (error) => reportError(error, 'Could not join this activity.'),
    });
  };

  const handleLeave = async () => {
    if (!activity) return;
    const confirmed = await confirmAction(
      'Leave activity?',
      'You will be removed from the participant list and the activity group chat.',
      'Leave',
      true
    );
    if (!confirmed) return;
    setFeedback(null);
    leaveMutation.mutate(activity._id, {
      onSuccess: (response: any) =>
        setFeedback({ type: 'success', text: response?.message ?? 'You left the activity.' }),
      onError: (error) => reportError(error, 'Could not leave the activity.'),
    });
  };

  const handleCancelRequest = async () => {
    if (!activity) return;
    const confirmed = await confirmAction(
      'Cancel join request?',
      'Your request will be withdrawn. You can request to join again later.',
      'Cancel request',
      true
    );
    if (!confirmed) return;
    setFeedback(null);
    cancelRequestMutation.mutate(activity._id, {
      onSuccess: (response: any) =>
        setFeedback({ type: 'success', text: response?.message ?? 'Request cancelled.' }),
      onError: (error) => reportError(error, 'Could not cancel the request.'),
    });
  };

  const handleCancelActivity = async () => {
    if (!activity) return;
    const confirmed = await confirmAction(
      'Cancel activity?',
      'Participants will see this activity as cancelled. This can be reversed only by editing the activity.',
      'Cancel activity',
      true
    );
    if (!confirmed) return;
    setFeedback(null);
    cancelActivityMutation.mutate(activity._id, {
      onSuccess: (response: any) =>
        setFeedback({ type: 'success', text: response?.message ?? 'Activity cancelled.' }),
      onError: (error) => reportError(error, 'Could not cancel the activity.'),
    });
  };

  const handleDelete = async () => {
    if (!activity) return;
    const confirmed = await confirmAction(
      'Delete activity?',
      'This permanently removes the activity, its participant list and its group chat. This cannot be undone.',
      'Delete',
      true
    );
    if (!confirmed) return;
    setFeedback(null);
    deleteMutation.mutate(activity._id, {
      onSuccess: () => navigation.navigate('MainTabs', { screen: 'Activities' }),
      onError: (error) => reportError(error, 'Could not delete the activity.'),
    });
  };

  const handleRespond = (participant: Participant, action: 'approve' | 'reject') => {
    if (!activity) return;
    const userId = participant.user?._id;
    if (!userId) return;
    setFeedback(null);
    respondMutation.mutate(
      { activityId: activity._id, userId, action },
      {
        onSuccess: (response: any) =>
          setFeedback({
            type: 'success',
            text: response?.message ?? `Request ${action === 'approve' ? 'approved' : 'rejected'}.`,
          }),
        onError: (error) => reportError(error, 'Could not update the request.'),
      }
    );
  };

  const handleRemoveParticipant = async (participant: Participant) => {
    if (!activity) return;
    const userId = participant.user?._id;
    const name = participant.user?.fullName || 'this participant';
    if (!userId) return;
    const confirmed = await confirmAction(
      'Remove participant?',
      `${name} will be removed from the activity and its group chat.`,
      'Remove',
      true
    );
    if (!confirmed) return;
    setFeedback(null);
    removeMutation.mutate(
      { activityId: activity._id, userId },
      {
        onSuccess: (response: any) =>
          setFeedback({ type: 'success', text: response?.message ?? 'Participant removed.' }),
        onError: (error) => reportError(error, 'Could not remove the participant.'),
      }
    );
  };

  const handleMessageOrganizer = () => {
    if (!organizerId) return;
    if (organizerId === user?._id) {
      notify('That is you', 'You are the organizer of this activity.');
      return;
    }
    setFeedback(null);
    startChat.mutate(organizerId, {
      onSuccess: (conversation) =>
        navigation.navigate('Chat', { conversationId: conversation._id }),
      onError: (error) => reportError(error, 'Could not open the conversation.'),
    });
  };

  const handleOpenGroupChat = () => {
    const conversationId = conversationQuery.data?._id;
    if (!conversationId) {
      notify('Chat unavailable', 'The group chat for this activity could not be opened.');
      return;
    }
    navigation.navigate('Chat', { conversationId });
  };

  if (activityQuery.isLoading) {
    return (
      <Screen>
        <ScreenHeader title="Activity" />
        <LoadingState label="Loading activity…" />
      </Screen>
    );
  }

  if (activityQuery.isError || !activity) {
    return (
      <Screen>
        <ScreenHeader title="Activity" />
        <ErrorState
          message="This activity may have been removed or is unavailable."
          onRetry={() => void activityQuery.refetch()}
        />
      </Screen>
    );
  }

  const category = activityCategoryName(activity);
  const image = resolveAssetUrl(activity.image);
  const location =
    [activity.venue, activity.locality, activity.city].filter(Boolean).join(' · ') ||
    'Location to be confirmed';
  const isOpen = activity.status === 'open';
  const busy =
    joinMutation.isPending ||
    leaveMutation.isPending ||
    cancelRequestMutation.isPending ||
    cancelActivityMutation.isPending ||
    deleteMutation.isPending;

  return (
    <Screen scroll refreshing={activityQuery.isRefetching} onRefresh={refresh}>
      <ScreenHeader
        title="Activity details"
        right={
          <View className="flex-row items-center">
            <ShareActivityButton activityId={activity._id} title={activity.title} compact />
            {isOrganizer ? (
              <Pressable
                onPress={() => navigation.navigate('EditActivity', { id: activity._id })}
                hitSlop={8}
                className="w-10 h-10 rounded-full bg-white border border-slate-200 items-center justify-center ml-2"
              >
                <Pencil size={18} color="#0f172a" />
              </Pressable>
            ) : null}
          </View>
        }
      />

      {image ? (
        <Image
          source={{ uri: image }}
          className="w-full h-52 rounded-2xl mb-4"
          resizeMode="cover"
        />
      ) : (
        <View className="w-full h-28 rounded-2xl bg-sky-100 items-center justify-center mb-4">
          <Text className="text-sky-700 font-bold text-lg">{category}</Text>
        </View>
      )}

      {feedback ? (
        <View
          className={`rounded-xl px-4 py-3 mb-4 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-red-50 border-red-200'
          }`}
        >
          <Text
            className={`text-sm ${
              feedback.type === 'success' ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {feedback.text}
          </Text>
        </View>
      ) : null}

      <View className="flex-row flex-wrap items-center mb-2">
        <Badge
          variant={
            activity.status === 'open'
              ? 'success'
              : activity.status === 'full'
              ? 'warning'
              : activity.status === 'cancelled' || activity.status === 'expired'
              ? 'danger'
              : 'default'
          }
          className="mr-2 mb-1"
        >
          {titleCase(activity.status)}
        </Badge>
        <Badge variant="info" className="mr-2 mb-1">
          {category}
        </Badge>
        {activity.participationType !== 'open' ? (
          <Badge variant="warning" className="mb-1">
            {titleCase(activity.participationType)}
          </Badge>
        ) : null}
      </View>

      <Text className="text-2xl font-bold text-slate-900 mb-3">{activity.title}</Text>

      {activity.status === 'cancelled' && activity.cancelReason ? (
        <Card className="mb-4 bg-red-50 border-red-200">
          <Text className="text-sm text-red-700">
            <Text className="font-semibold">Cancelled: </Text>
            {activity.cancelReason}
          </Text>
        </Card>
      ) : null}

      <Card className="mb-4">
        <View className="flex-row items-center mb-3">
          <CalendarDays size={17} color="#0284c7" />
          <Text className="text-sm text-slate-700 ml-2.5">{formatDate(activity.date)}</Text>
        </View>
        <View className="flex-row items-center mb-3">
          <Clock size={17} color="#0284c7" />
          <Text className="text-sm text-slate-700 ml-2.5">
            {formatTime(activity.startTime)}
            {activity.endTime ? ` – ${formatTime(activity.endTime)}` : ''}
          </Text>
        </View>
        <View className="flex-row items-center mb-3">
          <MapPin size={17} color="#0284c7" />
          <Text className="text-sm text-slate-700 ml-2.5 flex-1">{location}</Text>
        </View>
        <View className="flex-row items-center">
          <Users size={17} color="#0284c7" />
          <Text className="text-sm text-slate-700 ml-2.5">
            {participants.length || activity.currentParticipants}/{activity.maxParticipants}{' '}
            participants
          </Text>
        </View>
      </Card>

      <View className="mb-5">
        {isOrganizer ? (
          <>
            <View className="flex-row mb-2">
              <Button
                title="Edit"
                variant="outline"
                size="sm"
                onPress={() => navigation.navigate('EditActivity', { id: activity._id })}
                icon={<Pencil size={15} color="#0f172a" />}
                className="flex-1 mr-2"
              />
              {isOpen ? (
                <Button
                  title="Cancel activity"
                  variant="secondary"
                  size="sm"
                  onPress={handleCancelActivity}
                  loading={cancelActivityMutation.isPending}
                  className="flex-1"
                />
              ) : null}
            </View>
            <Button
              title="Delete activity"
              variant="danger"
              size="sm"
              onPress={handleDelete}
              loading={deleteMutation.isPending}
              icon={<Trash2 size={15} color="#ffffff" />}
              fullWidth
            />
          </>
        ) : hasJoined ? (
          <View className="flex-row">
            <View className="flex-1 mr-2">
              <Button
                title={participationStatus === 'pending' ? 'Request pending' : 'Joined'}
                variant={participationStatus === 'pending' ? 'secondary' : 'primary'}
                disabled
                icon={<Check size={15} color={participationStatus === 'pending' ? '#0f172a' : '#ffffff'} />}
                fullWidth
              />
            </View>
            {participationStatus === 'pending' ? (
              <Button
                title="Cancel request"
                variant="outline"
                onPress={handleCancelRequest}
                loading={cancelRequestMutation.isPending}
                className="flex-1"
              />
            ) : (
              <Button
                title="Leave"
                variant="outline"
                onPress={handleLeave}
                loading={leaveMutation.isPending}
                className="flex-1"
              />
            )}
          </View>
        ) : (
          <Button
            title={
              !isOpen
                ? `Activity ${activity.status}`
                : activity.participationType === 'approval'
                ? 'Request to join'
                : 'Join activity'
            }
            onPress={handleJoin}
            loading={joinMutation.isPending}
            disabled={!isOpen || busy}
            fullWidth
          />
        )}
      </View>

      {isOrganizer || hasJoined ? (
        <View className="flex-row mb-5">
          <Button
            title="Group chat"
            variant="outline"
            size="sm"
            onPress={handleOpenGroupChat}
            disabled={conversationQuery.isLoading}
            icon={<MessageCircle size={15} color="#0f172a" />}
            className="flex-1 mr-2"
          />
          {!isOrganizer ? (
            <Button
              title="Message organizer"
              variant="outline"
              size="sm"
              onPress={handleMessageOrganizer}
              loading={startChat.isPending}
              icon={<MessageCircle size={15} color="#0f172a" />}
              className="flex-1"
            />
          ) : null}
        </View>
      ) : (
        <Button
          title="Message organizer"
          variant="outline"
          size="sm"
          onPress={handleMessageOrganizer}
          loading={startChat.isPending}
          icon={<MessageCircle size={15} color="#0f172a" />}
          fullWidth
          className="mb-5"
        />
      )}

      {isOrganizer && pendingRequests.length > 0 ? (
        <Card className="mb-4 border-amber-200 bg-amber-50">
          <Text className="text-base font-bold text-amber-900 mb-1">
            Pending join requests ({pendingRequests.length})
          </Text>
          <Text className="text-xs text-amber-700 mb-2">
            Approve to add them to the group chat, or reject to free the spot.
          </Text>
          {pendingRequests.map((participant) => {
            const userId = participant.user?._id;
            const name =
              participant.user?.fullName || participant.user?.username || 'Neighbour';
            return (
              <View
                key={participant._id}
                className="flex-row items-center py-2 border-b border-amber-200/60 last:border-0"
              >
                <Avatar src={participant.profilePhoto} name={name} size="sm" />
                <View className="flex-1 ml-2.5">
                  <Text className="text-sm font-semibold text-slate-900" numberOfLines={1}>
                    {name}
                  </Text>
                  <Text className="text-xs text-slate-600" numberOfLines={1}>
                    @{participant.user?.username || 'user'}
                  </Text>
                </View>
                <Pressable
                  onPress={() => handleRespond(participant, 'approve')}
                  disabled={!userId || respondMutation.isPending}
                  hitSlop={6}
                  className="w-8 h-8 rounded-full bg-emerald-500 items-center justify-center mr-2"
                >
                  <Check size={16} color="#ffffff" />
                </Pressable>
                <Pressable
                  onPress={() => handleRespond(participant, 'reject')}
                  disabled={!userId || respondMutation.isPending}
                  hitSlop={6}
                  className="w-8 h-8 rounded-full bg-white border border-slate-300 items-center justify-center"
                >
                  <X size={16} color="#ef4444" />
                </Pressable>
              </View>
            );
          })}
        </Card>
      ) : null}

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-2">About this activity</Text>
        <Text className="text-sm text-slate-600 leading-6">{activity.description}</Text>

        {activity.meetingPoint ? (
          <View className="mt-3 bg-sky-50 rounded-xl px-3 py-2">
            <Text className="text-sm text-slate-700">
              <Text className="font-semibold">Meeting point: </Text>
              {activity.meetingPoint}
            </Text>
          </View>
        ) : null}

        {activity.additionalInfo ? (
          <View className="mt-3">
            <Text className="text-sm font-semibold text-slate-800 mb-1">Additional information</Text>
            <Text className="text-sm text-slate-600 leading-6">{activity.additionalInfo}</Text>
          </View>
        ) : null}

        {activity.tags?.length ? (
          <View className="flex-row flex-wrap mt-3">
            {activity.tags.map((tag) => (
              <Badge key={tag} variant="default" className="mr-1.5 mb-1">
                {tag}
              </Badge>
            ))}
          </View>
        ) : null}
      </Card>

      <Card className="mb-4">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-base font-bold text-slate-900">Participants</Text>
          <Badge variant="info">{participants.length} joined</Badge>
        </View>
        {participantsQuery.isLoading ? (
          <LoadingState label="Loading participants…" />
        ) : participants.length === 0 ? (
          <Text className="text-sm text-slate-500 py-3">
            Participant details are not available yet.
          </Text>
        ) : (
          participants.map((participant) => (
            <ParticipantRow
              key={participant._id}
              participant={participant}
              canRemove={isOrganizer}
              removing={removeMutation.isPending}
              onOpen={() => {
                const userId = participant.user?._id;
                if (userId) navigation.navigate('UserProfile', { userId });
              }}
              onRemove={() => void handleRemoveParticipant(participant)}
            />
          ))
        )}
      </Card>

      <Card className="mb-8">
        <Text className="text-base font-bold text-slate-900 mb-3">Organized by</Text>
        <Pressable
          onPress={() => {
            if (organizerId) navigation.navigate('UserProfile', { userId: organizerId });
          }}
          className="flex-row items-center"
        >
          <Avatar
            src={(activity.organizer as any)?.profilePhoto}
            name={activity.organizer?.fullName || 'Organizer'}
            size="lg"
          />
          <View className="flex-1 ml-3">
            <Text className="text-base font-semibold text-slate-900">
              {activity.organizer?.fullName || 'Organizer'}
            </Text>
            <Text className="text-sm text-slate-500">
              @{activity.organizer?.username || 'organizer'}
            </Text>
          </View>
        </Pressable>
      </Card>
    </Screen>
  );
};
