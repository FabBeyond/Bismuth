import { useState } from "react";
import { ChannelSelect, Select } from "../components/Select";
import { addModuleData, deleteModuleData, useApi } from "../api";
import { useParams } from "react-router";
import StatusMessage from "../components/StatusMessage";
import DeleteButton from "../components/DeleteButton";

const GENERAL_PARAMS = [
  "server_name",
  "member_count",
  "description",
  "id",
  "owner_id",
  "boost_level",
  "vanity_url",
];
const ACTIONS = [
  { category: true, name: "General" },
  {
    id: "join",
    name: "Join",
    params: ["user_name", "user_mention"],
  },
  { id: "leave", name: "Leave", params: ["user_name"] },
  { id: "boost", name: "Boost", params: ["user_name", "user_mention"] },
  { category: true, name: "Emojis" },
  {
    id: "new_emoji",
    name: "New Emoji",
    params: ["emoji", "emoji_name", "emoji_id"],
  },
  {
    id: "update_emoji",
    name: "Update Emoji",
    params: ["emoji", "emoji_name_old", "emoji_name_new", "emoji_id"],
  },
  {
    id: "delete_emoji",
    name: "Delete Emoji",
    params: ["emoji_name", "emoji_id"],
  },
  { category: true, name: "Stickers" },
  {
    id: "new_sticker",
    name: "New Sticker",
    params: ["sticker", "sticker_name", "sticker_id"],
  },
  {
    id: "update_sticker",
    name: "Update Sticker",
    params: ["sticker", "sticker_name_old", "sticker_name_new", "sticker_id"],
  },
  {
    id: "delete_sticker",
    name: "Delete Sticker",
    params: ["sticker_name", "sticker_id"],
  },
  { category: true, name: "Soundboard" },
  {
    id: "new_soundboard",
    name: "New Soundboard Sound",
    params: ["soundboard_name", "soundboard_id"],
  },
  {
    id: "update_soundboard",
    name: "Update Soundboard Sound",
    params: ["soundboard_name_old", "soundboard_name_new", "soundboard_id"],
  },
  {
    id: "delete_soundboard",
    name: "Delete Soundboard Sound",
    params: ["soundboard_name", "soundboard_id"],
  },
  { category: true, name: "Server" },
  {
    id: "icon_change",
    name: "Server Icon Change",
    params: ["icon_new"],
  },
  {
    id: "name_change",
    name: "Server Name Change",
    params: ["name_old", "name_new"],
  },
  {
    id: "banner_change",
    name: "Server Banner Change",
    params: ["banner_new"],
  },
];

export default function ActionMessages() {
  const { guildId } = useParams();
  const [selectedAction, setSelectedAction] = useState("");
  const [message, setMessage] = useState("");
  const [channelId, setChannelId] = useState("");

  const channels = useApi(`/guilds/${guildId}/channels`);
  const existingAM = useApi(`/guilds/${guildId}/modules/actionmessages`);

  if (channels.loading || (existingAM.loading && !existingAM.data))
    return <StatusMessage>Loading...</StatusMessage>;
  if (channels.error || existingAM.error)
    return <StatusMessage>Couldn't load server data.</StatusMessage>;

  const channelName = (id) =>
    channels.data.find((c) => c.id === id)?.name ?? "deleted-channel";

  const availableParams = GENERAL_PARAMS.concat(
    ACTIONS.find((action) => action.id === selectedAction)?.params ?? [],
  ).map((param) => `{${param}}`);

  return (
    <div className="module-page">
      <h1 className="section-title">ACTION MESSAGES</h1>
      <div className="panel">
        <div className="field-row">
          <div className="field">
            <label htmlFor="action" className="field-label">
              ACTION
            </label>
            <Select
              items={ACTIONS}
              value={selectedAction}
              onChange={setSelectedAction}
              placeholder="Select an action"
              label="Action"
              id="action"
            />
            <p className="field-hint">Action to send message upon</p>
          </div>
          <div className="field">
            <label htmlFor="am-channel" className="field-label">
              CHANNEL
            </label>
            <ChannelSelect
              channels={channels.data}
              value={channelId}
              onChange={setChannelId}
              label="Channel"
              id="am-channel"
            />
            <p className="field-hint">Channel to send the message in</p>
          </div>
        </div>
        <label htmlFor="am-message" className="field-label">
          MESSAGE
        </label>
        <textarea
          id="am-message"
          className="textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={2000}
        />
        <p className="field-hint">
          Discord markdown works + custom placeholders:
          <br />
          {availableParams.join(", ")}
        </p>
        <button
          className="btn btn-outline"
          onClick={() =>
            addModuleData(
              guildId,
              "actionmessages",
              {
                channel_id: channelId,
                message: message,
                action: selectedAction,
              },
              existingAM.reload,
            )
          }
        >
          ADD
        </button>
      </div>

      <h2 className="section-title">EXISTING ACTION MESSAGES</h2>
      <div className="panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>ACTION</th>
              <th>CHANNEL</th>
              <th>MESSAGE</th>
              <th>DELETE</th>
            </tr>
          </thead>
          <tbody>
            {existingAM.data.map((am) => (
              <tr key={am.action}>
                <td>
                  {ACTIONS.find((action) => action.id === am.action)?.name ??
                    am.action}
                </td>
                <td>#{channelName(am.channel_id)}</td>
                <td>{am.message}</td>
                <td>
                  <DeleteButton
                    label={`Remove action message`}
                    onClick={() =>
                      deleteModuleData(
                        guildId,
                        `actionmessages/${am.action}`,
                        existingAM.reload,
                      )
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
