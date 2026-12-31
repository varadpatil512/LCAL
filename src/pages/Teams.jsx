/**
 * Teams.jsx — Participating LCAL national teams grid
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TEAMS } from '../data/teams';
import './Teams.css';

const TeamCard = ({ team }) => {
  const [flagFailed, setFlagFailed] = useState(false);

  return (
    <article className="card teams-card">
      <div className="teams-card__flag-wrap">
        {!flagFailed ? (
          <img
            src={`/flags/${team.flagCode}.svg`}
            alt={`Flag of ${team.name}`}
            width={64}
            height={48}
            className="teams-card__flag"
            loading="lazy"
            onError={() => setFlagFailed(true)}
          />
        ) : (
          <span className="badge badge-gold teams-card__flag-fallback">{team.code}</span>
        )}
      </div>

      <h2 className="teams-card__name">{team.name}</h2>
      <span className="badge badge-gold">{team.code}</span>
    </article>
  );
};

const Teams = () => {
  useEffect(() => {
    document.title = 'Teams | LCAL';
  }, []);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <p className="page-header__breadcrumb">
            <Link to="/">Home</Link>
            <span> &rsaquo; Teams</span>
          </p>
          <h1 className="page-header__title">Teams</h1>
        </div>
      </div>

      <section className="section section--bg" aria-label="Participating teams">
        <div className="container">
          <div className="teams-grid">
            {TEAMS.map((team) => (
              <TeamCard key={team.id} team={team} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default Teams;
