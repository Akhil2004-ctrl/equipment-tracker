const API_URL = "/api/equipment/";
const WS_URL = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws/equipment/`;

const equipmentForm = document.getElementById("equipmentForm");
const equipmentList = document.getElementById("equipmentList");

const nameInput = document.getElementById("name");
const typeInput = document.getElementById("type");
const statusInput = document.getElementById("status");
const equipmentIdInput = document.getElementById("equipmentId");

const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEdit");
const formTitle = document.getElementById("formTitle");
const formMessage = document.getElementById("formMessage");

const searchInput = document.getElementById("searchEquipment");
const filterStatus = document.getElementById("filterStatus");

const connectionDot = document.getElementById("connectionDot");
const connectionText = document.getElementById("connectionText");

let equipmentData = [];
let socket = null;
let reconnectTimer = null;

/* INITIALIZATION */

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  loadEquipment();
  connectWebSocket();
});

/* API REQUEST */

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let errorMessage = "Something went wrong.";

    try {
      const errorData = await response.json();
      errorMessage = Object.values(errorData).flat().join(" ");
    } catch {
      errorMessage = `Request failed: ${response.status}`;
    }

    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

/* LOAD EQUIPMENT */

async function loadEquipment() {
  try {
    equipmentData = await apiRequest(API_URL);

    renderEquipment();
    updateStatistics();
  } catch (error) {
    console.error("Loading equipment failed:", error);

    equipmentList.innerHTML = `
            <tr>
                <td colspan="4" class="empty-state">
                    Unable to load equipment. Check the server.
                </td>
            </tr>
        `;
  }
}

/* DISPLAY EQUIPMENT */

function renderEquipment() {
  equipmentList.innerHTML = "";

  const searchTerm = searchInput.value.trim().toLowerCase();
  const selectedStatus = filterStatus.value;

  const filteredEquipment = equipmentData.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm) ||
      item.equipment_type.toLowerCase().includes(searchTerm);

    const matchesStatus =
      selectedStatus === "All" || item.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  document.getElementById("inventoryCount").textContent =
    `${filteredEquipment.length} Items`;

  if (filteredEquipment.length === 0) {
    equipmentList.innerHTML = `
            <tr>
                <td colspan="4" class="empty-state">
                    No equipment found.
                </td>
            </tr>
        `;

    return;
  }

  filteredEquipment.forEach((item) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = item.name;

    const typeCell = document.createElement("td");
    typeCell.textContent = item.equipment_type;

    const statusCell = document.createElement("td");

    const badge = document.createElement("span");
    badge.className = `status-badge ${getStatusClass(item.status)}`;
    badge.textContent = item.status;

    statusCell.appendChild(badge);

    const actionsCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "action-buttons";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "action-button edit-button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editEquipment(item.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "action-button delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteEquipment(item.id));

    actions.append(editButton, deleteButton);
    actionsCell.appendChild(actions);

    row.append(nameCell, typeCell, statusCell, actionsCell);

    equipmentList.appendChild(row);
  });
}

function getStatusClass(status) {
  if (status === "Available") return "status-available";
  if (status === "In Use") return "status-in-use";
  return "status-maintenance";
}

/* DASHBOARD STATISTICS */

function updateStatistics() {
  const total = equipmentData.length;

  const available = equipmentData.filter(
    (item) => item.status === "Available",
  ).length;

  const inUse = equipmentData.filter((item) => item.status === "In Use").length;

  const maintenance = equipmentData.filter(
    (item) => item.status === "Maintenance",
  ).length;

  document.getElementById("total").textContent = total;
  document.getElementById("available").textContent = available;
  document.getElementById("inuse").textContent = inUse;
  document.getElementById("maintenance").textContent = maintenance;
}

/* ADD AND UPDATE */

equipmentForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const equipment_type = typeInput.value.trim();
  const status = statusInput.value;

  if (!name || !equipment_type) {
    showMessage("Please fill in all required fields.", true);
    return;
  }

  const equipmentId = equipmentIdInput.value;

  const payload = {
    name,
    equipment_type,
    status,
  };

  submitButton.disabled = true;
  submitButton.textContent = "Saving...";

  try {
    if (equipmentId) {
      await apiRequest(`${API_URL}${equipmentId}/`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      showMessage("Equipment updated successfully.");
    } else {
      await apiRequest(API_URL, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      showMessage("Equipment added successfully.");
    }

    resetForm();
    await loadEquipment();
  } catch (error) {
    showMessage(error.message, true);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = equipmentIdInput.value
      ? "Update Equipment"
      : "Add Equipment";
  }
});

/* EDIT */

function editEquipment(id) {
  const item = equipmentData.find((equipment) => equipment.id === id);

  if (!item) return;

  equipmentIdInput.value = item.id;
  nameInput.value = item.name;
  typeInput.value = item.equipment_type;
  statusInput.value = item.status;

  formTitle.textContent = "Edit Equipment";
  submitButton.textContent = "Update Equipment";
  cancelEditButton.hidden = false;

  document.querySelector(".add-panel").scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

/* DELETE */

async function deleteEquipment(id) {
  const item = equipmentData.find((equipment) => equipment.id === id);

  if (!item) return;

  const confirmed = confirm(`Are you sure you want to delete "${item.name}"?`);

  if (!confirmed) return;

  try {
    await apiRequest(`${API_URL}${id}/`, {
      method: "DELETE",
    });

    if (equipmentIdInput.value === String(id)) {
      resetForm();
    }

    showMessage("Equipment deleted successfully.");
    await loadEquipment();
  } catch (error) {
    showMessage(error.message, true);
  }
}

/* RESET FORM */

function resetForm() {
  equipmentForm.reset();

  equipmentIdInput.value = "";

  formTitle.textContent = "Add Equipment";
  submitButton.textContent = "Add Equipment";

  cancelEditButton.hidden = true;
}

cancelEditButton.addEventListener("click", resetForm);

/* SEARCH AND FILTER */

searchInput.addEventListener("input", renderEquipment);
filterStatus.addEventListener("change", renderEquipment);

/* MESSAGES */

function showMessage(message, isError = false) {
  formMessage.textContent = message;
  formMessage.classList.toggle("error", isError);

  setTimeout(() => {
    formMessage.textContent = "";
    formMessage.classList.remove("error");
  }, 3500);
}

/* WEBSOCKET CONNECTION */

function connectWebSocket() {
  clearTimeout(reconnectTimer);

  socket = new WebSocket(WS_URL);

  socket.onopen = () => {
    connectionDot.classList.add("connected");
    connectionText.textContent = "Live updates connected";
  };

  socket.onmessage = async (event) => {
    try {
      const data = JSON.parse(event.data);

      if (data.type === "equipment_update") {
        await loadEquipment();

        if (data.action === "updated") {
          console.log("Equipment updated:", data.equipment_id);
        }
      }
    } catch (error) {
      console.error("WebSocket message error:", error);
    }
  };

  socket.onerror = (error) => {
    console.error("WebSocket error:", error);
  };

  socket.onclose = () => {
    connectionDot.classList.remove("connected");
    connectionText.textContent = "Reconnecting...";

    reconnectTimer = setTimeout(connectWebSocket, 3000);
  };
}

/* CLOSE SOCKET WHEN PAGE IS CLOSED */

window.addEventListener("beforeunload", () => {
  clearTimeout(reconnectTimer);

  if (socket) {
    socket.close();
  }
});
