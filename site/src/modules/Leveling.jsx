import { useParams } from "react-router";
import { useApi } from "../api";
import StatusMessage from "../components/StatusMessage";
import { useEffect, useState } from "react";

export default function Leveling() {
  const { guildId } = useParams();
  const channels = useApi(`/guilds/${guildId}/channels`);
  const levelingInfo = useApi(`/guilds/${guildId}/modules/levels`);
  const [xpMin, setXPMin] = useState("");
  const [xpMax, setXPMax] = useState("");
  const [cooldown, setCooldown] = useState("");

  useEffect(() => {
    //eslint-disable-next-line
    setXPMin(levelingInfo.data?.xp_min.toString() ?? "");
    setXPMax(levelingInfo.data?.xp_max.toString() ?? "");
    setCooldown(levelingInfo.data?.cooldown.toString() ?? "");
  }, [levelingInfo]);

  if (channels.loading || (levelingInfo.loading && !levelingInfo.data))
    return <StatusMessage>Loading...</StatusMessage>;
  if (channels.error || levelingInfo.error)
    return <StatusMessage>Couldn't load server data.</StatusMessage>;

  return (
    <div className="module-page">
      <h1 className="section-title">LEVELING</h1>
      <div className="panel">
        <div className="field-row">
          <div className="field">
            <label htmlFor="leveling-xpmin" className="field-label">
              MIN XP
            </label>
            <input
              id="leveling-xpmin"
              className="input"
              type="text"
              value={xpMin}
              onChange={(e) => setXPMin(e.target.value)}
            />
            <p className="field-hint">Min XP that can be gained</p>
          </div>
          <div className="field">
            <label htmlFor="leveling-xpmax" className="field-label">
              MAX XP
            </label>
            <input
              id="leveling-xpmax"
              className="input"
              type="text"
              value={xpMax}
              onChange={(e) => setXPMax(e.target.value)}
            />
            <p className="field-hint">Max XP that can be gained</p>
          </div>
          <div className="field">
            <label htmlFor="leveling-cooldown" className="field-label">
              COOLDOWN SECONDS
            </label>
            <input
              id="leveling-cooldown"
              className="input"
              type="text"
              value={cooldown}
              onChange={(e) => setCooldown(e.target.value)}
            />
            <p className="field-hint">
              Cooldown to gain xp again after a message
            </p>
          </div>
        </div>
      </div>
      <h1 className="section-title"></h1>
      <p className="panel"></p>
    </div>
  );
}
