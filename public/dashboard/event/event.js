const games = [
  {
    title: "Team A vs Team B",
    time: "2026-04-12 18:00",
    price: "₱150",
    location: "Quezon City Court",
    image: "https://images.unsplash.com/photo-1546519638-68e109498ffc"
  },
  {
    title: "Lakers vs Warriors",
    time: "2026-04-12 19:30",
    price: "₱200",
    location: "Diliman Arena",
    image: "https://images.unsplash.com/photo-1517649763962-0c623066013b"
  },
  {
    title: "Bulls vs Celtics",
    time: "2026-04-13 18:00",
    price: "₱180",
    location: "Manila Sports Center",
    image: "https://images.unsplash.com/photo-1599058917212-d750089bc07e"
  }
];

let filtered = [...games];

function renderGames(list) {
  const grid = document.getElementById("gameGrid");
  grid.innerHTML = "";

  list.forEach((g, index) => {
    grid.innerHTML += `
      <div class="game-card" onclick="openModal(${index})">
        <img src="${g.image}">
        <h2>${g.title}</h2>
        <p>🕒 ${g.time}</p>
        <p>💰 ${g.price}</p>
        <p>📍 ${g.location}</p>
      </div>
    `;
  });
}

function filterGames() {
  const date = document.getElementById("searchDate").value;
  const location = document.getElementById("searchLocation").value.toLowerCase();

  filtered = games.filter(g => {
    const matchDate = date ? g.time.includes(date) : true;
    const matchLocation = location ? g.location.toLowerCase().includes(location) : true;
    return matchDate && matchLocation;
  });

  renderGames(filtered);
}

function resetFilter() {
  document.getElementById("searchDate").value = "";
  document.getElementById("searchLocation").value = "";

  filtered = [...games];
  renderGames(filtered);
}

function openModal(index) {
  const g = filtered[index];

  document.getElementById("modalImg").src = g.image;
  document.getElementById("modalTitle").innerText = g.title;
  document.getElementById("modalTime").innerText = "Time: " + g.time;
  document.getElementById("modalPrice").innerText = "Price: " + g.price;
  document.getElementById("modalLocation").innerText = "Location: " + g.location;

  document.getElementById("modal").style.display = "flex";
}

function closeModal(e) {
  if (!e || e.target.id === "modal") {
    document.getElementById("modal").style.display = "none";
  }
}

function goBack() {
  window.location.href = "/dashboard/dashboard.html";
}

renderGames(games);
