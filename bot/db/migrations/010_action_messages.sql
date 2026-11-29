CREATE TABLE action_messages (
  guild_id   BIGINT NOT NULL,
  action     TEXT NOT NULL,
  message    TEXT NOT NULL,
  channel_id BIGINT NOT NULL,
  PRIMARY KEY(guild_id, action)
)
