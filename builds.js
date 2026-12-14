import { buildExamples } from "./builds-data.js";

const gallery = document.getElementById("build-gallery");
const emptyMessage = document.getElementById("build-empty");

async function renderBuildExamples() {
    if (buildExamples.length === 0) {
        return;
    }

    try {
        await import("https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js");
    } catch (error) {
        emptyMessage.textContent = `3D previews could not load: ${error.message}`;
        return;
    }

    emptyMessage.hidden = true;
    for (const example of buildExamples) {
        const figure = document.createElement("figure");
        figure.className = "build-card";

        const viewer = document.createElement("model-viewer");
        viewer.setAttribute("alt", example.alt);
        viewer.setAttribute("camera-controls", "");
        viewer.setAttribute("camera-orbit", "90deg 75deg auto");
        viewer.setAttribute("touch-action", "pan-y");
        viewer.setAttribute("interaction-prompt", "auto");
        viewer.setAttribute("loading", "lazy");
        if (example.orientation) {
            viewer.setAttribute("orientation", example.orientation);
        }
        if (example.poster) {
            viewer.setAttribute("poster", example.poster);
        }
        viewer.setAttribute("src", example.model);

        viewer.addEventListener("load", () => {
            for (const material of viewer.model.materials) {
                const pbr = material.pbrMetallicRoughness;
                pbr.setBaseColorFactor([0.06, 0.07, 0.07, 1]);
                pbr.setMetallicFactor(0.35);
                pbr.setRoughnessFactor(0.5);
            }
        });

        const caption = document.createElement("figcaption");
        caption.textContent = example.title;
        figure.append(viewer, caption);

        const description = document.createElement("p");
        description.textContent = example.description;
        figure.append(description);

        if (example.highlights?.length) {
            const highlights = document.createElement("section");
            highlights.className = "build-details";

            const highlightsTitle = document.createElement("h2");
            highlightsTitle.textContent = "Rack highlights";
            const highlightsList = document.createElement("ul");
            for (const highlight of example.highlights) {
                const item = document.createElement("li");
                item.textContent = highlight;
                highlightsList.append(item);
            }
            highlights.append(highlightsTitle, highlightsList);
            figure.append(highlights);
        }

        if (example.specifications?.length) {
            const specifications = document.createElement("section");
            specifications.className = "build-details";

            const specificationsTitle = document.createElement("h2");
            specificationsTitle.textContent = "Specifications";
            const table = document.createElement("table");
            table.className = "build-specifications";
            const tableBody = document.createElement("tbody");
            for (const specification of example.specifications) {
                const row = document.createElement("tr");
                const label = document.createElement("th");
                label.scope = "row";
                label.textContent = specification.label;
                const value = document.createElement("td");
                value.textContent = specification.value;
                row.append(label, value);
                tableBody.append(row);
            }
            table.append(tableBody);
            specifications.append(specificationsTitle, table);
            figure.append(specifications);
        }

        if (example.requestType && example.requestItem) {
            const quoteLink = document.createElement("a");
            const query = new URLSearchParams({
                type: example.requestType,
                item: example.requestItem
            });
            quoteLink.href = `request.html?${query.toString()}`;
            quoteLink.className = "button";
            quoteLink.textContent = "Request this build";
            figure.append(quoteLink);
        }
        gallery.append(figure);
    }
}

renderBuildExamples().catch(error => {
    emptyMessage.textContent = `Build examples could not load: ${error.message}`;
});
