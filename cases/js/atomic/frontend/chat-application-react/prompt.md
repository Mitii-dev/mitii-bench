# Chat Application

Build a complete chat application in React. The application must support multiple conversations, message history, threaded replies, attachments, optimistic message sending, retries, unread boundaries, typing presence, delivery/read receipts, and realtime updates.

## Runtime and implementation

- Implement the application in `src/App.jsx`.
- Use the existing React starter and its installed dependencies.
- Do not add a backend or require external services.
- Support realtime synchronization between tabs in the same browser using browser-native capabilities.
- Persist conversations and messages across page reloads.
- Keep styling inside `src/App.jsx`. Do not create separate CSS files.

## Conversation list

- Display a list of conversations with a name, latest-message preview, timestamp, and unread count.
- Selecting a conversation displays its message history.
- Highlight the active conversation.
- Update the latest-message preview and unread count when messages arrive.
- Include an empty state when a conversation has no messages.

Required test IDs:

- `chat-application`
- `conversation-list`
- `conversation-item`
- `conversation-unread-count`
- `active-conversation`

## Message history and virtualization

- Display messages in chronological order.
- Render message author, content, timestamp, attachments, and delivery state.
- Support a long message history without rendering every message at once. Use a virtualized or windowed message list.
- Preserve the correct chronological order when scrolling through older messages.
- Display an unread boundary before the first unread message.
- Mark messages as read when their conversation is opened.
- Do not show an unread boundary when there are no unread messages.

Required test IDs:

- `message-list`
- `message-item`
- `unread-boundary`
- `message-content`
- `message-status`

## Sending messages

- Provide a message composer and send action.
- Do not send empty or whitespace-only messages.
- Add a new message to the UI immediately using an optimistic state.
- Show the message as pending while delivery is unresolved.
- Transition successful messages through the appropriate delivery states.
- If sending fails, retain the message and show a retry action.
- Retrying must not create a duplicate message.
- Preserve message order when multiple messages are sent quickly.

Required test IDs:

- `message-composer`
- `send-message`
- `message-input`
- `retry-message`

## Attachments

- Allow users to select one or more files.
- Display selected filenames in the composer before sending.
- Include attachment metadata in the sent message.
- Allow users to remove a selected attachment before sending.
- Do not require uploading files to a remote service.

Required test IDs:

- `attachment-input`
- `attachment-list`
- `remove-attachment`

## Threads

- Allow a user to open a thread from an existing message.
- Display the original message and its replies.
- Allow users to add replies.
- Show the reply count on the parent message.
- Keep thread replies associated with the correct parent message.
- Thread replies must not appear as top-level messages.

Required test IDs:

- `open-thread`
- `thread-panel`
- `thread-reply-input`
- `send-thread-reply`
- `thread-reply`

## Typing presence

- Broadcast typing activity when a user is composing a message.
- Show typing indicators for other active participants.
- Clear typing indicators when the user stops typing, sends a message, or leaves the conversation.
- Expire stale typing indicators.

Required test IDs:

- `typing-indicators`

## Delivery and read receipts

- Display message delivery states such as pending, sent, delivered, and read.
- Update receipts when the corresponding state changes.
- Mark incoming messages as read when their conversation is opened.
- Keep receipt updates synchronized between browser tabs.

Required test IDs:

- `message-status`
- `read-receipts`

## Realtime updates and persistence

- Synchronize message, conversation, and receipt changes between tabs in the same browser.
- Use stable message and conversation identifiers.
- Do not duplicate a message when receiving the same realtime update more than once.
- Persist chat data so it remains available after a reload.
- Handle unavailable browser storage without crashing the application.
- Clean up event listeners, channels, and timers when the component unmounts.

## Offline and retry behavior

- Make the sending state observable.
- When sending is unavailable, retain the message and expose a retry action.
- Retrying after connectivity is restored must send the retained message exactly once.
- Do not discard the user's message or selected conversation during a temporary sending failure.

Required test IDs:

- `connection-status`
- `retry-message`

## General requirements

- Use accessible labels and semantic buttons and inputs.
- Keep the interface usable at narrow viewport widths.
- Show clear empty, pending, failed, and success states.
- Avoid duplicate messages, stale typing indicators, and updates to the wrong conversation.
- The implementation must run without a backend or external API.
