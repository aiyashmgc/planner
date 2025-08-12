// script.js
import {
  generateUUID,
  downloadPageAsImage,
  formatDateDDMMYYYY,
  parseDateDDMMYYYY,
  toISODate,
  debounce,
} from './utils.js';

const projectSelect = document.getElementById('project-select');
const btnNewProject = document.getElementById('btn-new-project');
const btnDeleteProject = document.getElementById('btn-delete-project');
const areasContainer = document.getElementById('areas-container');
const btnDownloadPage = document.getElementById('btn-download-page');
const btnGanttView = document.getElementById('btn-gantt-view');
const btnLegendView = document.getElementById('btn-legend-view');
const legendView = document.getElementById('legend-view');
const legendList = document.getElementById('legend-list');
const btnAddTeam = document.getElementById('btn-add-team');

let projects = [];
let currentProjectId = null;
let teams = [
  { id: 'team-gypsum', name: 'Gypsum Team', color: '#1abc9c' },
  { id: 'team-paint', name: 'Gypsum Paint Team', color: '#f39c12' },
  { id: 'team-other', name: 'Other', color: '#7f8c8d' },
];

// Initialization
function loadProjects() {
  const data = localStorage.getItem('modernGypsumProjects');
  if (data) {
    projects = JSON.parse(data);
  } else {
    // Create default project if none exists
    const defaultProject = {
      id: generateUUID(),
      name: 'Default Project',
      areas: [],
    };
    projects = [defaultProject];
    saveProjects();
  }
  if (!currentProjectId && projects.length > 0) {
    currentProjectId = projects[0].id;
  }
}

function saveProjects() {
  localStorage.setItem('modernGypsumProjects', JSON.stringify(projects));
}

function saveTeams() {
  localStorage.setItem('modernGypsumTeams', JSON.stringify(teams));
}

function loadTeams() {
  const data = localStorage.getItem('modernGypsumTeams');
  if (data) {
    teams = JSON.parse(data);
  } else {
    saveTeams();
  }
}

function getCurrentProject() {
  return projects.find((p) => p.id === currentProjectId);
}

function renderProjectSelect() {
  projectSelect.innerHTML = '';
  projects.forEach((project) => {
    const option = document.createElement('option');
    option.value = project.id;
    option.textContent = project.name;
    if (project.id === currentProjectId) {
      option.selected = true;
    }
    projectSelect.appendChild(option);
  });
}

function createAreaBlock(area, areaIndex) {
  const areaBlock = document.createElement('div');
  areaBlock.classList.add('area-block');

  const areaHeader = document.createElement('div');
  areaHeader.classList.add('area-header');

  const areaNameInput = document.createElement('input');
  areaNameInput.type = 'text';
  areaNameInput.value = area.name;
  areaNameInput.placeholder = 'Area Name';
  areaNameInput.addEventListener('input', debounce(() => {
    area.name = areaNameInput.value.trim();
    saveProjects();
  }, 500));

  const btnAddTask = document.createElement('button');
  btnAddTask.textContent = 'Add New Task';
  btnAddTask.addEventListener('click', () => {
    const newTask = {
      id: generateUUID(),
      team: teams[0].id,
      startDate: '',
      endDate: '',
      notes: '',
      completed: false,
    };
    area.tasks.push(newTask);
    saveProjects();
    renderAreas();
  });

  areaHeader.appendChild(areaNameInput);
  areaHeader.appendChild(btnAddTask);
  areaBlock.appendChild(areaHeader);

  // Tasks container
  area.tasks.forEach((task, taskIndex) => {
    const taskRow = document.createElement('div');
    taskRow.classList.add('task-row');

    // Team select with editable 'Other'
    const teamSelect = document.createElement('select');
    teams.forEach((team) => {
      const option = document.createElement('option');
      option.value = team.id;
      option.textContent = team.name;
      teamSelect.appendChild(option);
    });
    teamSelect.value = task.team || teams[0].id;
    taskRow.appendChild(teamSelect);

    // If 'Other' selected, show editable text input
    const otherTeamInput = document.createElement('input');
    otherTeamInput.type = 'text';
    otherTeamInput.placeholder = 'Enter team name';
    otherTeamInput.classList.add('hidden');
    otherTeamInput.value = '';

    function toggleOtherInput() {
      if (teamSelect.value === 'team-other') {
        otherTeamInput.classList.remove('hidden');
        if (!task.customTeamName) task.customTeamName = '';
        otherTeamInput.value = task.customTeamName || '';
      } else {
        otherTeamInput.classList.add('hidden');
        task.customTeamName = '';
      }
    }
    toggleOtherInput();

    teamSelect.addEventListener('change', () => {
      if (teamSelect.value === 'team-other') {
        toggleOtherInput();
      } else {
        task.team = teamSelect.value;
        task.customTeamName = '';
        saveProjects();
        renderAreas();
      }
    });
    otherTeamInput.addEventListener('input', debounce(() => {
      task.customTeamName = otherTeamInput.value.trim();
      saveProjects();
      renderAreas();
    }, 500));

    taskRow.appendChild(otherTeamInput);

    // Start date input (type date) with dd/mm/yyyy display
    const startDateInput = document.createElement('input');
    startDateInput.type = 'date';
    startDateInput.value = task.startDate ? toISODate(task.startDate) : '';
    startDateInput.addEventListener('change', () => {
      task.startDate = startDateInput.value;
      saveProjects();
      renderAreas();
    });
    taskRow.appendChild(startDateInput);

    // End date input
    const endDateInput = document.createElement('input');
    endDateInput.type = 'date';
    endDateInput.value = task.endDate ? toISODate(task.endDate) : '';
    endDateInput.addEventListener('change', () => {
      task.endDate = endDateInput.value;
      saveProjects();
      renderAreas();
    });
    taskRow.appendChild(endDateInput);

    // Notes input
    const notesInput = document.createElement('input');
    notesInput.type = 'text';
    notesInput.placeholder = 'Notes (optional)';
    notesInput.value = task.notes || '';
    notesInput.addEventListener('input', debounce(() => {
      task.notes = notesInput.value.trim();
      saveProjects();
    }, 500));
    taskRow.appendChild(notesInput);

    // Completed checkbox
    const completedCheckbox = document.createElement('input');
    completedCheckbox.type = 'checkbox';
    completedCheckbox.checked = !!task.completed;
    completedCheckbox.title = 'Mark as Completed';
    completedCheckbox.addEventListener('change', () => {
      task.completed = completedCheckbox.checked;
      saveProjects();
      renderAreas();
    });
    taskRow.appendChild(completedCheckbox);

    // Delete task button
    const btnDeleteTask = document.createElement('button');
    btnDeleteTask.classList.add('delete-task');
    btnDeleteTask.textContent = '×';
    btnDeleteTask.title = 'Delete Task';
    btnDeleteTask.addEventListener('click', () => {
      area.tasks.splice(taskIndex, 1);
      saveProjects();
      renderAreas();
    });
    taskRow.appendChild(btnDeleteTask);

    areaBlock.appendChild(taskRow);
  });

  return areaBlock;
}

function renderAreas() {
  areasContainer.innerHTML = '';
  const project = getCurrentProject();
  if (!project) return;

  project.areas.forEach((area, index) => {
    areasContainer.appendChild(createAreaBlock(area, index));
  });
}

// Project select change
projectSelect.addEventListener('change', () => {
  currentProjectId = projectSelect.value;
  renderProjectSelect();
  renderAreas();
});

// Add new project
btnNewProject.addEventListener('click', () => {
  const newName = prompt('Enter new project name:');
  if (newName && newName.trim().length > 0) {
    const newProject = {
      id: generateUUID(),
      name: newName.trim(),
      areas: [],
    };
    projects.push(newProject);
    currentProjectId = newProject.id;
    saveProjects();
    renderProjectSelect();
    renderAreas();
  }
});

// Delete current project
btnDeleteProject.addEventListener('click', () => {
  if (!currentProjectId) return;
  const idx = projects.findIndex((p) => p.id === currentProjectId);
  if (idx !== -1) {
    if (confirm(`Are you sure you want to delete project "${projects[idx].name}"?`)) {
      projects.splice(idx, 1);
      currentProjectId = projects.length ? projects[0].id : null;
      saveProjects();
      renderProjectSelect();
      renderAreas();
    }
  }
});

// Add new area button
const addAreaButton = document.createElement('button');
addAreaButton.classList.add('add-area-btn');
addAreaButton.textContent = 'Add New Area';
addAreaButton.addEventListener('click', () => {
  const project = getCurrentProject();
  if (!project) return;
  project.areas.push({ name: '', tasks: [] });
  saveProjects();
  renderAreas();
});
areasContainer.before(addAreaButton);

// Legend View Controls
btnGanttView.addEventListener('click', () => {
  btnGanttView.classList.add('active');
  btnLegendView.classList.remove('active');
  areasContainer.classList.remove('hidden');
  legendView.classList.add('hidden');
});

btnLegendView.addEventListener('click', () => {
  btnLegendView.classList.add('active');
  btnGanttView.classList.remove('active');
  areasContainer.classList.add('hidden');
  legendView.classList.remove('hidden');
  renderLegend();
});

// Legend rendering and team management
function renderLegend() {
  legendList.innerHTML = '';
  teams.forEach((team, index) => {
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.dataset.teamId = team.id;

    // Color picker
    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.className = 'color-picker';
    colorInput.value = team.color;
    colorInput.title = `Color for ${team.name}`;
    colorInput.addEventListener('input', () => {
      team.color = colorInput.value;
      saveTeams();
      renderAreas();
    });
    item.appendChild(colorInput);

    // Editable team name
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.value = team.name;
    nameInput.style.border = 'none';
    nameInput.style.background = 'transparent';
    nameInput.style.fontWeight = '700';
    nameInput.style.fontSize = '1rem';
    nameInput.addEventListener('input', debounce(() => {
      team.name = nameInput.value.trim() || 'Unnamed Team';
      saveTeams();
      renderAreas();
      renderLegend();
    }, 500));
    item.appendChild(nameInput);

    // Remove button (disable default teams)
    if (team.id !== 'team-gypsum' && team.id !== 'team-paint' && team.id !== 'team-other') {
      const btnRemove = document.createElement('button');
      btnRemove.className = 'remove-team-btn';
      btnRemove.textContent = '×';
      btnRemove.title = 'Remove Team';
      btnRemove.addEventListener('click', () => {
        if (confirm(`Remove team "${team.name}"?`)) {
          teams.splice(index, 1);
          saveTeams();
          renderLegend();
          renderAreas();
        }
      });
      item.appendChild(btnRemove);
    }
    legendList.appendChild(item);
  });
}

btnAddTeam.addEventListener('click', () => {
  // Add new team with default color and name
  const newTeam = {
    id: generateUUID(),
    name: 'New Team',
    color: '#3498db',
  };
  teams.push(newTeam);
  saveTeams();
  renderLegend();
});

// Download page image
btnDownloadPage.addEventListener('click', () => {
  downloadPageAsImage(document.body, `GypsumProject_${getCurrentProject()?.name || 'project'}.png`);
});

// Initial load
loadTeams();
loadProjects();
renderProjectSelect();
renderAreas();
renderLegend();

