import { useState } from "react";
import type { NbaGameRecord, NbaPlayerProjection } from "./types";
import { formatStartTime, formatOdds } from "./format";
import { MovementBadge } from "./MovementBadge";

// ─── helpers ─────────────────────────────────────────────────────────────────

function shortName(full: string): string {
  const parts = full.trim().split(" ");
  if (parts.length < 2) return full;
  return `${parts[0]![0]}. ${parts.slice(1).join(" ")}`;
}
function fmtProj(n: number): string { return n.toFixed(1); }
function fmtProb(n: number): string { return `${Math.round(n * 100)}%`; }

// ─── Player stat tiles ──────────────────────────────────────────────────────
//
// Each tile shows: season avg/game (proj) · P(meets/beats that avg tonight)
// Probability uses Poisson model: P(X >= ceil(proj)) — see poissonAtLeast() in
// backend/src/lib/probability.ts for the full reasoning.

function StatTile({ label, proj, prob }: { label: string; proj: number; prob: number }) {
  const pct = Math.round(prob * 100);
  const tier = pct >= 50 ? "prob-high" : pct >= 30 ? "prob-mid" : "prob-low";
  return (
    <div className={`stat-tile ${tier}`}>
      <span className="tile-num">{fmtProj(proj)}</span>
      <span className="tile-lbl">{label}</span>
      <span className={`tile-prob ${tier}`}>{fmtProb(prob)}</span>
    </div>
  );
}

function RosterTiles({ players, side }: { players: NbaPlayerProjection[]; side: "home" | "away" }) {
  return (
    <>
      {players.map((p) => {
        const hotReal = p.actualPts > 0 || p.actualAst > 0 || p.actualReb > 0 || p.actual3PM > 0;
        const hotSim  = !hotReal && (p.simTodayPts > 0 || p.simTodayAst > 0 || p.simTodayReb > 0 || p.simToday3PM > 0);
        return (
          <div className="player-tile-group" key={p.id}>
            <div className="tile-row">
              <div className={`tile-player-name tile-player-name--${side}`}>
                {shortName(p.name)}
                <span className="tile-pos">{p.position}</span>
              </div>
              <div className="stat-tiles">
                <StatTile label="PTS" proj={p.projPts} prob={p.probPts} />
                <StatTile label="AST" proj={p.projAst} prob={p.probAst} />
                <StatTile label="REB" proj={p.projReb} prob={p.probReb} />
                <StatTile label="3PM" proj={p.proj3PM} prob={p.prob3PM} />
              </div>
            </div>
            {hotReal && (
              <span className="today-line" title="Real box-score stats for tonight's actual game">
                {[
                  p.actualPts  > 0 ? `${p.actualPts}PTS`  : null,
                  p.actualAst  > 0 ? `${p.actualAst}AST`  : null,
                  p.actualReb  > 0 ? `${p.actualReb}REB`  : null,
                  p.actual3PM  > 0 ? `${p.actual3PM}3PM`  : null,
                ].filter(Boolean).join(" ")}
              </span>
            )}
            {hotSim && (
              <span className="today-line today-line--sim" title="Simulated -- matchup is a synthetic daily pairing, not a real game">
                {[
                  p.simTodayPts  > 0 ? `${p.simTodayPts}PTS`  : null,
                  p.simTodayAst  > 0 ? `${p.simTodayAst}AST`  : null,
                  p.simTodayReb  > 0 ? `${p.simTodayReb}REB`  : null,
                  p.simToday3PM  > 0 ? `${p.simToday3PM}3PM`  : null,
                ].filter(Boolean).join(" ")} (sim)
              </span>
            )}
          </div>
        );
      })}
    </>
  );
}

// Roster is split into two labeled groups so bench contributions are never
// mistaken for starting-five projections at a glance.
function RosterDetail({ roster, side }: { roster: NbaPlayerProjection[]; side: "home" | "away" }) {
  if (roster.length === 0) {
    return <div className="lineup-not-posted">Roster not available</div>;
  }
  const starters = roster.filter((p) => p.role === "Starter");
  const bench = roster.filter((p) => p.role === "Bench");
  return (
    <div>
      {starters.length > 0 && <div className="tile-group-heading tile-group-heading--starter">Starters</div>}
      <RosterTiles players={starters} side={side} />
      {bench.length > 0 && <div className="tile-group-heading tile-group-heading--bench">Bench</div>}
      <RosterTiles players={bench} side={side} />
    </div>
  );
}

// ─── Odds row ─────────────────────────────────────────────────────────────────

function BookRow({ game, book }: { game: NbaGameRecord; book: "FanDuel" | "DraftKings" }) {
  const line = game.lines.find((l) => l.book === book);
  return (
    <tr>
      <td className="book-name">{book}</td>
      <td>{formatOdds(line?.homeOdds ?? null)}</td>
      <td>{formatOdds(line?.awayOdds ?? null)}</td>
      <td><MovementBadge current={line?.homeImpliedFair ?? null} prev={line?.prevHomeImpliedFair ?? null} /></td>
      <td><MovementBadge current={line?.awayImpliedFair ?? null} prev={line?.prevAwayImpliedFair ?? null} /></td>
    </tr>
  );
}

// ─── Full card ────────────────────────────────────────────────────────────────

export function NbaGameCard({ game }: { game: NbaGameRecord }) {
  const inProgress = game.status === "Live";
  const isFinal    = game.status === "Final";
  const [expanded, setExpanded] = useState(false);
  const rosterCount = game.awayRoster.length + game.homeRoster.length;

  return (
    <div className="game-card">

      {/* Matchup header */}
      <div className="game-card-header">
        <div className="matchup">
          <span className="team">{game.away.name}</span>
          <span className="at">@</span>
          <span className="team">{game.home.name}</span>
        </div>
        <div className="status-col">
          <div className={`status status-${game.status.toLowerCase()}`}>
            {isFinal || inProgress
              ? `${game.status}${game.awayScore !== undefined && game.homeScore !== undefined
                  ? ` — ${game.awayScore}-${game.homeScore}` : ""}`
              : formatStartTime(game.gameDate)}
          </div>
          {inProgress && game.liveClock && <div className="live-count">{game.liveClock}</div>}
          {game.statsSanityWarning && (
            <div className="sanity-warning" title={game.statsSanityWarning}>⚠ data check</div>
          )}
        </div>
      </div>

      {/* Rosters */}
      <section className="card-section">
        <div className="section-label">
          Roster — Projected Stats
          <span className="section-note"> — avg/game · P(meets/beats avg tonight)</span>
        </div>
        <button
          type="button"
          className={`detail-toggle ${expanded ? "detail-toggle--open" : ""}`}
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
        >
          <span className="chev">▶</span>
          {expanded ? "Hide player projections" : `Show player projections (${rosterCount})`}
        </button>
        {expanded && (
          <div className="lineups-row">
            <div className="lineup-side">
              <div className="side-tag side-tag--away">{game.away.name}</div>
              <RosterDetail roster={game.awayRoster} side="away" />
            </div>
            <div className="lineup-divider" />
            <div className="lineup-side">
              <div className="side-tag side-tag--home">{game.home.name}</div>
              <RosterDetail roster={game.homeRoster} side="home" />
            </div>
          </div>
        )}
      </section>

      {/* Moneyline odds — licensed feed (The Odds API), FanDuel + DraftKings by name */}
      <section className="card-section">
        <div className="section-label">Moneyline Odds</div>
        <table className="odds-table">
          <thead>
            <tr>
              <th>Book</th><th>Home ML</th><th>Away ML</th>
              <th>Home Fair%</th><th>Away Fair%</th>
            </tr>
          </thead>
          <tbody>
            <BookRow game={game} book="FanDuel" />
            <BookRow game={game} book="DraftKings" />
          </tbody>
        </table>
      </section>

      <div className="summary-row">
        <div className="summary-block">
          <span className="summary-label">Consensus (de-vigged avg)</span>
          <span className="summary-value">
            {game.home.name}&nbsp;<MovementBadge current={game.consensus.homeWinPct} prev={game.consensus.prevHomeWinPct} />&nbsp;|&nbsp;
            {game.away.name}&nbsp;<MovementBadge current={game.consensus.awayWinPct} prev={game.consensus.prevAwayWinPct} />
          </span>
        </div>
      </div>

    </div>
  );
}
