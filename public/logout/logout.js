function logout() {
  // remove session token
  localStorage.removeItem("token");

  // redirect to login page
  window.location.href = "/login/login.html";
}

// optional: auto logout on page load
window.onload = function () {
  localStorage.removeItem("token");
  console.log("User logged out automatically");
};
