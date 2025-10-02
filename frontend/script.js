const API_URL = "http://localhost:5000";
let token = localStorage.getItem("token");

// Redirect if logged in
if (window.location.pathname.includes("index.html") && token) {
  window.location.href = "dashboard.html";
}
if (window.location.pathname.includes("dashboard.html") && !token) {
  window.location.href = "index.html";
}

// Register
async function register() {
  const username = document.getElementById("regUser").value;
  const password = document.getElementById("regPass").value;
  const res = await fetch(`${API_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });

  if (res.ok) {
    alert("✅ Registered! Please login.");
  } else {
    alert("❌ Register failed");
  }
}

// Login
async function login() {
  const username = document.getElementById("logUser").value;
  const password = document.getElementById("logPass").value;
  const res = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  if (res.ok && data.token) {
    localStorage.setItem("token", data.token);
    window.location.href = "dashboard.html";
  } else {
    alert("❌ Login failed");
  }
}

// Logout
function logout() {
  localStorage.removeItem("token");
  window.location.href = "index.html";
}

// Load Tasks
async function getTasks() {
  const res = await fetch(`${API_URL}/tasks`, {
    headers: { Authorization: "Bearer " + token }
  });
  const tasks = await res.json();
  const list = document.getElementById("taskList");
  list.innerHTML = "";
  tasks.forEach(t => {
    const li = document.createElement("li");
    li.textContent = t.title + " - " + (t.done ? "✅ Done" : "⏳ Pending");
    if (t.done) li.classList.add("done");

    // toggle button
    const btn = document.createElement("button");
    btn.textContent = t.done ? "Undo" : "Mark Done";
    btn.onclick = () => toggleTask(t._id, !t.done);

    li.appendChild(btn);
    list.appendChild(li);
  });
}

// Add Task
async function addTask() {
  const title = document.getElementById("taskTitle").value;
  const description = document.getElementById("taskDesc").value;
  const res = await fetch(`${API_URL}/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify({ title, description })
  });
  if (res.ok) {
    getTasks();
  }
}

// Toggle task done/undone
async function toggleTask(id, done) {
  const res = await fetch(`${API_URL}/tasks/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify({ done })
  });
  if (res.ok) {
    getTasks();
  }
}

// Auto load tasks if on dashboard
if (window.location.pathname.includes("dashboard.html")) {
  getTasks();
}
