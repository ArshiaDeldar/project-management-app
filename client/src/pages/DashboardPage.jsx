import { useEffect, useState } from "react";

import { apiRequest } from "../api/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import StatCard from "../components/StatCard.jsx";

const DashboardPage = () => {
  const { user } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const data = await apiRequest("/dashboard");
        setDashboard(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return <div className="page-message">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="page-message form-error">{error}</div>;
  }

  const { summary, taskByStatus, upcomingTasks, recentProjects } = dashboard;

  const formatDate = (date) => {
    if (!date) return "No deadline";

    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Welcome back, {user?.name}!</h1>
          <p className="header-subtitle">
            Here's what's happening with your projects.
          </p>
        </div>

        <div className="header-date">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </div>
      </header>

      {/* Statistics */}
      <section className="stats-grid">
        <StatCard
          title="My Projects"
          value={summary.totalProjects}
          icon="📁"
          description="Projects you belong to"
        />

        <StatCard
          title="Assigned Tasks"
          value={summary.totalAssignedTasks}
          icon="📋"
          description="Tasks assigned to you"
        />

        <StatCard
          title="Overdue Tasks"
          value={summary.overdueTasks}
          icon="⏰"
          description="Tasks past their deadline"
        />

        <StatCard
          title="Due This Week"
          value={summary.dueInNext7Days}
          icon="📅"
          description="Tasks due in the next 7 days"
        />
      </section>

      {/* Task status */}
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>My Tasks</h2>
            <p>Your assigned tasks by status</p>
          </div>
        </div>

        <div className="status-grid">
          <div className="status-card">
            <span className="status-dot todo"></span>
            <span>To Do</span>
            <strong>{taskByStatus.TODO}</strong>
          </div>

          <div className="status-card">
            <span className="status-dot in-progress"></span>
            <span>In Progress</span>
            <strong>{taskByStatus.IN_PROGRESS}</strong>
          </div>

          <div className="status-card">
            <span className="status-dot done"></span>
            <span>Done</span>
            <strong>{taskByStatus.DONE}</strong>
          </div>
        </div>
      </section>

      {/* Upcoming tasks */}
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>Upcoming Tasks</h2>
            <p>Your next deadlines</p>
          </div>
        </div>

        {upcomingTasks.length === 0 ? (
          <div className="empty-state">
            No upcoming tasks. You're all caught up!
          </div>
        ) : (
          <div className="task-list">
            {upcomingTasks.map((task) => (
              <div className="task-row" key={task.id}>
                <div className="task-main">
                  <strong>{task.title}</strong>
                  <span>{task.project.name}</span>
                </div>

                <span className={`priority ${task.priority.toLowerCase()}`}>
                  {task.priority}
                </span>

                <span className="task-date">{formatDate(task.dueDate)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent projects */}
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>Recent Projects</h2>
            <p>Your latest projects</p>
          </div>
        </div>

        {recentProjects.length === 0 ? (
          <div className="empty-state">
            You haven't joined any projects yet.
          </div>
        ) : (
          <div className="projects-grid">
            {recentProjects.map((project) => (
              <div className="project-card" key={project.id}>
                <div className="project-icon">📁</div>

                <h3>{project.name}</h3>

                <p>{project.description || "No description provided."}</p>

                <div className="project-meta">
                  <span>{project._count.tasks} tasks</span>
                  <span>{project._count.members} members</span>
                </div>

                <small>Created {formatDate(project.createdAt)}</small>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default DashboardPage;
