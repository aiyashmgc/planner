// dashboard.js
import {
  generateUUID,
  downloadPageAsImage,
  formatDateDDMMYYYY,
  toISODate,
  debounce,
} from './utils.js';

const btnBackPlanner = document.getElementById('btn-back-planner');
const btnDownloadDashboard = document.getElementById('btn-download-dashboard');
const dashboardContainer = document.getElementById('dashboard-container');

let projects = [];
let teams = [];
let gypsumTeamIds = new Set();
let paintTeamIds = new Set();

function loadProjects() {
  const data = localStorage.getItem('modernGypsumProjects');
  if (data) {
    projects = JSON.parse(data);
  } else {
    projects = [];
  }
}

function loadTeams() {
  const data = localStorage.getItem('modernGypsumTeams');
  if (data) {
    teams = JSON.parse(data);
  } else {
    teams = [
      { id: 'team-gypsum', name: 'Gypsum Team', color: '#1abc9c' },
      { id: 'team-paint', name: 'Gypsum Paint Team', color: '#f39c12' },
      { id: 'team-other', name: 'Other', color: '#7f8c8d' },
    ];
  }
}

function identifyGypsumPaintTeams() {
  gypsumTeamIds.clear();
  paintTeamIds.clear();

  teams.forEach((team) => {
    const lower = team.name.toLowerCase();
    if (lower.includes('gypsum')) gypsumTeamIds.add(team.id);
    else if (lower.includes('paint')) paintTeamIds.add(team.id);
  });
}

// Aggregate tasks by team for gypsum & paint teams only, cumulative over all projects
function aggregateTasksByTeam() {
  const agg = {};
  projects.forEach((project) => {
    project.areas.forEach((area) => {
      area.tasks.forEach((task) => {
        let teamId = task.team;
        // If custom team name exists, get team by matching name or fallback
        if (task.customTeamName) {
          const customTeam = teams.find(t => t.name.toLowerCase() === task.customTeamName.toLowerCase());
          if (customTeam) teamId = customTeam.id;
        }

        if (!teamId) return;

        if (!agg[teamId]) agg[teamId] = [];

        // Include project name & area initials for display
        agg[teamId].push({
          ...task,
          projectName: project.name,
          areaInitial: area.name ? area.name.trim().charAt(0).toLowerCase() : '',
          projectId: project.id,
          teamName: teams.find(t => t.id === teamId)?.name || 'Unknown',
          color: teams.find(t => t.id === teamId)?.color || '#999999',
        });
      });
    });
  });
  return agg;
}

// Calculate Gantt timeline dates (fixed 14-day window starting earliest task start date)
function getGanttDates(tasks) {
  if (!tasks || tasks.length === 0) return [];

  // Find earliest start and latest end date from all tasks
  let minDate = null;
  tasks.forEach(t => {
    if (t.startDate) {
      const dt = new Date(t.startDate);
      if (!minDate || dt < minDate) minDate = dt;
    }
  });
  if (!minDate) minDate = new Date();

  // Build 14 days from minDate
  const dates = [];
  for (let i = 0; i < 14; i++) {
    const dt = new Date(minDate);
    dt.setDate(dt.getDate() + i);
    dates.push(dt);
  }
  return dates;
}

// Create dashboard gantt calendar for given team tasks
function createGanttCalendar(teamId, tasks) {
  const team = teams.find(t => t.id === teamId);
  if (!team) return null;

  const container = document.createElement('div');
  container.classList.add('gantt-container');

  const title = document.createElement('h2');
  title.textContent = `${team.name} - Cumulative Schedule`;
  title.style.color = team.color;
  container.appendChild(title);

  // Gantt header showing 14 days date numbers (without month)
  const ganttHeader = document.createElement('div');
  ganttHeader.classList.add('gantt-header');

  const labelDiv = document.createElement('div');
  labelDiv.className = 'gantt-team-label';
  labelDiv.textContent = '';
  ganttHeader.appendChild(labelDiv);

  const dates = getGanttDates(tasks);
  dates.forEach((date) => {
    const dayDiv = document.createElement('div');
    dayDiv.textContent = date.getDate();
    dayDiv.title = `${date.toLocaleString('default', { month: 'short' })} ${date.getDate()} ${date.getFullYear()}`;
    ganttHeader.appendChild(dayDiv);
  });

  container.appendChild(ganttHeader);

  // Since tasks may be many, group tasks by project for color coding
  // Group tasks by project and merge tasks per project into one bar per team
  const projectGroups = {};
  tasks.forEach((task) => {
    if (!projectGroups[task.projectId]) projectGroups[task.projectId] = { tasks: [], color: null, name: '' };
    projectGroups[task.projectId].tasks.push(task);
    projectGroups[task.projectId].color = task.color || '#666';
    projectGroups[task.projectId].name = task.projectName || '';
  });

  // Single gantt row (since combining all tasks of team)
  const ganttRow = document.createElement('div');
  ganttRow.classList.add('gantt-row');

  const teamLabel = document.createElement('div');
  teamLabel.className = 'gantt-team-label';
  teamLabel.textContent = team.name;
  teamLabel.style.color = team.color;
  ganttRow.appendChild(teamLabel);

  const tasksContainer = document.createElement('div');
  tasksContainer.className = 'gantt-tasks-container';

  // Width scale: each day 40px wide
  const dayWidth = 40;
  const totalWidth = dates.length * dayWidth;
  tasksContainer.style.width = totalWidth + 'px';
  tasksContainer.style.position = 'relative';

  // Create background grid vertical dotted lines for each day
  for (let i = 0; i < dates.length; i++) {
    const line = document.createElement('div');
    line.style.position = 'absolute';
    line.style.left = i * dayWidth + 'px';
    line.style.top = '0';
    line.style.bottom = '0';
    line.style.borderLeft = '1px dotted #bbb';
    line.style.height = '100%';
    tasksContainer.appendChild(line);
  }

  // For each project group, create a task bar representing all tasks under it
  Object.values(projectGroups).forEach(({ tasks: projTasks, color, name }) => {
    // Calculate earliest start and latest end for project tasks in this team
    let startDates = projTasks
      .filter(t => t.startDate)
      .map(t => new Date(t.startDate))
      .filter(d => !isNaN(d));
    let endDates = projTasks
      .filter(t => t.endDate)
      .map(t => new Date(t.endDate))
      .filter(d => !isNaN(d));

    if (startDates.length === 0 || endDates.length === 0) return;

    const minStart = new Date(Math.min(...startDates));
    const maxEnd = new Date(Math.max(...endDates));

    const ganttStart = dates[0];
    const dayDiffStart = Math.floor((minStart - ganttStart) / (1000 * 60 * 60 * 24));
    const dayDiffEnd = Math.ceil((maxEnd - ganttStart) / (1000 * 60 * 60 * 24));
    const leftPos = dayDiffStart * dayWidth;
    const barWidth = (dayDiffEnd - dayDiffStart + 1) * dayWidth;

    // Clamp leftPos and width inside container
    const clampedLeft = Math.max(leftPos, 0);
    const clampedWidth = Math.min(barWidth, totalWidth - clampedLeft);

    const bar = document.createElement('div');
    bar.className = 'gantt-task-bar';
    bar.style.left = clampedLeft + 'px';
    bar.style.width = clampedWidth + 'px';
    bar.style.backgroundColor = color;
    bar.title = `${name} (${formatDateDDMMYYYY(minStart)} - ${formatDateDDMMYYYY(maxEnd)})`;

    // Show small text with project initials from name, or "P"
    const initials = name ? name.match(/\b\w/g).join('').toLowerCase() : 'p';
    const initialsSpan = document.createElement('span');
    initialsSpan.className = 'area-initial';
    initialsSpan.textContent = initials;
    bar.appendChild(initialsSpan);

    tasksContainer.appendChild(bar);
  });

  ganttRow.appendChild(tasksContainer);
  container.appendChild(ganttRow);

  return container;
}

function renderDashboard() {
  dashboardContainer.innerHTML = '';

  identifyGypsumPaintTeams();

  const aggregatedTasks = aggregateTasksByTeam();

  // Show calendars only for gypsum and paint teams
  gypsumTeamIds.forEach((teamId) => {
    if (aggregatedTasks[teamId]) {
      const gantt = createGanttCalendar(teamId, aggregatedTasks[teamId]);
      if (gantt) dashboardContainer.appendChild(gantt);
    }
  });

  paintTeamIds.forEach((teamId) => {
    if (aggregatedTasks[teamId]) {
      const gantt = createGanttCalendar(teamId, aggregatedTasks[teamId]);
      if (gantt) dashboardContainer.appendChild(gantt);
    }
  });
}

btnBackPlanner.addEventListener('click', () => {
  window.location.href = 'index.html';
});

btnDownloadDashboard.addEventListener('click', () => {
  downloadPageAsImage(document.body, 'GypsumDashboard.png');
});

loadTeams();
loadProjects();
renderDashboard();
