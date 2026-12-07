import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../api/api.js";
import "./TaskBoardPage.css";

const STATUSES = [
  { value: "TODO", label: "To Do" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "DONE", label: "Done" },
];

const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];

const emptyForm = {
  title: "",
  description: "",
  priority: "MEDIUM",
  dueDate: "",
  assignedToId: "",
};

const formatDate = (date) =>
  new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(new Date(date));

const TaskBoardPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [modalTask, setModalTask] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [filters, setFilters] = useState({
    search: "",
    priority: "",
    assignedToId: "",
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const [appliedFilters, setAppliedFilters] = useState({});
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [reload, setReload] = useState(0);

  // Load project and members
  useEffect(() => {
    let cancelled = false;

    const loadProjectData = async () => {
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

    loadProjectData();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  // Load tasks with filters and pagination
  useEffect(() => {
    let cancelled = false;

    const loadTasks = async () => {
      setLoadingTasks(true);
      setActionError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "50",
          sortBy: appliedFilters.sortBy || "createdAt",
          sortOrder: appliedFilters.sortOrder || "desc",
        });

        if (appliedFilters.search) {
          params.set("search", appliedFilters.search);
        }

        if (appliedFilters.priority) {
          params.set("priority", appliedFilters.priority);
        }

        if (appliedFilters.assignedToId) {
          params.set("assignedToId", appliedFilters.assignedToId);
        }

        const data = await apiRequest(
          `/projects/${projectId}/tasks?${params.toString()}`,
        );

        if (!cancelled) {
          setTasks(data.tasks);
          setPagination(data.pagination);
        }
      } catch (error) {
        if (!cancelled) {
          setActionError(error.message);
        }
      } finally {
        if (!cancelled) {
          setLoadingTasks(false);
        }
      }
    };

    loadTasks();

    return () => {
      cancelled = true;
    };
  }, [projectId, page, appliedFilters, reload]);

  // Open task form
  const openCreateForm = () => {
    setModalTask(null);
    setFormData(emptyForm);
    setFormError("");
    setModalTask("create");
  };

  const openEditForm = (task) => {
    setModalTask(task);

    setFormData({
      title: task.title,
      description: task.description ?? "",
      priority: task.priority,
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().slice(0, 10)
        : "",
      assignedToId: task.assignedToId ? String(task.assignedToId) : "",
    });

    setFormError("");
  };

  const closeForm = () => {
    setModalTask(null);
    setFormError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  // Create or update task
  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    const body = {
      title: formData.title,
      description: formData.description.trim() || null,
      priority: formData.priority,
      dueDate: formData.dueDate ? `${formData.dueDate}T00:00:00.000Z` : null,
      assignedToId: formData.assignedToId
        ? Number(formData.assignedToId)
        : null,
    };

    try {
      if (modalTask === "create") {
        const data = await apiRequest(`/projects/${projectId}/tasks`, {
          method: "POST",
          body: JSON.stringify(body),
        });

        // New tasks start in TODO
        setTasks((current) => [data.task, ...current]);
        setPagination((current) =>
          current
            ? { ...current, totalTasks: current.totalTasks + 1 }
            : current,
        );
      } else {
        const data = await apiRequest(
          `/projects/${projectId}/tasks/${modalTask.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(body),
          },
        );

        setTasks((current) =>
          current.map((task) => (task.id === modalTask.id ? data.task : task)),
        );
      }

      closeForm();
      setReload((current) => current + 1);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Change task status
  const handleStatusChange = async (task, newStatus) => {
    setActionError("");

    const previousStatus = task.status;

    setTasks((current) =>
      current.map((item) =>
        item.id === task.id ? { ...item, status: newStatus } : item,
      ),
    );

    try {
      const data = await apiRequest(`/projects/${projectId}/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });

      setTasks((current) =>
        current.map((item) => (item.id === task.id ? data.task : item)),
      );
    } catch (error) {
      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? { ...item, status: previousStatus } : item,
        ),
      );

      setActionError(error.message);
    }
  };

  // Delete task
  const handleDelete = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) {
      return;
    }

    setActionError("");

    try {
      await apiRequest(`/projects/${projectId}/tasks/${task.id}`, {
        method: "DELETE",
      });

      setTasks((current) => current.filter((item) => item.id !== task.id));

      setPagination((current) =>
        current
          ? {
              ...current,
              totalTasks: Math.max(0, current.totalTasks - 1),
            }
          : current,
      );
    } catch (error) {
      setActionError(error.message);
    }
  };

  const handleFilterSubmit = (event) => {
    event.preventDefault();

    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const clearFilters = () => {
    const defaults = {
      search: "",
      priority: "",
      assignedToId: "",
      sortBy: "createdAt",
      sortOrder: "desc",
    };

    setFilters(defaults);
    setAppliedFilters({});
    setPage(1);
  };

  if (loading) {
    return <div className="page-message">Loading project...</div>;
  }

  if (error || !project) {
    return <div className="page-message">{error || "Project not found"}</div>;
  }

  const role = project.membership?.role;

  const canManageAllTasks = ["OWNER", "ADMIN"].includes(role);

  const canDeleteTask = (task) =>
    canManageAllTasks || task.createdById === user?.id;

  return (
    <div className="task-board-page">
      {/* Header */}
      <div className="task-board-header">
        <div>
          <button
            className="back-button"
            onClick={() => navigate(`/projects/${projectId}`)}
          >
            ← Back to Project
          </button>

          <span className="eyebrow">PROJECT WORKSPACE</span>

          <h1>{project.name}</h1>

          <p>Organize your team's work and track progress.</p>
        </div>

        <button className="primary-button" onClick={openCreateForm}>
          + Add Task
        </button>
      </div>

      {/* Filters */}
      <form className="task-filters" onSubmit={handleFilterSubmit}>
        <input
          name="search"
          placeholder="Search tasks..."
          value={filters.search}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              search: e.target.value,
            }))
          }
        />

        <select
          name="priority"
          value={filters.priority}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              priority: e.target.value,
            }))
          }
        >
          <option value="">All priorities</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        <select
          name="assignedToId"
          value={filters.assignedToId}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              assignedToId: e.target.value,
            }))
          }
        >
          <option value="">All assignees</option>

          {members.map((member) => (
            <option key={member.user.id} value={member.user.id}>
              {member.user.name}
            </option>
          ))}
        </select>

        <select
          name="sortBy"
          value={filters.sortBy}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              sortBy: e.target.value,
            }))
          }
        >
          <option value="createdAt">Date created</option>
          <option value="dueDate">Deadline</option>
        </select>

        <select
          name="sortOrder"
          value={filters.sortOrder}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              sortOrder: e.target.value,
            }))
          }
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>

        <button className="primary-button" type="submit">
          Apply
        </button>

        <button
          className="secondary-button"
          type="button"
          onClick={clearFilters}
        >
          Clear
        </button>
      </form>

      {actionError && <p className="form-error">{actionError}</p>}

      {/* Task board */}
      {loadingTasks ? (
        <div className="page-message">Loading tasks...</div>
      ) : (
        <div className="task-columns">
          {STATUSES.map((status) => {
            const columnTasks = tasks.filter(
              (task) => task.status === status.value,
            );

            return (
              <section
                className={`task-column ${status.value.toLowerCase()}`}
                key={status.value}
              >
                <div className="task-column-header">
                  <h2>{status.label}</h2>
                  <span>{columnTasks.length}</span>
                </div>

                <div className="task-column-content">
                  {columnTasks.length === 0 ? (
                    <div className="column-empty">No tasks here</div>
                  ) : (
                    columnTasks.map((task) => (
                      <article className="task-card" key={task.id}>
                        <div className="task-card-top">
                          <span
                            className={`priority ${task.priority.toLowerCase()}`}
                          >
                            {task.priority}
                          </span>

                          {canDeleteTask(task) && (
                            <button
                              className="icon-button delete-task-button"
                              onClick={() => handleDelete(task)}
                              title="Delete task"
                            >
                              ×
                            </button>
                          )}
                        </div>

                        <h3>{task.title}</h3>

                        <p className="task-description">
                          {task.description || "No description provided."}
                        </p>

                        <div className="task-card-details">
                          {task.dueDate && (
                            <span>
                              <span aria-hidden="true">📅</span>{" "}
                              {formatDate(task.dueDate)}
                            </span>
                          )}

                          <span>
                            {task.assignedTo
                              ? `Assigned: ${task.assignedTo.name}`
                              : "Unassigned"}
                          </span>

                          <span className="task-creator">
                            Created by {task.createdBy.name}
                          </span>
                        </div>

                        <div className="task-card-actions">
                          <select
                            value={task.status}
                            onChange={(e) =>
                              handleStatusChange(task, e.target.value)
                            }
                            aria-label={`Change status of ${task.title}`}
                          >
                            {STATUSES.map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>

                          <button
                            className="secondary-button"
                            onClick={() => openEditForm(task)}
                          >
                            Edit
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="task-pagination">
          <button
            className="secondary-button"
            disabled={!pagination.hasPreviousPage}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>

          <span>
            Page {pagination.page} of {pagination.totalPages}
            {" · "}
            {pagination.totalTasks} tasks
          </span>

          <button
            className="secondary-button"
            disabled={!pagination.hasNextPage}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      )}

      {/* Create/Edit modal */}
      {modalTask !== null && (
        <div className="task-modal-overlay">
          <form className="task-modal" onSubmit={handleSubmit}>
            <h2>{modalTask === "create" ? "Create Task" : "Edit Task"}</h2>

            <label htmlFor="task-title">Title</label>
            <input
              id="task-title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              maxLength={150}
              required
            />

            <label htmlFor="task-description">Description</label>
            <textarea
              id="task-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              maxLength={3000}
              rows={4}
            />

            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              name="priority"
              value={formData.priority}
              onChange={handleChange}
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>

            <label htmlFor="task-due-date">Deadline</label>
            <input
              id="task-due-date"
              name="dueDate"
              type="date"
              value={formData.dueDate}
              onChange={handleChange}
            />

            <label htmlFor="task-assignee">Assign to</label>
            <select
              id="task-assignee"
              name="assignedToId"
              value={formData.assignedToId}
              onChange={handleChange}
            >
              <option value="">Unassigned</option>

              {members.map((member) => (
                <option key={member.user.id} value={member.user.id}>
                  {member.user.name}
                </option>
              ))}
            </select>

            {formError && <p className="form-error">{formError}</p>}

            <div className="task-modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : modalTask === "create"
                    ? "Create Task"
                    : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default TaskBoardPage;
