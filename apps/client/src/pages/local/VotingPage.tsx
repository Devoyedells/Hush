import { useState } from "react";
import { ArrowRight, EyeOff } from "lucide-react";
import { Navigate, useNavigate } from "react-router";
import { readGame, writeGame } from "../../game/local-game";
export function VotingPage() {
  const loaded = readGame();
  const navigate = useNavigate();
  const [voterIndex, setVoterIndex] = useState(0);
  if (!loaded) return <Navigate to="/local/setup" replace />;
  const game = loaded;
  const voter = game.players[voterIndex];
  function cast(targetId: string) {
    game.votes[voter.id] = targetId;
    if (voterIndex + 1 < game.players.length) {
      writeGame(game);
      setVoterIndex(voterIndex + 1);
      return;
    }
    const counts: Record<string, number> = Object.fromEntries(
      game.players.map((p) => [p.id, 0]),
    );
    Object.values(game.votes).forEach(
      (id) => (counts[id] = (counts[id] || 0) + 1),
    );
    const accused = [...game.players]
      .sort((a, b) => counts[b.id] - counts[a.id])
      .slice(0, game.spyCount)
      .filter((p) => counts[p.id] > 0)
      .map((p) => p.id);
    const caught = game.spyIds.filter((id) => accused.includes(id));
    const correctGuessers = game.players.filter(
      (p) =>
        !game.spyIds.includes(p.id) && game.spyIds.includes(game.votes[p.id]),
    );
    const correctGuessPoints = correctGuessers.length === 1 ? 1 : 2;
    game.players = game.players.map((p) => ({
      ...p,
      score:
        p.score +
        (game.spyIds.includes(p.id)
          ? caught.includes(p.id)
            ? 0
            : 2
          : correctGuessers.some((correct) => correct.id === p.id)
            ? correctGuessPoints
            : 0),
    }));
    game.result = { caught, counts };
    writeGame(game);
    navigate("/local/result");
  }
  return (
    <section className="animate-page-enter flex flex-1 flex-col justify-center py-8 text-center">
      <div className="text-[10px] font-extrabold tracking-[.16em] text-primary">
        SECRET BALLOT · PLAYER {voterIndex + 1} OF {game.players.length}
      </div>
      <h1 className="mt-4 text-4xl font-extrabold">
        Who is your
        <br />
        <em className="font-serif font-semibold text-primary">suspect?</em>
      </h1>
      <p className="mx-auto mt-3 max-w-xs text-sm text-base-content/70">
        Pass the device to {voter.name}. Choose one player.
      </p>
      <div className="my-5 grid gap-2">
        {game.players
          .filter((p) => p.id !== voter.id)
          .map((player) => (
            <button
              key={player.id}
              className="btn h-14 justify-start gap-3 border border-base-content/10 bg-base-200"
              onClick={() => cast(player.id)}
            >
              <span className="avatar placeholder">
                <span className="grid size-8 place-items-center rounded-full bg-base-300 text-primary">
                  {player.name[0]}
                </span>
              </span>
              <strong>{player.name}</strong>
              {game.suspects.includes(player.id) && (
                <span className="badge badge-secondary badge-sm ml-auto">
                  SUSPECT
                </span>
              )}
              <ArrowRight size={17} className="ml-auto text-primary" />
            </button>
          ))}
      </div>
      <div className="flex items-center justify-center gap-2 text-[10px] text-base-content/50">
        <EyeOff size={14} /> Votes stay private until everyone votes.
      </div>
    </section>
  );
}
