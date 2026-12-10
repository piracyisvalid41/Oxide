import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase-config.js";

const configNotice = document.getElementById("config-notice");
const statusMessage = document.getElementById("account-status");
const authSection = document.getElementById("auth-section");
const profileSection = document.getElementById("profile-section");
const authForm = document.getElementById("auth-form");
const profileForm = document.getElementById("profile-form");
const signedInEmail = document.getElementById("signed-in-email");
const unitSelect = document.getElementById("unit");
const lengthInputs = Array.from(document.querySelectorAll("[data-length]"));
const authButtons = Array.from(authForm.querySelectorAll("[data-auth-action]"));
const signOutButton = document.getElementById("sign-out");
const deleteProfileButton = document.getElementById("delete-profile");
const deleteAccountButton = document.getElementById("delete-account");
let currentUnit = "in";

const measurementFields = [
    "height",
    "wingspan",
    "arm_length",
    "forearm_length",
    "shoulder_width",
    "torso_length",
    "inseam",
    "thigh_length",
    "calf_length"
];

function showStatus(message, isError) {
    statusMessage.textContent = message;
    statusMessage.setAttribute("role", isError ? "alert" : "status");
}

function isConfigured() {
    return !SUPABASE_URL.includes("YOUR_PROJECT_ID")
        && !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY");
}

function setAuthenticated(user) {
    authSection.hidden = Boolean(user);
    profileSection.hidden = !user;
    signedInEmail.textContent = user ? `Signed in as ${user.email}` : "";
}

function resetProfile() {
    profileForm.reset();
    unitSelect.value = "in";
    currentUnit = "in";
}

function readMeasurements() {
    const measurements = {};
    for (const field of measurementFields) {
        const input = profileForm.elements.namedItem(field);
        measurements[field] = input.value === "" ? null : Number(input.value);
    }
    return measurements;
}

async function loadProfile(user, client) {
    const { data, error } = await client
        .from("measurement_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        showStatus(`Could not load your measurements: ${error.message}`, true);
        return;
    }

    resetProfile();
    if (data) {
        unitSelect.value = data.unit;
        currentUnit = data.unit;
        for (const field of measurementFields) {
            const input = profileForm.elements.namedItem(field);
            input.value = data[field] ?? "";
        }
        profileForm.elements.namedItem("other_measurements").value = data.other_measurements ?? "";
        showStatus("Your saved measurements are loaded.", false);
    } else {
        showStatus("You are signed in. Add measurements and save when ready.", false);
    }
}

function setupUnitConversion() {
    unitSelect.addEventListener("change", () => {
        const conversion = currentUnit === "in" ? 2.54 : 1 / 2.54;
        for (const input of lengthInputs) {
            if (input.value !== "") {
                input.value = (Number(input.value) * conversion).toFixed(1);
            }
        }
        currentUnit = unitSelect.value;
    });
}

async function initialize() {
    if (!isConfigured()) {
        configNotice.hidden = false;
        showStatus("Account setup is incomplete. Sign-in is unavailable until Supabase is configured.", true);
        return;
    }

    const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data, error } = await client.auth.getSession();
    if (error) {
        showStatus(`Could not check your account session: ${error.message}`, true);
        return;
    }

    if (data.session) {
        setAuthenticated(data.session.user);
        await loadProfile(data.session.user, client);
    } else {
        setAuthenticated(null);
    }

    setupUnitConversion();

    authForm.addEventListener("submit", async event => {
        event.preventDefault();
        const action = event.submitter?.dataset.authAction;
        const email = authForm.elements.namedItem("email").value.trim();
        const password = authForm.elements.namedItem("password").value;
        const button = authButtons.find(item => item.dataset.authAction === action);
        if (!button) {
            showStatus("Choose sign in or create account.", true);
            return;
        }

        authButtons.forEach(item => { item.disabled = true; });
        const { data: authData, error: authError } = action === "sign-up"
            ? await client.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: new URL("account.html", window.location.href).toString()
                }
            })
            : await client.auth.signInWithPassword({ email, password });
        authButtons.forEach(item => { item.disabled = false; });

        if (authError) {
            showStatus(`Account request failed: ${authError.message}`, true);
            return;
        }
        if (action === "sign-up" && !authData.session) {
            showStatus("Account created. Check your email to confirm your address, then sign in.", false);
            return;
        }
        if (authData.user) {
            setAuthenticated(authData.user);
            await loadProfile(authData.user, client);
        }
    });

    profileForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (!profileForm.reportValidity()) {
            return;
        }

        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError) {
            showStatus(`Could not verify your account: ${sessionError.message}`, true);
            return;
        }
        const user = sessionData.session?.user;
        if (!user) {
            setAuthenticated(null);
            showStatus("Your session expired. Sign in again to save measurements.", true);
            return;
        }

        const profile = {
            user_id: user.id,
            unit: unitSelect.value,
            ...readMeasurements(),
            other_measurements: profileForm.elements.namedItem("other_measurements").value.trim()
        };
        const { error: saveError } = await client
            .from("measurement_profiles")
            .upsert(profile, { onConflict: "user_id" });

        if (saveError) {
            showStatus(`Could not save your measurements: ${saveError.message}`, true);
            return;
        }
        showStatus("Your measurements are saved to your account.", false);
    });

    signOutButton.addEventListener("click", async () => {
        const { error: signOutError } = await client.auth.signOut();
        if (signOutError) {
            showStatus(`Could not sign out: ${signOutError.message}`, true);
            return;
        }
        setAuthenticated(null);
        resetProfile();
        showStatus("You are signed out.", false);
    });

    deleteProfileButton.addEventListener("click", async () => {
        if (!window.confirm("Delete all saved measurements from your account?")) {
            return;
        }

        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError) {
            showStatus(`Could not verify your account: ${sessionError.message}`, true);
            return;
        }
        const user = sessionData.session?.user;
        if (!user) {
            setAuthenticated(null);
            showStatus("Your session expired. Sign in again to manage saved measurements.", true);
            return;
        }

        const { error: deleteError } = await client
            .from("measurement_profiles")
            .delete()
            .eq("user_id", user.id);
        if (deleteError) {
            showStatus(`Could not delete your measurements: ${deleteError.message}`, true);
            return;
        }
        resetProfile();
        showStatus("Your saved measurements have been deleted.", false);
    });

    deleteAccountButton.addEventListener("click", async () => {
        const confirmation = window.prompt(
            "This permanently deletes your account and associated data. Type DELETE to continue."
        );
        if (confirmation !== "DELETE") {
            return;
        }

        deleteAccountButton.disabled = true;
        try {
            const { error: deleteError } = await client.functions.invoke("delete-account");
            if (deleteError) {
                showStatus(`Account deletion failed: ${deleteError.message}`, true);
                return;
            }

            const { error: signOutError } = await client.auth.signOut({ scope: "local" });
            setAuthenticated(null);
            resetProfile();
            if (signOutError) {
                showStatus(`Account deleted, but this browser session could not be cleared: ${signOutError.message}`, true);
                return;
            }
            showStatus("Your account and associated data have been deleted.", false);
        } catch (error) {
            showStatus(`Account deletion failed: ${error.message}`, true);
        } finally {
            deleteAccountButton.disabled = false;
        }
    });
}

initialize().catch(error => {
    showStatus(`Account page could not start: ${error.message}`, true);
});
