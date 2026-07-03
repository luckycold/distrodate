import { useEffect, useState } from "react";
import { distros } from "../core/distros";
import { finalistsFor, rankDistros } from "../core/scoring";
import { SwipeableCard } from "./SwipeableCard";
import type { MatchInput, PreferenceAnswer, Swipe, SwipeChoice, TraitKey, TrialRating } from "../core/types";

type Step = "welcome" | "speed" | "values" | "finalists" | "date" | "between-dates" | "result";

const valuePrompts: Array<{ trait: TraitKey; label: string; low: string; high: string }> = [
  { trait: "easy", label: "How much should this just work?", low: "I can struggle", high: "Be gentle" },
  { trait: "familiar", label: "How familiar should it feel?", low: "Surprise me", high: "Do not move my couch" },
  { trait: "gaming", label: "How important are games?", low: "Not the point", high: "Dealbreaker" },
  { trait: "customizable", label: "How much do you want to make it yours?", low: "Keep it simple", high: "Every detail" },
  { trait: "lowMaintenance", label: "How much patience do you have for setup drama?", low: "I like projects", high: "Absolutely not" },
];

const apiBase = window.location.origin;

const initialInput: MatchInput = {
  swipes: [],
  preferences: [],
  trials: [],
  videoMode: true,
};

const launchDate = async (distroId: string) => {
  const response = await fetch(`${apiBase}/api/date/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ distroId }),
  });

  if (!response.ok) throw new Error("Date launch failed");
  return response.json() as Promise<{ message: string }>;
};

export const App = () => {
  const [step, setStep] = useState<Step>("welcome");
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState<MatchInput>(initialInput);
  const [dateQueue, setDateQueue] = useState<string[]>([]);
  const [dateRoundIndex, setDateRoundIndex] = useState(0);
  const [dateStatus, setDateStatus] = useState("Waiting for the first real date.");

  const current = distros[index];
  const finalists = finalistsFor(input, 3);
  const results = rankDistros(input);
  const winner = results[0];
  const activeDateId = dateQueue[dateRoundIndex] ?? null;
  const activeDate = results.find((result) => result.distro.id === activeDateId);
  const datesTotal = dateQueue.length;

  const recordSwipe = (choice: SwipeChoice) => {
    const swipe: Swipe = { distroId: current.id, choice };
    setInput((state) => ({ ...state, swipes: [...state.swipes.filter((item) => item.distroId !== current.id), swipe] }));

    if (index >= distros.length - 1) {
      setStep("finalists");
      return;
    }

    setIndex((value) => value + 1);
  };

  const recordPreference = (trait: TraitKey, value: number) => {
    const answer: PreferenceAnswer = { trait, value };
    setInput((state) => ({ ...state, preferences: [...state.preferences.filter((item) => item.trait !== trait), answer] }));
  };

  const beginDateRound = async (queue: string[], roundIndex = 0) => {
    if (queue.length === 0) return;
    setDateQueue(queue);
    setDateRoundIndex(roundIndex);
    setStep("date");
    setDateStatus("SwipeOS is setting the table...");
    const distroId = queue[roundIndex];
    try {
      const result = await launchDate(distroId);
      setDateStatus(result.message);
    } catch {
      setDateStatus("The stage version is ready. VM launch is mocked until VirtualBox integration lands.");
    }
  };

  const startAllFinalistDates = () => {
    const queue = finalists.map((result) => result.distro.id);
    void beginDateRound(queue, 0);
  };

  const recordTrial = (rating: TrialRating) => {
    setInput((state) => ({ ...state, trials: [...state.trials.filter((item) => item.distroId !== rating.distroId), rating] }));

    const hasMore = dateRoundIndex < dateQueue.length - 1;
    if (hasMore) {
      setStep("between-dates");
      return;
    }
    setStep("result");
  };

  const dateNextInQueue = () => {
    const nextIndex = dateRoundIndex + 1;
    void beginDateRound(dateQueue, nextIndex);
  };

  if (new URLSearchParams(window.location.search).get("host") === "1") {
    return <HostView />;
  }

  return (
    <main className="app-shell">
      <section className="phone-frame">
        <header className="topbar">
          <h1>DistroDate</h1>
          <span className="pill">SwipeOS</span>
        </header>

        {step === "welcome" && <Welcome onStart={() => setStep("values")} />}
        {step === "speed" && current && (
          <>
            <div className="deck-progress">
              <span style={{ width: `${((index + 1) / distros.length) * 100}%` }} />
            </div>
            <SwipeableCard
              key={current.id}
              distro={current}
              nextDistro={distros[index + 1]}
              count={index + 1}
              total={distros.length}
              onSwipe={recordSwipe}
            />
          </>
        )}
        {step === "values" && <Values answers={input.preferences} onAnswer={recordPreference} onDone={() => setStep("speed")} />}
        {step === "finalists" && (
          <Finalists finalists={finalists} datedIds={input.trials.map((t) => t.distroId)} onStartDates={startAllFinalistDates} />
        )}
        {step === "date" && activeDate && (
          <DateRound
            status={dateStatus}
            name={activeDate.distro.name}
            roundLabel={`Date ${dateRoundIndex + 1} of ${datesTotal}`}
            onRate={(rating) => recordTrial({ ...rating, distroId: activeDate.distro.id })}
          />
        )}
        {step === "between-dates" && (
          <BetweenDates
            completed={dateRoundIndex + 1}
            total={datesTotal}
            nextName={results.find((r) => r.distro.id === dateQueue[dateRoundIndex + 1])?.distro.name ?? ""}
            onNext={dateNextInQueue}
          />
        )}
        {step === "result" && (
          <Result
            topThree={results.slice(0, 3)}
            onReset={() => {
              setInput(initialInput);
              setIndex(0);
              setDateQueue([]);
              setDateRoundIndex(0);
              setStep("welcome");
            }}
          />
        )}

        {step !== "speed" && (
          <footer className="footer-note">Made with AI assistance. No accounts, no cloud, no telemetry.</footer>
        )}
      </section>
    </main>
  );
};

const Welcome = ({ onStart }: { onStart: () => void }) => (
  <div className="screen hero-screen">
    <div className="burst">Find your daily driver</div>
    <h2>Swipe through the room. Short-list your matches. Then date each one for real.</h2>
    <p>
      Tell SwipeOS what you care about first, then swipe the room and go on back-to-back live dates with your short list.
    </p>
    <button className="primary" onClick={onStart}>Get started</button>
  </div>
);

const Values = ({ answers, onAnswer, onDone }: { answers: PreferenceAnswer[]; onAnswer: (trait: TraitKey, value: number) => void; onDone: () => void }) => (
  <div className="screen">
    <h2>What usually matters to you?</h2>
    <p className="subtle">SwipeOS weights your matches from this before you swipe. Fast questions — no spiral.</p>
    <div className="value-list compact">
      {valuePrompts.map((prompt) => {
        const value = answers.find((answer) => answer.trait === prompt.trait)?.value ?? 5;
        return (
          <label className="slider-card" key={prompt.trait}>
            <span>{prompt.label}</span>
            <input type="range" min="0" max="10" value={value} onChange={(event) => onAnswer(prompt.trait, Number(event.target.value))} />
            <div><small>{prompt.low}</small><small>{prompt.high}</small></div>
          </label>
        );
      })}
    </div>
    <button className="primary" onClick={onDone}>Start speed dating</button>
  </div>
);

const Finalists = ({
  finalists,
  datedIds,
  onStartDates,
}: {
  finalists: ReturnType<typeof finalistsFor>;
  datedIds: string[];
  onStartDates: () => void;
}) => (
  <div className="screen">
    <h2>Your short list</h2>
    <p className="subtle">You will go on a quick live date with each match — back to back — then SwipeOS picks your best fit.</p>
    <div className="finalist-list">
      {finalists.map((result, order) => (
        <div className="finalist-card finalist-card-static" key={result.distro.id}>
          <span className="finalist-order">Date {order + 1}</span>
          <span>{Math.round(result.score)}%</span>
          <strong>{result.distro.name}</strong>
          <small>{result.distro.tagline}</small>
          {datedIds.includes(result.distro.id) && <em className="dated-badge">Dated</em>}
        </div>
      ))}
    </div>
    <button className="primary" onClick={onStartDates}>Start the date rounds</button>
  </div>
);

const BetweenDates = ({
  completed,
  total,
  nextName,
  onNext,
}: {
  completed: number;
  total: number;
  nextName: string;
  onNext: () => void;
}) => (
  <div className="screen between-dates-screen">
    <h2>Date {completed} of {total} logged</h2>
    <p className="subtle">Next up: <strong>{nextName}</strong></p>
    <button className="primary" onClick={onNext}>Continue to next date</button>
  </div>
);

const DateRound = ({
  status,
  name,
  roundLabel,
  onRate,
}: {
  status: string;
  name: string;
  roundLabel: string;
  onRate: (rating: Omit<TrialRating, "distroId">) => void;
}) => {
  const [rating, setRating] = useState<Omit<TrialRating, "distroId">>({ comfort: 6, looks: 6, speed: 6, confusion: 4, tomorrow: 5 });
  const set = (key: keyof Omit<TrialRating, "distroId">, value: number) => setRating((state) => ({ ...state, [key]: value }));

  return (
    <div className="screen date-screen">
      <p className="round-label">{roundLabel}</p>
      <h2>{name} is at the table.</h2>
      <p className="status-card">{status}</p>
      <div className="value-list compact">
        {[
          ["comfort", "Did it feel comfortable?"],
          ["looks", "Was the vibe right?"],
          ["speed", "Did it feel quick?"],
          ["confusion", "How confusing was it?"],
          ["tomorrow", "Could you use it tomorrow?"],
        ].map(([key, label]) => (
          <label className="slider-card" key={key}>
            <span>{label}</span>
            <input type="range" min="0" max="10" value={rating[key as keyof typeof rating]} onChange={(event) => set(key as keyof typeof rating, Number(event.target.value))} />
          </label>
        ))}
      </div>
      <button className="primary" onClick={() => onRate(rating)}>Lock in the date review</button>
    </div>
  );
};

const Result = ({ topThree, onReset }: { topThree: ReturnType<typeof rankDistros>; onReset: () => void }) => {
  const winner = topThree[0];
  if (!winner) return null;

  return (
    <div className="screen result-screen">
      <p className="eyebrow">After all your dates</p>
      <h2>Top pick: {winner.distro.name}</h2>
      <div className="score-orb">{Math.round(winner.score)}%</div>
      <h3>{winner.verdict}</h3>
      <p>{winner.distro.says[0]}</p>
      <ul>
        {winner.reasons.map((reason) => <li key={reason}>{reason}</li>)}
      </ul>
      {topThree.length > 1 && (
        <div className="also-ran">
          <p className="subtle">Also on your board</p>
          {topThree.slice(1).map((result) => (
            <div className="also-ran-row" key={result.distro.id}>
              <strong>{result.distro.name}</strong>
              <span>{Math.round(result.score)}%</span>
            </div>
          ))}
        </div>
      )}
      <button className="secondary" onClick={onReset}>Run it back</button>
    </div>
  );
};

const HostView = () => {
  const [host, setHost] = useState<{ localUrl: string; networkUrl: string } | null>(null);
  const [exposureStatus, setExposureStatus] = useState("If the phone cannot connect, allow DistroDate through Windows Firewall.");
  const [isExposing, setIsExposing] = useState(false);

  useEffect(() => {
    fetch("/api/host")
      .then((response) => response.json())
      .then(setHost)
      .catch(() => setHost({ localUrl: "http://localhost:3000", networkUrl: "Check terminal for LAN URL" }));
  }, []);

  const exposePort = async () => {
    setIsExposing(true);
    setExposureStatus("Requesting Windows Firewall access. Approve the UAC prompt if it appears.");

    try {
      const response = await fetch("/api/host/expose", { method: "POST" });
      const result = (await response.json()) as { ok: boolean; message: string };
      setExposureStatus(result.message);
    } catch {
      setExposureStatus("Could not reach the local host API. If you are in dev mode, use npm start for the full host server flow.");
    } finally {
      setIsExposing(false);
    }
  };

  return (
    <main className="host-shell">
      <section className="host-card">
        <p className="eyebrow">Powered by SwipeOS</p>
        <h1>DistroDate is live</h1>
        <p>Open this from the phone on the same Wi-Fi:</p>
        <div className="url-box">{host?.networkUrl ?? "Starting local server..."}</div>
        <button className="primary host-action" disabled={isExposing} onClick={exposePort}>
          {isExposing ? "Waiting for Windows..." : "Allow Phone Access"}
        </button>
        <p className="host-status">{exposureStatus}</p>
        <small>VirtualBox launch is mocked in stage 1. The date round API is already wired for the next stage.</small>
      </section>
    </main>
  );
};
