import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase-config.js";

const form = document.getElementById("request-form");
const statusMessage = document.getElementById("request-status");
const attachmentInput = document.getElementById("attachments");
const submitButton = document.getElementById("submit-quote");
const maxFiles = 5;
const maxFileBytes = 2 * 1024 * 1024;
const maxTotalBytes = 5 * 1024 * 1024;
const allowedTypes = new Map([
    ["image/jpeg", [".jpg", ".jpeg"]],
    ["image/png", [".png"]],
    ["image/webp", [".webp"]],
    ["text/plain", [".txt"]],
    ["text/markdown", [".md"]]
]);

function showStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.setAttribute("role", isError ? "alert" : "status");
}

function validateAttachments(files) {
    if (files.length > maxFiles) {
        return "Choose no more than 5 attachments.";
    }

    let totalBytes = 0;
    for (const file of files) {
        const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
        if (!allowedTypes.get(file.type.toLowerCase())?.includes(extension)) {
            return `${file.name}: attach JPG, PNG, WebP, TXT, or Markdown files only.`;
        }
        if (file.size === 0 || file.size > maxFileBytes) {
            return `${file.name}: each file must be between 1 byte and 2 MB.`;
        }
        totalBytes += file.size;
    }

    if (totalBytes > maxTotalBytes) {
        return "Attachments must total 5 MB or less.";
    }
    return null;
}

const quoteParams = new URLSearchParams(window.location.search);
const equipmentType = quoteParams.get("type");
const equipmentItem = quoteParams.get("item");
const equipmentSelect = document.getElementById("equipment");
const equipmentInput = document.getElementById("item");

if (equipmentType && Array.from(equipmentSelect.options).some(option => option.value === equipmentType)) {
    equipmentSelect.value = equipmentType;
}
if (equipmentItem) {
    equipmentInput.value = equipmentItem;
}

if (SUPABASE_URL.includes("YOUR_PROJECT_ID") || SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY")) {
    showStatus("Quote requests are not configured yet. Please try again later.", true);
    submitButton.disabled = true;
} else {
    const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    let isSubmitting = false;

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (isSubmitting) {
            return;
        }
        if (!form.reportValidity()) {
            return;
        }

        const attachmentError = validateAttachments(Array.from(attachmentInput.files));
        if (attachmentError) {
            showStatus(attachmentError, true);
            return;
        }

        isSubmitting = true;
        submitButton.disabled = true;
        submitButton.textContent = "Sending...";
        showStatus("Sending your quote request...");
        try {
            const { data: sessionData, error: sessionError } = await client.auth.getSession();
            if (sessionError) {
                throw new Error(`Could not check your account session: ${sessionError.message}`);
            }

            const headers = { apikey: SUPABASE_ANON_KEY };
            if (sessionData.session?.access_token) {
                headers.Authorization = `Bearer ${sessionData.session.access_token}`;
            }

            const endpoint = new URL("/functions/v1/submit-quote", SUPABASE_URL);
            const response = await fetch(endpoint, {
                method: "POST",
                headers,
                body: new FormData(form)
            });
            let result;
            try {
                result = await response.json();
            } catch {
                throw new Error("The quote service returned an unreadable response. Please try again later.");
            }
            if (!response.ok) {
                throw new Error(result.error || "The quote request could not be submitted.");
            }

            form.reset();
            showStatus("Your request and attachments were saved. We’ll review them and follow up by email.");
        } catch (error) {
            showStatus(`Could not send your quote request: ${error.message}`, true);
        } finally {
            isSubmitting = false;
            submitButton.disabled = false;
            submitButton.textContent = "Send quote request";
        }
    });
}
