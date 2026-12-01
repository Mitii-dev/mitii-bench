import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const STORAGE_KEY = "mitii-chat-application-v1";
const CHANNEL_NAME = "mitii-chat-application";

const currentUser = { id: "me", name: "You" };

const seedMessages = Array.from({ length: 45 }, (_, index) => {
  const incoming = index % 3 !== 0;
  const createdAt = Date.now() - (45 - index) * 60_000;

  return {
    id: `seed-${index + 1}`,
    conversationId: "general",
    senderId: incoming ? "alex" : "me",
    senderName: incoming ? "Alex Morgan" : "You",
    text: [
      "Welcome to the team chat.",
      "I've shared the latest project update.",
      "Let me know what you think about this.",
      "We should review the next milestone.",
      "The latest changes are ready for review.",
    ][index % 5],
    createdAt,
    status: incoming ? "read" : "sent",
    attachments: [],
    parentId: null,
  };
});

const initialData = {
  conversations: [
    {
      id: "general",
      name: "Product Team",
      members: ["You", "Alex Morgan", "Jamie Lee"],
      lastMessage: "We should review the next milestone.",
    },
    {
      id: "design",
      name: "Design Discussion",
      members: ["You", "Jamie Lee"],
      lastMessage: "The updated mockups are ready.",
    },
    {
      id: "alex",
      name: "Alex Morgan",
      members: ["You", "Alex Morgan"],
      lastMessage: "Can we review this tomorrow?",
    },
  ],
  messages: {
    general: seedMessages,
    design: [
      {
        id: "design-1",
        conversationId: "design",
        senderId: "jamie",
        senderName: "Jamie Lee",
        text: "The updated mockups are ready.",
        createdAt: Date.now() - 300_000,
        status: "delivered",
        attachments: [],
        parentId: null,
      },
      {
        id: "design-2",
        conversationId: "design",
        senderId: "me",
        senderName: "You",
        text: "Thanks, I'll review them.",
        createdAt: Date.now() - 240_000,
        status: "read",
        attachments: [],
        parentId: null,
      },
    ],
    alex: [
      {
        id: "alex-1",
        conversationId: "alex",
        senderId: "alex",
        senderName: "Alex Morgan",
        text: "Can we review this tomorrow?",
        createdAt: Date.now() - 120_000,
        status: "delivered",
        attachments: [],
        parentId: null,
      },
    ],
  },
  readAt: {
    general: Date.now(),
    design: Date.now() - 360_000,
    alex: Date.now() - 180_000,
  },
};

function loadData() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialData));
      return initialData;
    }

    const parsed = JSON.parse(stored);

    if (
      !parsed ||
      !Array.isArray(parsed.conversations) ||
      !parsed.messages ||
      typeof parsed.messages !== "object"
    ) {
      return initialData;
    }

    return {
      ...initialData,
      ...parsed,
      readAt: { ...initialData.readAt, ...(parsed.readAt || {}) },
    };
  } catch {
    return initialData;
  }
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function App() {
  const [data, setData] = useState(loadData);
  const [activeConversation, setActiveConversation] = useState("general");
  const [messageText, setMessageText] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [offline, setOffline] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const [threadMessage, setThreadMessage] = useState(null);
  const [threadText, setThreadText] = useState("");
  const [scrollTop, setScrollTop] = useState(0);
  const [unreadBoundaryIds, setUnreadBoundaryIds] = useState({});

  const channelRef = useRef(null);
  const typingTimersRef = useRef({});
  const typingTimeoutRef = useRef(null);
  const messageListRef = useRef(null);

  const activeMessages = data.messages[activeConversation] || [];
  const topLevelMessages = useMemo(
    () => activeMessages.filter((message) => !message.parentId),
    [activeMessages],
  );

  useEffect(() => {
    const messageList = messageListRef.current;
    if (!messageList) return;

    const nextScrollTop = Math.max(0, (topLevelMessages.length - 17) * 76);

    messageList.scrollTop = nextScrollTop;
    setScrollTop(nextScrollTop);
  }, [activeConversation, topLevelMessages.length]);

  const activeConversationData = data.conversations.find(
    (conversation) => conversation.id === activeConversation,
  );

  const unreadCount = useCallback(
    (conversationId) => {
      const lastRead = data.readAt[conversationId] || 0;
      return (data.messages[conversationId] || []).filter(
        (message) =>
          message.senderId !== currentUser.id &&
          !message.parentId &&
          message.createdAt > lastRead,
      ).length;
    },
    [data],
  );

  const persist = useCallback((nextData, broadcast = true) => {
    setData(nextData);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    } catch {
      // Keep the current session usable when storage is unavailable.
    }

    if (broadcast) {
      channelRef.current?.postMessage({
        type: "state",
        data: nextData,
      });
    }
  }, []);

  const updateData = useCallback((updater) => {
    setData((previous) => {
      const next = updater(previous);

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Persistence is best-effort.
      }

      channelRef.current?.postMessage({
        type: "state",
        data: next,
      });

      return next;
    });
  }, []);

  useEffect(() => {
    try {
      if ("BroadcastChannel" in window) {
        channelRef.current = new BroadcastChannel(CHANNEL_NAME);

        channelRef.current.onmessage = (event) => {
          const message = event.data;

          if (message?.type === "state" && message.data) {
            setData(message.data);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(message.data));
            } catch {
              // Ignore storage errors.
            }
          }

          if (message?.type === "typing" && message.conversationId) {
            if (message.senderId === currentUser.id) return;

            setTypingUsers((previous) => ({
              ...previous,
              [message.senderId]: {
                name: message.name,
                conversationId: message.conversationId,
              },
            }));

            clearTimeout(typingTimersRef.current[message.senderId]);
            typingTimersRef.current[message.senderId] = setTimeout(() => {
              setTypingUsers((previous) => {
                const next = { ...previous };
                delete next[message.senderId];
                return next;
              });
            }, 2500);
          }

          if (message?.type === "stop-typing") {
            setTypingUsers((previous) => {
              const next = { ...previous };
              delete next[message.senderId];
              return next;
            });
          }
        };
      }
    } catch {
      channelRef.current = null;
    }

    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;

      try {
        const next = JSON.parse(event.newValue);
        if (next?.conversations && next?.messages) setData(next);
      } catch {
        // Ignore malformed cross-tab storage updates.
      }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
      channelRef.current?.close();
      Object.values(typingTimersRef.current).forEach(clearTimeout);
      clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const stopTyping = useCallback(() => {
    channelRef.current?.postMessage({
      type: "stop-typing",
      senderId: currentUser.id,
    });
    clearTimeout(typingTimeoutRef.current);
  }, []);

  const markConversationRead = useCallback(
    (conversationId) => {
      updateData((previous) => ({
        ...previous,
        readAt: {
          ...previous.readAt,
          [conversationId]: Date.now(),
        },
        messages: {
          ...previous.messages,
          [conversationId]: (previous.messages[conversationId] || []).map(
            (message) =>
              message.senderId !== currentUser.id && message.status !== "read"
                ? { ...message, status: "read" }
                : message,
          ),
        },
      }));
    },
    [updateData],
  );

  const selectConversation = (conversationId) => {
    const lastRead = data.readAt[conversationId] || 0;
    const firstUnread = (data.messages[conversationId] || []).find(
      (message) =>
        message.senderId !== currentUser.id &&
        !message.parentId &&
        message.createdAt > lastRead,
    );

    setUnreadBoundaryIds((previous) => ({
      ...previous,
      [conversationId]: firstUnread?.id || null,
    }));

    setActiveConversation(conversationId);
    setThreadMessage(null);
    setScrollTop(0);
    markConversationRead(conversationId);
  };

  const addMessage = useCallback(
    (text, files = [], parentId = null) => {
      const trimmed = text.trim();
      if (!trimmed && files.length === 0) return null;

      const id = makeId();
      const message = {
        id,
        conversationId: activeConversation,
        senderId: currentUser.id,
        senderName: currentUser.name,
        text: trimmed,
        createdAt: Date.now(),
        status: offline ? "failed" : "sending",
        attachments: files.map((file) => ({
          id: makeId(),
          name: file.name,
          size: file.size,
          type: file.type,
        })),
        parentId,
      };

      updateData((previous) => {
        const current = previous.messages[activeConversation] || [];

        if (current.some((item) => item.id === id)) return previous;

        const nextMessages = [...current, message];
        const conversations = previous.conversations.map((conversation) =>
          conversation.id === activeConversation
            ? {
                ...conversation,
                lastMessage: trimmed || `📎 ${files[0]?.name || "Attachment"}`,
              }
            : conversation,
        );

        return {
          ...previous,
          conversations,
          messages: {
            ...previous.messages,
            [activeConversation]: nextMessages,
          },
        };
      });

      stopTyping();

      if (!offline) {
        window.setTimeout(() => {
          updateData((previous) => ({
            ...previous,
            messages: {
              ...previous.messages,
              [activeConversation]: (
                previous.messages[activeConversation] || []
              ).map((item) =>
                item.id === id ? { ...item, status: "sent" } : item,
              ),
            },
          }));

          window.setTimeout(() => {
            updateData((previous) => ({
              ...previous,
              messages: {
                ...previous.messages,
                [activeConversation]: (
                  previous.messages[activeConversation] || []
                ).map((item) =>
                  item.id === id ? { ...item, status: "delivered" } : item,
                ),
              },
            }));
          }, 500);
        }, 300);
      }

      return id;
    },
    [activeConversation, offline, stopTyping, updateData],
  );

  const sendMessage = (event) => {
    event.preventDefault();
    if (!messageText.trim() && attachments.length === 0) return;

    addMessage(messageText, attachments);
    setMessageText("");
    setAttachments([]);
  };

  const retryMessage = (messageId) => {
    if (offline) return;

    updateData((previous) => ({
      ...previous,
      messages: {
        ...previous.messages,
        [activeConversation]: (previous.messages[activeConversation] || []).map(
          (message) =>
            message.id === messageId
              ? { ...message, status: "sending" }
              : message,
        ),
      },
    }));

    window.setTimeout(() => {
      updateData((previous) => ({
        ...previous,
        messages: {
          ...previous.messages,
          [activeConversation]: (
            previous.messages[activeConversation] || []
          ).map((message) =>
            message.id === messageId
              ? { ...message, status: "delivered" }
              : message,
          ),
        },
      }));
    }, 300);
  };

  const handleTyping = (value) => {
    setMessageText(value);

    channelRef.current?.postMessage({
      type: "typing",
      senderId: currentUser.id,
      name: currentUser.name,
      conversationId: activeConversation,
    });

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, 1800);
  };

  const openThread = (message) => {
    setThreadMessage(message);
    setThreadText("");
  };

  const sendThreadReply = (event) => {
    event.preventDefault();
    if (!threadMessage || !threadText.trim()) return;

    addMessage(threadText, [], threadMessage.id);
    setThreadText("");
  };

  const removeAttachment = (file) => {
    setAttachments((previous) =>
      previous.filter((attachment) => attachment !== file),
    );
  };

  const handleAttachmentChange = (event) => {
    const selected = Array.from(event.target.files || []);
    setAttachments((previous) => [...previous, ...selected]);
    event.target.value = "";
  };

  const unreadBoundaryIndex = topLevelMessages.findIndex(
    (message) => message.id === unreadBoundaryIds[activeConversation],
  );

  const itemHeight = 76;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - 5);
  const endIndex = Math.min(topLevelMessages.length, startIndex + 22);
  const visibleMessages = topLevelMessages.slice(startIndex, endIndex);

  const threadReplies = threadMessage
    ? activeMessages.filter((message) => message.parentId === threadMessage.id)
    : [];

  return (
    <main style={styles.page} data-testid="chat-application">
      <div style={styles.shell}>
        <aside style={styles.sidebar}>
          <header style={styles.sidebarHeader}>
            <div>
              <div style={styles.brand}>Orbit Chat</div>
              <div style={styles.subtle}>Your workspace</div>
            </div>
            <div style={styles.avatar}>Y</div>
          </header>

          <div style={styles.searchWrap}>
            <input
              aria-label="Search conversations"
              placeholder="Search conversations"
              style={styles.search}
              onChange={(event) => {
                const value = event.target.value.toLowerCase();
                document
                  .querySelectorAll("[data-conversation-name]")
                  .forEach((element) => {
                    element.style.display =
                      element.dataset.conversationName.includes(value)
                        ? ""
                        : "none";
                  });
              }}
            />
          </div>

          <div style={styles.sectionLabel}>MESSAGES</div>
          <nav data-testid="conversation-list" style={styles.conversationList}>
            {data.conversations.map((conversation) => {
              const count = unreadCount(conversation.id);
              const messages = data.messages[conversation.id] || [];
              const latest = messages[messages.length - 1];

              return (
                <button
                  key={conversation.id}
                  data-testid="conversation-item"
                  data-conversation-name={conversation.name.toLowerCase()}
                  onClick={() => selectConversation(conversation.id)}
                  style={{
                    ...styles.conversation,
                    ...(activeConversation === conversation.id
                      ? styles.activeConversation
                      : {}),
                  }}
                >
                  <div style={styles.conversationAvatar}>
                    {conversation.name.charAt(0)}
                  </div>
                  <div style={styles.conversationInfo}>
                    <div style={styles.conversationTop}>
                      <strong>{conversation.name}</strong>
                      <span style={styles.time}>
                        {latest ? formatTime(latest.createdAt) : ""}
                      </span>
                    </div>
                    <div style={styles.conversationBottom}>
                      <span style={styles.preview}>
                        {latest?.text || conversation.lastMessage}
                      </span>
                      {count > 0 && (
                        <span
                          data-testid="conversation-unread-count"
                          style={styles.unreadBadge}
                        >
                          {count}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          <footer style={styles.sidebarFooter}>
            <span style={styles.onlineDot} />
            <span>Signed in as You</span>
          </footer>
        </aside>

        <section style={styles.chatPanel}>
          <header style={styles.chatHeader} data-testid="active-conversation">
            <div>
              <h1 style={styles.chatTitle}>
                {activeConversationData?.name || "Conversation"}
              </h1>
              <div style={styles.subtle}>
                {activeConversationData?.members?.length || 1} members
              </div>
            </div>
            <div style={styles.headerActions}>
              <span
                data-testid="connection-status"
                style={{
                  ...styles.connection,
                  color: offline ? "#d97706" : "#16a34a",
                }}
              >
                <span
                  style={{
                    ...styles.onlineDot,
                    background: offline ? "#d97706" : "#16a34a",
                  }}
                />
                {offline ? "Offline" : "Connected"}
              </span>
              <button
                style={styles.secondaryButton}
                onClick={() => setOffline((value) => !value)}
              >
                {offline ? "Go online" : "Simulate offline"}
              </button>
            </div>
          </header>

          <div
            ref={messageListRef}
            data-testid="message-list"
            style={styles.messageList}
            onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
          >
            <div style={{ height: startIndex * itemHeight }} />

            {visibleMessages.map((message, visibleIndex) => {
              const actualIndex = startIndex + visibleIndex;
              const isOwn = message.senderId === currentUser.id;
              const replyCount = activeMessages.filter(
                (item) => item.parentId === message.id,
              ).length;

              return (
                <React.Fragment key={message.id}>
                  {actualIndex === unreadBoundaryIndex && (
                    <div
                      data-testid="unread-boundary"
                      style={styles.unreadBoundary}
                    >
                      <span />
                      <strong>Unread messages</strong>
                      <span />
                    </div>
                  )}

                  <article
                    data-testid="message-item"
                    style={{
                      ...styles.messageRow,
                      justifyContent: isOwn ? "flex-end" : "flex-start",
                    }}
                  >
                    {!isOwn && (
                      <div style={styles.messageAvatar}>
                        {message.senderName.charAt(0)}
                      </div>
                    )}
                    <div
                      style={{
                        ...styles.messageBubble,
                        ...(isOwn ? styles.ownBubble : {}),
                      }}
                    >
                      {!isOwn && (
                        <strong style={styles.senderName}>
                          {message.senderName}
                        </strong>
                      )}
                      <div data-testid="message-content">{message.text}</div>

                      {message.attachments?.length > 0 && (
                        <div style={styles.messageAttachments}>
                          {message.attachments.map((attachment) => (
                            <div key={attachment.id} style={styles.fileChip}>
                              📎 {attachment.name}
                            </div>
                          ))}
                        </div>
                      )}

                      <div
                        data-testid="read-receipts"
                        style={styles.messageMeta}
                      >
                        <time>{formatTime(message.createdAt)}</time>
                        {isOwn && (
                          <span data-testid="message-status">
                            {message.status === "sending" && "Sending…"}
                            {message.status === "sent" && "Sent"}
                            {message.status === "delivered" && "Delivered"}
                            {message.status === "read" && "Read"}
                            {message.status === "failed" && "Failed"}
                          </span>
                        )}
                      </div>

                      {message.status === "failed" && (
                        <button
                          data-testid="retry-message"
                          style={styles.retryButton}
                          disabled={offline}
                          onClick={() => retryMessage(message.id)}
                        >
                          Retry
                        </button>
                      )}

                      <div style={styles.messageActions}>
                        <button
                          data-testid="open-thread"
                          style={styles.textButton}
                          onClick={() => openThread(message)}
                        >
                          Reply in thread{" "}
                          {replyCount > 0 ? `(${replyCount})` : ""}
                        </button>
                      </div>
                    </div>
                    {isOwn && <div style={styles.messageAvatar}>Y</div>}
                  </article>
                </React.Fragment>
              );
            })}

            <div
              style={{
                height: Math.max(
                  0,
                  (topLevelMessages.length - endIndex) * itemHeight,
                ),
              }}
            />
          </div>

          <div data-testid="typing-indicators" style={styles.typing}>
            {Object.values(typingUsers)
              .filter((user) => user.conversationId === activeConversation)
              .map((user) => `${user.name} is typing…`)
              .join(" ")}
          </div>

          <form onSubmit={sendMessage} style={styles.composer}>
            {attachments.length > 0 && (
              <div data-testid="attachment-list" style={styles.attachmentList}>
                {attachments.map((file, index) => (
                  <div key={`${file.name}-${index}`} style={styles.fileChip}>
                    📎 {file.name}
                    <button
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      data-testid="remove-attachment"
                      onClick={() => removeAttachment(file)}
                      style={styles.removeFile}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={styles.composerRow}>
              <label style={styles.attachButton}>
                <span aria-hidden="true">＋</span>
                <input
                  type="file"
                  multiple
                  data-testid="attachment-input"
                  aria-label="Add attachments"
                  onChange={handleAttachmentChange}
                  style={{ display: "none" }}
                />
              </label>

              <input
                data-testid="message-input"
                aria-label="Write a message"
                value={messageText}
                onChange={(event) => handleTyping(event.target.value)}
                placeholder="Write a message…"
                style={styles.messageInput}
              />

              <button
                data-testid="send-message"
                type="submit"
                style={styles.sendButton}
                disabled={!messageText.trim() && attachments.length === 0}
              >
                Send
              </button>
            </div>
          </form>
        </section>

        {threadMessage && (
          <aside data-testid="thread-panel" style={styles.threadPanel}>
            <header style={styles.threadHeader}>
              <div>
                <strong>Thread</strong>
                <div style={styles.subtle}>Replies to this message</div>
              </div>
              <button
                aria-label="Close thread"
                style={styles.closeButton}
                onClick={() => setThreadMessage(null)}
              >
                ×
              </button>
            </header>

            <div style={styles.threadOriginal}>
              <strong>{threadMessage.senderName}</strong>
              <p>{threadMessage.text}</p>
            </div>

            <div style={styles.threadReplies}>
              {threadReplies.map((reply) => (
                <div
                  key={reply.id}
                  data-testid="thread-reply"
                  style={styles.threadReply}
                >
                  <strong>{reply.senderName}</strong>
                  <p>{reply.text}</p>
                  <small>{formatTime(reply.createdAt)}</small>
                </div>
              ))}
              {threadReplies.length === 0 && (
                <p style={styles.subtle}>No replies yet.</p>
              )}
            </div>

            <form onSubmit={sendThreadReply} style={styles.threadComposer}>
              <input
                data-testid="thread-reply-input"
                aria-label="Write a thread reply"
                value={threadText}
                onChange={(event) => setThreadText(event.target.value)}
                placeholder="Reply to thread…"
                style={styles.messageInput}
              />
              <button
                data-testid="send-thread-reply"
                type="submit"
                style={styles.sendButton}
                disabled={!threadText.trim()}
              >
                Reply
              </button>
            </form>
          </aside>
        )}
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: 20,
    background: "#eef2f7",
    color: "#172033",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
    boxSizing: "border-box",
  },
  shell: {
    display: "flex",
    width: "100%",
    maxWidth: 1440,
    height: "min(900px, calc(100vh - 40px))",
    minHeight: 620,
    margin: "0 auto",
    overflow: "hidden",
    border: "1px solid #e2e8f0",
    borderRadius: 18,
    background: "#fff",
    boxShadow: "0 16px 50px rgba(15, 23, 42, .08)",
  },
  sidebar: {
    width: 310,
    minWidth: 250,
    display: "flex",
    flexDirection: "column",
    borderRight: "1px solid #e8edf4",
    background: "#fbfcfe",
  },
  sidebarHeader: {
    padding: "24px 20px 18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { fontSize: 21, fontWeight: 800, letterSpacing: "-.7px" },
  subtle: { color: "#8792a5", fontSize: 12, marginTop: 4 },
  avatar: {
    width: 36,
    height: 36,
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    color: "#fff",
    background: "#5965d8",
    fontWeight: 700,
  },
  searchWrap: { padding: "0 16px 20px" },
  search: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 13px",
    border: "1px solid #e4e9f1",
    borderRadius: 9,
    outline: "none",
    background: "#fff",
  },
  sectionLabel: {
    padding: "0 20px 10px",
    color: "#a1aaba",
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: 1.2,
  },
  conversationList: { overflowY: "auto", flex: 1 },
  conversation: {
    width: "100%",
    padding: "13px 16px",
    display: "flex",
    gap: 11,
    textAlign: "left",
    border: 0,
    borderLeft: "3px solid transparent",
    background: "transparent",
    cursor: "pointer",
    color: "inherit",
  },
  activeConversation: {
    borderLeft: "3px solid #5965d8",
    background: "#f0f2ff",
  },
  conversationAvatar: {
    flexShrink: 0,
    width: 39,
    height: 39,
    display: "grid",
    placeItems: "center",
    borderRadius: 12,
    background: "#e5e9ff",
    color: "#5965d8",
    fontWeight: 800,
  },
  conversationInfo: { minWidth: 0, flex: 1 },
  conversationTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: 8,
    fontSize: 13,
  },
  time: { color: "#a1aaba", fontSize: 10, whiteSpace: "nowrap" },
  conversationBottom: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  preview: {
    overflow: "hidden",
    color: "#8a95a7",
    fontSize: 11,
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
  },
  unreadBadge: {
    minWidth: 18,
    height: 18,
    display: "grid",
    placeItems: "center",
    borderRadius: 20,
    color: "#fff",
    background: "#5965d8",
    fontSize: 10,
    fontWeight: 700,
  },
  sidebarFooter: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: 18,
    borderTop: "1px solid #e8edf4",
    color: "#778397",
    fontSize: 11,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: "50%",
    display: "inline-block",
    background: "#16a34a",
  },
  chatPanel: {
    minWidth: 0,
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  chatHeader: {
    minHeight: 76,
    padding: "0 24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottom: "1px solid #edf0f5",
  },
  chatTitle: { margin: 0, fontSize: 16, fontWeight: 750 },
  headerActions: { display: "flex", alignItems: "center", gap: 14 },
  connection: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontSize: 11,
    fontWeight: 650,
  },
  secondaryButton: {
    padding: "8px 10px",
    border: "1px solid #e4e8f0",
    borderRadius: 8,
    background: "#fff",
    color: "#596579",
    cursor: "pointer",
    fontSize: 11,
  },
  messageList: {
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    padding: "22px 24px",
    background: "#fff",
  },
  messageRow: {
    display: "flex",
    alignItems: "flex-end",
    gap: 9,
    marginBottom: 14,
  },
  messageAvatar: {
    width: 27,
    height: 27,
    flexShrink: 0,
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    background: "#edf0ff",
    color: "#5965d8",
    fontSize: 10,
    fontWeight: 800,
  },
  messageBubble: {
    maxWidth: "75%",
    padding: "11px 13px 8px",
    border: "1px solid #edf0f5",
    borderRadius: "13px 13px 13px 4px",
    background: "#f7f8fb",
    fontSize: 12,
    lineHeight: 1.5,
    overflowWrap: "anywhere",
  },
  ownBubble: {
    borderColor: "#dfe3ff",
    borderRadius: "13px 13px 4px 13px",
    background: "#f0f2ff",
  },
  senderName: {
    display: "block",
    marginBottom: 4,
    color: "#5965d8",
    fontSize: 10,
  },
  messageMeta: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 5,
    color: "#9aa4b4",
    fontSize: 9,
  },
  messageAttachments: { marginTop: 7 },
  fileChip: {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    margin: "3px 4px 3px 0",
    padding: "5px 8px",
    border: "1px solid #e1e6ef",
    borderRadius: 7,
    background: "#fff",
    color: "#596579",
    fontSize: 10,
  },
  messageActions: { marginTop: 5, textAlign: "right" },
  textButton: {
    padding: 0,
    border: 0,
    background: "transparent",
    color: "#6671cf",
    fontSize: 10,
    cursor: "pointer",
  },
  retryButton: {
    marginTop: 5,
    padding: "4px 8px",
    border: 0,
    borderRadius: 5,
    background: "#fee2e2",
    color: "#b91c1c",
    cursor: "pointer",
    fontSize: 10,
  },
  unreadBoundary: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    margin: "12px 0 20px",
    color: "#5965d8",
    fontSize: 10,
  },
  typing: {
    minHeight: 20,
    padding: "0 24px",
    color: "#8994a7",
    fontSize: 10,
  },
  composer: {
    padding: "12px 20px 18px",
    borderTop: "1px solid #edf0f5",
  },
  attachmentList: { marginBottom: 8 },
  composerRow: { display: "flex", alignItems: "center", gap: 9 },
  attachButton: {
    width: 37,
    height: 37,
    display: "grid",
    placeItems: "center",
    border: "1px solid #e4e8f0",
    borderRadius: 9,
    color: "#6671cf",
    cursor: "pointer",
    fontSize: 20,
  },
  messageInput: {
    minWidth: 0,
    flex: 1,
    padding: "11px 13px",
    border: "1px solid #e4e8f0",
    borderRadius: 9,
    outline: "none",
    font: "inherit",
    fontSize: 12,
  },
  sendButton: {
    padding: "11px 17px",
    border: 0,
    borderRadius: 9,
    background: "#5965d8",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 11,
  },
  removeFile: {
    border: 0,
    background: "transparent",
    color: "#8792a5",
    cursor: "pointer",
  },
  threadPanel: {
    width: 290,
    minWidth: 250,
    display: "flex",
    flexDirection: "column",
    borderLeft: "1px solid #e8edf4",
    background: "#fcfcfe",
  },
  threadHeader: {
    padding: "20px 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottom: "1px solid #edf0f5",
    fontSize: 13,
  },
  closeButton: {
    border: 0,
    background: "transparent",
    color: "#8792a5",
    fontSize: 22,
    cursor: "pointer",
  },
  threadOriginal: {
    margin: 14,
    padding: 12,
    borderRadius: 9,
    background: "#f0f2ff",
    fontSize: 11,
  },
  threadReplies: { flex: 1, overflowY: "auto", padding: "0 14px" },
  threadReply: {
    marginBottom: 10,
    padding: 10,
    border: "1px solid #edf0f5",
    borderRadius: 8,
    background: "#fff",
    fontSize: 11,
  },
  threadComposer: {
    display: "flex",
    gap: 6,
    padding: 12,
    borderTop: "1px solid #edf0f5",
  },
};

export { App };
