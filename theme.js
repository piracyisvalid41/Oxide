const themeKey = "oxide-theme";
const storedTheme = localStorage.getItem(themeKey);

if (storedTheme === "dark") {
    document.documentElement.dataset.theme = "dark";
}

const darkModeToggle = document.getElementById("dark-mode-toggle");
if (darkModeToggle) {
    darkModeToggle.checked = storedTheme === "dark";
    darkModeToggle.addEventListener("change", () => {
        const theme = darkModeToggle.checked ? "dark" : "light";
        document.documentElement.dataset.theme = theme;
        localStorage.setItem(themeKey, theme);

        const status = document.getElementById("settings-status");
        status.textContent = darkModeToggle.checked ? "Dark mode enabled." : "Dark mode disabled.";
    });
}
