import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { apiRequest } from "../api/api.js";
import "./ProjectDetailsPage.css";

const formatDate = (date) =>
  new Intl.DateTimeFormat("en", {
    dateStyle: "long",
  }).format(new Date(date));

const ProjectDetailsPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState("");

  // Retrieve project details
  useEffect(() => {
    let cancelled = false;

    const loadProject = async () => {
      try {
        const data = await apiRequest(`/projects/${projectId}`);

        if (!cancelled) {
          setProject(data.project);
          setFormData({
            name: data.project.name,
            description: data.project.description ?? "",
          });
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

    loadProject();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  // Update project
  const handleUpdate = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      const data = await apiRequest(`/projects/${projectId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
        }),
      });

      setProject((current) => ({
        ...current,
        ...data.project,
      }));

      setEditing(false);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete project
  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project? Its tasks and memberships will also be deleted.",
    );

    if (!confirmed) return;

    setDeleting(true);

    try {
      await apiRequest(`/projects/${projectId}`, {
        method: "DELETE",
      });

      navigate("/projects", { replace: true });
    } catch (error) {
      setError(error.message);
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="page-message">Loading project...</div>;
  }

  if (error || !project) {
    return <div className="page-message">{error || "Project not found"}</div>;
  }

  const role = project.membership?.role;

  const canManage = ["OWNER", "ADMIN"].includes(role);
  const canDelete = role === "OWNER";

  return (
    <div className="project-details-page">
      <button className="back-button" onClick={() => navigate("/projects")}>
        ← Back to Projects
      </button>

      <section className="project-details-header">
        <div>
          <span className="eyebrow">PROJECT WORKSPACE</span>

          <h1>{project.name}</h1>

          <p>{project.description || "No description provided."}</p>
        </div>

        <div className="project-actions">
          {/* Visible to every project member */}
          <button
            className="primary-button"
            onClick={() => navigate(`/projects/${projectId}/tasks`)}
          >
            Open Task Board
          </button>
          <button
            className="secondary-button"
            onClick={() => navigate(`/projects/${projectId}/members`)}
          >
            Manage Team
          </button>
          {/* Only owners and admins can edit */}
          {canManage && (
            <button
              className="secondary-button"
              onClick={() => {
                setFormData({
                  name: project.name,
                  description: project.description ?? "",
                });

                setFormError("");
                setEditing((current) => !current);
              }}
            >
              {editing ? "Cancel editing" : "Edit Project"}
            </button>
          )}

          {/* Only owners can delete */}
          {canDelete && (
            <button
              className="danger-button"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete Project"}
            </button>
          )}
        </div>
      </section>

      {/* Edit form */}
      {editing && canManage && (
        <form className="project-edit-form" onSubmit={handleUpdate}>
          <h2>Edit project</h2>

          <label htmlFor="edit-project-name">Project name</label>

          <input
            id="edit-project-name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            minLength={2}
            maxLength={100}
            required
          />

          <label htmlFor="edit-project-description">Description</label>

          <textarea
            id="edit-project-description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            maxLength={500}
            rows={4}
          />

          {formError && <p className="form-error">{formError}</p>}

          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      )}

      {/* Project information */}
      <section className="project-overview">
        <div className="overview-card">
          <span>YOUR ROLE</span>
          <strong>{role}</strong>
        </div>

        <div className="overview-card">
          <span>TOTAL TASKS</span>
          <strong>{project._count.tasks}</strong>
        </div>

        <div className="overview-card">
          <span>TEAM MEMBERS</span>
          <strong>{project._count.members}</strong>
        </div>

        <div className="overview-card">
          <span>CREATED</span>
          <strong>{formatDate(project.createdAt)}</strong>
        </div>
      </section>

      <section className="project-information">
        <h2>Project Information</h2>

        <p>
          <strong>Created by:</strong> {project.createdBy.name}
        </p>

        <p>
          <strong>Project ID:</strong> {project.id}
        </p>

        <p>
          <strong>Last updated:</strong> {formatDate(project.updatedAt)}
        </p>
      </section>
    </div>
  );
};

export default ProjectDetailsPage;
