import { useState } from "react";
import { useParams } from "react-router";
import { addModuleData, deleteModuleData, useApi } from "../api";
import DeleteButton from "../components/DeleteButton";
import { RoleSelect } from "../components/Select";
import StatusMessage from "../components/StatusMessage";

export default function AutoRoles() {
  const { guildId } = useParams();
  const [roleId, setRoleId] = useState("");
  const autoRoles = useApi(`/guilds/${guildId}/modules/autoroles`);
  const roles = useApi(`/guilds/${guildId}/roles`);

  if ((autoRoles.loading && !autoRoles.data) || roles.loading)
    return <StatusMessage>Loading...</StatusMessage>;
  if (autoRoles.error || roles.error)
    return <StatusMessage>Couldn't load server data.</StatusMessage>;

  const roleName = (id) =>
    roles.data.find((r) => r.id === id)?.name ?? "deleted-role";

  return (
    <div className="module-page">
      <h1 className="section-title">AUTO ROLES</h1>
      <div className="panel panel-row">
        <RoleSelect roles={roles.data} value={roleId} onChange={setRoleId} />
        <button
          className="btn btn-outline"
          onClick={() =>
            addModuleData(
              guildId,
              `autoroles`,
              { role_id: roleId },
              autoRoles.reload,
            )
          }
        >
          ADD
        </button>
      </div>

      <h2 className="section-title">EXISTING AUTO ROLES</h2>
      <div className="panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>ROLE</th>
              <th>DELETE</th>
            </tr>
          </thead>
          <tbody>
            {autoRoles.data.map((ar) => (
              <tr key={ar.role_id}>
                <td>{roleName(ar.role_id)}</td>
                <td>
                  <DeleteButton
                    label={`Remove auto role ${roleName(ar.role_id)}`}
                    onClick={() =>
                      deleteModuleData(
                        guildId,
                        `autoroles/${ar.role_id}`,
                        autoRoles.reload,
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
