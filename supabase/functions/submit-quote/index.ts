import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handlePreflight, isAllowedOrigin, jsonResponse } from "../_shared/http.ts";

const maxFiles = 5;
const maxFileBytes = 2 * 1024 * 1024;
const maxTotalFileBytes = 5 * 1024 * 1024;
const maxRequestBytes = 6 * 1024 * 1024;

const extensions = new Map([
    ["image/jpeg", ["jpg", "jpeg"]],
    ["image/png", ["png"]],
    ["image/webp", ["webp"]],
    ["text/plain", ["txt"]],
    ["text/markdown", ["md"]]
]);

function readText(form: FormData, name: string, limit: number, required = false): string | null {
    const value = form.get(name);
    if (typeof value !== "string") {
        return required ? null : "";
    }
    const text = value.trim();
    if (text.length > limit || (required && text.length === 0)) {
        return null;
    }
    return text;
}

function validImageSignature(type: string, bytes: Uint8Array): boolean {
    if (type === "image/jpeg") {
        return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    if (type === "image/png") {
        return bytes.length >= 8
            && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
            && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
    }
    if (type === "image/webp") {
        return bytes.length >= 12
            && new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF"
            && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
    }
    return false;
}

async function validateFile(file: File): Promise<{ bytes: Uint8Array; extension: string } | string> {
    if (file.size === 0 || file.size > maxFileBytes) {
        return "Each file must be between 1 byte and 2 MB.";
    }

    const type = file.type.toLowerCase();
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!extensions.get(type)?.includes(extension)) {
        return "Attach JPG, PNG, WebP, TXT, or Markdown files only.";
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (type.startsWith("image/")) {
        if (!validImageSignature(type, bytes)) {
            return `${file.name} does not match its declared image type.`;
        }
    } else {
        try {
            const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
            if (text.includes("\0")) {
                return `${file.name} is not valid plain text.`;
            }
        } catch {
            return `${file.name} must be UTF-8 text.`;
        }
    }
    return { bytes, extension };
}

Deno.serve(async request => {
    const preflight = handlePreflight(request);
    if (preflight) {
        return preflight;
    }
    if (!isAllowedOrigin(request)) {
        return jsonResponse(request, { error: "Origin is not allowed." }, 403);
    }
    if (request.method !== "POST") {
        return jsonResponse(request, { error: "Use POST to submit a quote request." }, 405);
    }

    const contentLength = request.headers.get("content-length");
    if (contentLength && (!/^\d+$/.test(contentLength) || Number(contentLength) > maxRequestBytes)) {
        return jsonResponse(request, { error: "The complete request is too large." }, 413);
    }
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) {
        return jsonResponse(request, { error: "Submit quote requests as a multipart form." }, 415);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
        console.error("Required Supabase function environment variables are missing.");
        return jsonResponse(request, { error: "Quote requests are not configured." }, 500);
    }

    let form: FormData;
    try {
        form = await request.formData();
    } catch {
        return jsonResponse(request, { error: "The submitted form could not be read." }, 400);
    }

    const customerName = readText(form, "Name", 120, true);
    const emailValue = readText(form, "Reply email", 254, true);
    const equipmentType = readText(form, "Equipment type", 40, true);
    const equipmentItem = readText(form, "Equipment or machine", 160);
    const dimensions = readText(form, "Dimensions", 1000);
    const material = readText(form, "Material", 500);
    const finish = readText(form, "Finish and color", 500);
    const features = readText(form, "Attachments or features", 1000);
    const details = readText(form, "Build details", 5000, true);
    const quantityText = readText(form, "Quantity", 3, true);

    if (
        customerName === null
        || emailValue === null
        || equipmentType === null
        || equipmentItem === null
        || dimensions === null
        || material === null
        || finish === null
        || features === null
        || details === null
        || quantityText === null
    ) {
        return jsonResponse(request, { error: "Check required fields and keep each entry within its limit." }, 400);
    }

    const replyEmail = emailValue.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyEmail)) {
        return jsonResponse(request, { error: "Enter a valid reply email address." }, 400);
    }
    if (!["Powerlifting", "Strongman", "Custom build", "General equipment"].includes(equipmentType)) {
        return jsonResponse(request, { error: "Choose a valid equipment type." }, 400);
    }

    const quantity = Number(quantityText);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
        return jsonResponse(request, { error: "Quantity must be between 1 and 100." }, 400);
    }

    const authorization = request.headers.get("authorization");
    let userId: string | null = null;
    if (authorization) {
        const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
        if (!token) {
            return jsonResponse(request, { error: "Your account session is invalid. Sign in again or submit without signing in." }, 401);
        }
        const authClient = createClient(supabaseUrl, anonKey, {
            auth: { persistSession: false, autoRefreshToken: false }
        });
        const { data: authData, error: authError } = await authClient.auth.getUser(token);
        if (authError || !authData.user) {
            return jsonResponse(request, { error: "Your account session expired. Sign in again or submit without signing in." }, 401);
        }
        userId = authData.user.id;
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false }
    });
    const { count, error: rateError } = await adminClient
        .from("quote_requests")
        .select("id", { count: "exact", head: true })
        .eq("reply_email", replyEmail)
        .gte("created_at", new Date(Date.now() - 10 * 60 * 1000).toISOString());
    if (rateError) {
        console.error("Could not check quote submission limit:", rateError.message);
        return jsonResponse(request, { error: "Could not accept the request right now. Try again later." }, 500);
    }
    if ((count ?? 0) >= 3) {
        return jsonResponse(request, { error: "Too many requests from this email. Please try again in 10 minutes." }, 429);
    }

    const rawAttachments = form.getAll("attachments");
    if (rawAttachments.some(value => !(value instanceof File))) {
        return jsonResponse(request, { error: "One or more attachments could not be read." }, 400);
    }
    const files = rawAttachments.filter((value): value is File => value instanceof File && value.name.length > 0);
    if (files.length > maxFiles) {
        return jsonResponse(request, { error: "Attach no more than 5 files." }, 400);
    }

    const validatedFiles: Array<{ file: File; bytes: Uint8Array; extension: string }> = [];
    let totalFileBytes = 0;
    for (const file of files) {
        const validated = await validateFile(file);
        if (typeof validated === "string") {
            return jsonResponse(request, { error: validated }, 400);
        }
        totalFileBytes += validated.bytes.byteLength;
        if (totalFileBytes > maxTotalFileBytes) {
            return jsonResponse(request, { error: "Attachments must total 5 MB or less." }, 400);
        }
        validatedFiles.push({ file, ...validated });
    }

    const requestId = crypto.randomUUID();
    const storagePaths: string[] = [];
    const attachmentMetadata: Array<{ name: string; type: string; size: number }> = [];
    const bucket = adminClient.storage.from("quote-attachments");
    const removeUploadedFiles = async (paths: string[]): Promise<void> => {
        if (paths.length === 0) {
            return;
        }
        const { error } = await bucket.remove(paths);
        if (error) {
            console.error("Could not clean up uploaded quote files:", error.message);
        }
    };

    for (const { file, bytes, extension } of validatedFiles) {
        const storagePath = `${requestId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await bucket.upload(storagePath, bytes, {
            contentType: file.type.toLowerCase(),
            upsert: false
        });
        if (uploadError) {
            await removeUploadedFiles(storagePaths);
            console.error("Could not store a quote attachment:", uploadError.message);
            return jsonResponse(request, { error: "Could not store an attachment. Please try again." }, 500);
        }
        storagePaths.push(storagePath);
        attachmentMetadata.push({
            name: file.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 200),
            type: file.type.toLowerCase(),
            size: file.size
        });
    }

    const { error: insertError } = await adminClient.from("quote_requests").insert({
        id: requestId,
        user_id: userId,
        customer_name: customerName,
        reply_email: replyEmail,
        equipment_type: equipmentType,
        equipment_item: equipmentItem,
        dimensions,
        material,
        finish,
        features,
        quantity,
        details,
        attachment_paths: storagePaths,
        attachment_metadata: attachmentMetadata
    });
    if (insertError) {
        await removeUploadedFiles(storagePaths);
        console.error("Could not save a quote request:", insertError.message);
        return jsonResponse(request, { error: "Could not save your quote request. Please try again." }, 500);
    }

    return jsonResponse(request, { message: "Quote request saved.", requestId }, 201);
});
