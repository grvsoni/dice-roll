import { useCallback, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { DiceScene } from "./DiceScene";

type Roll = {
  dice: number[];
  sum: number;
};

export function App() {
  const [count, setCount] = useState(2);
  const [rolling, setRolling] = useState(false);
  const [activeCount, setActiveCount] = useState(0);
  const [sceneKey, setSceneKey] = useState(0);
  const [roll, setRoll] = useState<Roll | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState("");

  const busy = rolling || (activeCount > 0 && roll === null && !invalid);

  async function onRoll() {
    const n = Math.min(10, Math.max(1, Math.trunc(count)));
    setCount(n);
    setRolling(true);
    setRoll(null);
    setInvalid(false);
    setError("");
    try {
      const response = await fetch("/api/roll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: n }),
      });
      if (!response.ok) throw new Error(`Roll failed (${response.status})`);
      setActiveCount(n);
      setSceneKey((key) => key + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Roll failed");
    } finally {
      setRolling(false);
    }
  }

  const onSettled = useCallback((faces: number[], stacked: boolean) => {
    if (stacked) {
      setInvalid(true);
      return;
    }
    setRoll({ dice: faces, sum: faces.reduce((total, face) => total + face, 0) });
  }, []);

  return (
    <div className="app">
      <section className="pane controls">
        <h1>Dice</h1>
        <label>
          Number of dice
          <input
            type="number"
            min={1}
            max={10}
            value={count}
            onChange={(event) => setCount(Number(event.target.value))}
          />
        </label>
        <button type="button" onClick={onRoll} disabled={busy || !Number.isFinite(count)}>
          Roll
        </button>
        {error ? <p className="error">{error}</p> : null}
        <p className="hint">Pick 1 to 10, then roll. After the dice rest, the face toward the ceiling is counted.</p>
      </section>
      <section className="pane stage">
        <Canvas shadows camera={{ position: [0, 5.2, 6.4], fov: 38 }}>
          <color attach="background" args={["#0c0e13"]} />
          {activeCount > 0 ? (
            <DiceScene key={sceneKey} count={activeCount} onSettled={onSettled} />
          ) : null}
        </Canvas>
      </section>
      <section className="pane result">
        <h2>Result</h2>
        {invalid ? (
          <p className="error">Invalid roll. A die did not land flat on the table. Roll again.</p>
        ) : roll ? (
          <>
            <ol className="faces">
              {roll.dice.map((face, index) => (
                <li key={index}>Die {index + 1}: {face}</li>
              ))}
            </ol>
            <div className="sum">{roll.sum}</div>
          </>
        ) : (
          <p className="empty">{activeCount > 0 ? "Rolling…" : "No roll yet."}</p>
        )}
      </section>
    </div>
  );
}
