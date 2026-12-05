import { useMemo, useState } from "react";

const PARTICIPANTS = [
  { id: "ava", name: "Ava" },
  { id: "noah", name: "Noah" },
  { id: "mia", name: "Mia" },
  { id: "ethan", name: "Ethan" },
];

const styles = {
  page: {
    maxWidth: 900,
    margin: "32px auto",
    padding: 24,
    fontFamily: "Arial, sans-serif",
    color: "#202938",
  },
  panel: {
    border: "1px solid #dce2ea",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    background: "#fff",
  },
  field: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: 11,
    marginTop: 7,
    marginBottom: 14,
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    fontSize: 14,
  },
  button: {
    padding: "10px 15px",
    border: 0,
    borderRadius: 7,
    background: "#2457c5",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 600,
  },
  secondaryButton: {
    padding: "9px 13px",
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    background: "#fff",
    color: "#263449",
    cursor: "pointer",
  },
  muted: { color: "#64748b", fontSize: 14 },
  error: { color: "#b42318", fontSize: 14, marginTop: 8 },
  success: { color: "#18794e", fontSize: 14, marginTop: 8 },
};

export function App() {
  const [polls, setPolls] = useState([]);
  const [activePollId, setActivePollId] = useState(null);
  const [question, setQuestion] = useState("");
  const [optionsText, setOptionsText] = useState("");
  const [createError, setCreateError] = useState("");
  const [selectedParticipant, setSelectedParticipant] = useState("ava");
  const [selectedOption, setSelectedOption] = useState("");
  const [voteFeedback, setVoteFeedback] = useState("");

  const activePoll = useMemo(
    () => polls.find((poll) => poll.id === activePollId) ?? null,
    [polls, activePollId],
  );

  const participant = PARTICIPANTS.find(
    (item) => item.id === selectedParticipant,
  );

  const participantHasVoted = Boolean(activePoll?.votes[selectedParticipant]);

  function createPoll(event) {
    event.preventDefault();
    setCreateError("");

    const cleanQuestion = question.trim();
    const options = optionsText
      .split("\n")
      .map((option) => option.trim())
      .filter(Boolean);

    const uniqueOptions = [
      ...new Set(options.map((option) => option.toLowerCase())),
    ];

    if (!cleanQuestion) {
      setCreateError("Enter a poll question.");
      return;
    }

    if (options.length < 2) {
      setCreateError("Add at least two answer options.");
      return;
    }

    if (uniqueOptions.length !== options.length) {
      setCreateError("Answer options must be unique.");
      return;
    }

    const pollId = `poll-${polls.length + 1}`;
    const newPoll = {
      id: pollId,
      question: cleanQuestion,
      options: options.map((label, index) => ({
        id: `option-${index}`,
        label,
      })),
      status: "open",
      votes: {},
    };

    setPolls((current) => [...current, newPoll]);
    setActivePollId(pollId);
    setQuestion("");
    setOptionsText("");
    setSelectedOption("");
    setVoteFeedback("");
  }

  function submitVote(event) {
    event.preventDefault();
    setVoteFeedback("");

    if (!activePoll) return;

    if (activePoll.status !== "open") {
      setVoteFeedback("This poll is closed.");
      return;
    }

    if (activePoll.votes[selectedParticipant]) {
      setVoteFeedback("You have already voted in this poll.");
      return;
    }

    if (!activePoll.options.some((option) => option.id === selectedOption)) {
      setVoteFeedback("Select an answer before submitting.");
      return;
    }

    setPolls((current) =>
      current.map((poll) => {
        if (poll.id !== activePoll.id) return poll;

        return {
          ...poll,
          votes: {
            ...poll.votes,
            [selectedParticipant]: selectedOption,
          },
        };
      }),
    );

    setVoteFeedback("Your vote has been submitted.");
  }

  function closePoll() {
    if (!activePoll || activePoll.status !== "open") return;

    setPolls((current) =>
      current.map((poll) =>
        poll.id === activePoll.id ? { ...poll, status: "closed" } : poll,
      ),
    );

    setVoteFeedback("This poll is now closed.");
  }

  function selectPoll(pollId) {
    setActivePollId(pollId);
    setSelectedOption("");
    setVoteFeedback("");
  }

  const totalVotes = activePoll ? Object.keys(activePoll.votes).length : 0;

  return (
    <main style={styles.page}>
      <header style={{ marginBottom: 24 }}>
        <p style={{ ...styles.muted, marginBottom: 6 }}>AUDIENCE ENGAGEMENT</p>
        <h1 style={{ margin: "0 0 8px" }}>Live Polling</h1>
        <p style={styles.muted}>
          Create polls, collect audience responses, and follow results live.
        </p>
      </header>

      <section style={styles.panel}>
        <h2 style={{ marginTop: 0 }}>Create a poll</h2>

        <form data-testid="create-poll-form" onSubmit={createPoll}>
          <label htmlFor="poll-question">Question</label>
          <input
            id="poll-question"
            data-testid="poll-question-input"
            style={styles.field}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="What would you like to ask?"
          />

          <label htmlFor="poll-options">Answer options</label>
          <textarea
            id="poll-options"
            data-testid="poll-options-input"
            style={{ ...styles.field, minHeight: 110, resize: "vertical" }}
            value={optionsText}
            onChange={(event) => setOptionsText(event.target.value)}
            placeholder={"One option per line\nOption A\nOption B"}
          />

          <button type="submit" data-testid="create-poll" style={styles.button}>
            Create poll
          </button>

          {createError && (
            <p role="alert" data-testid="poll-error" style={styles.error}>
              {createError}
            </p>
          )}
        </form>
      </section>

      <section style={styles.panel}>
        <h2 style={{ marginTop: 0 }}>Your polls</h2>

        <div data-testid="poll-list">
          {polls.length === 0 ? (
            <p style={styles.muted}>No polls created yet.</p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {polls.map((poll) => (
                <button
                  key={poll.id}
                  type="button"
                  data-testid={`poll-tab-${poll.id}`}
                  aria-pressed={activePollId === poll.id}
                  onClick={() => selectPoll(poll.id)}
                  style={{
                    ...styles.secondaryButton,
                    borderColor:
                      activePollId === poll.id ? "#2457c5" : "#cbd5e1",
                    background: activePollId === poll.id ? "#eff4ff" : "#fff",
                  }}
                >
                  {poll.question}
                  {" · "}
                  {poll.status}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {activePoll && (
        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <p style={styles.muted}>CURRENT POLL</p>
              <h2
                data-testid="active-poll-question"
                style={{ margin: "0 0 8px" }}
              >
                {activePoll.question}
              </h2>
              <span
                data-testid="poll-status"
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: activePoll.status === "open" ? "#18794e" : "#64748b",
                }}
              >
                {activePoll.status.toUpperCase()}
              </span>
            </div>

            {activePoll.status === "open" && (
              <button
                type="button"
                data-testid="close-poll"
                onClick={closePoll}
                style={{
                  ...styles.secondaryButton,
                  color: "#b42318",
                }}
              >
                Close poll
              </button>
            )}
          </div>

          <div style={{ marginTop: 20 }}>
            <label htmlFor="participant">Audience participant</label>
            <select
              id="participant"
              data-testid="participant-selector"
              style={styles.field}
              value={selectedParticipant}
              onChange={(event) => {
                setSelectedParticipant(event.target.value);
                setSelectedOption("");
                setVoteFeedback("");
              }}
            >
              {PARTICIPANTS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <form data-testid="vote-form" onSubmit={submitVote}>
            <fieldset
              disabled={activePoll.status !== "open" || participantHasVoted}
              style={{ border: 0, padding: 0, margin: 0 }}
            >
              <legend style={{ fontWeight: 700, marginBottom: 12 }}>
                Choose your answer
              </legend>

              <div style={{ display: "grid", gap: 10 }}>
                {activePoll.options.map((option, index) => (
                  <label
                    key={option.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      border: "1px solid #dce2ea",
                      borderRadius: 8,
                      padding: 12,
                    }}
                  >
                    <input
                      type="radio"
                      name="poll-answer"
                      data-testid={`vote-option-${index}`}
                      value={option.id}
                      checked={selectedOption === option.id}
                      onChange={() => setSelectedOption(option.id)}
                    />
                    {option.label}
                  </label>
                ))}
              </div>

              <button
                type="submit"
                data-testid="submit-vote"
                disabled={
                  activePoll.status !== "open" ||
                  participantHasVoted ||
                  !selectedOption
                }
                style={{
                  ...styles.button,
                  marginTop: 16,
                  opacity:
                    activePoll.status !== "open" ||
                    participantHasVoted ||
                    !selectedOption
                      ? 0.55
                      : 1,
                  cursor:
                    activePoll.status !== "open" ||
                    participantHasVoted ||
                    !selectedOption
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                Submit vote
              </button>
            </fieldset>

            {voteFeedback && (
              <p
                role="status"
                data-testid="vote-feedback"
                style={
                  voteFeedback === "Your vote has been submitted."
                    ? styles.success
                    : styles.error
                }
              >
                {voteFeedback}
              </p>
            )}

            {participantHasVoted && (
              <p style={styles.success}>
                {participant?.name} has already voted in this poll.
              </p>
            )}

            {activePoll.status === "closed" && (
              <p style={styles.muted}>Voting is closed for this poll.</p>
            )}
          </form>

          <div
            data-testid="poll-results"
            style={{
              marginTop: 28,
              borderTop: "1px solid #e2e8f0",
              paddingTop: 20,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              <h3 style={{ margin: 0 }}>Live results</h3>
              <span style={styles.muted}>
                {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
              </span>
            </div>

            <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
              {activePoll.options.map((option, index) => {
                const count = Object.values(activePoll.votes).filter(
                  (vote) => vote === option.id,
                ).length;
                const percentage =
                  totalVotes === 0 ? 0 : Math.round((count / totalVotes) * 100);

                return (
                  <div key={option.id}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        marginBottom: 7,
                      }}
                    >
                      <strong>{option.label}</strong>
                      <span style={styles.muted}>
                        <span data-testid={`result-count-${index}`}>
                          {count}
                        </span>
                        {" · "}
                        <span data-testid={`result-percentage-${index}`}>
                          {percentage}%
                        </span>
                      </span>
                    </div>

                    <div
                      style={{
                        height: 10,
                        borderRadius: 10,
                        background: "#e8edf5",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${percentage}%`,
                          background: "#2457c5",
                          borderRadius: 10,
                          transition: "width 180ms ease",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
