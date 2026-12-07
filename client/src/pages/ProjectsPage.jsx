import { useEffect, useState } from "react";
import { apiRequest } from "../api/api.js";
import { Link } from "react-router";
import "./ProjectsPage.css";

const formatDate = (date) => {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(new Date(date));
};

const ProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  // Retrieve projects
  useEffect(() => {
    let cancelled = false;

    const loadProjects = async () => {
      try {
        const data = await apiRequest("/projects");

        if (!cancelled) {
          setProjects(data.projects ?? []);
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

    loadProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  // Handle form inputs
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  // Create a project
  const handleSubmit = async (event) => {
    event.preventDefault();

    setSubmitting(true);
    setFormError("");

    try {
      const data = await apiRequest("/projects", {
        method: "POST",
        body: JSON.stringify({
          name: formData.name,
          description: formData.description.trim() || undefined,
        }),
      });

      const createdProject = {
        ...data.project,
        membership: data.project.members?.[0] ?? { role: "OWNER" },
      };

      setProjects((current) => [createdProject, ...current]);

      setFormData({
        name: "",
        description: "",
      });

      setShowForm(false);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="projects-page">
      <div className="projects-header">
        <div>
          <span className="eyebrow">WORKSPACE</span>
          <h1>Projects</h1>
          <p>Manage and organize your team's work.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            setShowForm((current) => !current);
            setFormError("");
          }}
        >
          + New Project
        </button>
      </div>

      {/* Create project form */}
      {showForm && (
        <form className="project-form" onSubmit={handleSubmit}>
          <h2>Create a new project</h2>

          <label htmlFor="project-name">Project name</label>

          <input
            id="project-name"
            name="name"
            type="text"
            placeholder="e.g. Website Redesign"
            value={formData.name}
            onChange={handleChange}
            minLength={2}
            maxLength={100}
            required
          />

          <label htmlFor="project-description">Description</label>

          <textarea
            id="project-description"
            name="description"
            placeholder="What is this project about?"
            value={formData.description}
            onChange={handleChange}
            maxLength={500}
            rows={3}
          />

          {formError && <p className="form-error">{formError}</p>}

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      )}

      {/* Project list */}
      <section className="projects-section">
        <div className="projects-section-heading">
          <h2>All Projects</h2>
          <span>{projects.length} projects</span>
        </div>

        {loading ? (
          <div className="page-message">Loading projects...</div>
        ) : error ? (
          <div className="page-message">
            <p>{error}</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <div className="project-icon">📁</div>
            <h3>No projects yet</h3>
            <p>Create your first project to get started.</p>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((project) => (
              <Link
                to={`/projects/${project.id}`}
                className="project-card-link"
                key={project.id}
              >
                <article className="project-card">
                  <div className="project-icon">📁</div>

                  <h3>{project.name}</h3>

                  <p>{project.description || "No description provided."}</p>

                  <div className="project-meta">
                    <span>{project.membership?.role ?? "MEMBER"}</span>

                    <span>Created {formatDate(project.createdAt)}</span>
                  </div>

                  <small>Project #{project.id}</small>
                </article>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default ProjectsPage;
