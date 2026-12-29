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

        const imageSources = example.images?.length ? example.images : [example.poster];
        const imageGallery = document.createElement("div");
        imageGallery.className = "build-image-gallery";
        imageGallery.setAttribute("aria-label", `${example.title} images`);

        const image = document.createElement("img");
        image.className = "build-image";
        image.src = imageSources[0];
        image.alt = example.alt;
        image.loading = "lazy";
        image.decoding = "async";
        imageGallery.setAttribute("role", "group");
        imageGallery.append(image);

        if (imageSources.length > 1) {
            let activeImageIndex = 0;
            const controls = document.createElement("div");
            controls.className = "build-image-controls";

            const previousButton = document.createElement("button");
            previousButton.type = "button";
            previousButton.className = "button build-image-nav";
            previousButton.textContent = "←";
            previousButton.setAttribute("aria-label", `Previous ${example.title} image`);

            const nextButton = document.createElement("button");
            nextButton.type = "button";
            nextButton.className = "button build-image-nav";
            nextButton.textContent = "→";
            nextButton.setAttribute("aria-label", `Next ${example.title} image`);

            function showImage(index) {
                activeImageIndex = (index + imageSources.length) % imageSources.length;
                image.src = imageSources[activeImageIndex];
            }

            previousButton.addEventListener("click", () => showImage(activeImageIndex - 1));
            nextButton.addEventListener("click", () => showImage(activeImageIndex + 1));
            controls.append(previousButton, nextButton);
            imageGallery.append(controls);
            showImage(activeImageIndex);
        }

        const caption = document.createElement("figcaption");
        caption.textContent = example.title;
        figure.append(imageGallery, caption);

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
