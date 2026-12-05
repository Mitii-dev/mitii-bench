# Live Audience Polling

Build a collaborative live polling interface in React. Users must be able to create polls, collect audience votes, prevent duplicate submissions, and see aggregate results update immediately when votes are submitted.

## Requirements

1. Allow users to create multiple polls.
2. Each poll must have:
   - A question.
   - At least two answer options.
   - An open or closed status.
3. Validate poll creation:
   - The question cannot be empty.
   - At least two non-empty, unique options are required.
4. Display all created polls and allow users to select a poll.
5. Provide an audience participant selector with these participants:
   - Ava
   - Noah
   - Mia
   - Ethan
6. Allow the selected participant to submit one vote per poll.
7. Prevent duplicate submissions by the same participant for the same poll.
8. A participant may vote in different polls independently.
9. Update aggregate vote counts and percentages immediately after each successful submission.
10. Allow the poll creator to close an open poll.
11. Closed polls must reject new votes and display their existing results.
12. Display an appropriate message when a participant has already voted or when a poll is closed.

## Behavior

- Initially, show the poll creation form and an empty poll list.
- Creating a valid poll adds it to the poll list and selects it.
- Selecting a poll displays its question, options, status, and current results.
- Selecting an audience participant allows that participant to vote.
- After a successful vote, update the aggregate counts and percentages without refreshing the page.
- Once a participant has voted in a poll, prevent another submission from that participant.
- Switching to another participant must not remove or overwrite previous votes.
- Switching polls must preserve each poll's independent votes.
- Closing a poll prevents further submissions but preserves its results.
- Invalid poll creation must display a validation message and must not create a poll.

## Interface

Use these required test IDs:

- `create-poll-form`
- `poll-question-input`
- `poll-options-input`
- `create-poll`
- `poll-error`
- `poll-list`
- `poll-tab-{pollId}`
- `active-poll-question`
- `poll-status`
- `participant-selector`
- `vote-form`
- `vote-option-{optionIndex}`
- `submit-vote`
- `vote-feedback`
- `poll-results`
- `result-count-{optionIndex}`
- `result-percentage-{optionIndex}`
- `close-poll`

Implement the interface in `src/App.jsx`. Use React state; no backend or third-party packages are required.
