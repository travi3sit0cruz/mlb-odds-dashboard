import { useState } from "react";
import type { NflGameRecord, NflPlayerProjection } from "./types";
import { formatStartTime, formatOdds } from "./format";
import { MovementBadge } from "./MovementBadge";

// ─── helpers ─────────────────────────────────────────────────────────────────

function shortName(full: string): string {
  const parts = full.trim().split(" ");
  if (parts.length < 2) return full;
  return `${parts[0]![0]}. ${parts.slice(1).join(" ")}`;
}
function fmtProb(n: number): string { return `${Math.round(n * 100)}%`; }

// ─── Player stat tiles ──────────────────────────────────────────────────────
//
// Column semantics are position-dependent (QB's main number is pass yards,
// a WR's is receiving yards) -- each tile carries its own label, so the
// tile row stays self-explanatory without a shared header.

function StatTile({ value, label, prob }: { value: number; label: string; prob: number }) {
  const pct = Math.round(prob * 100);
  const tier = pct >= 50 ? "prob-high" : pct >= 30 ? "prob-mid" : "prob-low";
  return (
    <div className={`stat-tile ${tier}`}>
      <span className="tile-num">{value.toFixed(1)}</span>
      <span className="tile-lbl">{label}</span>
      <span className={`tile-prob ${tier}`}>{fmtProb(prob)}</span>
    </div>
  );
}

function RosterTiles({ players, side }: { players: NflPlayerProjection[]; side: "home" | "away" }) {
  return (
    <>
      {players.map((p) => {
        const hot = p.actualYds > 0 || p.actualTD > 0 || p.actualRecOrAtt > 0;
        return (
          <div className="player-tile-group" key={p.id}>
            <div className="tile-row">
              <div className={`tile-player-name tile-player-name--${side}`}>
                {shortName(p.name)}
                <span className="tile-pos">{p.position}</span>
              </div>
              <div className="stat-tiles">
                <StatTile value={p.projYds} label={p.ydsLabel} prob={p.probYds} />
                <StatTile value={p.projTD} label={p.tdLabel} prob={p.probTD} />
                <StatTile value={p.projRecOrAtt} label={p.thirdLabel} prob={p.probRecOrAtt} />
              </div>
            </div>
            {hot && (
              <span className="today-line">
                {p.actualYds} {p.ydsLabel.split(" ")[0]} Yds
                {p.actualTD > 0 ? ` · ${p.actualTD} TD` : ""}
                {p.actualRecOrAtt > 0 ? ` · ${p.actualRecOrAtt} ${p.thirdLabel}` : ""}
              </span>
            )}
          </div>
        );
      })}
    </>
  );
}

function RosterDetail({ roster, side }: { roster: NflPlayerProjection[]; side: "home" | "away" }) {
  if (roster.length === 0) {
    return <div className="lineup-not-posted">Roster not available</div>;
  }
  return <RosterTiles players={roster} side={side} />;
}

// ─── Odds row ─────────────────────────────────────────────────────────────────

function BookRow({ game, book }: { game: NflGameRecord; book: "FanDuel" | "DraftKings" }) {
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

export function NflGameCard({ game }: { game: NflGameRecord }) {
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
          {game.week !== null && <span className="league-badge">Wk {game.week}</span>}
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

      {game.venue && <div className="section-note nfl-venue">{game.venue}</div>}

      {/* Skill-position player props */}
      <section className="card-section">
        <div className="section-label">
          Skill Players — Projected Stats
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

      {/* Moneyline odds */}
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
