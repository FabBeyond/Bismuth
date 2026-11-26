import { useParams } from "react-router";
import { useApi, api } from "../api";
import StatusMessage from "../components/StatusMessage";
import { useEffect, useState } from "react";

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
  const levelingInfo = useApi(`/guilds/${guildId}/modules/levels`);
  const [xpMin, setXPMin] = useState("");
  const [xpMax, setXPMax] = useState("");
  const [cooldown, setCooldown] = useState("");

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
        announce_channel_id: levelingInfo.data.announce_channel_id,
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
    setCurveType(d.curve_type);
    setParams(
      Object.fromEntries(
        Object.entries(d.curve_params).map(([k, v]) => [k, String(v)]),
      ),
    );
  }, [levelingInfo.data]);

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
  const W = 400,
    H = 160;
  const maxXP = xp(maxLevel) || 1;
  const pts = Array.from(
    { length: maxLevel + 1 },
    (_, n) => `${(n / maxLevel) * W},${H - (xp(n) / maxXP) * H}`,
  ).join(" ");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      className="curve-preview"
    >
      <polyline
        points={pts}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

function LinearCurveSettings() {
  return (
    <div className="field">
      <label htmlFor="leveling-curve-a" className="field-label">
        CURVE A
      </label>
      <input
        id="leveling-curve-a"
        className="input"
        type="text"
        value={curveA}
        onChange={(e) => setCurveA(e.target.value)}
      />
      <p className="field-hint">Steepness of the curve</p>
    </div>
  );
}

function QuadraticCurveSettings({ curveA, setCurveA, curveB, setCurveB }) {
  return (
    <>
      <div className="field">
        <label htmlFor="leveling-curve-a" className="field-label">
          CURVE A
        </label>
        <input
          id="leveling-curve-a"
          className="input"
          type="text"
          value={curveA}
          onChange={(e) => setCurveA(e.target.value)}
        />
        <p className="field-hint">Steepness of the curve</p>
      </div>
      <div className="field">
        <label htmlFor="leveling-curve-b" className="field-label">
          CURVE B
        </label>
        <input
          id="leveling-curve-b"
          className="input"
          type="text"
          value={curveB}
          onChange={(e) => setCurveB(e.target.value)}
        />
        <p className="field-hint">Base of the curve</p>
      </div>
    </>
  );
}
