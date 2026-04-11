// show user in header
document.getElementById("userDisplay").innerText =
  "👤 " + (localStorage.getItem("username") || "Player");

// welcome text
document.getElementById("welcome").innerText =
  "Welcome, " + (localStorage.getItem("username") || "Player");

// logout
function logout() {
  localStorage.removeItem("username");
  window.location.href = "/logout/logout.html";
}

function openEvents() {
  window.location.href = "/dashboard/event/event.html";
}

function openTournament() {
  window.location.href = "/tournament/tournament.html";
}

