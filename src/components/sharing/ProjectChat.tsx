"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { Eye, MessagesSquare, SendHorizontal, Trash2 } from "lucide-react";
import { deleteMessage, markChatRead, sendMessage } from "@/app/[lang]/dashboard/projects/sharing-actions";
import { Avatar } from "@/components/ui/Avatar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { Spinner } from "@/components/ui/Spinner";
import { useT } from "@/i18n/client";
import { intlLocale } from "@/i18n/config";
import type { Msg } from "@/i18n/translate";
import { todayISO } from "@/lib/dashboard/dates";
import type { ChatMessage, Person } from "@/lib/sharing/queries";
import { can, canDelete, MAX_MESSAGE_LENGTH, mergeMessages, validateMessage, type ProjectRole } from "@/lib/sharing/roles";
import { createClient } from "@/lib/supabase/client";

type ProjectChatProps = {
  projectId: string;
  role: ProjectRole;
  userId: string;
  people: Person[];
  initial: ChatMessage[];
};

/** «المحادثة»: text messages between the project's people, live through Supabase Realtime. */
export function ProjectChat({ projectId, role, userId, people, initial }: ProjectChatProps) {
  const t = useT();
  const [messages, setMessages] = useState(initial);
  const [lastInitial, setLastInitial] = useState(initial);
  const [deleted, setDeleted] = useState<Set<string>>(() => new Set());
  const listRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const canWrite = can(role, "comment");

  // New server data (after refresh()) joins what arrived live; render-time sync, no effect.
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setMessages((m) => mergeMessages(m, initial));
  }

  const names = useMemo(() => new Map(people.map((p) => [p.user_id, p.name])), [people]);
  const nameOf = (id: string) => names.get(id) ?? t("sharing.members.formerMember");
  const visible = messages.filter((m) => !deleted.has(m.id));

  // Opening the chat clears its alert.
  useEffect(() => {
    void markChatRead(projectId);
  }, [projectId]);

  // Live updates.
  useEffect(() => {
    const supabase = createClient();
    let markTimer: ReturnType<typeof setTimeout> | undefined;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let stopped = false;

    void supabase.auth.getSession().then(({ data }) => {
      if (stopped) return;
      if (data.session) supabase.realtime.setAuth(data.session.access_token);
      channel = supabase
        .channel(`project-chat:${projectId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "project_messages", filter: `project_id=eq.${projectId}` },
          (payload) => {
            const message = payload.new as ChatMessage;
            setMessages((m) => mergeMessages(m, [message]));
            if (message.user_id !== userId) {
              clearTimeout(markTimer);
              markTimer = setTimeout(() => void markChatRead(projectId, true), 1500);
            }
          },
        )
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "project_messages" }, (payload) => {
          const id = (payload.old as { id?: string }).id;
          if (id) setMessages((m) => m.filter((x) => x.id !== id));
        })
        .subscribe();
    });

    return () => {
      stopped = true;
      clearTimeout(markTimer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [projectId, userId]);

  // Stay at the bottom when new messages come in (unless the user scrolled up to read).
  useEffect(() => {
    const el = listRef.current;
    if (el && nearBottom.current) el.scrollTop = el.scrollHeight;
  }, [visible.length]);

  const time = useMemo(
    () => new Intl.DateTimeFormat(intlLocale(t.locale), { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }),
    [t.locale],
  );

  return (
    <section
      aria-label={t("sharing.tabs.chat")}
      className="flex h-[calc(100dvh-16rem)] min-h-96 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card"
    >
      <div
        ref={listRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex-1 space-y-1 overflow-y-auto px-4 py-4 sm:px-5"
        aria-live="polite"
      >
        {visible.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-muted text-ink-subtle ring-1 ring-line">
              <MessagesSquare className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-ink">{t("sharing.chat.empty")}</p>
          </div>
        ) : (
          visible.map((m, i) => {
            const prev = visible[i - 1];
            const day = todayISO(new Date(m.created_at));
            const newDay = !prev || todayISO(new Date(prev.created_at)) !== day;
            const grouped = !newDay && prev?.user_id === m.user_id;
            return (
              <div key={m.id}>
                {newDay && (
                  <div className="my-3 flex items-center gap-3 text-[11px] font-medium text-ink-subtle">
                    <span className="h-px flex-1 bg-line" />
                    {t.date(day, "long")}
                    <span className="h-px flex-1 bg-line" />
                  </div>
                )}
                <MessageRow
                  message={m}
                  mine={m.user_id === userId}
                  grouped={grouped}
                  name={nameOf(m.user_id)}
                  time={time.format(new Date(m.created_at))}
                  deletable={canDelete("message", role, m.user_id, userId)}
                  onDeleted={() => setDeleted((d) => new Set(d).add(m.id))}
                />
              </div>
            );
          })
        )}
      </div>

      {canWrite ? (
        <Composer
          projectId={projectId}
          onSent={(m) => {
            nearBottom.current = true;
            setMessages((list) => mergeMessages(list, [m]));
          }}
        />
      ) : (
        <p
          role="status"
          className="flex items-center justify-center gap-2 border-t border-line bg-surface-muted px-5 py-4 text-sm text-ink-muted"
        >
          <Eye className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
          {t("sharing.chat.readOnly")}
        </p>
      )}
    </section>
  );
}

function MessageRow({
  message,
  mine,
  grouped,
  name,
  time,
  deletable,
  onDeleted,
}: {
  message: ChatMessage;
  mine: boolean;
  grouped: boolean;
  name: string;
  time: string;
  deletable: boolean;
  onDeleted: () => void;
}) {
  const t = useT();
  return (
    <div className={`group flex items-end gap-2 ${mine ? "flex-row-reverse" : ""} ${grouped ? "" : "pt-2"}`}>
      {!mine && (grouped ? <span className="w-6 shrink-0" /> : <Avatar name={name} size="xs" />)}
      <div className={`flex max-w-[80%] min-w-0 flex-col ${mine ? "items-end" : "items-start"}`}>
        {!mine && !grouped && <span className="mb-0.5 px-1 text-[11px] font-medium text-ink-muted">{name}</span>}
        <div className={`flex items-center gap-1 ${mine ? "flex-row-reverse" : ""}`}>
          <p
            dir="auto"
            className={`rounded-2xl px-3.5 py-2 text-sm leading-6 break-words whitespace-pre-wrap ${
              mine ? "bg-brand-600 text-on-brand" : "bg-surface-muted text-ink ring-1 ring-line"
            }`}
          >
            {message.body}
          </p>
          {deletable && (
            <ConfirmDialog
              title={t("sharing.chat.deleteConfirm.title")}
              message={t("sharing.chat.deleteConfirm.message")}
              confirmLabel={t("sharing.chat.deleteConfirm.confirm")}
              successMessage={t("sharing.toasts.messageDeleted")}
              onConfirm={async () => {
                const res = await deleteMessage(message.id);
                if (!res.error) onDeleted();
                return res;
              }}
              trigger={(open) => (
                <IconButton
                  label={t("sharing.chat.delete")}
                  onClick={open}
                  className="size-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-danger-50 hover:text-danger-700 [@media(hover:none)]:opacity-60"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </IconButton>
              )}
            />
          )}
        </div>
        <span className="tabular mt-0.5 px-1 text-[10px] text-ink-subtle">{time}</span>
      </div>
    </div>
  );
}

function Composer({ projectId, onSent }: { projectId: string; onSent: (m: ChatMessage) => void }) {
  const t = useT();
  const [text, setText] = useState("");
  const [error, setError] = useState<Msg>();
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const send = () => {
    const invalid = validateMessage(text);
    if (invalid) return setError(invalid);
    const body = text;
    startTransition(async () => {
      const res = await sendMessage(projectId, body);
      if (res.error) return setError(res.error);
      setError(undefined);
      setText("");
      if (res.message) onSent(res.message);
      inputRef.current?.focus();
    });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send();
  };

  // Enter sends, Shift+Enter makes a new line (not while an IME is composing).
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  return (
    <form onSubmit={onSubmit} className="border-t border-line bg-surface px-3 py-3 sm:px-4">
      {error && (
        <p role="alert" className="mb-2 px-1 text-xs text-danger-700">
          {t(error)}
        </p>
      )}
      <div className="flex items-end gap-2">
        <label htmlFor="chat-message" className="sr-only">
          {t("sharing.chat.placeholder")}
        </label>
        <textarea
          id="chat-message"
          ref={inputRef}
          dir="auto"
          rows={1}
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={t("sharing.chat.placeholder")}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(undefined);
          }}
          onKeyDown={onKeyDown}
          className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink shadow-sm outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
        />
        <button
          type="submit"
          disabled={pending || !text.trim()}
          aria-label={t("sharing.chat.send")}
          title={t("sharing.chat.send")}
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-on-brand shadow-sm transition-colors outline-none hover:bg-brand-700 focus-visible:ring-2 focus-visible:ring-brand-200 disabled:bg-brand-500/50"
        >
          {pending ? <Spinner /> : <SendHorizontal className="size-4.5 rtl:-scale-x-100" aria-hidden="true" />}
        </button>
      </div>
    </form>
  );
}
