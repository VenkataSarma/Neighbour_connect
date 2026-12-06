import Connection from '../../models/Connection';
import {
  getDirectChatState,
  getOtherParticipant,
} from '../directChat';

jest.mock('../../models/Connection', () => ({
  __esModule: true,
  default: { findOne: jest.fn() },
}));

jest.mock('../../models/Conversation', () => ({
  __esModule: true,
  default: { findOne: jest.fn() },
}));

const findConnection = Connection.findOne as unknown as jest.Mock;

const VIEWER = 'viewer-1';
const OTHER = 'other-1';

const directConversation = (overrides: Record<string, unknown> = {}) =>
  ({
    type: 'direct',
    participants: [VIEWER, OTHER],
    mode: 'normal',
    requestStatus: 'accepted',
    requestSender: undefined,
    save: jest.fn().mockResolvedValue({}),
    ...overrides,
  }) as any;

beforeEach(() => {
  findConnection.mockResolvedValue(null);
});

describe('getOtherParticipant', () => {
  it('returns the participant that is not the viewer', () => {
    expect(getOtherParticipant(directConversation(), VIEWER)).toBe(OTHER);
  });

  it('supports populated participant documents', () => {
    const conversation = directConversation({
      participants: [{ _id: { toString: () => VIEWER } }, { _id: { toString: () => OTHER } }],
    });

    expect(getOtherParticipant(conversation, VIEWER)).toBe(OTHER);
  });

  it('returns null in a single-participant conversation', () => {
    expect(
      getOtherParticipant(directConversation({ participants: [VIEWER] }), VIEWER)
    ).toBeNull();
  });
});

describe('getDirectChatState', () => {
  it('treats group conversations as unrestricted', async () => {
    const state = await getDirectChatState(directConversation({ type: 'group' }), VIEWER);

    expect(state).toMatchObject({ isDirect: false, canSend: true, needsResponse: false });
    expect(findConnection).not.toHaveBeenCalled();
  });

  it('marks connected users as connected and able to send', async () => {
    findConnection.mockResolvedValue({ _id: 'connection-1' });

    const state = await getDirectChatState(directConversation(), VIEWER);

    expect(findConnection).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'accepted' })
    );
    expect(state.isConnected).toBe(true);
    expect(state.otherUserId).toBe(OTHER);
    expect(state.canSend).toBe(true);
  });

  it('upgrades a pending request once the users are connected', async () => {
    findConnection.mockResolvedValue({ _id: 'connection-1' });
    const conversation = directConversation({
      mode: 'request',
      requestStatus: 'pending',
      requestSender: OTHER,
    });

    const state = await getDirectChatState(conversation, VIEWER);

    expect(conversation.mode).toBe('normal');
    expect(conversation.requestStatus).toBe('accepted');
    expect(conversation.save).toHaveBeenCalledTimes(1);
    expect(state.canSend).toBe(true);
    expect(state.needsResponse).toBe(false);
  });

  it('does not rewrite an already-normal conversation', async () => {
    findConnection.mockResolvedValue({ _id: 'connection-1' });
    const conversation = directConversation();

    await getDirectChatState(conversation, VIEWER);

    expect(conversation.save).not.toHaveBeenCalled();
  });

  it('lets the sender keep writing while a request is pending', async () => {
    const conversation = directConversation({
      mode: 'request',
      requestStatus: 'pending',
      requestSender: VIEWER,
    });

    const state = await getDirectChatState(conversation, VIEWER);

    expect(state.isRequest).toBe(true);
    expect(state.canSend).toBe(true);
    expect(state.needsResponse).toBe(false);
  });

  it('blocks the recipient until they respond to a pending request', async () => {
    const conversation = directConversation({
      mode: 'request',
      requestStatus: 'pending',
      requestSender: OTHER,
    });

    const state = await getDirectChatState(conversation, VIEWER);

    expect(state.canSend).toBe(false);
    expect(state.needsResponse).toBe(true);
    expect(state.requestSender).toBe(OTHER);
  });

  it('allows sending once the recipient accepts the request', async () => {
    const conversation = directConversation({
      mode: 'request',
      requestStatus: 'accepted',
      requestSender: OTHER,
    });

    const state = await getDirectChatState(conversation, VIEWER);

    expect(state.canSend).toBe(true);
    expect(state.needsResponse).toBe(false);
  });

  it('treats a declined request as blocked for both sides', async () => {
    const conversation = directConversation({
      mode: 'request',
      requestStatus: 'declined',
      requestSender: VIEWER,
    });

    const state = await getDirectChatState(conversation, VIEWER);

    expect(state.canSend).toBe(false);
    expect(state.needsResponse).toBe(false);
  });
});
