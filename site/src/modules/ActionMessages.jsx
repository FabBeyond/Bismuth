import { useState } from "react";
import { ChannelSelect, Select } from "../components/Select";
import { api, useApi } from "../api";
import { useParams } from "react-router";
import StatusMessage from "../components/StatusMessage";
import DeleteButton from "../components/DeleteButton";

const ACTIONS = [
  { category: true, name: "General" },
  {
    id: "join",
    name: "Join",
  },
  { id: "leave", name: "Leave" },
  { id: "boost", name: "Boost" },
  { category: true, name: "Emojis" },
  { id: "new_emoji", name: "New Emoji" },
  { id: "update_emoji", name: "Update Emoji" },
  { id: "delete_emoji", name: "Delete Emoji" },
  { category: true, name: "Stickers" },
  { id: "new_sticker", name: "New Sticker" },
  { id: "update_sticker", name: "Update Sticker" },
  { id: "delete_sticker", name: "Delete Sticker" },
  { category: true, name: "Soundboard" },
  { id: "new_soundboard", name: "New Soundboard Sound" },
  { id: "update_soundboard", name: "Update Soundboard Sound" },
  { id: "delete_soundboard", name: "Delete Soundboard Sound" },
  { category: true, name: "Server" },
  { id: "icon_change", name: "Server Icon Change" },
  { id: "name_change", name: "Server Name Change" },
  { id: "banner_change", name: "Server Banner Change" },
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

  async function addActionMessage() {
    await api(`/guilds/${guildId}/modules/actionmessages`, {
      method: "POST",
      body: { channel_id: channelId, message: message, action: selectedAction },
    });
    existingAM.reload();
  }
  async function deleteActionMessage(action) {
    await api(`/guilds/${guildId}/modules/actionmessages/${action}`, {
      method: "DELETE",
    });
    existingAM.reload();
  }

  const channelName = (id) =>
    channels.data.find((c) => c.id === id)?.name ?? "deleted-channel";

  console.log(channels.data);
  console.log(existingAM.data);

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
        <button className="btn btn-outline" onClick={addActionMessage}>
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
                  {ACTIONS.find((action) => action.id === am.action).name}
                </td>
                <td>#{channelName(am.channel_id)}</td>
                <td>{am.message}</td>
                <td>
                  <DeleteButton
                    label={`Remove action message`}
                    onClick={() => deleteActionMessage(am.action)}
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
