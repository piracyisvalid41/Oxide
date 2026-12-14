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
        viewer.setAttribute("src", example.model);
        viewer.setAttribute("alt", example.alt);
        viewer.setAttribute("camera-controls", "");
        viewer.setAttribute("touch-action", "pan-y");
        viewer.setAttribute("interaction-prompt", "auto");
        viewer.setAttribute("loading", "lazy");
        viewer.setAttribute("exposure", "1");
        viewer.setAttribute("shadow-intensity", "0.25");
        viewer.textContent = "Interactive 3D model preview.";
        if (example.poster) {
            viewer.setAttribute("poster", example.poster);
        }

        const modelStatus = document.createElement("p");
        modelStatus.hidden = true;
        viewer.addEventListener("error", () => {
            modelStatus.textContent = "This 3D model could not be loaded.";
            modelStatus.hidden = false;
        });

        const caption = document.createElement("figcaption");
        caption.textContent = example.title;
        figure.append(viewer, modelStatus, caption);

        const description = document.createElement("p");
        description.textContent = example.description;
        figure.append(description);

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
