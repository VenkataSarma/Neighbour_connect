import Connection from '../models/Connection';
import Conversation, { IConversation, MessageRequestStatus } from '../models/Conversation';

export const findAcceptedConnection = (firstUserId: string, secondUserId: string) =>
  Connection.findOne({
    $or: [
      { requester: firstUserId, recipient: secondUserId },
      { requester: secondUserId, recipient: firstUserId },
    ],
    status: 'accepted',
  });

export const getOtherParticipant = (
  conversation: IConversation,
  viewerId: string
): string | null => {
  const participants = (conversation.participants as any[]).map((participant) =>
    participant?._id?.toString?.() ?? participant?.toString?.() ?? String(participant)
  );
  return participants.find((id) => id !== viewerId) ?? null;
};

export interface DirectChatState {
  isDirect: boolean;
  isConnected: boolean;
  otherUserId: string | null;
  requestSender: string | null;
  requestStatus: MessageRequestStatus;
  isRequest: boolean;
  canSend: boolean;
  needsResponse: boolean;
}

/**
 * Derives what the viewer is allowed to do with a conversation. If a real
 * connection now exists, an accepted message request is upgraded to a normal
 * chat automatically, so accepting a connection never leaves a stale request.
 */
export const getDirectChatState = async (
  conversation: IConversation,
  viewerId: string
): Promise<DirectChatState> => {
  if (conversation.type !== 'direct') {
    return {
      isDirect: false,
      isConnected: false,
      otherUserId: null,
      requestSender: null,
      requestStatus: 'none',
      isRequest: false,
      canSend: true,
      needsResponse: false,
    };
  }

  const otherUserId = getOtherParticipant(conversation, viewerId);
  const connection = otherUserId
    ? await findAcceptedConnection(viewerId, otherUserId)
    : null;

  if (
    connection &&
    (conversation.mode !== 'normal' || conversation.requestStatus !== 'accepted')
  ) {
    conversation.mode = 'normal';
    conversation.requestStatus = 'accepted';
    await conversation.save();
  }

  const requestSender = conversation.requestSender?.toString() ?? null;
  const requestStatus = (conversation.requestStatus ?? 'none') as MessageRequestStatus;
  const isRequest = conversation.mode === 'request';

  return {
    isDirect: true,
    isConnected: Boolean(connection),
    otherUserId,
    requestSender,
    requestStatus,
    isRequest,
    canSend:
      !isRequest ||
      requestStatus === 'accepted' ||
      (requestStatus === 'pending' && requestSender === viewerId),
    needsResponse:
      isRequest && requestStatus === 'pending' && requestSender !== viewerId,
  };
};

export const serializeConversation = async (
  conversation: IConversation,
  viewerId: string
) => {
  const state = await getDirectChatState(conversation, viewerId);
  const unreadCount = conversation.unreadCounts?.get(viewerId) ?? 0;

  return {
    ...conversation.toObject(),
    ...state,
    unreadCount,
  };
};

export const findDirectConversation = (firstUserId: string, secondUserId: string) =>
  Conversation.findOne({
    type: 'direct',
    participants: { $all: [firstUserId, secondUserId], $size: 2 },
  });
