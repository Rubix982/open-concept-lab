import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Island } from "./world/Island";
import { Landmarks } from "./world/Landmarks";
import { Player, enter } from "./world/Player";
import { Painterly } from "./world/Painterly";
import { PaintSurfaces } from "./world/PaintSurfaces";
import { DialoguePanel } from "./ui/DialoguePanel";
import { Hud } from "./ui/Hud";
import { useGame } from "./store";
import { choose, closeDialogue, openKnot } from "./dialogue/engine";

const SKY = "#8d9b98";

function Scene({ paint }: { paint: boolean }) {
  return (
    <>
      <color attach="background" args={[SKY]} />
      <fog attach="fog" args={[SKY, 34, 95]} />
      <hemisphereLight args={["#d3ddd6", "#6e5a44", 1.6]} />
      <directionalLight
        position={[-18, 22, 14]}
        intensity={2.6}
        color="#ffd6a8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <Island />
      <Landmarks />
      <Player />
      <PaintSurfaces />
      <Painterly enabled={paint} />
    </>
  );
}

export default function App() {
  const [paint, setPaint] = useState(true);

  useEffect(() => {
    openKnot("intro");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const game = useGame.getState();
      const key = e.key.toLowerCase();
      if (key === "escape") {
        if (game.dialogueOpen) closeDialogue();
        else if (game.notebookOpen) game.setNotebook(false);
      } else if (key === "e" && !game.dialogueOpen && game.near) {
        enter(game.near);
      } else if (key === "n" && !game.dialogueOpen) {
        game.setNotebook(!game.notebookOpen);
      } else if (key === "p") {
        setPaint((p) => !p);
      } else if (game.dialogueOpen && /^[1-9]$/.test(key)) {
        const c = game.choices[Number(key) - 1];
        if (c) choose(c);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Canvas shadows="percentage" dpr={1} gl={{ antialias: false }} camera={{ fov: 32, near: 0.5, far: 220, position: [12, 14.5, 13.5] }}>
        <Scene paint={paint} />
      </Canvas>
      <Hud />
      <DialoguePanel />
    </>
  );
}
