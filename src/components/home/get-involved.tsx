import { roles } from "../../../content/roles";
import { CutOutLetters } from "./cut-out-letters";
import { PantherForest } from "./panther-forest";
import { RoleCard } from "./role-card";
import { RolePicture } from "./role-picture";
import { RolePrompt } from "./role-prompt";

/** The picture has room for three roles, one for each spot where the panther rests. */
export function GetInvolved() {
  return (
    <section id="get-involved" aria-labelledby="get-involved-heading" className="forest">
      <PantherForest>
        <h2 id="get-involved-heading" aria-label="Get involved" className="forest-title font-river">
          <span aria-hidden="true" className="cut-out-title">
            <CutOutLetters text="Get" />
          </span>
          <span aria-hidden="true">involved</span>
        </h2>
        <ul>
          {roles.map((role, i) => (
            <li key={role.id} data-role={role.id} className="role">
              <RolePicture />
              <div className="role-text">
                <RoleCard role={role} index={i} />
                <RolePrompt role={role} />
              </div>
            </li>
          ))}
        </ul>
      </PantherForest>
    </section>
  );
}
