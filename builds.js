import { buildExamples } from "./builds-data.js";

const gallery = document.getElementById("build-gallery");
const emptyMessage = document.getElementById("build-empty");

async function renderBuildExamples() {
    if (buildExamples.length === 0) {
        return;
    }
    emptyMessage.hidden = true;
    for (const example of buildExamples) {
        const figure = document.createElement("figure");
        figure.className = "build-card";

        const image = document.createElement("img");
        image.className = "build-image";
        image.src = example.poster;
        image.alt = example.alt;
        image.loading = "lazy";
        image.decoding = "async";

        const caption = document.createElement("figcaption");
        caption.textContent = example.title;
        figure.append(image, caption);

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
