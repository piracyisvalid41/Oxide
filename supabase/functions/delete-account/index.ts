import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handlePreflight, isAllowedOrigin, jsonResponse } from "../_shared/http.ts";

Deno.serve(async request => {
    const preflight = handlePreflight(request);
    if (preflight) {
        return preflight;
    }
    if (!isAllowedOrigin(request)) {
        return jsonResponse(request, { error: "Origin is not allowed." }, 403);
    }
    if (request.method !== "POST") {
        return jsonResponse(request, { error: "Use POST to delete an account." }, 405);
    }

    const authorization = request.headers.get("authorization");
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) {
        return jsonResponse(request, { error: "Sign in again before deleting your account." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
        console.error("Required Supabase function environment variables are missing.");
        return jsonResponse(request, { error: "Account deletion is not configured." }, 500);
    }

    const authClient = createClient(supabaseUrl, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) {
        return jsonResponse(request, { error: "Your session is invalid or expired. Sign in again." }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: requests, error: requestsError } = await adminClient
        .from("quote_requests")
        .select("attachment_paths")
        .eq("user_id", authData.user.id);

    if (requestsError) {
        console.error("Could not load account-owned quote attachments:", requestsError.message);
        return jsonResponse(request, { error: "Could not prepare your account data for deletion." }, 500);
    }

    const paths = (requests ?? []).flatMap(row => row.attachment_paths ?? []);
    for (let index = 0; index < paths.length; index += 100) {
        const { error: storageError } = await adminClient.storage
            .from("quote-attachments")
            .remove(paths.slice(index, index + 100));
        if (storageError) {
            console.error("Could not remove account-owned quote attachments:", storageError.message);
            return jsonResponse(request, { error: "Could not remove all account files. Your account was not deleted; try again." }, 500);
        }
    }

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(authData.user.id);
    if (deleteError) {
        console.error("Could not delete the authenticated user:", deleteError.message);
        return jsonResponse(request, { error: "Could not delete your account. Try again." }, 500);
    }

    return jsonResponse(request, { message: "Account and associated data deleted." });
});
