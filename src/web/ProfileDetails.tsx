import type { DistroProfile } from "../core/types";
import { lineageFor } from "../core/lineages";

type Props = { profile: DistroProfile };

export const ProfileDetails = ({ profile }: Props) => {
  const race = lineageFor(profile.lineage);
  return (
    <div className="profile-details">
      <p className="profile-tagline">{profile.tagline}</p>
      <p className="profile-distance">{profile.hometown}</p>
      <section><h3>About</h3><p>{profile.bio}</p></section>
      <section><h3>Ideal date</h3><p>{profile.idealDate}</p></section>
      <section><h3>Would text you first</h3><p className="profile-quote">&ldquo;{profile.firstMessage}&rdquo;</p></section>
      <section>
        <h3>What people say</h3>
        <ul className="profile-vibes">
          {profile.communityVibes.map((line) => <li key={line}>{line}</li>)}
          {profile.says.map((line) => <li key={line} className="profile-vibes-personal">{line}</li>)}
        </ul>
      </section>
      <section className="profile-race-block">
        <h3>Race</h3>
        <p className="profile-race-name">{race.label}</p>
        <p className="profile-race-blurb">{race.blurb}</p>
      </section>
      {profile.easterEgg && <p className="profile-easter">{profile.easterEgg}</p>}
    </div>
  );
};
