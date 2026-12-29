import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { MessagesSquare, SendHorizontal } from 'lucide-react';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';
import { cx } from '@/utils/cx';
import { formatDateTime, formatDayLabel, formatTime, getPersonName, toDayKey } from '../format';
import { useCurrentEmployeeId } from '../hooks/useCurrentEmployeeId';
import { useProjectMessages, useSendProjectMessage } from '../hooks/useProjectMessages';
import type { ProjectMessage } from '../types';
import styles from './ProjectChat.module.scss';

/** `@Size(max = 2000)` z `ProjectMessageRequestDTO.content`. */
const MESSAGE_MAX_LENGTH = 2000;
/** Kolejne wiadomości tej samej osoby w tym odstępie są łączone w jedną grupę (bez powtarzania podpisu). */
const GROUP_WINDOW_MS = 5 * 60_000;
/** Odległość od dołu listy, przy której nowa wiadomość przewija czat (użytkownik czyta najnowsze). */
const STICK_TO_BOTTOM_PX = 120;

const DELETED_AUTHOR = 'Usunięty pracownik';

interface ChatItem {
  message: ProjectMessage;
  /** Nagłówek dnia przed wiadomością. */
  dayLabel: string | null;
  /** Pierwsza wiadomość grupy - z podpisem autora. */
  startsGroup: boolean;
  own: boolean;
}

function toChatItems(messages: readonly ProjectMessage[], ownId: number | null): ChatItem[] {
  return messages.map((message, index) => {
    const previous = index > 0 ? messages[index - 1] : undefined;
    const newDay = !previous || toDayKey(previous.createdAt) !== toDayKey(message.createdAt);
    const sameAuthor =
      previous !== undefined &&
      previous.author?.id === message.author?.id &&
      Date.parse(message.createdAt) - Date.parse(previous.createdAt) < GROUP_WINDOW_MS;
    return {
      message,
      dayLabel: newDay ? formatDayLabel(message.createdAt) : null,
      startsGroup: newDay || !sameAuthor,
      own: ownId !== null && message.author?.id === ownId,
    };
  });
}

function MessageBubble({ item }: { item: ChatItem }) {
  const { message, own, startsGroup } = item;
  const authorName = message.author ? getPersonName(message.author) : DELETED_AUTHOR;

  return (
    <li className={cx(styles.message, own && styles.own, startsGroup && styles.groupStart)}>
      {!own && (
        <span className={styles.avatarSlot}>{startsGroup && <Avatar name={authorName} />}</span>
      )}
      <div className={styles.body}>
        {startsGroup && (
          <span className={styles.meta}>
            <span className={styles.author}>{own ? 'Ty' : authorName}</span>
          </span>
        )}
        <div className={styles.bubble}>
          <p className={styles.content}>{message.content}</p>
          <time
            className={styles.time}
            dateTime={message.createdAt}
            title={formatDateTime(message.createdAt)}
          >
            {formatTime(message.createdAt)}
          </time>
        </div>
      </div>
    </li>
  );
}

function Composer({ projectId, onSent }: { projectId: number; onSent: (id: number) => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const sendMessage = useSendProjectMessage(projectId);
  const content = text.trim();
  const tooLong = text.length > MESSAGE_MAX_LENGTH;
  const canSend = content.length > 0 && !tooLong && !sendMessage.isPending;

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSend) {
      return;
    }
    setError(null);
    try {
      const message = await sendMessage.mutateAsync(content);
      setText('');
      if (message.author) {
        onSent(message.author.id);
      }
    } catch (failure) {
      const detail = getErrorDetail(failure);
      setError(detail ? `${getErrorMessage(failure)} (${detail})` : getErrorMessage(failure));
    }
  };

  /** Enter wysyła, Shift+Enter - nowa linia. */
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  };

  return (
    <form className={styles.composer} onSubmit={(event) => void send(event)} noValidate>
      {error && (
        <p className={styles.sendError} role="alert">
          Nie udało się wysłać wiadomości: {error}
        </p>
      )}
      <div className={styles.inputRow}>
        <textarea
          className={cx(styles.input, tooLong && styles.inputInvalid)}
          aria-label="Treść wiadomości"
          placeholder="Napisz wiadomość do zespołu…"
          rows={1}
          value={text}
          aria-invalid={tooLong || undefined}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Button
          type="submit"
          variant="dark"
          disabled={!canSend}
          icon={<SendHorizontal size={16} />}
          aria-label="Wyślij wiadomość"
        >
          <span className={styles.sendLabel}>
            {sendMessage.isPending ? 'Wysyłanie…' : 'Wyślij'}
          </span>
        </Button>
      </div>
      <div className={styles.hintRow}>
        <span>Enter – wyślij, Shift+Enter – nowa linia</span>
        <span className={cx(tooLong && styles.counterInvalid)}>
          {text.length}/{MESSAGE_MAX_LENGTH}
        </span>
      </div>
    </form>
  );
}

/**
 * Zakładka "Czat": rozmowa zespołu o projekcie (`GET`/`POST /api/projects/{id}/messages`). Najnowsze
 * wiadomości na dole, starsze doczytywane na żądanie, lista odświeżana cyklicznie. Pisać może każdy,
 * kto widzi projekt (`PROJECT_READ`) - takie są obecne reguły backendu.
 */
export function ProjectChat({ projectId }: { projectId: number }) {
  const messagesQuery = useProjectMessages(projectId);
  const { messages } = messagesQuery;
  const { employeeId, remember } = useCurrentEmployeeId();
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const lastMessageId = useRef<number | null>(null);
  const restoreFrom = useRef<number | null>(null);

  const items = toChatItems(messages, employeeId);
  const newestId = messages.at(-1)?.id ?? null;

  // Starsze wiadomości doklejone u góry - pozycja przewijania zostaje przy czytanej wiadomości.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    if (restoreFrom.current !== null) {
      list.scrollTop = list.scrollHeight - restoreFrom.current;
      restoreFrom.current = null;
      return;
    }
    // Nowa wiadomość na dole - przewijamy, jeśli użytkownik był przy najnowszych.
    if (newestId !== lastMessageId.current && stickToBottom.current) {
      list.scrollTop = list.scrollHeight;
    }
    lastMessageId.current = newestId;
  }, [messages, newestId]);

  useEffect(() => {
    stickToBottom.current = true;
  }, [projectId]);

  const handleScroll = () => {
    const list = listRef.current;
    if (list) {
      stickToBottom.current =
        list.scrollHeight - list.scrollTop - list.clientHeight < STICK_TO_BOTTOM_PX;
    }
  };

  const loadOlder = () => {
    const list = listRef.current;
    restoreFrom.current = list ? list.scrollHeight - list.scrollTop : null;
    void messagesQuery.fetchNextPage();
  };

  let content;
  if (messagesQuery.isPending) {
    content = <StateMessage variant="loading" title="Ładowanie wiadomości…" />;
  } else if (messagesQuery.isError && messages.length === 0) {
    content = (
      <StateMessage
        variant="error"
        title={getErrorMessage(messagesQuery.error)}
        action={
          <Button variant="ghost" onClick={() => void messagesQuery.refetch()}>
            Spróbuj ponownie
          </Button>
        }
      />
    );
  } else if (messages.length === 0) {
    content = (
      <div className={styles.empty}>
        <MessagesSquare size={28} strokeWidth={1.5} aria-hidden="true" />
        <p className={styles.emptyTitle}>Brak wiadomości</p>
        <p className={styles.emptyText}>
          Rozpocznij rozmowę o realizacji projektu – wiadomość zobaczą wszyscy, którzy mają dostęp
          do projektu.
        </p>
      </div>
    );
  } else {
    content = (
      <>
        {messagesQuery.hasNextPage && (
          <div className={styles.older}>
            <Button variant="ghost" disabled={messagesQuery.isFetchingNextPage} onClick={loadOlder}>
              {messagesQuery.isFetchingNextPage ? 'Wczytywanie…' : 'Wczytaj starsze wiadomości'}
            </Button>
          </div>
        )}
        <ol className={styles.messages} aria-label="Wiadomości">
          {items.map((item) => (
            <ChatEntry key={item.message.id} item={item} />
          ))}
        </ol>
      </>
    );
  }

  return (
    <section className={styles.chat} aria-label="Czat projektu">
      {messagesQuery.isError && messages.length > 0 && (
        <p className={styles.refreshError} role="status">
          Nie udało się odświeżyć wiadomości. Spróbujemy ponownie za chwilę.
        </p>
      )}
      <div
        ref={listRef}
        className={styles.list}
        onScroll={handleScroll}
        aria-live="polite"
        aria-busy={messagesQuery.isFetching}
        tabIndex={0}
      >
        {content}
      </div>
      <Composer
        projectId={projectId}
        onSent={(authorId) => {
          remember(authorId);
          stickToBottom.current = true;
        }}
      />
    </section>
  );
}

function ChatEntry({ item }: { item: ChatItem }) {
  return (
    <>
      {item.dayLabel && (
        <li className={styles.day}>
          <span>{item.dayLabel}</span>
        </li>
      )}
      <MessageBubble item={item} />
    </>
  );
}
