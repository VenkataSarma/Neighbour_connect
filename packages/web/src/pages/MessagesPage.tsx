import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  MessageCircle,
  Plus,
  Search,
  Send,
} from 'lucide-react';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import {
  getMessageSenderId,
  useChatSocket,
  useConversation,
  useConversations,
  useMarkConversationRead,
  useMessageRequestAction,
  useSendMessage,
  useStartDirectConversation,
  type ChatMessage,
  type ConversationSummary,
  type MessageParticipant,
} from '../hooks/useMessages';
import { getErrorMessage } from '../hooks/useProfile';
import api, { resolveAssetUrl } from '../lib/api';
import { useAuth } from '../store/authStore';

const timeAgo = (value?: string): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const formatTime = (value: string): string =>
  new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const displayName = (participant?: MessageParticipant | string | null): string => {
  if (!participant) return 'User';
  if (typeof participant === 'string') return 'User';
  return participant.fullName || participant.username || 'User';
};

const otherParticipant = (
  conversation: ConversationSummary,
  currentUserId?: string
): MessageParticipant | undefined =>
  conversation.participants.find((participant) => participant._id !== currentUserId);

const conversationTitle = (
  conversation: ConversationSummary,
  currentUserId?: string
): string => {
  if (conversation.type === 'activity_group') {
    return conversation.activity?.title ?? 'Activity chat';
  }
  return displayName(otherParticipant(conversation, currentUserId));
};

const statusLabel = (conversation: ConversationSummary): string => {
  if (!conversation.isRequest) return conversation.isConnected ? 'Connected' : 'Group chat';
  if (conversation.requestStatus === 'pending') {
    return conversation.needsResponse ? 'Message request' : 'Request sent';
  }
  if (conversation.requestStatus === 'accepted') return 'Chatting';
  return conversation.requestStatus === 'ignored' ? 'Ignored' : 'Declined';
};

interface DiscoverPerson {
  _id: string;
  profilePhoto?: string;
  bio?: string;
  city?: string;
  locality?: string;
  user?: { _id: string; fullName: string; username: string };
}

const NewChatDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<DiscoverPerson[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startConversation = useStartDirectConversation();

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError(null);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/people/discover', {
          params: { query, limit: 8 },
        });
        if (active) setPeople(data.data ?? []);
      } catch (requestError) {
        if (active) {
          setPeople([]);
          setError(getErrorMessage(requestError, 'Could not search people.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open]);

  const openConversation = (person: DiscoverPerson) => {
    const userId = person.user?._id ?? person._id;
    if (!userId || userId === user?._id) return;
    setError(null);
    startConversation.mutate(userId, {
      onSuccess: (conversation) => {
        onClose();
        navigate(`/messages/${conversation._id}`);
      },
      onError: (requestError) =>
        setError(getErrorMessage(requestError, 'Could not open this chat.')),
    });
  };

  return (
    <Modal isOpen={open} onClose={onClose} title="New conversation" size="md">
      <div className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          Send a message to anyone. If you are not connected, it arrives as a message request
          they can accept, ignore, or decline.
        </p>
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search people by name or username"
          leftIcon={<Search size={16} />}
        />

        {error && <p className="text-sm text-[var(--error)]">{error}</p>}

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-16 rounded-lg bg-[var(--bg)] animate-pulse" />
            ))}
          </div>
        ) : people.length ? (
          <div className="space-y-2">
            {people
              .filter((person) => (person.user?._id ?? person._id) !== user?._id)
              .map((person) => {
                const name = person.user?.fullName || 'User';
                return (
                  <div
                    key={person._id}
                    className="flex items-center gap-3 rounded-lg border border-[var(--border)] p-3"
                  >
                    <Avatar
                      size="md"
                      src={resolveAssetUrl(person.profilePhoto)}
                      fallback={name}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[var(--text)] truncate">{name}</p>
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        @{person.user?.username || 'user'}
                        {person.locality ? ` · ${person.locality}` : ''}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      loading={startConversation.isPending}
                      onClick={() => openConversation(person)}
                    >
                      Message
                    </Button>
                  </div>
                );
              })}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
            No people found. Try another name.
          </p>
        )}
      </div>
    </Modal>
  );
};

export const MessagesPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<'messages' | 'requests'>('messages');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const conversationsQuery = useConversations();
  const conversations = conversationsQuery.data ?? [];
  const activeConversationId = id ?? null;
  const conversationQuery = useConversation(activeConversationId);
  const conversation = conversationQuery.data?.conversation;
  const messages = conversationQuery.data?.messages ?? [];

  const sendMessage = useSendMessage();
  const markRead = useMarkConversationRead();
  const requestAction = useMessageRequestAction();
  useChatSocket(activeConversationId);

  const normalConversations = conversations.filter(
    (item) => !item.isRequest || item.requestStatus === 'accepted'
  );
  const requestConversations = conversations.filter(
    (item) => item.isRequest && item.requestStatus !== 'accepted'
  );
  const incomingRequestCount = requestConversations.filter(
    (item) => item.requestStatus === 'pending' && item.needsResponse
  ).length;

  const visibleConversations = useMemo(() => {
    const source = tab === 'requests' ? requestConversations : normalConversations;
    const text = search.trim().toLowerCase();
    if (!text) return source;
    return source.filter((item) => {
      const title = conversationTitle(item, user?._id).toLowerCase();
      const preview = item.lastMessage?.content.toLowerCase() ?? '';
      return title.includes(text) || preview.includes(text);
    });
  }, [conversations, tab, search, user?._id]);

  useEffect(() => {
    if (!id && visibleConversations.length) {
      navigate(`/messages/${visibleConversations[0]._id}`, { replace: true });
    }
  }, [id, visibleConversations, navigate]);

  useEffect(() => {
    if (!activeConversationId || !conversation) return;
    if (conversation.unreadCount > 0) markRead.mutate(activeConversationId);
  }, [activeConversationId, conversation?.unreadCount, conversation?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConversationId]);

  const openConversation = (item: ConversationSummary) => {
    setSendError(null);
    setActionError(null);
    setTab(item.isRequest && item.requestStatus !== 'accepted' ? 'requests' : 'messages');
    navigate(`/messages/${item._id}`);
  };

  const handleSend = (event: FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!activeConversationId || !content || !conversation?.canSend) return;
    setSendError(null);
    sendMessage.mutate(
      { conversationId: activeConversationId, content },
      {
        onSuccess: () => setDraft(''),
        onError: (error) => setSendError(getErrorMessage(error, 'Could not send the message.')),
      }
    );
  };

  const runAction = (action: 'accept' | 'ignore' | 'decline' | 'withdraw' | 'resend') => {
    if (!activeConversationId) return;
    setActionError(null);
    requestAction.mutate(
      { conversationId: activeConversationId, action },
      {
        onError: (error) =>
          setActionError(getErrorMessage(error, 'Could not update the message request.')),
      }
    );
  };

  const title = conversation ? conversationTitle(conversation, user?._id) : '';
  const other = conversation ? otherParticipant(conversation, user?._id) : undefined;
  const lastMessageSenderId = conversation?.lastMessage
    ? getMessageSenderId(conversation.lastMessage)
    : null;
  const isRequestPending = Boolean(
    conversation?.isRequest && conversation.requestStatus === 'pending'
  );
  const isClosedRequest = Boolean(
    conversation?.isRequest && ['declined', 'ignored', 'none'].includes(conversation.requestStatus)
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-11rem)] min-h-[32rem]">
      {/* Conversation list */}
      <div
        className={`bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-hidden flex flex-col ${
          activeConversationId ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="p-4 border-b border-[var(--border)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[var(--text)]">Messages</h2>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Plus size={15} />}
              onClick={() => setShowNewChat(true)}
            >
              New
            </Button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('messages')}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                tab === 'messages'
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--bg)] text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              Chats
            </button>
            <button
              type="button"
              onClick={() => setTab('requests')}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                tab === 'requests'
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--bg)] text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              Requests
              {incomingRequestCount > 0 && (
                <span className="ml-2 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] text-white">
                  {incomingRequestCount}
                </span>
              )}
            </button>
          </div>
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search conversations"
            leftIcon={<Search size={16} />}
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversationsQuery.isLoading && (
            <div className="space-y-2 p-3">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="h-16 rounded-lg bg-[var(--bg)] animate-pulse" />
              ))}
            </div>
          )}

          {conversationsQuery.isError && (
            <div className="p-4 text-center">
              <p className="text-sm text-[var(--error)]">Could not load conversations.</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => conversationsQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          )}

          {!conversationsQuery.isLoading &&
            !conversationsQuery.isError &&
            !visibleConversations.length && (
              <div className="p-8 text-center">
                <MessageCircle className="mx-auto mb-3 text-[var(--text-secondary)] opacity-60" size={36} />
                <p className="font-medium text-[var(--text)]">No conversations here yet</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {tab === 'requests'
                    ? 'Message requests will appear here.'
                    : 'Start a chat with anyone in your neighbourhood.'}
                </p>
                <Button size="sm" variant="outline" className="mt-3" onClick={() => setShowNewChat(true)}>
                  New conversation
                </Button>
              </div>
            )}

          {visibleConversations.map((item) => {
            const itemTitle = conversationTitle(item, user?._id);
            const selected = item._id === activeConversationId;
            const last = item.lastMessage;
            return (
              <button
                type="button"
                key={item._id}
                onClick={() => openConversation(item)}
                className={`flex w-full items-start gap-3 border-b border-[var(--border)] p-4 text-left transition-colors ${
                  selected ? 'bg-[var(--accent-light)]' : 'hover:bg-[var(--accent-light)]'
                }`}
              >
                <Avatar size="md" fallback={itemTitle} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-medium text-[var(--text)]">{itemTitle}</p>
                    <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                      {timeAgo(item.lastMessageAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-[var(--text-secondary)]">
                    {last
                      ? `${lastMessageSenderId === user?._id ? 'You: ' : ''}${last.content}`
                      : item.isRequest && item.needsResponse
                        ? 'Message request — respond to start chatting'
                        : 'No messages yet'}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        item.requestStatus === 'pending' && item.needsResponse
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                          : 'bg-[var(--bg)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {statusLabel(item)}
                    </span>
                    {item.unreadCount > 0 && (
                      <span className="ml-auto rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-white">
                        {item.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat window */}
      <div
        className={`lg:col-span-2 bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-hidden flex-col ${
          activeConversationId ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {!conversation ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            {conversationQuery.isLoading ? (
              <>
                <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[var(--accent)]" />
                <p className="mt-3 text-sm text-[var(--text-secondary)]">Opening conversation…</p>
              </>
            ) : conversationQuery.isError ? (
              <>
                <AlertCircle className="mb-3 text-[var(--error)]" size={40} />
                <p className="font-medium text-[var(--text)]">Could not open this conversation.</p>
                <Button className="mt-3" variant="outline" onClick={() => conversationQuery.refetch()}>
                  Try again
                </Button>
              </>
            ) : (
              <>
                <MessageCircle className="mb-4 text-[var(--text-secondary)] opacity-60" size={52} />
                <h2 className="text-xl font-semibold text-[var(--text)]">Select a conversation</h2>
                <p className="mt-2 max-w-sm text-sm text-[var(--text-secondary)]">
                  Connected friends chat normally. Everyone else gets a message request they can
                  accept, ignore, or decline.
                </p>
                <Button className="mt-5" onClick={() => setShowNewChat(true)}>
                  Start a conversation
                </Button>
              </>
            )}
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-[var(--border)] p-4">
              <button
                type="button"
                className="rounded-lg p-1 hover:bg-[var(--bg)] lg:hidden"
                onClick={() => navigate('/messages')}
                aria-label="Back to conversations"
              >
                <ArrowLeft size={20} />
              </button>
              <Avatar size="md" fallback={title} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-[var(--text)]">{title}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {conversation.type === 'activity_group'
                    ? statusLabel(conversation)
                    : `${statusLabel(conversation)}${
                        conversation.isRequest && !conversation.needsResponse
                          ? ` · @${other?.username ?? 'user'}`
                          : ''
                      }`}
                </p>
              </div>
            </div>

            {/* Request controls */}
            {isRequestPending && conversation.needsResponse && (
              <div className="m-4 rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" size={18} />
                  <div>
                    <p className="font-medium text-amber-800 dark:text-amber-300">Message request</p>
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                      {title} sent you a message request. Accept it to chat normally, or ignore and
                      decline it.
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    loading={requestAction.isPending}
                    onClick={() => runAction('accept')}
                  >
                    Accept request
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={requestAction.isPending}
                    onClick={() => runAction('ignore')}
                  >
                    Ignore
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={requestAction.isPending}
                    onClick={() => runAction('decline')}
                  >
                    Decline
                  </Button>
                </div>
              </div>
            )}

            {isRequestPending && !conversation.needsResponse && (
              <div className="m-4 flex flex-wrap items-center gap-3 rounded-lg bg-[var(--accent-light)] p-3 text-sm text-[var(--text)]">
                <Clock className="text-[var(--accent)]" size={18} />
                <span className="flex-1">
                  Your request is waiting for {title}. You can still send a short introduction.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  loading={requestAction.isPending}
                  onClick={() => runAction('withdraw')}
                >
                  Withdraw
                </Button>
              </div>
            )}

            {isClosedRequest && (
              <div className="m-4 flex flex-wrap items-center gap-3 rounded-lg bg-[var(--bg)] p-3 text-sm text-[var(--text-secondary)]">
                <AlertCircle size={18} />
                <span className="flex-1">
                  This request was {conversation.requestStatus === 'ignored' ? 'ignored' : conversation.requestStatus === 'declined' ? 'declined' : 'withdrawn'}.
                  Send a new request to continue.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  loading={requestAction.isPending}
                  onClick={() => runAction('resend')}
                >
                  Send again
                </Button>
              </div>
            )}

            {actionError && (
              <p className="px-4 text-sm text-[var(--error)]">{actionError}</p>
            )}

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <MessageCircle className="mb-3 text-[var(--text-secondary)] opacity-60" size={40} />
                  <p className="font-medium text-[var(--text)]">No messages yet</p>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {isRequestPending && conversation.needsResponse
                      ? 'Accept the request to start chatting.'
                      : 'Say hello to get the conversation started.'}
                  </p>
                </div>
              )}

              {messages.map((message: ChatMessage) => {
                const own = getMessageSenderId(message) === user?._id;
                const isSystem = message.type === 'system';
                if (isSystem) {
                  return (
                    <div key={message._id} className="text-center text-xs text-[var(--text-secondary)]">
                      {message.content}
                    </div>
                  );
                }
                return (
                  <div key={message._id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                        own
                          ? 'rounded-br-sm bg-[var(--accent)] text-white'
                          : 'rounded-bl-sm bg-[var(--bg)] text-[var(--text)]'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                          own ? 'text-white/70' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {formatTime(message.createdAt)}
                        {own && (
                          <>
                            {message.readBy.length > 1 ? <Check size={12} /> : null}
                            <span>{message.readBy.length > 1 ? 'Read' : 'Sent'}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Composer */}
            <form onSubmit={handleSend} className="border-t border-[var(--border)] p-4">
              {sendError && <p className="mb-2 text-sm text-[var(--error)]">{sendError}</p>}
              <div className="flex gap-2">
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  disabled={!conversation.canSend || sendMessage.isPending}
                  placeholder={
                    conversation.canSend
                      ? 'Type a message…'
                      : isRequestPending
                        ? 'Accept the request to reply'
                        : 'This conversation is closed'
                  }
                  className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
                />
                <Button
                  type="submit"
                  disabled={!draft.trim() || !conversation.canSend}
                  loading={sendMessage.isPending}
                  rightIcon={<Send size={16} />}
                >
                  Send
                </Button>
              </div>
            </form>
          </>
        )}
      </div>

      <NewChatDialog open={showNewChat} onClose={() => setShowNewChat(false)} />
    </div>
  );
};
