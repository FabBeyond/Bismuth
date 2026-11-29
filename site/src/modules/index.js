import ReactionRoles from "./ReactionRoles";
import AutoRoles from "./AutoRoles";
import Honeypot from "./Honeypot";
import Leveling from "./Leveling";
import ActionMessages from "./ActionMessages";

export const MODULES = [
  { id: "reactionroles", title: "REACTION ROLES", Component: ReactionRoles },
  { id: "autoroles", title: "AUTO ROLES", Component: AutoRoles },
  { id: "honeypot", title: "HONEYPOT", Component: Honeypot },
  { id: "leveling", title: "LEVELING", Component: Leveling },
  { id: "actionmessages", title: "ACTION MESSAGES", Component: ActionMessages },
];
