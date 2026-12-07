import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { apiRequest } from "../api/api.js";
import "./TeamManagementPage.css";

const formatDate = (date) =>
  new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(new Date(date));

const TeamManagementPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);

  const [changingRole, setChangingRole] = useState(null);
  const [removing, setRemoving] = useState(null);

  // Load project and members
  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        const [projectData, memberData] = await Promise.all([
          apiRequest(`/projects/${projectId}`),
          apiRequest(`/projects/${projectId}/members`),
        ]);

        if (!cancelled) {
          setProject(projectData.project);
          setMembers(memberData.members);
        }
      } catch (error) {
        if (!cancelled) {
          setError(error.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const role = project?.membership?.role;

  const canAddMembers = ["OWNER", "ADMIN"].includes(role);

  const canChangeRoles = role === "OWNER";

  // Add a member
  const handleAddMember = async (event) => {
    event.preventDefault();

    setAdding(true);
    setActionError("");

    try {
      const data = await apiRequest(`/projects/${projectId}/members`, {
        method: "POST",
        body: JSON.stringify({ email }),
      });

      setMembers((current) => [...current, data.membership]);

      setEmail("");
    } catch (error) {
      setActionError(error.message);
    } finally {
      setAdding(false);
    }
  };

  // Change member role
  const handleRoleChange = async (userId, newRole) => {
    setChangingRole(userId);
    setActionError("");

    try {
      const data = await apiRequest(
        `/projects/${projectId}/members/${userId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            role: newRole,
          }),
        },
      );

      setMembers((current) =>
        current.map((member) =>
          member.user.id === userId ? data.membership : member,
        ),
      );
    } catch (error) {
      setActionError(error.message);
    } finally {
      setChangingRole(null);
    }
  };

  // Remove a member
  const handleRemoveMember = async (member) => {
    const confirmed = window.confirm(
      `Remove ${member.user.name} from this project?`,
    );

    if (!confirmed) return;

    setRemoving(member.user.id);
    setActionError("");

    try {
      await apiRequest(`/projects/${projectId}/members/${member.user.id}`, {
        method: "DELETE",
      });

      setMembers((current) =>
        current.filter((item) => item.user.id !== member.user.id),
      );
    } catch (error) {
      setActionError(error.message);
    } finally {
      setRemoving(null);
    }
  };

  // Determine whether the current user can remove a target
  const canRemoveMember = (member) => {
    if (member.role === "OWNER") return false;

    if (role === "OWNER") return true;

    return role === "ADMIN" && member.role === "MEMBER";
  };

  if (loading) {
    return <div className="page-message">Loading team members...</div>;
  }

  if (error || !project) {
    return <div className="page-message">{error || "Project not found"}</div>;
  }

  return (
    <div className="team-page">
      {/* Header */}
      <div className="team-header">
        <div>
          <button
            className="back-button"
            onClick={() => navigate(`/projects/${projectId}`)}
          >
            ← Back to Project
          </button>

          <span className="eyebrow">PROJECT WORKSPACE</span>

          <h1>Team Members</h1>

          <p>Manage the people collaborating on {project.name}.</p>
        </div>
      </div>

      {/* Add member */}
      {canAddMembers && (
        <form className="add-member-form" onSubmit={handleAddMember}>
          <div>
            <h2>Add a team member</h2>

            <p>Enter the email address of an existing user.</p>
          </div>

          <div className="add-member-input">
            <input
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <button type="submit" className="primary-button" disabled={adding}>
              {adding ? "Adding..." : "Add Member"}
            </button>
          </div>
        </form>
      )}

      {actionError && <p className="form-error">{actionError}</p>}

      {/* Members list */}
      <section className="team-section">
        <div className="team-section-header">
          <h2>Project Team</h2>
          <span>{members.length} members</span>
        </div>

        <div className="team-list">
          {members.map((member) => (
            <article className="team-member" key={member.user.id}>
              <div className="member-avatar">
                {member.user.name.charAt(0).toUpperCase()}
              </div>

              <div className="member-info">
                <strong>{member.user.name}</strong>
                <span>{member.user.email}</span>
                <small>Joined {formatDate(member.joinedAt)}</small>
              </div>

              <div className="member-actions">
                {canChangeRoles && member.role !== "OWNER" ? (
                  <select
                    value={member.role}
                    disabled={changingRole === member.user.id}
                    onChange={(event) =>
                      handleRoleChange(member.user.id, event.target.value)
                    }
                  >
                    <option value="MEMBER">Member</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                ) : (
                  <span className={`role-badge ${member.role.toLowerCase()}`}>
                    {member.role}
                  </span>
                )}

                {canRemoveMember(member) && (
                  <button
                    className="remove-member-button"
                    onClick={() => handleRemoveMember(member)}
                    disabled={removing === member.user.id}
                  >
                    {removing === member.user.id ? "Removing..." : "Remove"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

export default TeamManagementPage;
