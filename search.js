import { buildExamples } from "./builds-data.js";

const pages = [
    {
        title: "Powerlifting equipment",
        href: "powerlifting.html",
        description: "Custom powerlifting equipment, including racks and monolifts.",
        keywords: "strength lifting squat bench press rack"
    },
    {
        title: "Strongman equipment",
        href: "strongman.html",
        description: "Strongman machines and equipment configured for your needs.",
        keywords: "strength yoke log carry farmer"
    },
    {
        title: "General equipment",
        href: "general.html",
        description: "Custom equipment outside the powerlifting and strongman categories.",
        keywords: "custom build machines"
    },
    {
        title: "Custom builds",
        href: "custom.html",
        description: "Describe a one-off custom equipment build.",
        keywords: "custom fabrication"
    },
    {
        title: "Build examples",
        href: "builds.html",
        description: "Browse interactive 3D equipment models and build details.",
        keywords: "3D CAD model gallery"
    },
    {
        title: "Blog",
        href: "blog.html",
        description: "Read articles about strength equipment and custom builds.",
        keywords: "articles guides"
    },
    {
        title: "Request a quote",
        href: "request.html",
        description: "Send equipment specifications and request a build quote.",
        keywords: "price quote dimensions materials finish"
    },
    {
        title: "Account and saved measurements",
        href: "account.html",
        description: "Sign in and manage saved equipment-fit measurements.",
        keywords: "login sign in profile"
    },
    {
        title: "Contact",
        href: "contact.html",
        description: "Get in touch with Oxide Equipment.",
        keywords: "support message email"
    },
    {
        title: "Certifications and safety testing",
        href: "certifications.html",
        description: "Safety testing records and applicable certifications.",
        keywords: "quality safety documents"
    },
    {
        title: "Settings",
        href: "settings.html",
        description: "Change site appearance preferences, including dark mode.",
        keywords: "theme appearance dark light"
    }
];

const buildResults = buildExamples.map(example => ({
    title: example.title,
    href: "builds.html",
    description: example.description,
    keywords: [
        ...(example.highlights ?? []),
        ...(example.specifications ?? []).flatMap(specification => [specification.label, specification.value])
    ].join(" ")
}));
const searchIndex = [...pages, ...buildResults];

const searchInput = document.getElementById("search-query");
const statusMessage = document.getElementById("search-status");
const resultsList = document.getElementById("search-results");
const query = new URLSearchParams(window.location.search).get("q")?.trim() ?? "";

searchInput.value = query;
if (!query) {
    statusMessage.textContent = "Enter a search term to find equipment, builds, and site pages.";
} else {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = searchIndex.filter(item => {
        const searchableText = `${item.title} ${item.description} ${item.keywords ?? ""}`.toLowerCase();
        return terms.every(term => searchableText.includes(term));
    });

    for (const match of matches) {
        const result = document.createElement("li");
        const link = document.createElement("a");
        link.href = match.href;
        link.textContent = match.title;
        const description = document.createElement("p");
        description.textContent = match.description;
        result.append(link, description);
        resultsList.append(result);
    }

    statusMessage.textContent = matches.length
        ? `${matches.length} result${matches.length === 1 ? "" : "s"} found for "${query}".`
        : `No results found for "${query}". Try another search.`;
}
