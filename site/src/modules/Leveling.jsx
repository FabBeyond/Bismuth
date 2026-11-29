import { useParams } from "react-router";
import { useApi, api, addModuleData, deleteModuleData } from "../api";
import StatusMessage from "../components/StatusMessage";
import { useEffect, useState } from "react";
import { ChannelSelect, RoleSelect } from "../components/Select";
import DeleteButton from "../components/DeleteButton";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const CURVES = {
  linear: {
    label: "LINEAR",
    params: [
      {
        key: "xp_per_level",
        label: "XP PER LEVEL",
        hint: "Each level costs this much XP",
      },
    ],
    xp: (n, p) => p.xp_per_level * n,
  },
  quadratic: {
    label: "QUADRATIC",
    params: [
      {
        key: "a",
        label: "CURVE A",
        hint: "Steepness of the curve",
      },
      {
        key: "b",
        label: "CURVE B",
        hint: "Base of the curve",
      },
    ],
    xp: (n, p) => p.a * n * n + p.b * n,
  },
};

export default function Leveling() {
  const { guildId } = useParams();
  const channels = useApi(`/guilds/${guildId}/channels`);
  const roles = useApi(`/guilds/${guildId}/roles`);
  const levelingInfo = useApi(`/guilds/${guildId}/modules/levels`);
  const levelRewards = useApi(`/guilds/${guildId}/modules/levels/reward`);
  const [xpMin, setXPMin] = useState("");
  const [xpMax, setXPMax] = useState("");
  const [cooldown, setCooldown] = useState("");
  const [announceChannelId, setAnnounceChannelId] = useState("");
  const [rrLevel, setRRLevel] = useState("");
  const [roleId, setRoleId] = useState("");

  const [curveType, setCurveType] = useState("linear");
  const [params, setParams] = useState({});
  const setParam = (key, value) => setParams((p) => ({ ...p, [key]: value }));

  const curve = CURVES[curveType];
  const numeric = Object.fromEntries(
    curve.params.map(({ key }) => [key, Number(params[key] ?? 0)]),
  );

  async function save() {
    await api(`/guilds/${guildId}/modules/levels`, {
      method: "POST",
      body: {
        xp_min: Number(xpMin),
        xp_max: Number(xpMax),
        cooldown: Number(cooldown),
        curve_type: curveType,
        curve_params: numeric,
        announce_channel_id: announceChannelId,
      },
    });
  }

  useEffect(() => {
    const d = levelingInfo.data;
    if (!d) return;
    //eslint-disable-next-line
    setXPMin(d.xp_min.toString());
    setXPMax(d.xp_max.toString());
    setCooldown(d.cooldown.toString());
    setAnnounceChannelId(d.announce_channel_id?.toString() ?? "");
    setCurveType(d.curve_type);
    setParams(
      Object.fromEntries(
        Object.entries(d.curve_params).map(([k, v]) => [k, String(v)]),
      ),
    );
  }, [levelingInfo.data]);

  if (
    channels.loading ||
    (levelingInfo.loading && !levelingInfo.data) ||
    roles.loading ||
    levelRewards.loading
  )
    return <StatusMessage>Loading...</StatusMessage>;
  if (channels.error || levelingInfo.error || roles.error || levelRewards.error)
    return <StatusMessage>Couldn't load server data.</StatusMessage>;

  const roleName = (id) =>
    roles.data.find((r) => r.id === id)?.name ?? "deleted-role";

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
          <div className="field">
            <label htmlFor="leveling-announce-channel" className="field-label">
              ANNOUNCEMENT CHANNEL
            </label>
            <ChannelSelect
              channels={channels.data}
              value={announceChannelId}
              onChange={setAnnounceChannelId}
              label="Action"
            />
            <p className="field-hint">Channel to post level-ups in.</p>
          </div>
        </div>
      </div>

      <h1 className="section-title">LEVELING CURVE</h1>
      <div className="panel">
        <div className="field-row">
          <div className="segmented">
            <button
              aria-pressed={curveType === "linear"}
              onClick={() => setCurveType("linear")}
            >
              LINEAR
            </button>
            <button
              aria-pressed={curveType === "quadratic"}
              onClick={() => setCurveType("quadratic")}
            >
              QUADRATIC
            </button>
          </div>
        </div>
        <div className="field-row">
          <CurveSettings curve={curve} params={params} setParam={setParam} />
          <div className="field-column"></div>
          <div className="field-row">
            <CurvePreview xp={(n) => curve.xp(n, numeric)} />
          </div>
        </div>
      </div>

      <h1 className="section-title">ROLE REWARDS</h1>
      <div className="panel panel-row">
        <div className="field-row">
          <div className="field">
            <label htmlFor="leveling-rr-level" className="field-label">
              LEVEL
            </label>
            <input
              id="leveling-rr-level"
              className="input"
              type="text"
              value={rrLevel}
              onChange={(e) => setRRLevel(e.target.value)}
            />
            <p className="field-hint">Level to achieve to get this role</p>
          </div>
          <div className="field">
            <label htmlFor="leveling-rr-role" className="field-label">
              ROLE
            </label>
            <RoleSelect
              roles={roles.data}
              value={roleId}
              onChange={setRoleId}
            />
            <p className="field-hint">Role to get</p>
          </div>
          <div className="field">
            <span className="field-label" aria-hidden="true">
              &nbsp;
            </span>
            <button
              className="btn btn-outline"
              onClick={addModuleData(
                guildId,
                `leveling`,
                { level: rrLevel, role_id: roleId },
                levelRewards.reload,
              )}
            >
              ADD
            </button>
          </div>
        </div>
      </div>

      <h2 className="section-title">EXISTING ROLE REWARDS</h2>
      <div className="panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>LEVEL</th>
              <th>ROLE</th>
              <th>DELETE</th>
            </tr>
          </thead>
          <tbody>
            {levelRewards.data.map((rr) => (
              <tr key={`${rr.role_id}-${rr.level}`}>
                <td>{rr.level}</td>
                <td>{roleName(rr.role_id)}</td>
                <td>
                  <DeleteButton
                    label={`Remove auto role ${roleName(rr.role_id)}`}
                    onClick={() =>
                      deleteModuleData(
                        guildId,
                        `levels/reward?level=${rr.level}`,
                        levelRewards.reload,
                      )
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button className="save-button" onClick={save}>
        SAVE
      </button>
    </div>
  );
}

function CurveSettings({ curve, params, setParam }) {
  return curve.params.map(({ key, label, hint }) => (
    <div className="field" key={key}>
      <label className="field-label" htmlFor={`leveling-curve-${key}`}>
        {label}
      </label>
      <input
        id={`leveling-curve-${key}`}
        className="input"
        type="text"
        value={params[key] ?? ""}
        onChange={(e) => setParam(key, e.target.value)}
      />
      <p className="field-hint">{hint}</p>
    </div>
  ));
}

function CurvePreview({ xp, maxLevel = 50 }) {
  const data = Array.from({ length: maxLevel + 1 }, (_, level) => ({
    level,
    xp: xp(level),
  }));

  return (
    <ResponsiveContainer width={500} height={200}>
      <LineChart data={data}>
        <XAxis
          dataKey="level"
          stroke="var(--muted)"
          tick={{ fill: "var(--muted)" }}
          strokeWidth={2}
        />
        <YAxis
          stroke="var(--muted)"
          tick={{ fill: "var(--muted)" }}
          strokeWidth={2}
        />
        <Tooltip
          contentStyle={{
            background: "var(--dark)",
            border: "var(--line-thin)",
          }}
          labelStyle={{ color: "var(--muted)" }}
          itemStyle={{ color: "var(--light)" }}
          cursor={{ stroke: "var(--muted)" }}
        />
        <Line
          type="monotone"
          dataKey="xp"
          stroke="var(--light)"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
