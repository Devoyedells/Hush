import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Users, Wifi } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  addLocalDevicePlayer,
  apiBaseUrl,
  apiFetch,
  getSession,
  readLocalDevicePlayers,
  refreshSession,
  saveSession,
  type LocalDevicePlayer,
  type Session,
} from "../../lib/api";
import { readSavedLocalNames, rememberLocalName } from "../../game/local-roster";

export function LocalWifiPage() {
  const [session, setSession] = useState<Session | null>(getSession);
  const [name, setName] = useState(() => getSession()?.user.name || "");
  const [code, setCode] = useState("");
  const [activeRoomCode, setActiveRoomCode] = useState("");
  const [sharedPlayerName, setSharedPlayerName] = useState("");
  const [devicePlayers, setDevicePlayers] = useState<LocalDevicePlayer[]>(readLocalDevicePlayers);
  const [savedNames, setSavedNames] = useState(readSavedLocalNames);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const syncSession = () => {
      const current = getSession();
      setSession(current);
      if (current) setName(current.user.name);
    };
    window.addEventListener("hush-session-change", syncSession);
    if (!getSession())
      void refreshSession().then((restored) => {
        if (restored) {
          setSession(restored);
          setName(restored.user.name);
        }
      });
    return () => window.removeEventListener("hush-session-change", syncSession);
  }, []);

  useEffect(() => {
    const inviteCode = searchParams.get("room");
    if (inviteCode) setCode(inviteCode.toUpperCase().slice(0, 8));
  }, [searchParams]);

  async function ensureLocalProfile(): Promise<Session> {
    const displayName = name.trim();
    if (!displayName) throw new Error("Enter a display name to continue.");
    const existing = getSession();
    if (!existing?.user.isLocal) {
      const response = await fetch(`${apiBaseUrl}/api/auth/local`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XmlHttpRequest",
        },
        credentials: "include",
        body: JSON.stringify({ displayName }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Could not create a local profile.");
      saveSession(body as Session);
      setSession(body as Session);
      return body as Session;
    }

    if (existing.user.name !== displayName) {
      const response = await apiFetch("auth/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XmlHttpRequest",
        },
        body: JSON.stringify({ displayName }),
      });
      const profile = await response.json();
      if (!response.ok)
        throw new Error(
          profile.message || "Could not update your display name.",
        );
      const updated = {
        ...existing,
        user: { ...existing.user, name: profile.name },
      };
      saveSession(updated);
      setSession(updated);
      return updated;
    }
    return existing;
  }

  async function ensurePlayerProfile(): Promise<Session> {
    const existing = getSession();
    if (existing && !existing.user.isLocal) {
      setSession(existing);
      setName(existing.user.name);
      return existing;
    }
    return ensureLocalProfile();
  }

  async function createSession() {
    setBusy(true);
    setError("");
    try {
      const localProfile = await ensurePlayerProfile();
      const response = await apiFetch("rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "local" }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Could not create a local session.");
      addLocalDevicePlayer(body.code, localProfile);
      rememberLocalName(localProfile.user.name);
      setSavedNames(readSavedLocalNames());
      setDevicePlayers(readLocalDevicePlayers());
      setActiveRoomCode(body.code);
      setCode(body.code);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not create a local session.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function joinSession(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const localProfile = await ensurePlayerProfile();
      const response = await apiFetch("rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Could not join this local session.");
      addLocalDevicePlayer(body.code, localProfile);
      rememberLocalName(localProfile.user.name);
      setSavedNames(readSavedLocalNames());
      setDevicePlayers(readLocalDevicePlayers());
      setActiveRoomCode(body.code);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not join this local session.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function addSharedPlayer(event: FormEvent) {
    event.preventDefault();
    const displayName = sharedPlayerName.trim();
    if (!activeRoomCode || !displayName) return;
    setBusy(true);
    setError("");
    try {
      const signInResponse = await fetch(`${apiBaseUrl}/api/auth/local`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XmlHttpRequest",
        },
        body: JSON.stringify({ displayName }),
      });
      const profile = (await signInResponse.json()) as Session & {
        message?: string;
      };
      if (!signInResponse.ok)
        throw new Error(profile.message || "Could not add this player.");
      const joinResponse = await fetch(`${apiBaseUrl}/api/rooms/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${profile.accessToken}`,
        },
        body: JSON.stringify({ code: activeRoomCode }),
      });
      const joined = await joinResponse.json();
      if (!joinResponse.ok)
        throw new Error(joined.message || "Could not join this player.");
      addLocalDevicePlayer(activeRoomCode, profile);
      rememberLocalName(displayName);
      setSavedNames(readSavedLocalNames());
      setDevicePlayers(readLocalDevicePlayers());
      setSharedPlayerName("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add this player.");
    } finally {
      setBusy(false);
    }
  }

  const canRename = Boolean(
    session?.user.isLocal && session.user.name !== name.trim(),
  );
  const localWifiReturnPath = `/local/wifi${code.trim() ? `?room=${encodeURIComponent(code.trim().toUpperCase())}` : ""}`;
  const googleSignInHref = `/online?returnTo=${encodeURIComponent(localWifiReturnPath)}`;

  return (
    <section className="animate-page-enter flex-1 py-6">
      <Link
        className="btn btn-ghost btn-sm mb-6 px-0 text-base-content/70"
        to="/local"
      >
        <ArrowLeft size={16} /> Back to local play
      </Link>
      <div className="flex items-center gap-2 text-[10px] font-extrabold tracking-[.16em] text-primary">
        <Wifi size={14} /> SAME WI-FI
      </div>
      <h1 className="mt-3 text-4xl font-extrabold leading-none">
        Local Wi-Fi
        <br />
        <em className="font-serif font-semibold text-primary">session.</em>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-base-content/70">
        Open Hush from the host device’s network address. Everyone needs to be
        on the same Wi-Fi.
      </p>
      <div className="card mt-5 border border-base-content/10 bg-base-200">
        <div className="card-body gap-3 p-4">
          <label className="form-control">
            <span className="label-text mb-1 text-xs">
              {session && !session.user.isLocal ? "Google account" : "Your local display name"}
            </span>
            <input
              className="input input-bordered"
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 20))}
              placeholder="Enter your name"
              maxLength={20}
              disabled={Boolean(session && !session.user.isLocal)}
              list="hush-saved-player-names"
            />
          </label>
          {canRename && (
            <button
              className="btn btn-outline btn-sm"
              disabled={busy}
              onClick={() => void ensureLocalProfile()}
            >
              <Check size={15} /> Save display name
            </button>
          )}
          {session?.user.isLocal && (
            <p className="text-[10px] text-base-content/55">
              Local profile: {session.user.name}
            </p>
          )}
          {session && !session.user.isLocal && (
            <p className="text-[10px] text-base-content/55">
              This Google account will join as the player added by the host.
            </p>
          )}
          {(!session || session.user.isLocal) && (
            <Link className="link link-primary text-xs" to={googleSignInHref}>
              {session ? "Sign in with Google to use your account" : "Sign in with Google to join as your account"}
            </Link>
          )}
        </div>
      </div>
      <datalist id="hush-saved-player-names">
        {savedNames.map((savedName) => (
          <option key={savedName} value={savedName} />
        ))}
      </datalist>
      <button
        className="btn btn-primary mt-4 w-full rounded-full"
        disabled={busy || !name.trim()}
        onClick={() => void createSession()}
      >
        {busy ? (
          <span className="loading loading-spinner loading-sm" />
        ) : (
          <Users size={17} />
        )}{" "}
        Host a session <ArrowRight size={17} />
      </button>
      <div className="divider my-4 text-[9px] font-bold tracking-widest text-base-content/45">
        OR JOIN A SESSION
      </div>
      <form className="join w-full" onSubmit={joinSession}>
        <input
          className="input input-bordered join-item min-w-0 flex-1 uppercase tracking-widest"
          value={code}
          onChange={(event) =>
            setCode(event.target.value.toUpperCase().slice(0, 8))
          }
          placeholder="Enter room code"
        />
        <button
          className="btn btn-primary join-item"
          disabled={busy || !name.trim() || !code.trim()}
        >
          {busy ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            "Join"
          )}
        </button>
      </form>
      {activeRoomCode && (
        <div className="card mt-5 border border-primary/30 bg-primary/5">
          <div className="card-body gap-3 p-4">
            <div className="text-[10px] font-extrabold tracking-widest text-primary">SESSION {activeRoomCode}</div>
            <p className="text-xs text-base-content/70">Add more people on this device, then open the lobby. Each person gets a private role and their own vote.</p>
            <form className="join w-full" onSubmit={addSharedPlayer}>
              <input className="input input-bordered join-item min-w-0 flex-1" value={sharedPlayerName} onChange={event => setSharedPlayerName(event.target.value.slice(0, 20))} placeholder="Another player's name" maxLength={20} list="hush-saved-player-names"/>
              <button className="btn btn-outline join-item" disabled={busy || !sharedPlayerName.trim()}>Add player</button>
            </form>
            <div className="flex flex-wrap gap-2">
              {devicePlayers.filter(player => player.roomCode === activeRoomCode).map(player => <span className="badge badge-outline" key={player.session.user.id}>{player.session.user.name}</span>)}
            </div>
            <button className="btn btn-primary w-full rounded-full" disabled={busy} onClick={() => navigate(`/room/${activeRoomCode}`)}>Open session <ArrowRight size={16}/></button>
          </div>
        </div>
      )}
      {error && <div className="alert alert-error mt-3 text-xs">{error}</div>}
      <div className="alert mt-5 border border-base-content/10 bg-base-200 text-xs">
        <Wifi size={16} className="shrink-0 text-primary" />
        <span>
          Players who join on their phones see their own role and can follow the
          live game. Suspect marks stay visible to everyone.
        </span>
      </div>
    </section>
  );
}
